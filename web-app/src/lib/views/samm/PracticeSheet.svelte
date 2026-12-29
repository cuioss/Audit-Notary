<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import AnswerScale from '../../components/AnswerScale.svelte';
  import Button from '../../components/Button.svelte';
  import Disclosure from '../../components/Disclosure.svelte';
  import HistoryList from '../../components/HistoryList.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import SaveState from '../../components/SaveState.svelte';
  import ScoreMeter from '../../components/ScoreMeter.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import SheetHead from '../../components/SheetHead.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import { keyHints, runAct, setKeyHints, shortcutScope } from '../../components/shortcuts';
  import Toggle from '../../components/Toggle.svelte';
  import type {
    ConflictField,
    SammAssessment,
    SammEvidenceLink,
    SammModel,
    SammQuestion,
    SammScope,
  } from '../../api/types';
  import { DocumentController, type DocumentSnapshot } from '../../documents/controller.svelte';
  import { errorKey } from '../../forms/fieldErrors';
  import AsciiDocField from '../../forms/AsciiDocField.svelte';
  import AsciiDocView from '../../forms/AsciiDocView.svelte';
  import { saveLabel } from '../../documents/saveLabel';
  import { focusAfter } from '../../focus';
  import { formatList } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { evidenceErrorsOf } from '../../samm/evidence';
  import { bindingLang } from '../../samm/language';
  import { historyEntries } from '../../samm/history';
  import { EVIDENCE_KEY, SAMM_KEYS } from '../../samm/fieldKeys';
  import { canEditSamm } from '../../samm/rights';
  import { findPractice, formatScore, practiceScore, practicesInOrder } from '../../samm/scores';
  import { announce } from '../../shell/announcer.svelte';
  import StepUpDialog from '../../stepup/StepUpDialog.svelte';
  import { session } from '../../stores/app';
  import { now } from '../../stores/clock';
  import EvidenceEditor from './EvidenceEditor.svelte';
  import { stateTone } from './workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * One practice as the workshop's sheet (UC-SAMM-3, AUN-SAMM-3, AUN-WEB-5): its two streams, three questions each,
   * level by level, every question with the model's answers as a scale, the quality criteria behind "What counts as
   * yes" and an optional comment.
   *
   * Built for the speed of a discussion: the number keys 1 to 4 answer the question in focus, J and K move between
   * questions, and the scores follow every answer. A change is kept as the person's draft within seconds ("saved for
   * you"); "Save for everyone" writes one signed commit with the blob id the sheet loaded. A conflict shows each
   * differing question with both answers, and the person decides. A save by another assessor refreshes the answers
   * nobody changed here, and says who saved.
   *
   * What every document sheet shares (the draft, the save, the conflicts, the step-up, the refresh) is the document
   * controller's; this sheet keeps what is SAMM's: the questions, the scores and the keys.
   */
  interface Props {
    scope: SammScope | null;
    assessment: SammAssessment | null;
    model: SammModel | null;
    practiceId: string;
    /** Called after a save for everyone, so the view reads the assessment again. */
    onsaved?: () => void;
    /** Called when the view should read the assessment again: a save answered that the assessment was released. */
    onrefresh?: () => void;
  }

  let { scope, assessment, model, practiceId, onsaved, onrefresh }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('scope', 'assessment', 'model');

  let sheetEl: HTMLElement | undefined = $state();
  let statusEl: HTMLElement | undefined = $state();
  let changedBy: Record<string, string> = $state({});
  let questionElements: HTMLElement[] = $state([]);
  let active = $state(0);

  let entry = $derived(model ? findPractice(model, practiceId) : null);
  /** The `lang` of the model's texts: set where they differ from the interface, else none. */
  let modelLang = $derived(model ? bindingLang(model.language, $currentLocale) : undefined);
  let practice = $derived(entry?.practice ?? null);
  let questions: SammQuestion[] = $derived(
    practice?.streams.flatMap((stream) => stream.questions) ?? [],
  );
  let loaded = $derived(assessment?.answers[practiceId] ?? {});
  let canEdit = $derived(canEditSamm($session));
  let frozen = $derived(assessment?.state === 'released');
  let readonly = $derived(!assessment || frozen || !canEdit);

  // A save may ask for step-up (UC-ACC-3): the controller's handler decides whether and how. The identity provider keeps
  // nothing of this page, so the changes are kept as the draft before the app leaves, and no edit is accepted from then.
  const controller = new DocumentController({
    repository: 'samm-assessments',
    keys: SAMM_KEYS,
    // A SAMM assessment is released once: `DOCUMENT_RELEASED` means frozen for good.
    releasedOnce: true,
    onsaved: () => onsaved?.(),
    onrefresh: () => onrefresh?.(),
    onremote: ({ by, edited }) => {
      // Another assessor saved the practice: the questions nobody changed here are marked, and the change is said.
      const marks: Record<string, string> = {};
      for (const question of questions) {
        if (!edited.has(`${question.id}/answer`) && !edited.has(`${question.id}/comment`)) {
          marks[question.id] = by.name;
        }
      }
      changedBy = marks;
      announce(
        $t('practice.saved-by-other', {
          name: by.name,
          practice: practice?.name ?? practiceId,
        }),
      );
    },
  });

  /** @returns the first act of a conflict, or of the status: the button, or an act that says why it cannot be taken */
  function firstAct(holder: Element | null | undefined): HTMLElement | null {
    return holder?.querySelector<HTMLElement>('button, [aria-disabled]') ?? null;
  }

  /**
   * Decides one conflict: of an answer, a comment or the evidence. The decided conflict leaves the page together with the
   * button that was pressed, so the focus moves on to the first act of the conflict now in its place, else of the last
   * one, else to the save act (as `ConflictPanel` decides a field), and never falls to the page.
   *
   * @param event the press, whose button names the conflict that was decided
   */
  function decide(key: string, keep: 'own' | 'other', event: MouseEvent) {
    const conflicts = () => [...(sheetEl?.querySelectorAll('.conflict') ?? [])];
    const pressed = (event.currentTarget as Element | null)?.closest('.conflict') ?? null;
    const index = pressed ? conflicts().indexOf(pressed) : -1;
    controller.resolve(key, keep);
    void focusAfter(
      () => {
        const rows = conflicts();
        return firstAct(rows[Math.min(Math.max(index, 0), rows.length - 1)]);
      },
      () => firstAct(statusEl),
    );
  }

  /** @returns how a move between questions scrolls: at once when the person asks for reduced motion, else smoothly */
  function scrollBehavior(): ScrollBehavior {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  /** Whether the controls refuse a change: the sheet is read-only, or the departure for the provider has begun. */
  let locked = $derived(readonly || controller.leaving);
  let target = $derived(scope?.targets[practiceId]?.target ?? null);
  let dirty = $derived(controller.dirty);

  /** The answer a question shows: the own change, else what was saved for everyone, else what was loaded. */
  function answerOf(id: string): number | null {
    return (
      (controller.fieldValue(`${id}/answer`, loaded[id]?.answer ?? null) as number | null) ?? null
    );
  }

  /** The evidence links the page shows: the own change, else what was saved for everyone, else what was loaded. */
  let evidence = $derived(
    (controller.fieldValue(EVIDENCE_KEY, assessment?.evidence?.[practiceId] ?? []) as
      SammEvidenceLink[] | null) ?? [],
  );

  function setEvidence(links: SammEvidenceLink[]) {
    if (locked) return;
    controller.change(EVIDENCE_KEY, links);
  }

  /** What a refusal of the draft or the save says about the evidence of this practice. */
  let evidenceErrors = $derived(evidenceErrorsOf(controller.errors, practiceId));

  /** @param links a list of evidence links @returns the titles of its links, for the sentence of a conflict */
  function titlesOf(links: unknown): string {
    return Array.isArray(links)
      ? formatList(
          (links as SammEvidenceLink[]).map((link) => link.title),
          $currentLocale,
        )
      : '';
  }

  function commentOf(id: string): string {
    return (
      (controller.fieldValue(`${id}/comment`, loaded[id]?.comment) as string | null | undefined) ??
      ''
    );
  }

  let shown = $derived.by(() => {
    const answers: Record<string, { answer: number | null }> = {};
    for (const question of questions) answers[question.id] = { answer: answerOf(question.id) };
    return answers;
  });
  let score = $derived(practice ? practiceScore({ [practiceId]: shown }, practice) : null);

  // The work on the sheet belongs to one practice of one assessment: when either changes, the controller keeps unsaved
  // changes as the draft of the document they were made on and starts fresh. It runs before the sheet is drawn, so the
  // first draw already knows the rights and the loaded version.
  $effect.pre(() => {
    const part = assessment?.parts[practiceId];
    const next: DocumentSnapshot | null = assessment
      ? {
          document: assessment.id,
          part: practiceId,
          blob: part?.blob ?? '',
          savedBy: part?.savedBy ?? null,
          frozen: assessment.state === 'released',
          canEdit,
        }
      : null;
    untrack(() => controller.sync(next));
  });

  // Another practice: the marks and the question in focus start fresh too.
  let shownFor = '';
  $effect(() => {
    const owner = `${assessment?.id ?? ''}/${practiceId}`;
    if (owner === shownFor) return;
    shownFor = owner;
    changedBy = {};
    active = 0;
  });

  function setAnswer(id: string, value: number | null) {
    if (locked) return;
    controller.change(`${id}/answer`, value);
  }

  function setComment(id: string, text: string) {
    if (locked) return;
    controller.change(`${id}/comment`, text);
  }

  /** The conflicts of one question: its answer first, then its comment. */
  function conflictsOf(
    id: string,
  ): { key: string; testKey: string; field: 'answer' | 'comment'; conflict: ConflictField }[] {
    return [
      { key: `${id}/answer`, testKey: id, field: 'answer' as const },
      { key: `${id}/comment`, testKey: `${id}-comment`, field: 'comment' as const },
    ].flatMap((entry) => {
      const conflict = controller.conflicts[entry.key];
      return conflict ? [{ ...entry, conflict }] : [];
    });
  }

  let open = $derived(controller.open);

  // The errors of a refused save or draft, at the control of the answer or the comment they name. An error that names
  // no control of this sheet is the notice's: it already says that entries are not valid.
  let fieldErrors = $derived.by(() => {
    const byKey: Record<string, string> = {};
    for (const entry of controller.errors ?? []) {
      byKey[SAMM_KEYS.keyOf(entry.pointer)] ??= $t(errorKey(entry.code));
    }
    return byKey;
  });

  function answerText(question: SammQuestion, value: unknown): string {
    return (
      question.answers.find((option) => option.value === value)?.text ?? $t('practice.unanswered')
    );
  }

  let label = $derived(
    saveLabel(
      controller,
      $t,
      $currentLocale,
      readonly
        ? assessment?.state === 'released'
          ? $t('save.read-only.released')
          : $t('save.read-only.right')
        : null,
      $now,
    ),
  );

  /** @param digit the key 1 to 4: answers the question in focus with that answer */
  function answerByKey(digit: number) {
    const question = questions[active];
    const option = question?.answers[digit - 1];
    if (question && option) setAnswer(question.id, option.value);
  }

  /** @param step one question on (`j`) or back (`k`): moves the focus to its answer */
  function moveQuestion(step: number) {
    const next = Math.max(0, Math.min(questions.length - 1, active + step));
    active = next;
    const element = questionElements[next];
    const radio =
      element?.querySelector<HTMLInputElement>('input[type="radio"]:checked') ??
      element?.querySelector<HTMLInputElement>('input[type="radio"]');
    radio?.focus();
    element?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior() });
  }

  // The keys of the sheet are the registry's sheet scope, bound to the sheet: they act only while the focus is in it,
  // outside a text field and an open dialog, and without Ctrl, Cmd or Alt (`shortcuts.ts`). The answer keys rest while
  // the sheet cannot be changed. Shift+J and Shift+K follow the pager's links, which are the acts of their bindings.
  // The save key is the save act's own (`Button shortcut`).
  $effect(() => {
    if (!sheetEl) return;
    return shortcutScope(
      'sheet',
      () => ({
        ...(questions.length === 0
          ? {}
          : {
              answer: locked
                ? undefined
                : (_event: KeyboardEvent, digit?: number) => answerByKey(digit ?? 0),
              'question-next': () => moveQuestion(1),
              'question-previous': () => moveQuestion(-1),
            }),
        'practice-next': next ? () => void runAct('practice-next') : undefined,
        'practice-previous': previous ? () => void runAct('practice-previous') : undefined,
      }),
      sheetEl,
    );
  });

  let order = $derived(model ? practicesInOrder(model) : []);
  let position = $derived(order.findIndex((item) => item.practice.id === practiceId));
  let previous = $derived(position > 0 ? order[position - 1].practice : null);
  let next = $derived(
    position >= 0 && position < order.length - 1 ? order[position + 1].practice : null,
  );
  let base = $derived(
    scope && assessment ? `/samm/scope/${scope.id}/assessment/${assessment.slug}` : '',
  );

  // Closing the sheet keeps every unsaved change as a draft, whether or not a draft timer is still running.
  onDestroy(() => controller.destroy());
