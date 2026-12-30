<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { get } from 'svelte/store';
  import FailedReads from '../../components/FailedReads.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import type {
    DocumentSavedEvent,
    SammAssessment,
    SammModel,
    SammModelList,
    SammScope,
    SammScopeList,
  } from '../../api/types';
  import { currentLocale, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { bindingLang } from '../../samm/language';
  import { canEditSamm } from '../../samm/rights';
  import { findPractice } from '../../samm/scores';
  import { session } from '../../stores/app';
  import { loadModel, modelGeneration } from '../../samm/store';
  import { announceOwned } from '../../shell/announcer.svelte';
  import { breadcrumb } from '../../stores/breadcrumb';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import AssessmentListColumn from './AssessmentListColumn.svelte';
  import AssessmentSheet from './AssessmentSheet.svelte';
  import NewAssessmentSheet from './NewAssessmentSheet.svelte';
  import NewScopeSheet from './NewScopeSheet.svelte';
  import PracticeListColumn from './PracticeListColumn.svelte';
  import PracticeSheet from './PracticeSheet.svelte';
  import SammOverview from './SammOverview.svelte';
  import ScopeListColumn from './ScopeListColumn.svelte';
  import ScopeSheet from './ScopeSheet.svelte';

  /**
   * The SAMM lens (UC-SAMM-1 … UC-SAMM-6): the chain scope › assessment › practice as columns (`TriagePage`). The
   * scopes are always the first level; the object on the right is the overview of every scope, a scope, an
   * assessment with its maturity seal, or a practice as the workshop's sheet.
   *
   * Two addresses open a form instead of a record: `/samm/scope/new` a new scope and
   * `/samm/scope/{scope}/assessment/new` a new assessment of the scope; nothing is stored before the person creates it (rest-api.adoc, SAMM Requests, The Addresses).
   *
   * Data is read per address and again when the event stream reports a save to the open assessment or to the scope's
   * targets, a creation, or a transition (a submit or a release by someone else), so what another assessor did refreshes
   * in place within the 5 seconds of AUN-WEB-5.
   */
  interface Props {
    /** The values of the address: `scope`, `assessment`, `practice`. */
    params: Record<string, string>;
    /** The route id of the address: `samm.new` and `samm.assessment.new` are the forms; any other is a record. */
    route?: string;
    /** Opens an address inside the app; `replace` takes the place of the current one in the history. */
    onnavigate?: (href: string, options?: { replace?: boolean }) => void;
  }

  let { params, route = 'samm', onnavigate = (href) => apiClient.go(href) }: Props = $props();

  let isNewScope = $derived(route === 'samm.new');
  let isNewAssessment = $derived(route === 'samm.assessment.new');
  let canCreate = $derived(canEditSamm($session));

  let scopes = $state<SammScopeList | null>(null);
  let models = $state<SammModelList | null>(null);
  let scope = $state<SammScope | null>(null);
  let assessment = $state<SammAssessment | null>(null);
  let model = $state<SammModel | null>(null);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = 'scopes' | 'models' | 'scope' | 'model' | 'assessment';
  const reads = new ReadFailures<Load>({
    scopes: { text: 'read.failed.samm.scopes', again: () => reloadScopes() },
    models: { text: 'read.failed.samm.models', again: () => readModels() },
    scope: { text: 'read.failed.samm.scope', again: () => reloadScope() },
    model: { text: 'read.failed.samm.model', again: () => readModel() },
    assessment: {
      text: 'read.failed.samm.assessment',
      again: async () => {
        if (summary) await reloadAssessment(summary.document);
      },
    },
  });
  provideReads(reads);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();

  let summary = $derived(
    scope?.assessments.find((entry) => entry.id === params.assessment) ?? null,
  );
  let practiceEntry = $derived(
    model && params.practice ? findPractice(model, params.practice) : null,
  );
  /**
   * The practice of the address has no name to wait for: its scope or the model it is named from could not be read. The
   * read of the assessment gives it no name, so its failure does not end the wait.
   */
  let practiceUnreadable = $derived(reads.has('scope') || reads.has('model'));

  let assessmentAddress = $derived(`${params.scope ?? ''}/${params.assessment ?? ''}`);
  /** The visit of the address: another object for every change of it, so the same address opened again is another visit. */
  let visit = $derived({ address: assessmentAddress });
  /**
   * The visit in which the read of the scope shown began. Only a read of this visit can say that the scope does not have
   * the assessment: an earlier one does not know an assessment created meanwhile, here or by someone else.
   */
  let scopeReadIn = $state.raw<{ address: string } | null>(null);
  /** The scope of the address was read and does not list the assessment of the address, as far as it is known. */
  let unlisted = $derived(
    scope !== null && scope.id === params.scope && Boolean(params.assessment) && !summary,
  );
  /** The id of the scope the server answered as not found, which is no failed read: there is nothing to retry. */
  let absentScope = $state<string | null>(null);
  /**
   * The address leads nowhere: no scope has the id of the address, the scope does not have its assessment, or the model
   * of the assessment does not have its practice. None has a name to wait for. A failed read of the scope is said first,
   * with its retry. An assessment keeps its model version, so an earlier read of the scope is enough to say that the
   * practice does not exist.
   */
  let missing = $derived.by(() => {
    if (absentScope !== null && absentScope === params.scope) return true;
    if (reads.has('scope')) return false;
    if (unlisted) return scopeReadIn === visit;
    if (!summary || !params.practice || scope?.id !== params.scope) return false;
    return model?.version === summary.modelVersion && !practiceEntry;
  });

  /** The number of the latest read of the scopes; the answer of an older read is dropped. */
  let latestScopesRead = 0;

  /** Reads the scopes again: after a creation or a transition, here or in another tab. */
  async function reloadScopes() {
    const read = ++latestScopesRead;
    try {
      const list = await apiClient.getSammScopes();
      if (read !== latestScopesRead) return;
      scopes = list;
      reads.succeed('scopes');
    } catch (error) {
      if (read === latestScopesRead) reads.fail('scopes', error);
    }
  }

  /** The number of the latest read of the model versions; the answer of an older read is dropped. */
  let latestModelsRead = 0;

  /** Reads the pinned model versions: a new scope and a new assessment choose among them. */
  async function readModels() {
    const read = ++latestModelsRead;
    try {
      const list = await apiClient.getSammModels();
      if (read !== latestModelsRead) return;
      models = list;
      reads.succeed('models');
    } catch (error) {
      if (read === latestModelsRead) reads.fail('models', error);
    }
  }

  /** The number of the latest read of the scope of the address; the answer of an older read is dropped. */
  let latestScopeRead = 0;

  /** Reads the scope of the address again, without dropping the one shown. */
  async function reloadScope() {
    const id = params.scope;
    if (!id) return;
    const read = ++latestScopeRead;
    const readIn = visit;
    try {
      const loaded = await apiClient.getSammScope(id);
      if (read === latestScopeRead && loaded.id === params.scope) {
        scope = loaded;
        scopeReadIn = readIn;
        absentScope = null;
        reads.succeed('scope');
      }
    } catch (error) {
      if (read === latestScopeRead) scopeNotRead(id, error);
    }
  }

  /** Takes the answer of a read of a scope that gave no scope: the scope does not exist, or its read failed. */
  function scopeNotRead(id: string, error: unknown) {
    if (isApiError(error) && error.outcome === 'NOT_FOUND') {
      absentScope = id;
      reads.succeed('scope');
    } else {
      reads.fail('scope', error, () => ({ scope: id }));
    }
  }

  onMount(() => {
    void reloadScopes();
    void readModels();
    // A save to the document of the address is read again, also while its first read is still under way: the reads
    // are ordered, so the newer snapshot wins.
    const stop = apiClient.subscribeEvents((event, data) => {
      const saved = data as DocumentSavedEvent;
      if (saved?.repository !== 'samm-assessments') return;
      if (event === 'document-saved' && summary && saved.id === summary.document) {
        void reloadAssessment(saved.id);
      } else if (event === 'document-saved' && scope && saved.id === scope.document) {
        // The roadmap of the scope was saved by someone else.
        void reloadScope();
      } else if (event === 'document-created') {
        // A scope or an assessment was created, here or in another tab: the lists follow.
        void reloadScopes();
        void reloadScope();
      } else if (event === 'document-transitioned') {
        // A submit or a release, by someone else or here: the state of the assessment, of its scope (the open
        // assessment, the trend) and of the lists follow, whichever sheet is open.
        void reloadScopes();
        void reloadScope();
        if (summary && saved.id === summary.document) void reloadAssessment(saved.id);
      }
    });
    return () => {
      stop();
      breadcrumb.set([]);
    };
  });

  // The scope of the address. Another scope drops the records of the last one at once, so its data never shows
  // under the new address, whether the new one loads or fails.
  $effect(() => {
    const id = params.scope;
    if (!id) {
      scope = null;
      // A read still under way belongs to the scope that was left: its answer is dropped, and so is its failure.
      latestScopeRead += 1;
      untrack(() => reads.succeed('scope'));
      return;
    }
    if (untrack(() => scope?.id) === id) return;
    scope = null;
    assessment = null;
    absentScope = null;
    // The failure of a read belongs to the scope asked: it does not stay over the next one, whose own is said anew.
    untrack(() => reads.succeed('scope'));
    let current = true;
    // The first read of a scope and the reads that follow share one numbering: an older answer never replaces a newer
    // snapshot (a refresh that finished first).
    const read = ++latestScopeRead;
    const readIn = untrack(() => visit);
    apiClient
      .getSammScope(id)
      .then((loaded) => {
        if (!current || read !== latestScopeRead) return;
        scope = loaded;
        scopeReadIn = readIn;
        absentScope = null;
        reads.succeed('scope');
      })
      .catch((error) => {
        if (current && read === latestScopeRead) scopeNotRead(id, error);
      });
    return () => {
      current = false;
    };
  });

  // An assessment the scope shown does not list may be newer than the scope: the scope is read once more for its address
  // before the address is said to lead nowhere.
  $effect(() => {
    const current = visit;
    if (unlisted && untrack(() => scopeReadIn) !== current) void untrack(() => reloadScope());
  });

  /** The generation of the models the shown model was read in: a newer one means it is read again. */
  let modelRead = -1;

  /** The version of the model the scope's assessments are taken with. */
  let modelVersion = $derived(summary?.modelVersion ?? scope?.modelVersion);
  /** The number of the latest read of the model; the answer of an older read, or of an address left, is dropped. */
  let latestModel = 0;

  /** Reads the model of the address again, and replaces the one shown without leaving it out first. */
  async function readModel() {
    const version = modelVersion;
    if (!version) return;
    const read = ++latestModel;
    const generation = get(modelGeneration);
    try {
      const loaded = await loadModel(version);
      if (read !== latestModel) return;
      model = loaded;
      modelRead = generation;
      reads.succeed('model');
    } catch (error) {
      if (read === latestModel) reads.fail('model', error, () => ({ version }));
    }
  }

  // The model is read again, and replaced without being left out first, when every model was forgotten (the content
  // language may have changed): the sheets stay drawn with their unsaved edits.
  $effect(() => {
    const version = modelVersion;
    const generation = $modelGeneration;
    // A failure of an earlier read belongs to the model asked then, or to the address that was left.
    untrack(() => reads.succeed('model'));
    if (!version) return;
    if (untrack(() => model?.version) === version && modelRead === generation) return;
    untrack(() => void readModel());
    return () => {
      latestModel += 1;
    };
  });

  /** The assessment whose read was last asked for; no state, nothing is drawn from it. */
  let askedAssessment: string | undefined;

  // The assessment of the address; another one drops the last at once.
  $effect(() => {
    const id = summary?.document;
    if (!id) {
      assessment = null;
      // No assessment is asked for: a read still under way, or a failure of an earlier one, belongs to the address that
      // was left.
      latestRead += 1;
      askedAssessment = undefined;
      untrack(() => reads.succeed('assessment'));
      return;
    }
    if (untrack(() => assessment?.id) === id) return;
    assessment = null;
    // The failure of a read belongs to the assessment asked. The summary is read again with its scope, so the failure
    // is dropped only for another assessment, not for the same one asked again.
    if (askedAssessment !== id) {
      askedAssessment = id;
      untrack(() => reads.succeed('assessment'));
    }
    void reloadAssessment(id);
  });

  /** The number of the latest read of the assessment; the answer of an older read is dropped. */
  let latestRead = 0;

  async function reloadAssessment(id: string) {
    const read = ++latestRead;
    // The scope names the assessment before it is read; the id stands for it where it does not.
    const title = summary?.title ?? id;
    try {
      const loaded = await apiClient.getSammAssessment(id);
      if (read !== latestRead || summary?.document !== loaded.id) return;
      assessment = loaded;
      reads.succeed('assessment');
    } catch (error) {
      if (read === latestRead) reads.fail('assessment', error, () => ({ assessment: title }));
    }
  }

  /** After an act changed the assessment (a submit): its scope is read again too, so the list shows its new state. */
  async function reloadAfterChange() {
    if (!assessment || !params.scope) return;
    const id = assessment.id;
    await reloadScope();
    await reloadAssessment(id);
  }

  const loading = $derived($t('common.loading'));

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [
      {
        key: 'samm',
        kind: 'samm',
        kindLabel: $elementName('samm'),
        title: $t('samm.scopes.title'),
        href: '/samm',
      },
    ];
    if (isNewScope) {
      chain.push({
        key: 'new-scope',
        kind: 'scope',
        kindLabel: $t('kind.scope'),
        title: $t('samm.new.scope.title'),
        href: '/samm/scope/new',
      });
      return chain;
    }
    if (!params.scope) {
      chain.push({
        key: 'overview',
        kind: 'samm',
        kindLabel: $elementName('samm'),
        title: $t('samm.overview.title'),
        href: '/samm',
      });
      return chain;
    }
    chain.push({
      key: `scope:${params.scope}`,
      kind: 'scope',
      kindLabel: $t('kind.scope'),
      // A scope whose read failed is named by its id: the page says that it was chosen, never "Loading…".
      title: scope?.title ?? (reads.has('scope') ? params.scope : loading),
      pending: !scope && !reads.has('scope'),
      href: `/samm/scope/${params.scope}`,
    });
    if (isNewAssessment) {
      chain.push({
        key: 'new-assessment',
        kind: 'assessment',
        kindLabel: $t('kind.assessment'),
        title: $t('samm.new.assessment.title'),
        href: `/samm/scope/${params.scope}/assessment/new`,
      });
      return chain;
    }
    if (params.assessment) {
      chain.push({
        key: `assessment:${params.assessment}`,
        kind: 'assessment',
        kindLabel: $t('kind.assessment'),
        // The assessment is named from its scope: without the scope it is named by its id.
        title: summary?.title ?? (reads.has('scope') ? params.assessment : loading),
        pending: !summary && !reads.has('scope'),
        href: `/samm/scope/${params.scope}/assessment/${params.assessment}`,
      });
    }
    if (params.practice) {
      chain.push({
        key: `practice:${params.practice}`,
        kind: 'practice',
        kindLabel: $t('kind.practice'),
        // The practice is named from the model of its assessment: without one of them it is named by its id.
        title: practiceEntry?.practice.name ?? (practiceUnreadable ? params.practice : loading),
        pending: !practiceEntry && !practiceUnreadable,
        href: `/samm/scope/${params.scope}/assessment/${params.assessment}/practice/${params.practice}`,
      });
    }
    return chain;
  });

  // An address that leads nowhere is said as what the page then shows, for each such address. The page that is left takes
  // the sentence with it.
  $effect(() => {
    void params.assessment;
    void params.practice;
    if (!missing) return;
    return untrack(() => announceOwned($t('error.not-found.title')));
  });

  $effect(() => {
    // An address that leads nowhere has no chain: the crumb must not stay at "Loading…".
    if (missing) {
      breadcrumb.set([]);
      return;
    }
    breadcrumb.set(
      levels
        .slice(1)
        .filter((level) => level.key !== 'overview')
        .map((level) => ({
          label: level.title,
          href: level.href,
          // The practice's name is a text of the model: it keeps the model's language in the path of the top bar.
          lang:
            level.key.startsWith('practice:') && practiceEntry && model
              ? bindingLang(model.language, $currentLocale)
              : undefined,
        })),
    );
  });

  let objectMin = $derived(
    params.practice ? 820 : params.assessment || isNewScope || isNewAssessment ? 780 : undefined,
  );
