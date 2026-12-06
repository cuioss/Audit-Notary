<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Chip from '../../components/Chip.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Icon from '../../components/Icon.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError, readFailureKey } from '../../api/errors';
  import { stepUpMethodOf } from '../../access/access';
  import type {
    Activated,
    ActiveVersion,
    Compatibility,
    Definition,
    DefinitionDiff,
    DefinitionProblem,
  } from '../../api/types';
  import {
    rememberAcknowledgement,
    reportTotals,
    sortRefusal,
    takeAcknowledgement,
    type Refusal,
  } from '../../categories/activation';
  import { definitionGroups, valueText } from '../../categories/diff';
  import { activateAddress, editAddress, fileWords, isChangeable } from '../../categories/model';
  import { placeText, problemText } from '../../categories/problems';
  import { parseProperties } from '../../categories/properties';
  import { categoryName, fieldLabel, kindName } from '../../documents/categories';
  import { focusAfter } from '../../focus';
  import { formatDateTime, formatList } from '../../format';
  import { currentLocale, hasMessage, messagesStore, t } from '../../i18n';
  import { StepUpHandler } from '../../stepup/stepUp';
  import StepUpDialog from '../../stepup/StepUpDialog.svelte';
  import { status } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import WizardPage from '../../templates/WizardPage.svelte';
  import DiffRecord from '../documents/DiffRecord.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import CompatibilityReport from './CompatibilityReport.svelte';

  /**
   * The review of an activation (UC-KND-4; `/categories/{category}/activate`): what changes in the files of the category
   * against the active version, the saved documents that would fail the new form (the ones that are not released apart from
   * the released ones, which are never changed), and the act *Activate*. The step-up comes last: the server confirms the
   * identity only for an activation that would be made, so the first request is sent without asking and the confirmation is
   * the step-up handler's (decided provisionally, points 112 and 113).
   *
   * Documents that would fail are a confirmation, not a block: the server answers `DOCUMENTS_WOULD_FAIL` with the counts, the
   * page asks, and the same request is sent again with `acknowledgeFailing`. Another activation that came first
   * (`OVERTAKEN`) is told in words with who and when; the draft is kept and the review is read again against the new
   * version. A new category stays off, and so does a document type the draft added to a category that is on.
   */
  interface Props {
    /** The values of the address: `category`. */
    params: Record<string, string>;
  }

  let { params }: Props = $props();

  const id = untrack(() => params.category);

  let definition = $state<Definition | null>(null);
  let diff = $state<DefinitionDiff | null>(null);
  let report = $state<Compatibility | null>(null);
  let missing = $state(false);
  let failure = $state<string | null>(null);
  let refusal = $state<Refusal | null>(null);
  let done = $state<Activated | null>(null);
  let working = $state(false);
  let asking = $state(false);
  let counts = $state({ failing: 0, released: 0 });
  /** The notice of the activation made: it takes the focus once the activation is done. */
  let doneNotice: HTMLElement | undefined = $state();
  /** Whether the failing documents were acknowledged in this visit: the request after the question carries it. */
  let acknowledged = false;
  let firstRead = true;

  // The step-up handler decides whether the activation asks and how (UC-ACC-3); the page keeps the activation's own outcomes.
  const stepUp = new StepUpHandler(apiClient, undefined, async () => {
    // The app leaves for the confirmation of the identity: what the person confirmed here is kept for their return.
    if (acknowledged && definition?.draft) rememberAcknowledgement(id, definition.draft.at);
  });
  const stepUpState = stepUp.state;
  /** Whether the page is gone: an activation that ends later moves no focus, neither here nor on a page in its place. */
  let destroyed = false;
  onDestroy(() => {
    destroyed = true;
    latest += 1;
    stepUp.cancel();
    breadcrumb.set([]);
  });

  /** The number of the latest read of the review; the answer of an older one is dropped. */
  let latest = 0;

  async function read(): Promise<void> {
    const ticket = ++latest;
    let loaded: Definition;
    try {
      loaded = await apiClient.getDefinition(id);
    } catch (error) {
      if (ticket !== latest) return;
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'FORBIDDEN')) {
        missing = true;
      } else {
        failure = readFailureKey(error, 'page');
      }
      return;
    }
    if (ticket !== latest) return;
    if (firstRead) {
      // The person who confirmed the failing documents and went to confirm their identity is not asked again.
      acknowledged = takeAcknowledgement(id, loaded.draft?.at ?? null);
    }
    firstRead = false;
    if (!isChangeable(loaded)) {
      // A delivered category has no draft to review: nothing is asked of the server.
      definition = loaded;
      failure = null;
      return;
    }
    const [changed, compat] = await Promise.allSettled([
      apiClient.getDefinitionDiff(id),
      apiClient.getCompatibility(id),
    ]);
    if (ticket !== latest) return;
    definition = loaded;
    if (changed.status === 'rejected' || compat.status === 'rejected') {
      failure = readFailureKey(
        changed.status === 'rejected' ? changed.reason : (compat as PromiseRejectedResult).reason,
        'page',
      );
      return;
    }
    failure = null;
    diff = changed.value;
    report = compat.value;
  }

  onMount(() => {
    void read();
  });

  let changeable = $derived(definition ? isChangeable(definition) : false);
  let ready = $derived(definition !== null && (!changeable || (diff !== null && report !== null)));
  let totals = $derived(reportTotals(report));
  let changes = $derived(diff?.sections.length ?? 0);

  /** The texts the draft has typed, for the names of the document types and the fields. */
  let words = $derived.by(() => {
    const files = definition?.files.filter((file) => file.type === 'messages') ?? [];
    const own = files.find((file) => file.language === $currentLocale) ?? files[0];
    return { ...$messagesStore, ...(own ? parseProperties(own.content) : {}) };
  });
  const languageName = (code: string) =>
    hasMessage(`definition.language.${code}`) ? $t(`definition.language.${code}`) : code;

  /** The words of a file by its path; a path the definition does not have is shown as it is. */
  function nameOf(path: string): string {
    const file = definition?.files.find((candidate) => candidate.path === path);
    if (!file) return path;
    const named = fileWords(file, (kind) => kindName(words, id, kind), languageName);
    return $t(named.key, named.params);
  }

  let groups = $derived(
    diff
      ? definitionGroups(diff, nameOf, $t, {
          category: id,
          messages: words,
          fileOf: (path) => {
            const file = definition?.files.find((candidate) => candidate.path === path);
            return file ? { type: file.type, kind: file.kind ?? null } : null;
          },
          kindName: (kind) => kindName(words, id, kind),
        })
      : [],
  );

  /** Why the activation cannot be taken now; `null` when it can. */
  let unavailable = $derived.by(() => {
    if (!ready) return $t('common.loading');
    if (!changeable) return $t('activation.unavailable.delivered');
    if (!definition?.draft) return $t('activation.unavailable.no-draft');
    if (changes === 0) return $t('activation.unavailable.no-changes');
    return null;
  });
  let confirms = $derived(stepUpMethodOf($status) !== 'off' && !unavailable);
  /** Whether the margin has anything to say: no heading and no empty strip stand over nothing. */
  let hasMargin = $derived(
    !!done || !!definition?.draft || changes > 0 || totals.released > 0 || confirms,
  );

  $effect(() => {
    breadcrumb.set(
      missing
        ? []
        : [
            { label: categoryName(words, id), href: editAddress(id) },
            { label: $t('activation.crumb'), href: activateAddress(id) },
          ],
    );
  });

  async function activate(acknowledge: boolean): Promise<void> {
    if (working || done || !definition?.draft) return;
    working = true;
    refusal = null;
    const draft = definition.draft.at;
    try {
      const result = await stepUp.run((password) =>
        apiClient.activateDefinition(id, draft, acknowledge, password),
      );
      if (result.status === 'done') {
        done = result.value;
        // Activate is gone with the activation: the notice of what was activated takes the focus, else the page's title.
        // A page that is gone meanwhile moves nothing: the title the selector would find is the one of the page that
        // took its place, where the person works now.
        if (destroyed) return;
        void focusAfter(
          () => (destroyed ? undefined : doneNotice),
          () => {
            if (destroyed) return undefined;
            const title = globalThis.document.querySelector<HTMLElement>(
              '[data-testid="activation-view"] h1',
            );
            if (title) title.tabIndex = -1;
            return title;
          },
        );
        return;
      }
      if (result.status !== 'refused') return;
      const sorted = sortRefusal(result.error);
      if (sorted.kind === 'confirm') {
        counts = { failing: sorted.failing, released: sorted.released };
        acknowledged = false;
        asking = true;
        return;
      }
      refusal = sorted;
      // What the person reviewed has changed under them: the review is read again, nothing was written.
      if (sorted.kind === 'changed' || sorted.kind === 'overtaken') {
        acknowledged = false;
        await read();
      }
    } finally {
      working = false;
    }
  }

  /** The person confirmed the documents that would fail: the activation is sent again, with their acknowledgement. */
  async function confirm(): Promise<void> {
    acknowledged = true;
    asking = false;
    await activate(true);
  }

  function problemName(problem: DefinitionProblem): string {
    return problemText(problem, $t, hasMessage, languageName);
  }
