<script lang="ts" module>
  /** Whether a visit to the lens has been made in this page session: only the first one opens the first catalog. */
  let visited = false;

  /** Forgets that the lens was visited, for tests. */
  export function resetFirstVisit(): void {
    visited = false;
  }
</script>

<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import FailedReads from '../../components/FailedReads.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import {
    CATALOG_CHANGED_EVENT,
    type CatalogChangedEvent,
    type CatalogEntry,
    type CatalogEntryRead,
    type CatalogSchema,
  } from '../../api/types';
  import {
    canAdminister,
    catalogTitle,
    declaredCatalog,
    declaredCatalogs,
    entryName,
    isCatalog,
    loadDeclaredCatalogs,
  } from '../../catalogs/catalogs';
  import { openingByPage } from '../../focus';
  import { currentLocale, t } from '../../i18n';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import CatalogListColumn from './CatalogListColumn.svelte';
  import EntryListColumn from './EntryListColumn.svelte';
  import EntrySheet from './EntrySheet.svelte';

  /**
   * The Catalogs lens (UC-CAT-1 to UC-CAT-4): the chain catalog › entries › entry (`TriagePage`). The catalogs are those
   * the server declares, read once per session; until they are read no address names a catalog, and an address of a
   * catalog the list does not hold is the not-found view only once the list is read. The entries of the catalog of the
   * address and the entry of the address are read per address, and again when the event stream names the catalog, so an
   * open list and an open sheet follow what others do within the 5 seconds of AUN-WEB-5. The titles of the chain are the
   * names of the descriptors, and the list and the sheet are handed the declared catalog, so that a read-only catalog
   * reads and says why.
   *
   * The pages of the directory (`/directory/import`, `/directory/persons`) belong to the lens too but are not drawn here.
   */
  interface Props {
    /** The route id: `catalogs`, `catalogs.catalog`, `catalogs.new` or `catalogs.entry`. */
    route: string;
    /** The values of the address: `catalog`, `id`. */
    params: Record<string, string>;
    /** Opens an address inside the app; `replace` takes the place of the current one in the history. */
    onnavigate: (href: string, options?: { replace?: boolean }) => void;
  }

  let { route, params, onnavigate }: Props = $props();

  let entries = $state<{ catalog: string; list: CatalogEntry[] } | null>(null);
  let loadedSchema = $state<CatalogSchema | null>(null);
  let entry = $state<CatalogEntryRead | null>(null);
  /** The server knows no such entry: it may be created by someone else, so a later read clears it. */
  let missingEntry = $state(false);
  /** The server knows no schema for the catalog. */
  let missingSchema = $state(false);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = 'catalogs' | 'entries' | 'schema' | 'entry';
  const reads = new ReadFailures<Load>({
    catalogs: { text: 'read.failed.catalogs.catalogs', again: () => readCatalogs() },
    entries: {
      text: 'read.failed.catalogs.entries',
      again: async () => {
        if (catalog) await readEntries(catalog);
      },
    },
    schema: {
      text: 'read.failed.catalogs.schema',
      again: async () => {
        if (catalog && wantsEntry) await readSchema(catalog);
      },
    },
    entry: { text: 'read.failed.catalogs.entry', again: () => reloadEntry() },
  });
  provideReads(reads);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();

  /**
   * Whether a read failed that the sheet of an entry needs: the declared list, the schema or the entry. Such a sheet is
   * not drawn then. The list of the entries is not among them: a sheet stands without it.
   */
  let sheetUnreadable = $derived(
    reads.has('catalogs') || reads.has('schema') || (entry === null && reads.has('entry')),
  );
  /**
   * The name of the entry of the address cannot be had: its own read failed, or the declared catalogs did, without
   * which no entry is read. A failed schema leaves the entry's read under way, so its name still arrives.
   */
  let entryUnreadable = $derived(reads.has('catalogs') || reads.has('entry'));

  let catalog = $derived(
    params.catalog && isCatalog(params.catalog, $declaredCatalogs) ? params.catalog : null,
  );
  /**
   * The catalog the address names, for the chain of the levels: also while the declared list is not read yet or could
   * not be read, when nobody knows whether it is declared. The object of the address stands in the chain from the first
   * draw, so the list that arrives adds no object: the template takes a new object for the person's act and moves the
   * focus to its heading (doc/concepts/visual-design.adoc, Focus and Announcements).
   */
  let addressed = $derived(
    catalog ?? ($declaredCatalogs.state !== 'read' && params.catalog ? params.catalog : null),
  );
  /** The declared catalogs in their declared order; none while the list is not read. */
  let declared = $derived($declaredCatalogs.state === 'read' ? $declaredCatalogs.catalogs : []);
  /** The declared catalog of the address: its descriptor, whether it is read-only, where it is tailored. */
  let current = $derived(catalog ? declaredCatalog(catalog, $declaredCatalogs) : null);
  /** The address names a catalog the server does not declare: known only once the list is read. */
  let unknownCatalog = $derived(
    !!params.catalog && $declaredCatalogs.state === 'read' && catalog === null,
  );
  /** @returns the name of a catalog in the language of the page, or its id in words while the list does not hold it */
  function titleOf(id: string): string {
    return catalogTitle(declaredCatalog(id, $declaredCatalogs) ?? id, $currentLocale);
  }
  let notFound = $derived(unknownCatalog || missingEntry || missingSchema);
  let administer = $derived(canAdminister($session));
  /** The entries of the catalog of the address: those read for another catalog are no entries here. */
  let ofCatalog = $derived(entries?.catalog === catalog ? entries.list : null);
  let schema = $derived(loadedSchema?.catalog === catalog ? loadedSchema.schema : null);
  let wantsEntry = $derived(route === 'catalogs.entry' || route === 'catalogs.new');

  /** Whether this visit is the first of the page session: it opens the first declared catalog once the list is read. */
  let firstVisit = false;

  /** Whether the view is gone: a read or a retry that ends later says, moves and opens nothing. */
  let destroyed = false;
  onDestroy(() => {
    destroyed = true;
  });

  /**
   * Reads the declared catalogs (once per session; again after a failure). On the first visit to `/catalogs` the first
   * declared catalog is opened once the list is there.
   */
  async function readCatalogs() {
    const result = await loadDeclaredCatalogs();
    if (destroyed) return;
    if (result.state === 'failed') {
      reads.fail('catalogs', result.error);
      return;
    }
    reads.succeed('catalogs');
    if (firstVisit && route === 'catalogs' && result.state === 'read') {
      firstVisit = false;
      const first = result.catalogs[0];
      if (first) {
        openingByPage(`/catalogs/${first.id}`);
        onnavigate(`/catalogs/${first.id}`, { replace: true });
      }
    }
  }

  onMount(() => {
    // The first visit opens the first catalog; a later visit to the address shows the catalogs.
    firstVisit = route === 'catalogs' && !visited;
    visited = true;
    void readCatalogs();
    // An entry of the catalog that someone saved, created or retired: the list and the open entry are read again.
    const stop = apiClient.subscribeEvents((event, data) => {
      if (event !== CATALOG_CHANGED_EVENT) return;
      const named = data as Partial<CatalogChangedEvent> | null;
      if (!named || named.catalog !== catalog) return;
      void readEntries(named.catalog);
      if (route === 'catalogs.entry' && named.id === params.id) void reloadEntry();
    });
    return () => {
      stop();
      breadcrumb.set([]);
    };
  });

  /** The number of the latest read of the list; the answer of an older read is dropped. */
  let latestEntries = 0;

  async function readEntries(current: string) {
    const read = ++latestEntries;
    try {
      const answer = await apiClient.getCatalog(current);
      if (read !== latestEntries) return;
      entries = { catalog: current, list: answer.entries };
      reads.succeed('entries');
    } catch (error) {
      if (read === latestEntries)
        reads.fail('entries', error, () => ({ catalog: titleOf(current) }));
    }
  }

  // The list of the catalog of the address; another catalog drops the list of the last at once.
  $effect(() => {
    const current = catalog;
    if (!current) {
      // No catalog is open: a read still under way is dropped, and the failure of the last list does not show over the
      // list of the catalogs, which makes no request that could clear it.
      untrack(() => {
        latestEntries += 1;
        reads.succeed('entries');
      });
      return;
    }
    untrack(() => {
      // The failure of a read belongs to the catalog asked: it does not stay over the next one, whose own is said anew.
      reads.succeed('entries');
      void readEntries(current);
    });
  });

  /** The number of the latest read of the schema; the answer of an older read, or of an address left, is dropped. */
  let latestSchema = 0;

  async function readSchema(current: string) {
    const read = ++latestSchema;
    try {
      const answer = await apiClient.getCatalogSchema(current);
      if (read !== latestSchema) return;
      loadedSchema = answer;
      reads.succeed('schema');
    } catch (error) {
      if (read !== latestSchema) return;
      if (isApiError(error) && error.outcome === 'NOT_FOUND') missingSchema = true;
      else reads.fail('schema', error, () => ({ catalog: titleOf(current) }));
    }
  }

  // The schema of the catalog, for the form of an entry or of a new one; read again when the person asks after a failure.
  $effect(() => {
    const current = catalog;
    const needed = wantsEntry;
    untrack(() => {
      missingSchema = false;
      // The failure of the schema belongs to the address that needed it: neither the list nor another catalog shows it.
      reads.succeed('schema');
    });
    if (!current || !needed) return;
    if (untrack(() => loadedSchema)?.catalog === current) return;
    untrack(() => void readSchema(current));
    return () => {
      latestSchema += 1;
    };
  });

  /** The number of the latest read of the entry; the answer of an older read is dropped. */
  let latestRead = 0;

  async function readEntry(current: string, id: string) {
    const read = ++latestRead;
    try {
      const loaded = await apiClient.getCatalogEntry(current, id);
      if (read !== latestRead) return;
      entry = loaded;
      // An entry that was missing and is created by someone else is there now.
      missingEntry = false;
      reads.succeed('entry');
    } catch (error) {
      if (read !== latestRead) return;
      if (isApiError(error) && error.outcome === 'NOT_FOUND') missingEntry = true;
      else reads.fail('entry', error, () => ({ entry: id }));
    }
  }

  // The entry of the address; another one drops the last at once, so its data never shows under the new address.
  $effect(() => {
    const id = params.id;
    const current = catalog;
    untrack(() => {
      latestRead += 1;
      entry = null;
      missingEntry = false;
      // The failure of a read belongs to the entry asked: it does not stay over the list or the new entry.
      reads.succeed('entry');
    });
    if (route !== 'catalogs.entry' || !id || !current) return;
    untrack(() => void readEntry(current, id));
  });

  function reloadEntry(): Promise<void> {
    if (route === 'catalogs.entry' && catalog && params.id) return readEntry(catalog, params.id);
    return Promise.resolve();
  }

  /** A save, a creation or a retirement on the sheet: the list and the entry follow at once. */
  function changed() {
    if (catalog) void readEntries(catalog);
    void reloadEntry();
  }

  const loading = $derived($t('common.loading'));

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [
      {
        key: 'catalogs',
        kind: 'catalog',
        kindLabel: $t('lens.catalogs'),
        title: $t('lens.catalogs'),
        href: '/catalogs',
      },
    ];
    if (addressed) {
      chain.push({
        key: `catalog:${addressed}`,
        kind: 'catalog',
        kindLabel: $t('lens.catalogs'),
        // Before the list is read, and when it cannot be read, the id in words stands for the name: the link up of a
        // narrow page and the crumb name the level, they do not say "Loading…".
        title: catalogTitle(current ?? addressed, $currentLocale),
        href: `/catalogs/${addressed}`,
      });
    }
    if (addressed && route === 'catalogs.new') {
      chain.push({
        key: 'new',
        kind: 'entry',
        kindLabel: $t('catalogs.entry.kind'),
        title: $t('catalogs.new'),
        href: `/catalogs/${addressed}/new`,
      });
    }
    if (addressed && route === 'catalogs.entry' && params.id) {
      chain.push({
        key: `entry:${params.id}`,
        kind: 'entry',
        kindLabel: $t('catalogs.entry.kind'),
        // Not read yet: no name to show. A read that failed leaves the id, so the crumb does not stay at "Loading…".
        title: entry
          ? entryName(entry.name, $currentLocale, entry.id)
          : entryUnreadable
            ? params.id
            : loading,
        // The page announces the entry by its name, or by its id after a read that failed, never as "Loading…".
        pending: !entry && !entryUnreadable,
        href: `/catalogs/${addressed}/${params.id}`,
      });
    }
    return chain;
  });

  $effect(() => {
    // An address that leads nowhere has no chain: the crumb must not stay at "Loading…".
    breadcrumb.set(
      notFound ? [] : levels.slice(1).map((level) => ({ label: level.title, href: level.href })),
    );
  });