</script>

{#if missing}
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
    testId="samm-view"
  >
    {#snippet column(level, { object })}
      {#if level.key === 'samm'}
        <ScopeListColumn {scopes} selected={params.scope ?? null} {canCreate} />
      {:else if level.key === 'overview'}
        <SammOverview {scopes} {models} {canCreate} />
      {:else if level.key === 'new-scope'}
        <NewScopeSheet {models} {canCreate} {onnavigate} oncreated={() => void reloadScopes()} />
      {:else if level.key === 'new-assessment'}
        <NewAssessmentSheet
          {scope}
          {models}
          {canCreate}
          {onnavigate}
          oncreated={() => {
            void reloadScopes();
            void reloadScope();
          }}
        />
      {:else if level.kind === 'scope'}
        {#if object}
          <ScopeSheet
            {scope}
            {models}
            onsaved={() => void reloadScope()}
            onrefresh={() => void reloadScope()}
          />
        {:else}
          <AssessmentListColumn {scope} selected={params.assessment ?? null} />
        {/if}
      {:else if level.kind === 'assessment'}
        {#if object}
          <AssessmentSheet
            {scope}
            {assessment}
            {model}
            onchanged={() => void reloadAfterChange()}
          />
        {:else}
          <PracticeListColumn {scope} {assessment} {model} selected={params.practice ?? null} />
        {/if}
      {:else if level.kind === 'practice'}
        <PracticeSheet
          {scope}
          {assessment}
          {model}
          practiceId={params.practice}
          onsaved={() => {
            if (assessment) void reloadAssessment(assessment.id);
          }}
          onrefresh={() => {
            // A refusal that names a release (`DOCUMENT_RELEASED`) changed the scope's open assessment too.
            void reloadAfterChange();
          }}
        />
      {/if}
    {/snippet}
  </TriagePage>
{/if}