</script>

{#if missing}
  <NotFoundView />
{:else}
  <WizardPage
    wide
    title={!ready
      ? $t('activation.title.loading')
      : done
        ? $t('activation.done.title', { name: categoryName(words, id) })
        : $t('activation.title', { name: categoryName(words, id) })}
    intro={!ready ? '' : done ? $t('activation.done.intro') : $t('activation.intro')}
    testId="activation-view"
  >
    <StepUpDialog
      handler={stepUp}
      lede={$t('activation.password.lede', { name: categoryName(words, id) })}
      actLabel={$t('activation.act')}
      testId="activation"
    />
    {#if failure}
      <Notice tone="danger" title={$t(failure)} live />
    {:else if !ready}
      <p class="muted">{$t('common.loading')}</p>
    {:else}
      {#if refusal}
        <div class="refusal" data-testid="activation-refusal" data-kind={refusal.kind}>
          {#if refusal.kind === 'overtaken'}
            {@const active = refusal.active as ActiveVersion | null}
            <Notice
              tone="attention"
              title={active
                ? $t('activation.overtaken.title', {
                    name: active.by.name,
                    time: formatDateTime(active.at, $currentLocale),
                  })
                : $t('activation.overtaken.title-unknown')}
              body={$t('activation.overtaken.body')}
              live
            />
          {:else if refusal.kind === 'invalid'}
            <Notice
              tone="danger"
              title={$t('activation.invalid.title')}
              body={$t('activation.invalid.body')}
              live
            />
            <ul class="problems" data-testid="activation-problems">
              {#each refusal.problems as problem, index (index)}
                <li>
                  <Link href={editAddress(id, problem.file)} touchTarget>
                    {nameOf(problem.file)}
                  </Link>
                  {#if problem.line !== null}
                    <span class="problems__place">{placeText(problem, $t)}</span>
                  {/if}
                  {problemName(problem)}
                </li>
              {/each}
            </ul>
          {:else if refusal.kind === 'changed'}
            <Notice
              tone="attention"
              title={$t('activation.changed.title')}
              body={$t('activation.changed.body')}
              live
            />
          {:else if refusal.kind === 'git'}
            <Notice tone="danger" title={$t('activation.git-unavailable')} live />
          {:else if refusal.kind === 'no-draft'}
            <Notice tone="info" title={$t('activation.unavailable.no-draft')} live />
          {:else if refusal.kind === 'no-changes'}
            <Notice tone="info" title={$t('activation.unavailable.no-changes')} live />
          {:else if refusal.kind === 'delivered'}
            <Notice tone="info" title={$t('activation.unavailable.delivered')} live />
          {:else if refusal.kind === 'other'}
            <Notice tone="danger" title={$t(errorMessageKey(refusal.error))} live />
          {/if}
        </div>
      {/if}
      {#if done}
        <div data-testid="activation-done" tabindex="-1" bind:this={doneNotice}>
          <Notice
            tone="success"
            title={$t('activation.done.notice')}
            body={$t('activation.done.body', { time: formatDateTime(done.at, $currentLocale) })}
            live
          />
          {#if !done.enabled}
            <p class="done__off" data-testid="activation-stays-off">
              {$t('activation.done.off')}
            </p>
          {/if}
          {#if done.excludedKinds.length > 0}
            <p class="done__off" data-testid="activation-excluded">
              {$t('activation.done.excluded', {
                kinds: formatList(
                  done.excludedKinds.map((kind) => kindName(words, id, kind)),
                  $currentLocale,
                ),
              })}
            </p>
          {/if}
        </div>
      {/if}
      {#if !changeable}
        <div class="delivered" data-testid="activation-delivered">
          <Notice tone="info" title={$t('activation.unavailable.delivered')} />
          <div>
            <Link href={editAddress(id)} look="secondary" data-testid="activation-back">
              {$t('activation.back')}
            </Link>
          </div>
        </div>
      {:else}
        {#snippet margin()}
          <div class="margin">
            {#if done}
              <section class="margin__block">
                <h2 class="margin__title">{$t('activation.margin.version')}</h2>
                <!-- The saved state has no version number a person reads: its id stands as an id, beside its word. -->
                <p class="check" data-testid="activation-commit">
                  <Icon name="state.done" size={16} />
                  <span>{$t('activation.done.commit')}</span>
                  <Chip value={done.commit} />
                </p>
              </section>
            {:else}
              <section class="margin__block">
                <h2 class="margin__title">{$t('activation.check.title')}</h2>
                <ul class="checks" data-testid="activation-checks">
                  {#if definition?.draft}
                    <li class="check">
                      <Icon name="state.done" size={16} />
                      <span>
                        {$t('activation.check.draft', {
                          time: formatDateTime(definition.draft.at, $currentLocale),
                        })}
                      </span>
                    </li>
                  {/if}
                  {#if changes > 0}
                    <li class={['check', totals.failing > 0 && 'check--open']}>
                      <Icon name={totals.failing > 0 ? 'state.open' : 'state.done'} size={16} />
                      <span>
                        {totals.failing > 0
                          ? $t('activation.check.failing', { count: totals.failing })
                          : $t('activation.check.fine')}
                      </span>
                    </li>
                  {/if}
                  {#if totals.released > 0}
                    <li class="check">
                      <Icon name="state.seal" size={16} />
                      <span>{$t('activation.check.released', { count: totals.released })}</span>
                    </li>
                  {/if}
                  {#if confirms}
                    <li class="check">
                      <Icon name="state.lock" size={16} />
                      <span>{$t('activation.check.step-up')}</span>
                    </li>
                  {/if}
                </ul>
              </section>
            {/if}
          </div>
        {/snippet}
        <Sheet
          margin={hasMargin ? margin : undefined}
          marginLabel={$t('activation.margin')}
          testId="activation-sheet"
        >
          <section class="section" aria-labelledby="activation-changes">
            <h2 class="section__title" id="activation-changes">{$t('activation.changes.title')}</h2>
            {#if changes === 0}
              <div data-testid="activation-no-changes">
                <EmptyState
                  icon="state.na"
                  title={$t('activation.changes.none.title')}
                  body={$t('activation.changes.none.body')}
                />
              </div>
            {:else}
              <p class="section__lede">{$t('activation.changes.lede')}</p>
              <DiffRecord
                {groups}
                folded={!!done || groups.length > 3}
                shortLabels
                count={(count) => $t('activation.changes.count', { count })}
                testId="activation-record"
              >
                {#snippet value(change, side)}
                  <span class="value"
                    >{valueText(side === 'before' ? change.before : change.after)}</span
                  >
                {/snippet}
              </DiffRecord>
            {/if}
          </section>

          {#if report && report.kinds.length > 0}
            <section class="section" aria-labelledby="activation-documents">
              <h2 class="section__title" id="activation-documents">
                {$t('activation.report.title')}
              </h2>
              <p class="section__lede">{$t('activation.report.lede')}</p>
              <CompatibilityReport
                {report}
                kindName={(kind) => kindName(words, id, kind)}
                fieldName={(kind, pointer) => fieldLabel(words, id, kind, pointer)}
              />
            </section>
          {/if}

          {#snippet status()}
            <div class="acts">
              {#if done}
                <Link href={editAddress(id)} look="primary" fill wrap data-testid="activation-open">
                  {$t('activation.open')}
                </Link>
              {:else}
                <Button
                  variant="primary"
                  fill
                  wrap
                  reasonAlign="start"
                  busy={$stepUpState.working || working}
                  disabledReason={unavailable}
                  onclick={() => void activate(acknowledged)}
                  data-testid="activation-act"
                >
                  {$t('activation.act')}
                </Button>
                <Link
                  href={editAddress(id)}
                  look="secondary"
                  fill
                  wrap
                  data-testid="activation-back"
                >
                  {$t('activation.back')}
                </Link>
              {/if}
            </div>
          {/snippet}
        </Sheet>
      {/if}
    {/if}
  </WizardPage>

  <Dialog bind:open={asking} title={$t('activation.confirm.title')} closeLabel={$t('common.close')}>
    <div class="confirm" data-testid="activation-ack">
      <p>{$t('activation.confirm.failing', { count: counts.failing })}</p>
      <p>{$t('activation.confirm.stay')}</p>
      {#if counts.released > 0}
        <p>{$t('activation.confirm.released', { count: counts.released })}</p>
      {/if}
      <div class="confirm__acts">
        <Button onclick={() => (asking = false)} data-testid="activation-ack-back">
          {$t('activation.confirm.back')}
        </Button>
        <Button variant="primary" onclick={() => void confirm()} data-testid="activation-ack-act">
          {$t('activation.act')}
        </Button>
      </div>
    </div>
  </Dialog>
{/if}

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .section + .section {
    margin-block-start: var(--space-12);
  }

  .section__title {
    margin-block-end: var(--space-4);
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .section__lede {
    max-inline-size: var(--measure);
    margin-block-end: var(--space-4);
    color: var(--color-text-secondary);
  }

  .value {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /* A refusal and what follows from it (the problems of the draft) are one block, a line apart. */
  .refusal {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .problems {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-inline-start: var(--space-6);
    list-style: disc;
    font-size: var(--text-sm);
  }

  .problems__place {
    margin-inline: var(--space-2);
    font-weight: var(--weight-medium);
  }

  .delivered {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .done__off {
    max-inline-size: var(--measure);
    margin-block-start: var(--space-2);
    color: var(--color-text-secondary);
  }

  .acts {
    display: flex;
    flex-direction: column;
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
    gap: var(--space-3);
  }

  .margin__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .checks {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    list-style: none;
  }

  .check {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    color: var(--color-text-primary);
  }

  .check :global(.ui-icon) {
    margin-block-start: 1px;
    color: var(--color-success);
  }

  .check--open :global(.ui-icon) {
    color: var(--color-attention);
  }

  .confirm {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .confirm__acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-3);
    margin-block-start: var(--space-3);
  }
</style>
