<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import FailedReads from '../../components/FailedReads.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError, type ApiError } from '../../api/errors';
  import type {
    CategorySchema,
    DocumentRead,
    JsonObject,
    Revision,
    RiskDraft,
    RiskLink,
  } from '../../api/types';
  import { actionsOn } from '../../documents/categories';
  import { applyFields } from '../../documents/fields';
  import { IsmsLists, type ListLoad } from '../../isms/lists.svelte';
  import {
    ISMS_ADDRESS,
    ISMS_CATEGORY,
    REGISTER_ADDRESS,
    REGISTER_REPOSITORY,
  } from '../../isms/model';
  import { clearUnrecorded, markUnrecorded, unrecorded } from '../../isms/pending';
  import { reviewFacts } from '../../isms/review';
  import {
    ISMS_RISKS,
    RISK_KIND,
    idOf,
    newRiskAddress,
    originRefusalKey,
    riskAddress,
    riskCompareAddress,
    riskOfRefusal,
    riskReleaseAddress,
    tryNewRiskAddress,
  } from '../../isms/risks';
  import { currentLocale, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { linkTarget } from '../../reports/reports';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import { now } from '../../stores/clock';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import DocumentSheet from '../documents/DocumentSheet.svelte';
  import NewDocumentSheet from '../documents/NewDocumentSheet.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import CompareBlock from './CompareBlock.svelte';
  import RiskListColumn from './RiskListColumn.svelte';
  import TypesColumn from './TypesColumn.svelte';

  /**
   * The risk register of the lens ISMS (UC-ISMS-2): the chain start › register › risk as columns (`TriagePage`). The first
   * column is that of the documents, with the register selected; the second lists every risk in every state; the object is the
   * sheet of a risk over the form of its type, the form of a new one, or an earlier release (`?at=`). The review and release
   * is a page of its own (`IsmsRiskReleaseView`), the comparison of two releases too (`RiskCompareView`).
   *
   * A risk has no number until its first save: `/isms/risks/new` stores nothing and shows none, and the `201` names the
   * address of the entry, which takes the form's place. With `origin` the form starts from what the server prepared from a
   * SAMM gap or a threat (UC-SAMM-6, UC-TM-3); an origin that is no gap, no transferable threat or already a risk is told in
   * place of the form, with the way to the risk that has it.
   *
   * The sheet, the form, the workflow's steps and the release are those of the generic documents lens, drawn on the
   * addresses of this one.
   */
  interface Props {
    /** The route id: `isms.risks`, `isms.risks.new` or `isms.risk`. */
    route: string;
    /** The values of the address: `entry`. */
    params: Record<string, string>;
    /** The admitted query of the address: `origin` of a new risk, `at` of an earlier release. */
    query?: Record<string, string>;
    /**
     * Opens an address inside the app; `replace` takes the place of the current one in the history, `keepFocus` leaves
     * the focus where the view put it.
     */
    onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
  }

  let { route, params, query = {}, onnavigate }: Props = $props();

  // The parts of the address as values, so that everything that decides a read depends on these and never on the objects.
  let entry = $derived(route === 'isms.risk' ? params.entry : undefined);
  let riskId = $derived(entry ? idOf(entry) : undefined);
  let at = $derived(query.at);
  let origin = $derived(route === 'isms.risks.new' ? query.origin : undefined);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = ListLoad | 'schema' | 'document' | 'draft';
  const reads: ReadFailures<Load> = new ReadFailures<Load>({
    documents: { text: 'read.failed.isms.documents', again: () => lists.readDocuments() },
    filtered: { text: 'read.failed.isms.filtered', again: () => lists.repeatFilteredDocuments() },
    register: { text: 'read.failed.isms.register', again: () => lists.readRegister() },
    document: { text: 'read.failed.isms.risk', again: () => readDocument() },
    schema: { text: 'read.failed.isms.risk-schema', again: () => readSchema() },
    draft: { text: 'read.failed.isms.draft', again: () => readDraft() },
  });
  provideReads(reads);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();

  // The documents and the register of the first column and of the second.
  const lists: IsmsLists = new IsmsLists(reads);
  let risks = $derived(lists.register?.risks ?? null);

  let schemas = $state<CategorySchema | null>(null);
  let doc = $state<DocumentRead | null>(null);
  /** The sheet key the held risk was read for (`entry@at`); a sheet is drawn only under the address it belongs to. */
  let docKey = $state<string | null>(null);
  let revisions = $state<{ list: Revision[]; truncated: boolean } | null>(null);
  let revisionsFailed = $state(false);
  /** The address names a risk or an earlier release that does not exist, or an origin that does not; it goes with the address. */
  let missing = $state(false);
  let documentForbidden = $state(false);
  let draft = $state<RiskDraft | null>(null);
  /** The origin of the address leads nowhere; it goes with the address, apart from the risk's own `missing`. */
  let draftMissing = $state(false);
  /** What the server said of an origin that cannot be made into a risk, and the risk that has it, if one does. */
  let refusal = $state<{ key: string; risk: RiskLink | null } | null>(null);
  /** The server refused the draft for want of the right to record a risk. */
  let draftForbidden = $state(false);

  /** The risk of the address has no title to wait for: its read failed or was refused. */
  let documentUnreadable = $derived(documentForbidden || reads.has('document'));

  /** The refusal in the place of the object: it takes the focus of the retry it answers. */
  let refusalEl: HTMLElement | undefined = $state();
  /** The column of the register: its refusal takes the focus of the retry it answers. */
  let registerColumn: { refusal(): HTMLElement | undefined } | undefined = $state();

  let rights = $derived(actionsOn($session, REGISTER_REPOSITORY));
  let canCreate = $derived(rights.includes('edit'));
  let canReadRegister = $derived(rights.includes('read'));

  let newSchema = $derived(schemas?.kinds.find((kind) => kind.id === RISK_KIND)?.schema ?? null);
  let schema = $derived(
    doc ? (schemas?.kinds.find((kind) => kind.id === doc!.kind)?.schema ?? null) : null,
  );
  /** The form of a new risk starts from the draft, or from nothing for a risk of no origin. */
  let initial = $derived<JsonObject | undefined>(draft ? applyFields({}, draft.fields) : undefined);

  let latestRead = 0;

  async function readDocument() {
    const id = riskId;
    const segment = entry;
    const state = at;
    if (!id) return;
    const read = ++latestRead;
    try {
      const loaded = await apiClient.getDocument(REGISTER_REPOSITORY, id, state);
      if (read !== latestRead) return;
      doc = loaded;
      docKey = `${segment}@${state ?? ''}`;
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
        reads.fail('document', error, () => ({ risk: id }));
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
    // An entry of the register or a document that is created, saved or moved along its workflow changes the lists; the open
    // risk follows by its own sheet, which reads it again when the stream names it.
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

  // The schema of the category, for the form of a risk or of a new one.
  $effect(() => {
    if (route !== 'isms.risk' && route !== 'isms.risks.new') {
      untrack(() => reads.succeed('schema'));
      return;
    }
    if (untrack(() => schemas) !== null) return;
    untrack(() => void readSchema());
    return () => {
      latestSchema += 1;
    };
  });

  // The risk of the address (and its earlier release); another one drops the last at once, so its data never shows under the
  // new address.
  $effect(() => {
    const id = riskId;
    void at;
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

  /** The number of the latest read of the draft; the answer of an older read, or of an address left, is dropped. */
  let latestDraft = 0;

  async function readDraft() {
    const reference = origin;
    if (!reference || !canCreate) return;
    const read = ++latestDraft;
    try {
      const answer = await apiClient.getRiskDraft(reference);
      if (read !== latestDraft) return;
      draft = answer;
      reads.succeed('draft');
    } catch (error) {
      if (read !== latestDraft) return;
      if (isApiError(error) && answeredWithoutDraft(error)) reads.succeed('draft');
      else reads.fail('draft', error, () => ({ origin: reference }));
    }
  }

  /** @returns whether the refusal is the answer to the origin of the address, which the page then says in place of the form */
  function answeredWithoutDraft(error: ApiError): boolean {
    const key = originRefusalKey(error);
    if (key) refusal = { key, risk: riskOfRefusal(error) };
    else if (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION') draftMissing = true;
    else if (error.outcome === 'FORBIDDEN') draftForbidden = true;
    else return false;
    return true;
  }

  // The draft of a new risk from its origin: read before the form is drawn, because the form starts from it.
  $effect(() => {
    void origin;
    void canCreate;
    untrack(() => {
      latestDraft += 1;
      draft = null;
      refusal = null;
      draftMissing = false;
      draftForbidden = false;
      reads.succeed('draft');
      void readDraft();
    });
  });

  let notFound = $derived(missing || draftMissing);
  const loading = $derived($t('common.loading'));

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [
      {
        key: 'isms',
        kind: 'isms',
        kindLabel: $elementName('isms'),
        title: $t('isms.start.title'),
        href: ISMS_ADDRESS,
      },
      {
        key: 'register',
        kind: 'category',
        kindLabel: $t('isms.register.kind'),
        title: $t('isms.register.title'),
        href: REGISTER_ADDRESS,
      },
    ];
    if (route === 'isms.risks.new') {
      chain.push({
        key: 'new',
        kind: 'document',
        kindLabel: $t('isms.risk.kind'),
        title: $t('isms.register.new'),
        href: (origin ? tryNewRiskAddress(origin) : null) ?? newRiskAddress(),
      });
    } else if (riskId) {
      chain.push({
        key: `risk:${riskId}`,
        kind: 'document',
        kindLabel: $t('isms.risk.kind'),
        // A risk whose read failed or was refused is named by its id: no title follows, and the page says that it was
        // chosen, never "Loading…".
        title: doc?.title ?? (documentUnreadable ? riskId : loading),
        pending: !doc && !documentUnreadable,
        href: riskAddress(riskId),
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

  let objectMin = $derived(route === 'isms.risks' ? undefined : 780);
  /** The key of a sheet: another risk or another earlier release is another sheet, never an edited one. */
  let sheetKey = $derived(`${entry}@${at ?? ''}`);

  let reviewFact = $derived(reviewFacts(doc, $t, $currentLocale, $now));
  // A released risk has its link written: the margin has nothing more to say of it.
  $effect(() => {
    if (doc && doc.state === 'released' && doc.at === undefined) clearUnrecorded(doc.id);
  });
  /** Whether the transfer of this risk into its threat model is known not to be written. */
  let transferPending = $derived(!!doc && $unrecorded.has(doc.id) && doc.state !== 'released');

  /** @returns the address of the origin of the draft, when the app has it */
  function originLink(): string | null {
    return draft ? linkTarget(draft.origin.address) : null;
  }

  let note = $derived(origin ? $t('isms.new.note.origin') : $t('isms.new.note'));
</script>

{#if notFound}
  <NotFoundView />
{:else}
  <FailedReads
    {reads}
    focusTo={() => page?.objectPlace()}
    refusals={{ register: () => registerColumn?.refusal(), document: () => refusalEl }}
  />
  <!-- `spoken`: the refusal of an object the person chose is said, since no title of the object will follow. -->
  {#snippet blocked(spoken: boolean)}
    <div class="risks__forbidden" data-testid="risks-forbidden">
      <Notice
        tone="info"
        title={$t('isms.register.forbidden.title')}
        body={$t('isms.register.forbidden.body')}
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
    testId="risks-view"
  >
    {#snippet column(level, { object })}
      {#if level.key === 'isms'}
        <TypesColumn
          documents={lists.documents?.list ?? null}
          truncated={lists.documents?.truncated ?? false}
          forbidden={lists.documentsForbidden}
          register={canReadRegister}
          {risks}
          risksTruncated={lists.register?.truncated ?? false}
          registerOpen
          selected={null}
        />
      {:else if level.key === 'register'}
        <RiskListColumn
          bind:this={registerColumn}
          {risks}
          truncated={lists.register?.truncated ?? false}
          forbidden={lists.registerForbidden}
          selected={entry ?? null}
          {canCreate}
          {object}
        />
      {:else if level.key === 'new'}
        {#if refusal}
          <Sheet testId="risk-origin-refused">
            <EmptyState
              icon={refusal.risk ? 'state.done' : 'state.na'}
              title={$t(refusal.key)}
              body={$t(`${refusal.key}.body`, { id: refusal.risk?.id ?? '' })}
            >
              {#snippet actions()}
                {#if refusal?.risk}
                  {@const target = linkTarget(refusal.risk.address)}
                  {#if target}
                    <Link href={target} look="primary" data-testid="origin-open-risk">
                      {$t('isms.new.origin.open-risk', { id: refusal.risk.id })}
                    </Link>
                  {/if}
                {/if}
                <Link href={REGISTER_ADDRESS} data-testid="origin-back">
                  {$t('isms.new.back')}
                </Link>
              {/snippet}
            </EmptyState>
          </Sheet>
        {:else if reads.has('draft')}
          <!-- The form starts from the draft: while that cannot be read, the notice above the page says so. -->
        {:else if origin && draft === null && canCreate && !draftForbidden}
          <Sheet testId="risk-draft-loading"><p class="muted">{$t('common.loading')}</p></Sheet>
        {:else}
          <!-- Another origin is another form, never the typed one. -->
          {#key origin ?? ''}
            <NewDocumentSheet
              category={ISMS_RISKS}
              kind={RISK_KIND}
              schema={newSchema}
              repository={REGISTER_REPOSITORY}
              canCreate={canCreate && !draftForbidden}
              {onnavigate}
              backAddress={REGISTER_ADDRESS}
              noRight={$t('isms.register.new.no-right')}
              {initial}
              origin={draft?.origin.ref}
              title={$t('isms.register.new')}
              {note}
              aside={originBlock}
              oncreated={(answer) => {
                if (answer.origin && !answer.origin.recorded) markUnrecorded(answer.id);
              }}
            />
          {/key}
        {/if}
      {:else if documentForbidden}
        <div tabindex="-1" bind:this={refusalEl}>
          {@render blocked(true)}
        </div>
      {:else if doc && schema && docKey === sheetKey}
        <!-- The risk read for another address is never drawn under this one: its sheet would take the choices meant for the
             sheet of the answer (the revision a picker was asked for). -->
        {#key sheetKey}
          <DocumentSheet
            document={doc}
            category={ISMS_RISKS}
            {schema}
            revisions={revisions?.list ?? null}
            revisionsTruncated={revisions?.truncated ?? false}
            {revisionsFailed}
            onrefresh={() => void readDocument()}
            {onnavigate}
            keepFocus
            addressFor={(ref) => riskAddress(doc!.id, ref)}
            releaseAddress={riskReleaseAddress(doc.id)}
            moreFacts={[{ term: $t('isms.risk.number'), value: doc.id }, ...reviewFact]}
            aside={riskAside}
          />
        {/key}
      {:else if !(reads.has('document') || reads.has('schema'))}
        <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
      {/if}
    {/snippet}
  </TriagePage>
{/if}

{#snippet originBlock()}
  {#if draft}
    {@const target = originLink()}
    <section class="block" data-testid="new-risk-origin">
      <h2 class="block__title">{$t('isms.new.origin.title')}</h2>
      <p class="block__text">
        {$t(`isms.new.origin.${draft.origin.kind}`, { title: draft.origin.title })}
      </p>
      {#if target}
        <Link href={target} look="secondary" data-testid="new-risk-origin-open">
          {$t(`isms.new.origin.open.${draft.origin.kind}`)}
        </Link>
      {/if}
    </section>
  {/if}
{/snippet}

{#snippet riskAside()}
  <CompareBlock
    revisions={revisions?.list ?? null}
    address={(from, to) => riskCompareAddress(doc!.id, from, to)}
  />
  {#if transferPending}
    <section class="block" data-testid="transfer-pending">
      <h2 class="block__title">{$t('isms.risk.transfer.title')}</h2>
      <p class="block__text">{$t('isms.risk.transfer.pending')}</p>
    </section>
  {/if}
{/snippet}

<style>
  .risks__forbidden {
    padding: var(--space-4) var(--space-6) 0;
  }

  .muted {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }

  .block {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }

  .block__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .block__text {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-secondary);
  }
</style>
