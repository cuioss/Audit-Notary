<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { get } from 'svelte/store';
  import MaturitySeal, { type SealFunction } from '../../components/MaturitySeal.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError } from '../../api/errors';
  import type {
    DocumentDiff,
    SammAssessment,
    SammComparison,
    SammModel,
    SammScope,
  } from '../../api/types';
  import { formatDateTime } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { functionTip, overallTip, practiceFigures } from '../../samm/figures';
  import { bindingLang } from '../../samm/language';
  import { assessmentScore, findPractice, formatScore } from '../../samm/scores';
  import { loadModel, modelGeneration } from '../../samm/store';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import ReleaseFlow, {
    type ReleaseChange,
    type ReleaseCheck,
    type ReleaseGroup,
    type ReleaseTexts,
  } from '../documents/ReleaseFlow.svelte';
  import SinceList from './SinceList.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import { previousRelease, versionOf } from './workflow';

  /**
   * The release of a SAMM assessment (UC-SAMM-4, AUN-WEB-6, AUN-SAMM-4): what the approver releases — the maturity
   * seal, the change since the scope's previous release, and the record itself as the structured diff against the
   * last released state, grouped by practice — then the act, which names the domain act only: "Release". The flow is
   * the generic `ReleaseFlow`, which every category shares; this view hands it what is the assessment's: the words, the
   * seal, the score, the answers drawn as the model's answer texts. Released, the seal is pressed into the sheet once.
   */
  interface Props {
    params: Record<string, string>;
  }

  let { params }: Props = $props();

  let scope = $state<SammScope | null>(null);
  let assessment = $state<SammAssessment | null>(null);
  let model = $state<SammModel | null>(null);
  let diff = $state<DocumentDiff | null>(null);
  let comparison = $state<SammComparison | null>(null);
  let failure = $state<string | null>(null);
  /** The address names a scope or an assessment that does not exist; it goes with the address. */
  let missing = $state(false);

  let summary = $derived(
    scope?.assessments.find((entry) => entry.id === params.assessment) ?? null,
  );
  let previous = $derived(scope ? previousRelease(scope.assessments, params.assessment) : null);
  let base = $derived(`/samm/scope/${params.scope}/assessment/${params.assessment}`);
  let rights = $derived(
    $session?.rights.find((right) => right.repository === 'samm-assessments')?.actions ?? [],
  );

  /** The number of the latest read: an answer to an earlier one (another address, a retry meanwhile) is dropped. */
  let latest = 0;
  /** The address whose flow is drawn: `scope/assessment`, `null` before the first read. */
  let loadedFor: string | null = null;

  async function load() {
    const read = ++latest;
    const scopeId = params.scope;
    const assessmentId = params.assessment;
    const address = `${scopeId}/${assessmentId}`;
    if (loadedFor !== address) {
      // Another address: the flow of the last one goes at once, so it is never drawn under the new address.
      loadedFor = address;
      scope = null;
      assessment = null;
      model = null;
      diff = null;
      failure = null;
    }
    // A read of the same address again (a retry, a refusal) keeps a failure's notice and its busy retry standing until it
    // answers, so the act that was pressed stays where the focus is (UA-007).
    // The comparison of an earlier read belongs to that release: it is never drawn under the labels of the next one.
    comparison = null;
    // Only the scope's own read can say the address leads nowhere: a model, an assessment or a diff the server does not
    // find is a failure of the read, with its retry.
    let scopeRead = false;
    try {
      const loadedScope = await apiClient.getSammScope(scopeId);
      scopeRead = true;
      if (read !== latest) return;
      const entry = loadedScope.assessments.find((item) => item.id === assessmentId);
      // An assessment the scope does not list is an address that leads nowhere, not a failure of the read.
      if (!entry) {
        missing = true;
        return;
      }
      const [doc, loadedModel, loadedDiff] = await Promise.all([
        apiClient.getSammAssessment(entry.document),
        loadModel(entry.modelVersion),
        apiClient.getDiff('samm-assessments', entry.document),
      ]);
      if (read !== latest) return;
      scope = loadedScope;
      assessment = doc;
      model = loadedModel;
      diff = loadedDiff;
      failure = null;
      const before = previousRelease(loadedScope.assessments, entry.id);
      const loadedComparison = before
        ? await apiClient.compareSamm(loadedScope.id, before.id, entry.id).catch(() => null)
        : null;
      if (read === latest) comparison = loadedComparison;
    } catch (error) {
      if (read !== latest) return;
      if (
        !scopeRead &&
        isApiError(error) &&
        (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION')
      ) {
        missing = true;
      } else {
        failure = errorMessageKey(error);
      }
    }
  }

  $effect(() => {
    void params.scope;
    void params.assessment;
    untrack(() => {
      missing = false;
      void load();
    });
  });

  /** The generation of the models the flow was read in. */
  let modelRead = get(modelGeneration);

  // Every model forgotten (the content language may have changed): the model of the assessment shown is read again and
  // replaces the one held, without a read of the rest of the flow and without leaving the flow out.
  $effect(() => {
    const generation = $modelGeneration;
    if (generation === modelRead) return;
    modelRead = generation;
    untrack(() => {
      const version = assessment?.modelVersion;
      if (!version) {
        // Nothing is drawn yet: the read under way may carry the model of the old generation, so the flow is read again.
        void load();
        return;
      }
      loadModel(version).then(
        (loaded) => {
          if (assessment?.modelVersion === version) model = loaded;
        },
        // A read that fails leaves the model that is shown.
        () => {},
      );
    });
  });

  $effect(() => {
    // An address that leads nowhere has no path: the scope of an earlier address is not drawn over the not-found view.
    breadcrumb.set(
      !missing && scope && summary
        ? [
            { label: scope.title, href: `/samm/scope/${scope.id}` },
            { label: summary.title, href: base },
            { label: $t('lens.release'), href: `${base}/release` },
          ]
        : [],
    );
  });

  onDestroy(() => {
    latest += 1;
    breadcrumb.set([]);
  });

  let score = $derived(model && assessment ? assessmentScore(model, assessment.answers) : null);
  /** The `lang` of the model's texts: set where they differ from the interface, else none. */
  let modelLang = $derived(model ? bindingLang(model.language, $currentLocale) : undefined);
  let complete = $derived(score ? score.answered === score.questions : false);
  let submitted = $derived(assessment?.history.find((line) => line.kind === 'submit') ?? null);

  // The seal's tooltips read the same formatted figures as the assessment sheet's table (`samm/figures.ts`).
  let functions: SealFunction[] = $derived.by(() => {
    const targets = scope?.targets;
    if (!model || !score || !targets) return [];
    return practiceFigures(model, score, targets, comparison, $currentLocale, $t).map(
      (fn, fnIndex) => ({
        id: fn.id,
        name: fn.name,
        scoreText: fn.score,
        tip: functionTip(fn.name, $t),
        practices: fn.practices.map((practice, index) => {
          const own = score.functions[fnIndex].practices[index];
          return {
            id: practice.id,
            shortName: practice.shortName,
            name: practice.name,
            streams: own.streams,
            score: own.score,
            target: targets[practice.id]?.target ?? null,
            href: null,
            label:
              practice.target === null
                ? $t('samm.seal.practice', { name: practice.name, score: practice.score })
                : $t('samm.seal.practice-target', {
                    name: practice.name,
                    score: practice.score,
                    target: practice.target,
                  }),
            tip: practice.tip,
          };
        }),
      }),
    );
  });

  let unavailable = $derived.by(() => {
    if (!rights.includes('approve')) return $t('release.no-right');
    if (assessment && assessment.state !== 'in-review') return $t('release.not-in-review');
    if (!complete) return $t('release.incomplete');
    return null;
  });

  function questionOf(pointer: string) {
    const [, , part, id] = pointer.split('/');
    const practice = model ? findPractice(model, part)?.practice : null;
    return (
      practice?.streams
        .flatMap((stream) => stream.questions)
        .find((question) => question.id === id) ?? null
    );
  }

  /** @returns the model's answer of a value, or `null` for a value that is no answer of the model */
  function answerOf(pointer: string, value: unknown): string | null {
    if (value === null || value === undefined) return null;
    return questionOf(pointer)?.answers.find((option) => option.value === value)?.text ?? null;
  }

  function answerText(pointer: string, value: unknown): string {
    if (value === null || value === undefined) return $t('practice.unanswered');
    return answerOf(pointer, value) ?? String(value);
  }

  let texts: ReleaseTexts = $derived({
    title: $t('release.title', { title: summary?.title ?? $t('common.loading') }),
    intro: $t('release.intro'),
    doneTitle: $t('release.done.title', { title: assessment?.title ?? '' }),
    doneIntro: $t('release.done.intro'),
    recordLede:
      diff && score
        ? diff.from === null
          ? $t('release.record.first', { count: score.answered })
          : $t('release.record.since', { tag: diff.from })
        : '',
    back: $t('release.back'),
    open: $t('release.open'),
    passwordLede: $t('release.password.lede', { title: assessment?.title ?? '' }),
    releasedMeanwhile: 'error.document-released',
    count: (count) => $t('release.record.count', { count }),
  });

  /** The record, practice by practice, the questions in the model's words. */
  let groups: ReleaseGroup[] = $derived(
    (diff?.sections ?? []).map((section) => {
      const name = model ? findPractice(model, section.part)?.practice.name : undefined;
      return {
        key: section.part,
        title: name ?? section.part,
        lang: name === undefined ? undefined : modelLang,
        changes: section.changes.map((change) => {
          const question = questionOf(change.pointer)?.text;
          return {
            key: change.pointer,
            pointer: change.pointer,
            label: question ?? change.pointer,
            lang: question === undefined ? undefined : modelLang,
            before: change.before,
            after: change.after,
          };
        }),
      };
    }),
  );

  let checks: ReleaseCheck[] = $derived(
    score
      ? [
          {
            key: 'answered',
            text: $t('release.check.answered', { count: score.answered, total: score.questions }),
            icon: complete ? 'state.done' : 'state.open',
            open: !complete,
          },
          ...(submitted
            ? [
                {
                  key: 'submitted',
                  text: $t('release.check.submitted', {
                    name: submitted.by.name,
                    time: formatDateTime(submitted.at, $currentLocale),
                  }),
                  icon: 'state.done' as const,
                },
              ]
            : []),
          // What the release will do is told only while it can be taken (as in the release of a generic document).
          ...(unavailable === null
            ? [{ key: 'freeze', text: $t('release.check.freeze'), icon: 'state.seal' as const }]
            : []),
        ]
      : [],
  );
</script>

{#snippet stage(released: { tag: string; at: string } | null)}
  {#if assessment && model && score}
    <MaturitySeal
      {functions}
      overallText={formatScore(score.overall, $currentLocale)}
      overallLabel={$t('samm.seal.overall')}
      scaleLabel={$t('samm.seal.scale')}
      hubTip={overallTip(formatScore(score.overall, $currentLocale), $t)}
      label={$t('samm.seal.label', {
        title: assessment.title,
        score: formatScore(score.overall, $currentLocale),
      })}
      legendLabel={$t('samm.seal.legend')}
      sealed={released ? versionOf(released.tag) : null}
      pressing={!!released}
      format={(value) => formatScore(value, $currentLocale)}
      testId="release-seal"
      lang={modelLang}
    />
  {/if}
{/snippet}

{#snippet since()}
  {#if model && comparison}
    <SinceList
      {comparison}
      {model}
      fromLabel={previous?.title ?? comparison.from}
      toLabel={assessment?.title ?? comparison.to}
    />
  {/if}
{/snippet}

{#snippet value(change: ReleaseChange, side: 'before' | 'after')}
  {@const given = side === 'before' ? change.before : change.after}
  {@const answer = answerOf(change.pointer, given)}
  <!-- A model's answer keeps the model's language; "Unanswered" is the interface's. -->
  {#if answer !== null}
    <span lang={modelLang}>{answer}</span>
  {:else}
    {answerText(change.pointer, given)}
  {/if}
{/snippet}

{#if missing}
  <NotFoundView />
{:else}
  <ReleaseFlow
    repository="samm-assessments"
    id={assessment?.id ?? ''}
    {texts}
    ready={!!assessment && !!model && !!score && !!diff}
    {failure}
    {groups}
    folded
    {unavailable}
    {checks}
    backHref={base}
    openHref={base}
    onreload={load}
    {stage}
    since={comparison && previous ? since : undefined}
    sinceTitle={previous ? $t('samm.since', { title: previous.title }) : ''}
    {value}
  />
{/if}
