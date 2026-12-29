<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import { get } from 'svelte/store';
  import FailedReads from '../../components/FailedReads.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import type {
    Category,
    CategorySchema,
    DocumentRead,
    DocumentSummary,
    Revision,
  } from '../../api/types';
  import { actionsOn, findDocument, isShown, repositoriesOf } from '../../documents/categories';
  import { LIFECYCLE_EVENTS } from '../../api/types';
  import {
    emptyTagFilter,
    tagFilterErrors,
    tagFilterSet,
    type TagFilterField,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { canAdminister } from '../../categories/model';
  import { openingByPage } from '../../focus';
  import { t } from '../../i18n';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { formatAddress } from '../../routes';
  import { unseenElement } from '../../shell/place';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import { elementName, railNav } from '../../stores/rail';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import CategoryListColumn from './CategoryListColumn.svelte';
  import DocumentListColumn from './DocumentListColumn.svelte';
  import DocumentSheet from './DocumentSheet.svelte';
  import NewDocumentSheet from './NewDocumentSheet.svelte';

  /**
   * The generic documents lens (UC-DOC-1 to UC-DOC-6): the categories without a lens of their own, as the chain
   * category › documents › document (`TriagePage`). The address names the category and the document, never the
   * repository; the view finds it among the repositories of the category's document types. A category that is not
   * `generic` is no address of this lens; a switched-off one that still holds documents stays readable and read-only.
   *
   * Data is read per address and again when the event stream names a document of the category, so a list and an open
   * sheet follow what others do within the 5 seconds of AUN-WEB-5.
   *
   * The list filters by tags in the browser while it is complete; while the server cut a list at its limit, a tag filter
   * is asked of the server (`GET /api/v1/documents/{repository}` with `tagAll`, `tagAny`, `tagNone`), so it finds every
   * document that carries the tags. A tag the server refuses (`REFERENCE_NOT_FOUND`) is shown at the filter, never as an
   * empty list.
   */
  interface Props {
    /** The route id: `categories`, `categories.category`, `categories.choose`, `categories.new` or `categories.document`. */
    route: string;
    /** The values of the address: `category`, `type`, `document`. */
    params: Record<string, string>;
    /** The admitted query of the address: `at` of an earlier state. */
    query?: Record<string, string>;
    /**
     * Opens an address inside the app; `replace` takes the place of the current one in the history, `keepFocus` leaves
     * the focus where the view put it.
     */
    onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
  }

  let { route, params, query = {}, onnavigate }: Props = $props();

  let categories = $state<Category[] | null>(null);
  let documents = $state<Record<string, { list: DocumentSummary[]; truncated: boolean }>>({});
  let loadedSchemas = $state<CategorySchema | null>(null);
  let doc = $state<DocumentRead | null>(null);
  /** The sheet key the held document was read for (`id@at`); a sheet is drawn only under the address it belongs to. */
  let docKey = $state<string | null>(null);
  let revisions = $state<{ list: Revision[]; truncated: boolean } | null>(null);
  let missing = $state(false);

  /** The tag filter of the list; another category starts without one. */
  let tagFilter = $state<TagFilterState>(emptyTagFilter());
  /** The server's refusals of the tag filter, by field. */
  let tagErrors = $state<Partial<Record<TagFilterField, string>>>({});
  /** Whether a list read without a filter was cut at its limit: then a tag filter is asked of the server. */
  let cut = $state(false);
  /** The tag filter the lists shown were read with, as a key; empty for none. */
  let readWith = $state('');
  /**
   * The tag filter the documents held were read with, as a key: a refused filter is answered (`readWith`) but replaces no
   * documents.
   */
  let heldWith = '';
  /** Whether the lists are being read again for the tag filter. */
  let filtering = $state(false);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = 'categories' | 'documents' | 'schema' | 'document';
  const reads = new ReadFailures<Load>({
    categories: { text: 'read.failed.documents.categories', again: () => readCategories() },
    documents: {
      text: 'read.failed.documents.documents',
      again: async () => {
        // With the filter the lists were last asked for: only a list that is cut asks the server for one.
        if (category) {
          await readLists(category, askedWith === '' ? undefined : $state.snapshot(tagFilter));
        }
      },
    },
    schema: {
      text: 'read.failed.documents.schema',
      again: async () => {
        if (category && wantsSchema) await readSchema(category);
      },
    },
    document: { text: 'read.failed.document', again: () => reloadDocument() },
  });
  provideReads(reads);
  /** The sheet of the document of the address cannot be drawn: a read it waits for failed. */
  let documentUnreadable = $derived(
    reads.has('categories') || reads.has('schema') || reads.has('document'),
  );
  /**
   * The title of the document of the address cannot be had: its own read failed, or the categories did, without which no
   * document is read. A failed schema leaves the document's read under way, so its title still arrives.
   */
  let documentUnread = $derived(reads.has('categories') || reads.has('document'));
  let revisionsFailed = $state(false);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();

  /** A category administrator also finds the definitions in the first column, so the list stays even with one category. */
  let administer = $derived(canAdminister($session));
  let shown = $derived((categories ?? []).filter(isShown));
  let category = $derived(categories?.find((entry) => entry.id === params.category) ?? null);
  /** The schemas of the category of the address: those read for another category are no schemas here. */
  let schemas = $derived(loadedSchemas?.category === category?.id ? loadedSchemas : null);
  /** The category of the address when the held list was asked for: a list read for another one may lack a newer one. */
  let askedFor = $state<string | undefined>();
  /** The address names a category that the list read last does not hold, and that list was not read for it. */
  let categoryUnread = $derived(
    categories !== null && !!params.category && !category && askedFor !== params.category,
  );
  /** Whether the rail has an entry of the category of the address, which only a switched-on one has. */
  let offered = $derived(
    $railNav.items.some((item) => item.source === 'category' && item.id === params.category),
  );
  /** The category of the address when the held list was asked for, if the rail had its entry then. */
  let askedOffered = $state<string | undefined>();
  /** The held list has the category of the address as switched off, and the rail has offered it since. */
  let categoryOutdated = $derived(
    category?.enabled === false && offered && askedOffered !== params.category,
  );
  /** The address names a category this lens does not show. */
  let unknownCategory = $derived(
    categories !== null && !!params.category && !categoryUnread && !category?.generic,
  );
  let switchedOff = $derived(category?.enabled === false);
  /** Whether the address is the form of a new document, of a named document type or with the choice of one. */
  let isNew = $derived(route === 'categories.new' || route === 'categories.choose');
  /** The only document type of a category, which the address without a type opens; `null` where there is a choice. */
  let onlyKind = $derived(category?.kinds.length === 1 ? category.kinds[0].id : null);
  let kind = $derived(route === 'categories.new' ? params.type : onlyKind);
  let kindEntry = $derived(category?.kinds.find((entry) => entry.id === kind) ?? null);
  let newSchema = $derived(
    kindEntry ? (schemas?.kinds.find((entry) => entry.id === kindEntry.id)?.schema ?? null) : null,
  );
  /** `new` of a switched-off category, or of a document type the category does not have. */
  let badNew = $derived(
    isNew &&
      category !== null &&
      (switchedOff ||
        (route === 'categories.new' && kindEntry === null) ||
        // A document type whose schema the server does not serve has no form to show.
        (kindEntry !== null && schemas !== null && newSchema === null)),
  );
  let notFound = $derived(unknownCategory || badNew || missing);

  // The shell answers the address of an element the person cannot see as an unknown one, as this view does.
  $effect(() => {
    unseenElement.set(unknownCategory && params.category ? params.category : null);
  });

  let ofCategory = $derived.by(() => {
    if (!category) return null;
    const repositories = repositoriesOf(category);
    if (!repositories.some((repository) => documents[repository])) return null;
    // Two categories may share a repository: the list holds the documents of the category's own document types.
    const kinds = new Set(category.kinds.map((entry) => entry.id));
    return repositories
      .flatMap((repository) => documents[repository]?.list ?? [])
      .filter((document) => kinds.has(document.kind))
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0));
  });
  let truncated = $derived(
    category
      ? repositoriesOf(category).some((repository) => documents[repository]?.truncated)
      : false,
  );

  /** Whether the view is gone: a read or a retry that ends later opens nothing. */
  let destroyed = false;
  onDestroy(() => {
    destroyed = true;
    unseenElement.set(null);
  });

  /** The number of the latest read of the categories; the answer of an older read is dropped. */
  let latestCategories = 0;

  /** Reads the categories; with one category the lens opens it. */
  async function readCategories() {
    const read = ++latestCategories;
    const wanted = params.category;
    const wantedOffered = offered ? wanted : undefined;
    try {
      const list = await apiClient.listCategories();
      if (destroyed || read !== latestCategories) return;
      categories = list.categories;
      askedFor = wanted;
      askedOffered = wantedOffered;
      reads.succeed('categories');
      const only = list.categories.filter(isShown);
      if (route === 'categories' && only.length === 1 && !canAdminister(get(session))) {
        openingByPage(`/${only[0].id}`);
        onnavigate(`/${only[0].id}`, { replace: true });
      }
    } catch (error) {
      if (read === latestCategories) reads.fail('categories', error);
    }
  }

  // A category can be switched on while the lens is open; its entry in the rail leads here at once. The list is read again
  // only then, never under a sheet that can be edited: another list is another category, which would drop the document and
  // its changes. The documents of a category held as switched off are read-only, so its list can be read again.
  $effect(() => {
    if (categoryUnread || categoryOutdated) void untrack(readCategories);
  });

  onMount(() => {
    void readCategories();
    // A document of the category that is created, saved or moved along its workflow is read again, also while its first
    // read is still under way: the reads are ordered, so the newer snapshot wins.
    const stop = apiClient.subscribeEvents((event, data) => {
      const named = data as { repository?: string; id?: string } | null;
      if (!(LIFECYCLE_EVENTS as readonly string[]).includes(event) || !named || !category) return;
      if (!repositoriesOf(category).includes(named.repository ?? '')) return;
      // A list that was cut is read with the filter the person has set, also while its first read is under way; a
      // complete list is read whole and filtered in the browser.
      void readLists(
        category,
        cut && filterKey(tagFilter) !== '' ? $state.snapshot(tagFilter) : undefined,
      );
    });
    return () => {
      stop();
      breadcrumb.set([]);
    };
  });

  /** The number of the latest read of the lists; the answer of an older read is dropped. */
  let latestLists = 0;
  /** The tag filter the latest read of the lists asks for, as a key; empty for none. */
  let askedWith = '';

  /**
   * @param filter a tag filter
   * @returns the key the lists read with it are known by; empty for a filter that names no tag
   */
  function filterKey(filter: TagFilterState): string {
    return tagFilterSet(filter) ? JSON.stringify(filter) : '';
  }

  /**
   * Reads the lists of a category, with a tag filter or without one. A refusal of the filter is placed at its fields and
   * the lists shown before stay unchanged: a refused filter is never read as an empty list.
   *
   * @param current the category
   * @param filter the tag filter the server applies; none reads every document
   * @param restoring whether the read gives back the lists the filter that was removed had narrowed: the count of the
   * lists is said once it is in, as for a filter that is read
   */
  async function readLists(current: Category, filter?: TagFilterState, restoring = false) {
    const read = ++latestLists;
    const key = filter ? filterKey(filter) : '';
    const asked = key === '' ? undefined : filter;
    askedWith = key;
    filtering = restoring || asked !== undefined;
    // Each repository is read for itself: one the person may not read (the category names every repository of its
    // document types) leaves an empty list and never hides the documents of another.
    const answers = await Promise.allSettled(
      repositoriesOf(current).map(async (repository) => {
        const answer = asked
          ? await apiClient.listDocuments(repository, asked)
          : await apiClient.listDocuments(repository);
        return [repository, { list: answer.documents, truncated: answer.truncated }] as const;
      }),
    );
    if (read !== latestLists) return;
    filtering = false;
    // A list read before with the same filter stays when this read of its repository failed.
    const before = heldWith === key ? documents : {};
    readWith = key;
    const forbidden = new Set(
      repositoriesOf(current).filter((_, index) => {
        const answer = answers[index];
        return (
          answer.status === 'rejected' &&
          isApiError(answer.reason) &&
          answer.reason.outcome === 'FORBIDDEN'
        );
      }),
    );
    const refusals = answers.flatMap((answer) =>
      answer.status === 'rejected' &&
      isApiError(answer.reason) &&
      answer.reason.outcome === 'VALIDATION'
        ? answer.reason.errors
        : [],
    );
    const placed = asked ? tagFilterErrors(refusals) : {};
    tagErrors = placed;
    if (Object.keys(placed).length > 0) {
      // The documents held stay, but not those of a repository the person may no longer read.
      documents = Object.fromEntries(
        Object.entries(documents).map(([repository, held]) => [
          repository,
          forbidden.has(repository) ? { list: [], truncated: false } : held,
        ]),
      );
      reads.succeed('documents');
      return;
    }
    const entries: [string, { list: DocumentSummary[]; truncated: boolean }][] = [];
    let failed: unknown = null;
    answers.forEach((answer, index) => {
      if (answer.status === 'fulfilled') {
        entries.push([...answer.value]);
        return;
      }
      const repository = repositoriesOf(current)[index];
      if (forbidden.has(repository)) {
        entries.push([repository, { list: [], truncated: false }]);
        return;
      }
      failed ??= answer.reason;
      if (before[repository]) entries.push([repository, before[repository]]);
      // With a filter the column stays drawn, so that the person can take the filter back.
      else if (asked) entries.push([repository, { list: [], truncated: false }]);
    });
    documents = Object.fromEntries(entries);
    heldWith = key;
    if (!asked) cut = entries.some(([, value]) => value.truncated);
    if (failed === null) reads.succeed('documents');
    else
      reads.fail('documents', failed, () => ({
        category: $elementName(current.id),
      }));
  }

  // The lists of the category of the address; another category drops the lists of the last at once, and its filter.
  $effect(() => {
    const current = category;
    if (!current) {
      // No category is open: a read still under way is dropped, and the failure of the last lists does not show over the
      // list of the categories, which makes no request that could clear it.
      untrack(() => {
        latestLists += 1;
        filtering = false;
        reads.succeed('documents');
      });
      return;
    }
    untrack(() => {
      // The failure of a read belongs to the category asked: it does not stay over the next one, whose own is said anew.
      reads.succeed('documents');
      documents = {};
      tagFilter = emptyTagFilter();
      tagErrors = {};
      cut = false;
      readWith = '';
      void readLists(current);
    });
  });

  // While a list is cut at its limit, a change of the tag filter reads the lists again with it; a complete list is
  // filtered in the browser. Removing the filter reads the lists without it again.
  $effect(() => {
    const current = category;
    const key = filterKey(tagFilter);
    const server = cut;
    if (!current) return;
    untrack(() => {
      if (key === readWith) {
        // Back at the filter the lists shown were read with: a read still under way for another one is dropped, so its
        // answer never replaces them.
        if (askedWith !== key) {
          latestLists += 1;
          askedWith = key;
          filtering = false;
        }
        return;
      }
      if (key !== '' && !server) {
        tagErrors = {};
        return;
      }
      void readLists(current, key === '' ? undefined : $state.snapshot(tagFilter), key === '');
    });
  });

  /** The number of the latest read of the schema; the answer of an older read, or of an address left, is dropped. */
  let latestSchema = 0;
  let wantsSchema = $derived(route === 'categories.document' || isNew);

  async function readSchema(current: Category) {
    const read = ++latestSchema;
    try {
      const answer = await apiClient.getCategorySchema(current.id);
      if (read !== latestSchema) return;
      loadedSchemas = answer;
      reads.succeed('schema');
    } catch (error) {
      if (read !== latestSchema) return;
      reads.fail('schema', error, () => ({ category: $elementName(current.id) }));
    }
  }

  // The schema of the category, for the form of a document or of a new one.
  $effect(() => {
    const current = category;
    // The failure of the schema belongs to the address that needed it: neither the list nor another category shows it.
    untrack(() => reads.succeed('schema'));
    if (!current || !wantsSchema) return;
    if (untrack(() => loadedSchemas)?.category === current.id) return;
    untrack(() => void readSchema(current));
    return () => {
      latestSchema += 1;
    };
  });

  /** The number of the latest read of the document; the answer of an older read is dropped. */
  let latestRead = 0;

  async function readDocument(current: Category, id: string, at: string | undefined) {
    const read = ++latestRead;
    try {
      const loaded = await findDocument(apiClient, current, id, at);
      if (read !== latestRead) return;
      // The address names the document type: a document of another type is not at this address.
      if (loaded.kind !== params.type) {
        missing = true;
        return;
      }
      doc = loaded;
      docKey = `${id}@${at ?? ''}`;
      reads.succeed('document');
      void readRevisions(loaded);
    } catch (error) {
      if (read !== latestRead) return;
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION')) {
        missing = true;
      } else {
        reads.fail('document', error, () => ({ document: id }));
      }
    }
  }

  let latestRevisions = 0;

  async function readRevisions(loaded: DocumentRead) {
    const read = ++latestRevisions;
    try {
      const answer = await apiClient.listRevisions(loaded.repository, loaded.id);
      if (read !== latestRevisions) return;
      revisions = { list: answer.revisions, truncated: answer.truncated };
      revisionsFailed = false;
    } catch {
      if (read === latestRevisions) revisionsFailed = true;
    }
  }

  // The document of the address (and its earlier state); another one drops the last at once, so its data never shows
  // under the new address.
  $effect(() => {
    const id = params.document;
    const at = query.at;
    const current = category;
    // A read or a list of revisions still under way belongs to the address left: its answer is dropped.
    untrack(() => {
      latestRevisions += 1;
      if (route !== 'categories.document' || !id || !current) latestRead += 1;
    });
    if (route !== 'categories.document' || !id || !current) {
      doc = null;
      docKey = null;
      revisions = null;
      missing = false;
      // The failure of a read belongs to the document asked: it does not stay over the list or the new document.
      untrack(() => reads.succeed('document'));
      return;
    }
    untrack(() => {
      doc = null;
      docKey = null;
      revisions = null;
      revisionsFailed = false;
      missing = false;
      // The failure of a read belongs to the document asked: it does not stay over the next one, whose own is said anew.
      reads.succeed('document');
      void readDocument(current, id, at);
    });
  });

  async function reloadDocument() {
    if (route !== 'categories.document' || !params.document || !category) return;
    await readDocument(category, params.document, query.at);
  }

  let schema = $derived(
    doc ? (schemas?.kinds.find((entry) => entry.id === doc!.kind)?.schema ?? null) : null,
  );

  const loading = $derived($t('common.loading'));

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [];
    if (route === 'categories' || shown.length > 1 || categories === null || administer) {
      chain.push({
        key: 'categories',
        kind: 'category',
        kindLabel: $t('lens.categories'),
        title: $t('documents.categories.title'),
        href: '/categories',
      });
    }
    if (params.category) {
      chain.push({
        key: `category:${params.category}`,
        kind: 'category',
        kindLabel: $t('kind.category'),
        // A category that could not be read is named by its id, as a document is below.
        title: category
          ? $elementName(category.id)
          : reads.has('categories')
            ? params.category
            : loading,
        pending: !category && !reads.has('categories'),
        href: `/${params.category}`,
      });
    }
    if (isNew) {
      chain.push({
        key: 'new',
        kind: 'document',
        kindLabel: $t('kind.document'),
        title: $t('documents.new'),
        href: formatAddress({ route, params }),
      });
    }
    if (params.document) {
      chain.push({
        key: `document:${params.document}`,
        kind: 'document',
        kindLabel: $t('kind.document'),
        // A document whose read failed is named by its id: the page says that it was chosen, never "Loading…".
        title: doc?.title ?? (documentUnread ? params.document : loading),
        pending: !doc && !documentUnread,
        href: formatAddress({ route: 'categories.document', params }),
      });
    }
    return chain;
  });

  $effect(() => {
    // An address that leads nowhere has no chain: the crumb must not stay at "Loading…".
    breadcrumb.set(
      notFound
        ? []
        : levels
            .filter((level) => level.key !== 'categories')
            .map((level) => ({ label: level.title, href: level.href })),
    );
  });

  let objectMin = $derived(route === 'categories.document' || isNew ? 780 : undefined);
  /** The key of a sheet: another document or another earlier state is another sheet, never an edited one. */
  let sheetKey = $derived(`${params.document}@${query.at ?? ''}`);
