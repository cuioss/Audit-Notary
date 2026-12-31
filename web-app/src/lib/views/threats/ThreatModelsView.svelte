<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import FailedReads from '../../components/FailedReads.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError } from '../../api/errors';
  import type {
    CategorySchema,
    DocumentSavedEvent,
    Revision,
    ThreatEvaluation,
    ThreatModelRead,
    ThreatModelService,
  } from '../../api/types';
  import { LIFECYCLE_EVENTS } from '../../api/types';
  import { actionsOn } from '../../documents/categories';
  import { t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { provideReads, ReadFailures } from '../../reads/failures.svelte';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import TriagePage, { type Level } from '../../templates/TriagePage.svelte';
  import {
    EVALUATION_ADDRESS,
    modelAddress,
    newAddress,
    serviceAddress,
    THREAT_CATEGORY,
    THREAT_KIND,
    THREAT_REPOSITORY,
  } from '../../threats/model';
  import NotFoundView from '../NotFoundView.svelte';
  import EvaluationColumn from './EvaluationColumn.svelte';
  import NewModelSheet from './NewModelSheet.svelte';
  import ServiceColumn from './ServiceColumn.svelte';
  import ThreatModelSheet from './ThreatModelSheet.svelte';

  /**
   * The lens Threat models (UC-TM-1, UC-TM-2, UC-TM-4): the chain evaluation › service › model as columns
   * (`TriagePage`). The evaluation of every service is always the first level (the table of the report, and the services
   * without a model with the act *New threat model*); the service lists its models; the model is the sheet. The address
   * `/threat-models/service/{service}/model/new` is the recipe wizard (the choice of the recipe, then its steps), and the release of a
   * model has a page of its own.
   *
   * Data is read per address and again when the event stream names a document of `threat-models`: a save, a step or a
   * creation by someone else refreshes the evaluation, the service and the open model within the 5 seconds of AUN-WEB-5.
   */
  interface Props {
    /** The route id: `threat-models`, `threat-models.service`, `threat-models.new` or `threat-models.model`. */
    route: string;
    /** The values of the address: `service`, `model`. */
    params: Record<string, string>;
    /** The admitted query of the address: `at` of an earlier state, `recipe` of the wizard. */
    query?: Record<string, string>;
    /**
     * Opens an address inside the app; `replace` takes the place of the current one in the history, `keepFocus` leaves
     * the focus where the view put it.
     */
    onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
  }

  let { route, params, query = {}, onnavigate }: Props = $props();

  let evaluation = $state<ThreatEvaluation | null>(null);
  let forbidden = $state(false);
  let service = $state<ThreatModelService | null>(null);
  let model = $state<ThreatModelRead | null>(null);
  /** The sheet key the held model was read for (`service/model@at`); a sheet is drawn only under the address it belongs to. */
  let modelKey = $state<string | null>(null);
  let schemas = $state<CategorySchema | null>(null);
  let revisions = $state<{ list: Revision[]; truncated: boolean } | null>(null);
  let revisionsFailed = $state(false);
  /** The address names a service or a model that does not exist (or an earlier state that does not). */
  let missing = $state(false);

  /** The reads of the view; each keeps its own failure, so one that succeeds never hides another that failed. */
  type Load = 'evaluation' | 'service' | 'model' | 'schema';
  const reads = new ReadFailures<Load>({
    evaluation: { text: 'read.failed.threats.evaluation', again: () => reloadEvaluation() },
    service: { text: 'read.failed.threats.service', again: () => reloadService() },
    model: { text: 'read.failed.threats.model', again: () => readModel() },
    schema: { text: 'read.failed.threats.schema', again: () => readSchema() },
  });
  provideReads(reads);
  /** The template of the columns: it knows where the focus goes when the notice of the failed reads goes. */
  let page: { objectPlace(): HTMLElement | undefined } | undefined = $state();
  /** The column of the evaluation: its refusal takes the focus of the retry it answers. */
  let evaluationColumn: { refusal(): HTMLElement | undefined } | undefined = $state();

  let canCreate = $derived(actionsOn($session, THREAT_REPOSITORY).includes('edit'));
  let schema = $derived(schemas?.kinds.find((entry) => entry.id === THREAT_KIND)?.schema ?? null);

  /** The number of the latest read of the evaluation; the answer of an older read is dropped. */
  let latestEvaluation = 0;

  /** Reads the evaluation again: after a creation, a save or a step, here or in another tab. */
  async function reloadEvaluation() {
    const read = ++latestEvaluation;
    try {
      const loaded = await apiClient.getThreatEvaluation();
      if (read !== latestEvaluation) return;
      evaluation = loaded;
      forbidden = false;
      reads.succeed('evaluation');
    } catch (error) {
      if (read !== latestEvaluation) return;
      if (isApiError(error) && error.outcome === 'FORBIDDEN') {
        forbidden = true;
        reads.refuse('evaluation');
      } else {
        reads.fail('evaluation', error);
      }
    }
  }

  /** The number of the latest read of the service; the answer of an older read is dropped. */
  let latestService = 0;

  /** Reads the service of the address again, without dropping the one shown. */
  async function reloadService() {
    const id = params.service;
    if (!id) return;
    const read = ++latestService;
    try {
      const loaded = await apiClient.getThreatModelService(id);
      if (read !== latestService || loaded.service.id !== params.service) return;
      service = loaded;
      reads.succeed('service');
    } catch (error) {
      if (read !== latestService) return;
      if (isApiError(error) && error.outcome === 'NOT_FOUND') missing = true;
      else reads.fail('service', error, () => ({ service: id }));
    }
  }

  /** The number of the latest read of the model; the answer of an older read is dropped. */
  let latestModel = 0;

  async function readModel() {
    const serviceId = params.service;
    const segment = params.model;
    const at = query.at;
    if (!serviceId || !segment) return;
    const read = ++latestModel;
    try {
      const loaded = await apiClient.getThreatModel(serviceId, segment, at);
      if (read !== latestModel) return;
      model = loaded;
      modelKey = `${serviceId}/${segment}@${at ?? ''}`;
      reads.succeed('model');
      void readRevisions(loaded.id);
    } catch (error) {
      if (read !== latestModel) return;
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION')) {
        missing = true;
      } else {
        reads.fail('model', error, () => ({ model: segment }));
      }
    }
  }

  let latestRevisions = 0;

  async function readRevisions(id: string) {
    const read = ++latestRevisions;
    try {
      const answer = await apiClient.listRevisions(THREAT_REPOSITORY, id);
      if (read !== latestRevisions) return;
      revisions = { list: answer.revisions, truncated: answer.truncated };
      revisionsFailed = false;
    } catch {
      if (read === latestRevisions) revisionsFailed = true;
    }
  }

  onMount(() => {
    void reloadEvaluation();
    // A document of the threat models that is created, saved or moved along its workflow changes the evaluation and the
    // page of its service; the open model follows by its own sheet, which reads it again when the stream names it.
    const stop = apiClient.subscribeEvents((event, data) => {
      const named = data as DocumentSavedEvent | null;
      if (!(LIFECYCLE_EVENTS as readonly string[]).includes(event)) return;
      if (!named || named.repository !== THREAT_REPOSITORY) return;
      void reloadEvaluation();
      void reloadService();
    });
    return () => {
      stop();
      breadcrumb.set([]);
    };
  });

  // The service of the address. Another service drops the data of the last at once, so it never shows under the new one.
  $effect(() => {
    const id = params.service;
    untrack(() => {
      latestService += 1;
      if (!id) {
        service = null;
        missing = false;
        reads.succeed('service');
        return;
      }
      if (service?.service.id === id) return;
      service = null;
      missing = false;
      // The failure of a read belongs to the service asked: it does not stay over the next one, whose own is said anew.
      reads.succeed('service');
      void reloadService();
    });
  });

  // The model of the address (and its earlier state); another one drops the last at once.
  $effect(() => {
    const serviceId = params.service;
    const segment = params.model;
    void query.at;
    untrack(() => {
      latestModel += 1;
      latestRevisions += 1;
      model = null;
      modelKey = null;
      revisions = null;
      revisionsFailed = false;
      // A model or an earlier state that was missing must not keep the page at "not found" for the next address.
      missing = false;
      if (route !== 'threat-models.model' || !serviceId || !segment) {
        reads.succeed('model');
        return;
      }
      // An earlier address of this view may have found nothing (a state that does not exist): the new one is read afresh.
      missing = false;
      // The failure of a read belongs to the model asked: it does not stay over the next one, whose own is said anew.
      reads.succeed('model');
      void readModel();
    });
  });

  /** The number of the latest read of the schema; the answer of an older read, or of an address left, is dropped. */
  let latestSchema = 0;

  async function readSchema() {
    const read = ++latestSchema;
    try {
      const answer = await apiClient.getCategorySchema(THREAT_CATEGORY);
      if (read !== latestSchema) return;
      schemas = answer;
      reads.succeed('schema');
    } catch (error) {
      if (read === latestSchema) reads.fail('schema', error);
    }
  }

  // The schema of the document type, for the sheet of a model and for the forms of the wizard.
  $effect(() => {
    if (route !== 'threat-models.model' && route !== 'threat-models.new') {
      untrack(() => reads.succeed('schema'));
      return;
    }
    if (untrack(() => schemas) !== null) return;
    untrack(() => void readSchema());
    return () => {
      latestSchema += 1;
    };
  });

  const loading = $derived($t('common.loading'));

  let levels: Level[] = $derived.by(() => {
    const chain: Level[] = [
      {
        key: 'evaluation',
        kind: 'threat-model',
        kindLabel: $elementName('threat-models'),
        title: $t('threats.evaluation.title'),
        href: EVALUATION_ADDRESS,
      },
    ];
    if (params.service) {
      chain.push({
        key: `service:${params.service}`,
        kind: 'entry',
        kindLabel: $t('threats.kind.service'),
        // A service whose read failed is named by its id, as a model is below.
        title: service?.service.name ?? (reads.has('service') ? params.service : loading),
        pending: !service && !reads.has('service'),
        href: serviceAddress(params.service),
      });
    }
    if (route === 'threat-models.new' && params.service) {
      chain.push({
        key: 'new',
        kind: 'threat-model',
        kindLabel: $t('threats.kind.model'),
        title: $t('threats.new.title'),
        href: newAddress(params.service),
      });
    } else if (params.model && params.service) {
      chain.push({
        key: `model:${params.model}`,
        kind: 'threat-model',
        kindLabel: $t('threats.kind.model'),
        // A model whose read failed is named by its id: the page says that it was chosen, never "Loading…".
        title: model?.title ?? (reads.has('model') ? params.model : loading),
        pending: !model && !reads.has('model'),
        href: modelAddress(params.service, params.model),
      });
    }
    return chain;
  });

  $effect(() => {
    // An address that leads nowhere has no chain: the crumb must not stay at "Loading…".
    breadcrumb.set(
      missing ? [] : levels.slice(1).map((level) => ({ label: level.title, href: level.href })),
    );
  });

  // The sheet of a model holds tables of four columns: it keeps the room they need to stand as tables, and the window hides a
  // list column instead (below 704 px of record a table stands as blocks, `DataTable`).
  let objectMin = $derived(
    route === 'threat-models.model' ? 1000 : route === 'threat-models.new' ? 780 : undefined,
  );
  /** The key of a sheet: another model or another earlier state is another sheet, never an edited one. */
  let sheetKey = $derived(`${params.service}/${params.model}@${query.at ?? ''}`);
