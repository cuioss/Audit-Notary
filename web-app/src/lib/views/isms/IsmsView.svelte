<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import FailedReads from '../../components/FailedReads.svelte';
  import Notice from '../../components/Notice.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import type { CategorySchema, DocumentRead, Revision } from '../../api/types';
  import { actionsOn, kindName } from '../../documents/categories';
  import { IsmsLists, type ListLoad } from '../../isms/lists.svelte';
  import {
    DOCUMENTS_REPOSITORY,
    ISMS_ADDRESS,
    ISMS_CATEGORY,
    ISMS_DOCUMENTS,
    REGISTER_REPOSITORY,
    compareAddress,
    documentAddress,
    documentsAddress,
    isDocumentKind,
    newDocumentAddress,
    releaseAddress,
  } from '../../isms/model';
  import { reviewFacts } from '../../isms/review';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import { now } from '../../stores/clock';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import DocumentSheet from '../documents/DocumentSheet.svelte';
  import NewDocumentSheet from '../documents/NewDocumentSheet.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import CompareBlock from './CompareBlock.svelte';
  import DocumentsColumn from './DocumentsColumn.svelte';
  import TypesColumn from './TypesColumn.svelte';

  /**
   * The documents of the lens ISMS (UC-ISMS-1): the chain types › documents › document as columns (`TriagePage`). The first
   * column lists the four document types of `isms-core` and the way into the risk register; the second the documents of a
   * type (`/isms/<type>`) or of every type; the object is the document as a sheet over the form of its type, a new one, or an
   * earlier state (`?at=`). The review and release is a page of its own (`IsmsDocumentReleaseView`), the comparison of two
   * releases too (`DocumentCompareView`). The pages of the risk register are those of `RisksView`.
   *
   * The sheet, the form, the workflow's steps and the release are those of the generic documents lens, drawn on the
   * addresses of this one. Data is read per address and again when the event stream names a document of `isms-core` or an
   * entry of the register, so a list and an open sheet follow what others do within the 5 seconds of AUN-WEB-5.
   */
  interface Props {
    /** The route id: `isms`, `isms.documents`, `isms.documents.new` or `isms.document`. */
    route: string;
    /** The values of the address: `ismsdocument`. */
    params: Record<string, string>;
    /** The query the module hands on: `kind`, the document type the address names, and `at` of an earlier state. */
    query?: Record<string, string>;
    /**
     * Opens an address inside the app; `replace` takes the place of the current one in the history, `keepFocus` leaves
     * the focus where the view put it.
     */
    onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
  }

  let { route, params, query = {}, onnavigate }: Props = $props();

  // The parts of the address as values, so that everything that decides a read depends on these and never on the objects.
  let documentId = $derived(route === 'isms.document' ? params.ismsdocument : undefined);
  let at = $derived(query.at);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = ListLoad | 'schema' | 'document';
  const reads: ReadFailures<Load> = new ReadFailures<Load>({
    documents: { text: 'read.failed.isms.documents', again: () => lists.readDocuments() },
    filtered: { text: 'read.failed.isms.filtered', again: () => lists.repeatFilteredDocuments() },
    register: { text: 'read.failed.isms.register', again: () => lists.readRegister() },
    document: { text: 'read.failed.document', again: () => readDocument() },
    schema: { text: 'read.failed.isms.schema', again: () => readSchema() },
  });
  provideReads(reads);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();

  // The documents and the register of the first column.
  const lists: IsmsLists = new IsmsLists(reads);
  let documents = $derived(lists.documents);
  let forbidden = $derived(lists.documentsForbidden);
  let schemas = $state<CategorySchema | null>(null);
  let doc = $state<DocumentRead | null>(null);
  /** The sheet key the held document was read for (`id@at`); a sheet is drawn only under the address it belongs to. */
  let docKey = $state<string | null>(null);
  let revisions = $state<{ list: Revision[]; truncated: boolean } | null>(null);
  let revisionsFailed = $state(false);
  /** The address names a document or an earlier state that does not exist; it goes with the address. */
  let missing = $state(false);
  let documentForbidden = $state(false);

  /** The document of the address has no title to wait for: its read failed or was refused. */
  let documentUnreadable = $derived(documentForbidden || reads.has('document'));

  /** The refusal in the place of the object: it takes the focus of the retry it answers. */
  let refusalEl: HTMLElement | undefined = $state();
  /** The refusal of the documents in their column: it takes the focus of the retry it answers. */
  let listRefusalEl: HTMLElement | undefined = $state();

  let rights = $derived(actionsOn($session, DOCUMENTS_REPOSITORY));
  let canCreate = $derived(rights.includes('edit'));
  let canReadRegister = $derived(actionsOn($session, REGISTER_REPOSITORY).includes('read'));

  /** The document type the lists, the form and the open document are about: the one the address names. */
  let kind = $derived(query.kind ?? null);
  let formKind = $derived(query.kind ?? null);
  let newSchema = $derived(
    formKind ? (schemas?.kinds.find((entry) => entry.id === formKind)?.schema ?? null) : null,
  );
  /** `new` of a document type the lens does not have, or one whose schema the server does not serve. */
  let badNew = $derived(
    route === 'isms.documents.new' &&
      ((formKind !== null && !isDocumentKind(formKind)) ||
        (formKind !== null && schemas !== null && newSchema === null)),
  );
  let schema = $derived(
    doc ? (schemas?.kinds.find((entry) => entry.id === doc!.kind)?.schema ?? null) : null,
  );
  /** A document whose address names no type: the module hands every document its type, so this is no address. */
  let untyped = $derived(route === 'isms.document' && kind === null);
  let notFound = $derived(missing || badNew || untyped);

  let latestRead = 0;

  async function readDocument() {
    const id = documentId;
    const state = at;
    if (!id || untyped) return;
    const read = ++latestRead;
    try {
      const loaded = await apiClient.getDocument(DOCUMENTS_REPOSITORY, id, state);
      if (read !== latestRead) return;
      // A document of another type than the one its address names is no address of this lens.
      if (loaded.kind !== kind) {
        missing = true;
        return;
      }
      doc = loaded;
      docKey = `${id}@${state ?? ''}`;
      documentForbidden = false;
      reads.succeed('document');
      void readRevisions(loaded);
    } catch (error) {
      if (read !== latestRead) return;
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION')) {
        missing = true;
      } else if (isApiError(error) && error.outcome === 'FORBIDDEN') {
        documentForbidden = true;
        reads.refuse('document');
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

  onMount(() => {
    // A document of `isms-core` or an entry of the register that is created, saved or moved along its workflow changes the
    // lists; the open document follows by its own sheet, which reads it again when the stream names it.
    const stop = lists.watch();
    return () => {
      stop();
      breadcrumb.set([]);
    };
  });

  /** The number of the latest read of the schema; the answer of an older read, or of an address left, is dropped. */
  let latestSchema = 0;

  async function readSchema() {
    const read = ++latestSchema;
    try {
      const answer = await apiClient.getCategorySchema(ISMS_CATEGORY);
      if (read !== latestSchema) return;
      schemas = answer;
      reads.succeed('schema');
    } catch (error) {
      if (read === latestSchema) reads.fail('schema', error);
    }
  }

  // The schema of the category, for the form of a document or of a new one.
  $effect(() => {
    if (route !== 'isms.document' && route !== 'isms.documents.new') {
      untrack(() => reads.succeed('schema'));
      return;
    }
    if (untrack(() => schemas) !== null) return;
    untrack(() => void readSchema());
    return () => {
      latestSchema += 1;
    };
  });

  // The document of the address (and its earlier state); another one drops the last at once, so its data never shows under
  // the new address.
  $effect(() => {
    const id = documentId;
    void at;
    // The type is part of the address of a document: another one is another address, read anew.
    void kind;
    untrack(() => {
      latestRead += 1;
      latestRevisions += 1;
      doc = null;
      docKey = null;
      revisions = null;
      revisionsFailed = false;
      missing = false;
      if (id) {
        documentForbidden = false;
        // The failure of a read belongs to the document asked: it does not stay over the next one, whose own is said anew.
        reads.succeed('document');
        void readDocument();
      } else {
        reads.succeed('document');
      }
    });
  });

  const loading = $derived($t('common.loading'));

  /** The document type of the second column: the form's when a document is created, else the address's or the open document's. */
  let listKind = $derived(route === 'isms.documents.new' ? formKind : kind);

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [
      {
        key: 'isms',
        kind: 'isms',
        kindLabel: $elementName('isms'),
        title: $t('isms.start.title'),
        href: ISMS_ADDRESS,
      },
    ];
    if (route !== 'isms') {
      chain.push({
        // The key does not hold the type: a deep link learns it only when a read answers, and the column must not remount.
        key: 'documents',
        kind: 'category',
        kindLabel: $t('isms.kind.type'),
        title: listKind ? kindName($messagesStore, ISMS_CATEGORY, listKind) : $t('isms.types.all'),
        href: documentsAddress(listKind),
      });
    }
    if (route === 'isms.documents.new') {
      chain.push({
        key: 'new',
        kind: 'document',
        kindLabel: $t('kind.document'),
        title: $t('documents.new'),
        href: newDocumentAddress(formKind),
      });
    } else if (documentId && kind) {
      chain.push({
        key: `document:${documentId}`,
        kind: 'document',
        kindLabel: $t('kind.document'),
        // A document whose read failed or was refused is named by its id: no title follows, and the page says that it was
        // chosen, never "Loading…".
        title: doc?.title ?? (documentUnreadable ? documentId : loading),
        pending: !doc && !documentUnreadable,
        href: documentAddress(kind, documentId),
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

  let objectMin = $derived(
    route === 'isms.document' || route === 'isms.documents.new' ? 780 : undefined,
  );
  /** The key of a sheet: another document or another earlier state is another sheet, never an edited one. */
  let sheetKey = $derived(`${documentId}@${at ?? ''}`);

  // The review date of the document as the sheet reads it: a fact under the title, in words, without a colour of its own.
  let reviewFact = $derived(reviewFacts(doc, $t, $currentLocale, $now));
</script>

{#if notFound}
  <NotFoundView />
{:else}
  <FailedReads
    {reads}
    focusTo={() => page?.objectPlace()}
    refusals={{ documents: () => listRefusalEl, document: () => refusalEl }}
  />
  <!-- `spoken`: the refusal of an object the person chose is said, since no title of the object will follow. -->
  {#snippet blocked(spoken: boolean)}
    <div class="isms__forbidden" data-testid="isms-forbidden">
      <Notice
        tone="info"
        title={$t('isms.forbidden.title')}
        body={$t('isms.forbidden.body')}
        live={spoken}
      />
    </div>
  {/snippet}
  <TriagePage
    bind:this={page}
    {levels}
    {objectMin}
    stripLabel={$t('triage.strip')}
    returnLabel={$t('triage.return')}
    upLabel={(parent) => $t('triage.up', { title: parent.title })}
    announce={(object) => $t('triage.announce', { kind: object.kindLabel, title: object.title })}
    testId="isms-view"
  >
    {#snippet column(level, { object })}
      {#if level.key === 'isms'}
        <TypesColumn
          documents={documents?.list ?? null}
          truncated={documents?.truncated ?? false}
          {forbidden}
          register={canReadRegister}
          risks={lists.register?.risks ?? null}
          risksTruncated={lists.register?.truncated ?? false}
          selected={kind}
          all={route === 'isms.documents' && !query.kind}
        />
      {:else if level.key === 'documents'}
        {#if forbidden}
          <div tabindex="-1" bind:this={listRefusalEl}>
            {@render blocked(false)}
          </div>
        {:else}
          <DocumentsColumn
            kind={listKind}
            documents={lists.documentsListed?.list ?? null}
            truncated={lists.documentsListed?.truncated ?? false}
            selected={documentId ?? null}
            {canCreate}
            {object}
            bind:tagFilter={lists.documentsTagFilter}
            tagErrors={lists.documentsTagErrors}
            reading={lists.filteringDocuments}
          />
        {/if}
      {:else if level.key === 'new'}
        <!-- Another document type is another form, never the typed one. -->
        {#key formKind ?? ''}
          <NewDocumentSheet
            category={ISMS_DOCUMENTS}
            kind={formKind}
            schema={newSchema}
            repository={DOCUMENTS_REPOSITORY}
            {canCreate}
            {onnavigate}
            newAddress={newDocumentAddress}
            backAddress={documentsAddress()}
          />
        {/key}
      {:else if documentForbidden}
        <div tabindex="-1" bind:this={refusalEl}>
          {@render blocked(true)}
        </div>
      {:else if doc && schema && docKey === sheetKey}
        <!-- The document read for another address is never drawn under this one: its sheet would take the choices meant
             for the sheet of the answer (the revision a picker was asked for). -->
        {#key sheetKey}
          <DocumentSheet
            document={doc}
            category={ISMS_DOCUMENTS}
            {schema}
            revisions={revisions?.list ?? null}
            revisionsTruncated={revisions?.truncated ?? false}
            {revisionsFailed}
            onrefresh={() => void readDocument()}
            {onnavigate}
            keepFocus
            addressFor={(ref) => documentAddress(doc!.kind, doc!.id, ref)}
            releaseAddress={releaseAddress(doc.kind, doc.id)}
            moreFacts={reviewFact}
            aside={compareBlock}
          />
        {/key}
      {:else if !(reads.has('document') || reads.has('schema'))}
        <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
      {/if}
    {/snippet}
  </TriagePage>
{/if}

{#snippet compareBlock()}
  <CompareBlock
    revisions={revisions?.list ?? null}
    address={(from, to) => compareAddress(doc!.kind, doc!.id, from, to)}
  />
{/snippet}

<style>
  .isms__forbidden {
    padding: var(--space-4) var(--space-6) 0;
  }

  .muted {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }
</style>