</script>

{#if notFound}
  <NotFoundView />
{:else}
  <FailedReads {reads} focusTo={() => page?.objectPlace()} />
  <TriagePage
    bind:this={page}
    {levels}
    {objectMin}
    stripLabel={$t('triage.strip')}
    returnLabel={$t('triage.return')}
    upLabel={(parent) => $t('triage.up', { title: parent.title })}
    announce={(object) => $t('triage.announce', { kind: object.kindLabel, title: object.title })}
    testId="documents-view"
  >
    {#snippet column(level, { object })}
      {#if level.key === 'categories'}
        <CategoryListColumn
          categories={categories === null ? null : shown}
          selected={params.category ?? null}
          {administer}
          {onnavigate}
        />
      {:else if level.key === 'new'}
        {#if category}
          <!-- Another category or document type is another form, never the typed one. -->
          {#key `${category.id}:${kindEntry?.id ?? ''}`}
            <NewDocumentSheet
              {category}
              kind={kindEntry?.id ?? null}
              schema={newSchema}
              repository={kindEntry?.repository ?? ''}
              canCreate={kindEntry
                ? actionsOn($session, kindEntry.repository).includes('edit')
                : category.kinds.some((entry) =>
                    actionsOn($session, entry.repository).includes('edit'),
                  )}
              {onnavigate}
            />
          {/key}
        {:else if !reads.has('categories')}
          <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
        {/if}
      {:else if level.key.startsWith('document:')}
        <!-- The document read for another address is never drawn under this one: its sheet would take the choices meant
             for the sheet of the answer (the revision a picker was asked for). -->
        {#if category && doc && schema && docKey === sheetKey}
          {#key sheetKey}
            <DocumentSheet
              document={doc}
              {category}
              {schema}
              revisions={revisions?.list ?? null}
              revisionsTruncated={revisions?.truncated ?? false}
              {revisionsFailed}
              onrefresh={() => void reloadDocument()}
              {onnavigate}
              keepFocus
            />
          {/key}
        {:else if !documentUnreadable}
          <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
        {/if}
      {:else if category}
        <DocumentListColumn
          {category}
          documents={ofCategory}
          {truncated}
          selected={params.document ?? null}
          {object}
          bind:tagFilter
          {tagErrors}
          reading={filtering}
        />
      {:else if !reads.has('categories')}
        <p class="muted">{$t('common.loading')}</p>
      {/if}
    {/snippet}
  </TriagePage>
{/if}

<style>
  .muted {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }
</style>