</script>

{#if notFound}
  <NotFoundView />
{:else}
  <FailedReads {reads} focusTo={() => page?.objectPlace()} />
  <TriagePage
    bind:this={page}
    {levels}
    objectMin={wantsEntry ? 780 : undefined}
    stripLabel={$t('triage.strip')}
    returnLabel={$t('triage.return')}
    upLabel={(parent) => $t('triage.up', { title: parent.title })}
    announce={(object) => $t('triage.announce', { kind: object.kindLabel, title: object.title })}
    testId="catalogs-view"
  >
    {#snippet column(level, { object })}
      {#if level.key === 'catalogs'}
        <CatalogListColumn catalogs={declared} selected={catalog} />
      {:else if level.key === 'new'}
        {#if catalog && current && schema}
          <!-- Another catalog is another form, never the typed one. -->
          {#key catalog}
            <EntrySheet
              {catalog}
              declared={current}
              {schema}
              entry={null}
              canAdminister={administer}
              onchanged={changed}
              {onnavigate}
            />
          {/key}
        {:else if !sheetUnreadable}
          <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
        {/if}
      {:else if level.key.startsWith('entry:')}
        {#if catalog && current && schema && entry}
          {#key `${catalog}/${entry.id}`}
            <EntrySheet
              {catalog}
              declared={current}
              {schema}
              {entry}
              canAdminister={administer}
              onchanged={changed}
              {onnavigate}
            />
          {/key}
        {:else if !sheetUnreadable}
          <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
        {/if}
      {:else if catalog && current}
        <EntryListColumn
          declared={current}
          entries={ofCatalog}
          selected={params.id ?? null}
          canAdminister={administer}
          {object}
        />
      {:else if $declaredCatalogs.state === 'unread'}
        <!-- The catalog of the address before the declared list says whether it is one. -->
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