</script>

{#if missing}
  <NotFoundView />
{:else}
  <FailedReads
    {reads}
    focusTo={() => page?.objectPlace()}
    refusals={{ evaluation: () => evaluationColumn?.refusal() }}
  />
  <TriagePage
    bind:this={page}
    {levels}
    {objectMin}
    stripLabel={$t('triage.strip')}
    returnLabel={$t('triage.return')}
    upLabel={(parent) => $t('triage.up', { title: parent.title })}
    announce={(object) => $t('triage.announce', { kind: object.kindLabel, title: object.title })}
    testId="threat-models-view"
  >
    {#snippet column(level)}
      {#if level.key === 'evaluation'}
        <EvaluationColumn bind:this={evaluationColumn} {evaluation} {forbidden} {canCreate} />
      {:else if level.key === 'new'}
        <NewModelSheet
          {service}
          recipe={query.recipe}
          {canCreate}
          {schema}
          {onnavigate}
          oncreated={() => {
            void reloadEvaluation();
            void reloadService();
          }}
          onkept={() => void reloadService()}
        />
      {:else if level.key.startsWith('service:')}
        <ServiceColumn {service} selected={params.model ?? null} {canCreate} />
      {:else if model && schema && modelKey === sheetKey}
        <!-- The model read for another address is never drawn under this one: its sheet would take the choices meant for
             the sheet of the answer (the revision a picker was asked for). -->
        {#key sheetKey}
          <ThreatModelSheet
            {model}
            {schema}
            revisions={revisions?.list ?? null}
            revisionsTruncated={revisions?.truncated ?? false}
            {revisionsFailed}
            onrefresh={() => void readModel()}
            {onnavigate}
            keepFocus
          />
        {/key}
      {:else if !(reads.has('model') || reads.has('schema'))}
        <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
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