</script>

{#if !assessment || !model || !practice || !entry || !score}
  {#if waiting(scope && 'scope', assessment && 'assessment', model && 'model')}
    <Sheet><p class="muted">{$t('common.loading')}</p></Sheet>
  {/if}
{:else}
  <Sheet testId="practice-sheet" marginLabel={$t('sheet.margin')}>
    <div data-practice-sheet bind:this={sheetEl}>
      <SheetHead
        kind="practice"
        kindLabel={$t('kind.practice-of', { fn: entry.fn.name })}
        title={practice.name}
        lede={practice.description}
        lang={modelLang}
        size="title"
        facts={[
          { term: $t('samm.fact.assessment'), value: assessment.title },
          {
            term: $t('samm.fact.answered'),
            value: $t('samm.answered', { count: score.answered, total: score.questions }),
          },
        ]}
      >
        {#snippet state()}
          <StatusLabel
            tone={stateTone(assessment.state)}
            label={$t(`workflow.${assessment.state}`)}
          />
        {/snippet}
      </SheetHead>

      <StepUpDialog
        handler={controller.stepUp}
        lede={$t('stepup.lede.save', { title: assessment.title })}
        actLabel={$t('practice.save')}
        icon="act.save"
        testId="practice"
      />

      {#if controller.failure}
        <div class="notice"><Notice tone="danger" title={$t(controller.failure)} live /></div>
      {/if}
      {#if open > 0}
        <div class="notice">
          <Notice
            tone="attention"
            title={$t('practice.conflict.title', { count: open })}
            body={$t('practice.conflict.body')}
            live
          />
        </div>
      {/if}

      {#each practice.streams as stream (stream.letter)}
        <section class="stream" aria-labelledby="stream-{stream.letter}">
          <header class="stream__head">
            <h2 class="stream__title" id="stream-{stream.letter}">
              <span class="stream__letter">{$t('practice.stream', { letter: stream.letter })}</span>
              <span lang={modelLang}>{stream.name}</span>
            </h2>
            <ScoreMeter
              value={score.streams[stream.letter === 'B' ? 1 : 0]}
              text={formatScore(score.streams[stream.letter === 'B' ? 1 : 0], $currentLocale)}
              label={$t('practice.stream-score', {
                letter: stream.letter,
                score: formatScore(score.streams[stream.letter === 'B' ? 1 : 0], $currentLocale),
              })}
            />
          </header>
          <ol class="questions">
            {#each stream.questions as question (question.id)}
              {@const index = questions.indexOf(question)}
              {@const questionConflicts = conflictsOf(question.id)}
              <li
                class={[
                  'question',
                  active === index && 'question--active',
                  questionConflicts.length > 0 && 'question--conflict',
                ]}
                bind:this={questionElements[index]}
                onfocusin={() => (active = index)}
                data-question={question.id}
              >
                <span class="question__level" aria-hidden="true">{question.level}</span>
                <div class="question__body">
                  <p class="question__activity">
                    {$t('practice.level', { level: question.level })}
                    <span class="question__activity-name" lang={modelLang}>{question.activity}</span
                    >
                  </p>
                  <p class="question__text" id="q-{question.id}" lang={modelLang}>
                    {question.text}
                  </p>
                  {#if changedBy[question.id] && loaded[question.id]}
                    <p class="question__changed">
                      {$t('practice.changed-by', { name: changedBy[question.id] })}
                    </p>
                  {/if}
                  <AnswerScale
                    labelledby="q-{question.id}"
                    options={question.answers}
                    value={answerOf(question.id)}
                    onchange={(value) => setAnswer(question.id, value)}
                    readonly={locked}
                    hints={$keyHints && active === index}
                    error={fieldErrors[`${question.id}/answer`] ?? null}
                    testId="answer-{question.id}"
                    lang={modelLang}
                  />
                  {#each questionConflicts as { key, testKey, field, conflict } (key)}
                    <div class="conflict" data-testid="conflict-{testKey}">
                      <p class="conflict__text">
                        {$t(
                          field === 'comment'
                            ? 'practice.conflict.comment'
                            : 'practice.conflict.field',
                          {
                            name: conflict.by.name,
                            other:
                              field === 'comment'
                                ? String(conflict.other ?? '')
                                : answerText(question, conflict.other),
                            own:
                              field === 'comment'
                                ? String(conflict.own ?? '')
                                : answerText(question, conflict.own),
                          },
                        )}
                      </p>
                      <div class="conflict__acts">
                        <Button
                          onclick={(event) => decide(key, 'own', event)}
                          disabledReason={controller.locked ? $t('practice.conflict.locked') : null}
                        >
                          {$t('practice.conflict.keep-own')}
                        </Button>
                        <Button
                          onclick={(event) => decide(key, 'other', event)}
                          disabledReason={controller.locked ? $t('practice.conflict.locked') : null}
                        >
                          {$t(
                            field === 'comment'
                              ? 'practice.conflict.take-other-comment'
                              : 'practice.conflict.take-other',
                            { name: conflict.by.name },
                          )}
                        </Button>
                      </div>
                    </div>
                  {/each}
                  <div class="question__more">
                    <Disclosure>
                      {#snippet summary()}{$t('practice.quality')}{/snippet}
                      <ul class="quality" lang={modelLang}>
                        {#each question.quality as criterion (criterion)}
                          <li>{criterion}</li>
                        {/each}
                      </ul>
                    </Disclosure>
                    {#if !locked || commentOf(question.id) !== ''}
                      <Disclosure open={commentOf(question.id) !== ''}>
                        {#snippet summary()}{commentOf(question.id) !== ''
                            ? $t('practice.comment')
                            : $t('practice.comment.add')}{/snippet}
                        {#if locked}
                          <AsciiDocView
                            source={commentOf(question.id)}
                            fallback
                            testId="comment-{question.id}"
                          />
                        {:else}
                          <AsciiDocField
                            label={$t('practice.comment')}
                            hint={[$t('field.free-text.hint'), $t('practice.comment.format')]}
                            value={commentOf(question.id)}
                            error={fieldErrors[`${question.id}/comment`] ?? null}
                            onchange={(next) => setComment(question.id, next ?? '')}
                            testId="comment-{question.id}"
                          />
                        {/if}
                      </Disclosure>
                    {/if}
                  </div>
                </div>
              </li>
            {/each}
          </ol>
        </section>
      {/each}

      {#if !locked || evidence.length > 0}
        <section class="stream evidence" aria-labelledby="evidence-title" data-testid="evidence">
          <header class="stream__head">
            <h2 class="stream__title" id="evidence-title">{$t('samm.evidence.heading')}</h2>
          </header>
          <p class="evidence__lede">{$t('samm.evidence.lede')}</p>
          {#if controller.conflicts[EVIDENCE_KEY]}
            {@const conflict = controller.conflicts[EVIDENCE_KEY]}
            <div class="conflict" data-testid="conflict-evidence">
              <p class="conflict__text">
                {$t('samm.evidence.conflict', {
                  name: conflict.by.name,
                  other: titlesOf(conflict.other) || $t('samm.evidence.conflict.none'),
                  own: titlesOf(conflict.own) || $t('samm.evidence.conflict.none'),
                })}
              </p>
              <div class="conflict__acts">
                <Button
                  onclick={(event) => decide(EVIDENCE_KEY, 'own', event)}
                  disabledReason={controller.locked ? $t('practice.conflict.locked') : null}
                >
                  {$t('practice.conflict.keep-own')}
                </Button>
                <Button
                  onclick={(event) => decide(EVIDENCE_KEY, 'other', event)}
                  disabledReason={controller.locked ? $t('practice.conflict.locked') : null}
                >
                  {$t('samm.evidence.conflict.take-other', { name: conflict.by.name })}
                </Button>
              </div>
            </div>
          {/if}
          <EvidenceEditor
            links={evidence}
            {questions}
            readonly={locked}
            errors={evidenceErrors}
            onchange={setEvidence}
            testId="evidence-editor"
            lang={modelLang}
          />
        </section>
      {/if}

      <nav class="pager" aria-label={$t('practice.pager')}>
        {#if previous}
          <Link
            href="{base}/practice/{previous.id}"
            look="secondary"
            shortcut="practice-previous"
            data-testid="practice-previous">{$t('practice.previous', { name: previous.name })}</Link
          >
        {:else}
          <span></span>
        {/if}
        {#if next}
          <Link
            href="{base}/practice/{next.id}"
            look="secondary"
            shortcut="practice-next"
            data-testid="practice-next">{$t('practice.next', { name: next.name })}</Link
          >
        {/if}
      </nav>
    </div>

    {#snippet status()}
      <div class="status" bind:this={statusEl}>
        <SaveState
          state={readonly ? 'read-only' : controller.saveState}
          {label}
          testId="save-state"
        />
        {#if frozen && canEdit && scope}
          <!-- The way on from a frozen assessment: a new one (rest-api.adoc, SAMM Requests, A Frozen Assessment). -->
          <Link
            href="/samm/scope/{scope.id}/assessment/new"
            look="primary"
            data-testid="start-new-assessment"
          >
            {$t('samm.frozen.start')}
          </Link>
        {:else if !readonly}
          <Button
            variant="primary"
            icon="act.save"
            fill
            reasonAlign="start"
            busy={controller.saveState === 'saving'}
            onclick={() => void controller.save()}
            shortcut="save"
            disabledReason={open > 0
              ? $t('practice.save.resolve-first', { count: open })
              : dirty
                ? null
                : $t('practice.save.nothing')}
            data-testid="save-everyone"
          >
            {$t('practice.save')}
          </Button>
        {/if}
      </div>
    {/snippet}

    {#snippet margin()}
      <div class="margin">
        {#if !readonly}
          <p class="margin__note">{$t('practice.save.note')}</p>
        {/if}
        <section class="margin__block">
          <h2 class="margin__title">{$t('practice.score')}</h2>
          <p class="margin__figure">
            {formatScore(score.score, $currentLocale)}<span class="margin__scale"> / 3</span>
          </p>
          <ScoreMeter
            value={score.score}
            {target}
            tone={target !== null && score.score < target ? 'attention' : 'ink'}
            text={target === null
              ? ''
              : $t('samm.target.short', { target: formatScore(target, $currentLocale) })}
            label={target === null
              ? $t('samm.score.of', { score: formatScore(score.score, $currentLocale) })
              : $t('samm.score.of-target', {
                  score: formatScore(score.score, $currentLocale),
                  target: formatScore(target, $currentLocale),
                })}
          />
        </section>
        {#if !readonly}
          <section class="margin__block">
            <h2 class="margin__title">{$t('practice.keys')}</h2>
            <p class="margin__note">{$t('practice.keys.body')}</p>
            <Toggle
              label={$t('practice.keys.show')}
              checked={$keyHints}
              onchange={setKeyHints}
              testId="key-hints"
            />
          </section>
        {/if}
        <section class="margin__block">
          <h2 class="margin__title">{$t('sheet.history')}</h2>
          <HistoryList
            entries={historyEntries(
              assessment.history.filter((line) => line.part === practiceId),
              model,
              $t,
              $currentLocale,
              $now,
            )}
            label={$t('sheet.history')}
          />
          {#if !assessment.history.some((line) => line.part === practiceId)}
            <p class="margin__note">{$t('practice.history.none')}</p>
          {/if}
        </section>
      </div>
    {/snippet}
  </Sheet>
{/if}

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .notice {
    margin-block-end: var(--space-6);
  }

  .stream + .stream {
    margin-block-start: var(--space-12);
  }

  .stream__head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2) var(--space-6);
    padding-block-end: var(--space-3);
    margin-block-end: var(--space-2);
    border-block-end: 2px solid var(--color-text-primary);
  }

  .stream__head :global(.meter) {
    inline-size: 12rem;
  }

  .stream__title {
    display: flex;
    flex-direction: column;
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .stream__letter {
    font-family: var(--font-sans);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
  }

  .questions {
    container: questions / inline-size;
    list-style: none;
  }

  .evidence__lede {
    max-inline-size: var(--measure);
    margin-block: var(--space-3);
    color: var(--color-text-secondary);
  }

  .question {
    position: relative;
    display: grid;
    grid-template-columns: 2.5rem minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: var(--space-6);
    border-block-end: 1px solid var(--color-border);
    scroll-margin-block: 96px;
  }

  .question::before {
    content: '';
    position: absolute;
    inset-block: var(--space-4);
    inset-inline-start: -16px;
    inline-size: 3px;
    border-radius: 2px;
    background-color: transparent;
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  .question--active::before {
    background-color: var(--color-brand);
  }

  .question--conflict::before {
    background-color: var(--color-attention);
  }

  .question__level {
    font-family: var(--font-serif);
    font-size: var(--text-3xl);
    line-height: 1;
    font-weight: var(--weight-regular);
    color: var(--color-text-muted);
    text-align: center;
    font-feature-settings: 'lnum' 1;
  }

  .question__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-inline-size: 0;
  }

  .question__activity {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
  }

  .question__activity-name {
    margin-inline-start: var(--space-2);
    font-weight: var(--weight-regular);
  }

  .question__text {
    max-inline-size: var(--measure);
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    color: var(--color-text-primary);
  }

  .question__changed {
    font-size: var(--text-sm);
    color: var(--color-running);
  }

  .question__more {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-6);
  }

  .question__more > :global(*) {
    flex: 1 1 16rem;
  }

  .quality {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding-inline-start: var(--space-4);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .conflict {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-attention);
    border-radius: var(--radius-md);
    background-color: var(--color-attention-subtle);
  }

  .conflict__text {
    font-size: var(--text-sm);
  }

  .conflict__acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .pager {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-3);
    margin-block-start: var(--space-10);
  }

  .status {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    align-items: center;
    gap: var(--space-3);
  }

  .margin {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
  }

  .margin__block {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }

  .margin__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .margin__note {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  .margin__figure {
    font-family: var(--font-serif);
    font-size: var(--text-3xl);
    line-height: var(--line-height-3xl);
    font-weight: var(--weight-semibold);
    font-feature-settings: 'tnum' 1;
  }

  .margin__scale {
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-weight: var(--weight-regular);
    color: var(--color-text-muted);
  }

  /* A narrow column of questions, whatever the window: the level leaves its gutter and the question takes the width. */
  @container questions (max-width: 37.4375rem) {
    .question {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-2);
    }

    .question__level {
      display: none;
    }
  }
</style>
