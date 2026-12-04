<script lang="ts">
  import { onDestroy } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import Notice from '../../components/Notice.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey } from '../../api/errors';
  import type { RepositoryDeleted } from '../../api/types';
  import { stepUpMethodOf } from '../../access/access';
  import { rememberDeletion, retentionWords, type ExpiredItem } from '../../configuration/expired';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { StepUpHandler } from '../../stepup/stepUp';
  import StepUpDialog from '../../stepup/StepUpDialog.svelte';
  import { status } from '../../stores/app';

  /**
   * The confirmation of the deletion of a repository whose retention has ended (UC-OPS-4, AUN-DP-4; rest-api.adoc, Expired
   * Repositories; decided provisionally, point 123). It names the repository and says what the deletion does and what it leaves
   * to the operator, and the act is the person's confirmation: the request carries it, and asks the person's identity once more
   * when the installation asks for that. The deletion cannot be undone, so the act is the danger act and the way out stands first.
   *
   * What the server answers is told in words: a repository whose retention has not ended after all, one that is no longer
   * served, a Git server that cannot be reached. The first two make the list the page shows stale, so `onstale` asks the page
   * to read it again.
   */
  interface Props {
    /** The repository to delete; `null` while none is chosen. */
    item: ExpiredItem | null;
    /** Whether the dialog is open, bindable. */
    open?: boolean;
    /** Whether the person comes back from confirming their identity: the note says that one more act finishes it. */
    returned?: boolean;
    /** Called when the repository was deleted. */
    ondeleted: (deleted: RepositoryDeleted) => void;
    /** Called when the list the page shows is no longer true: the repository is gone or has not expired. */
    onstale: () => void;
  }

  let { item, open = $bindable(false), returned = false, ondeleted, onstale }: Props = $props();

  /** What the last attempt came to; `null` before one. */
  type Failure =
    | { kind: 'not-expired'; endsOn: string | null }
    | { kind: 'not-found' }
    | { kind: 'git' }
    | { kind: 'other'; key: string };
  let failure = $state<Failure | null>(null);
  let working = $state(false);
  /**
   * The repository whose deletion is under way: while a request runs, this is the only repository the dialog shows, names in the
   * password question and remembers for the return, whatever `item` says meanwhile. The page may close the dialog and ask about
   * another repository while the request runs; the answer then does not belong to the other one.
   */
  let running = $state<ExpiredItem | null>(null);
  let shown = $derived(running ?? item);

  // The app may leave for the confirmation of the identity: the dialog is opened again on the return (`takeDeletion`).
  const stepUp = new StepUpHandler(apiClient, undefined, async () => {
    if (running) rememberDeletion(running.repository);
  });
  const stepUpState = stepUp.state;
  onDestroy(() => stepUp.cancel());

  /** Each question starts without the answer of the earlier one: the answer goes when the dialog closes. */
  function closed(): void {
    failure = null;
  }

  let confirms = $derived(stepUpMethodOf($status) !== 'off');

  async function remove(): Promise<void> {
    if (working || !item) return;
    const alias = item.repository;
    running = item;
    working = true;
    failure = null;
    /**
     * @returns whether the dialog still stands open and asks about the repository of this request: only then the answer is
     * told in it, so a closed dialog opens again without it
     */
    const asks = () => open && item?.repository === alias;
    try {
      const result = await stepUp.run((password) => apiClient.deleteRepository(alias, password));
      if (result.status === 'done') {
        if (asks()) open = false;
        ondeleted(result.value);
        return;
      }
      if (result.status !== 'refused') return;
      const error = result.error;
      if (error.outcome === 'NOT_EXPIRED') {
        const endsOn = error.details.endsOn;
        if (asks()) {
          failure = { kind: 'not-expired', endsOn: typeof endsOn === 'string' ? endsOn : null };
        }
        onstale();
      } else if (error.outcome === 'NOT_FOUND') {
        if (asks()) failure = { kind: 'not-found' };
        onstale();
      } else if (error.outcome === 'GIT_UNAVAILABLE') {
        if (asks()) failure = { kind: 'git' };
      } else if (asks()) {
        failure = { kind: 'other', key: errorMessageKey(error) };
      }
    } finally {
      working = false;
      running = null;
    }
  }
</script>

<StepUpDialog
  handler={stepUp}
  lede={$t('expired.password.lede', { repository: shown?.repository ?? '' })}
  actLabel={$t('expired.act')}
  testId="expired"
/>

<Dialog
  bind:open
  title={$t('expired.title', { repository: shown?.repository ?? '' })}
  closeLabel={$t('common.close')}
  onclose={closed}
>
  {#if shown}
    <div class="confirm" data-testid="expired-dialog">
      <dl class="facts">
        <dt>{$t('expired.facts.repository')}</dt>
        <dd>{shown.repository}</dd>
        <dt>{$t('expired.facts.retention')}</dt>
        <dd>{retentionWords(shown, $currentLocale, $t)}</dd>
        {#if failure?.kind !== 'not-expired'}
          <!-- The server knows better: a retention that has not ended after all has no day it ended on. -->
          <dt>{$t('expired.facts.ended')}</dt>
          <dd>{formatDate(shown.due, $currentLocale, 'long')}</dd>
        {/if}
      </dl>
      <p>{$t('expired.leaves')}</p>
      <p>{$t('expired.operator')}</p>
      <p>{$t('expired.irreversible')}</p>
      {#if confirms}
        <p class="confirm__line">{$t('expired.confirm-identity')}</p>
      {/if}
      {#if returned && failure === null}
        <div data-testid="expired-returned">
          <Notice tone="info" title={$t('expired.returned')} live />
        </div>
      {/if}
      {#if failure}
        <div data-testid="expired-failure" data-kind={failure.kind}>
          {#if failure.kind === 'not-expired'}
            <Notice
              tone="attention"
              title={failure.endsOn
                ? $t('expired.not-expired.title', {
                    date: formatDate(failure.endsOn, $currentLocale, 'long'),
                  })
                : $t('expired.not-expired.title-unknown')}
              body={$t('expired.nothing-deleted')}
              live
            />
          {:else if failure.kind === 'not-found'}
            <Notice
              tone="attention"
              title={$t('expired.not-found.title')}
              body={$t('expired.not-found.body')}
              live
            />
          {:else if failure.kind === 'git'}
            <Notice
              tone="danger"
              title={$t('expired.git-unavailable.title')}
              body={$t('expired.nothing-deleted')}
              live
            />
          {:else}
            <Notice
              tone="danger"
              title={$t(failure.key)}
              body={$t('expired.nothing-deleted')}
              live
            />
          {/if}
        </div>
      {/if}
      <div class="confirm__acts">
        <Button onclick={() => (open = false)} data-testid="expired-back">
          {$t('expired.back')}
        </Button>
        {#if failure?.kind !== 'not-expired' && failure?.kind !== 'not-found'}
          <Button
            variant="danger"
            busy={working || $stepUpState.working}
            onclick={() => void remove()}
            data-testid="expired-act"
          >
            {$t('expired.act')}
          </Button>
        {/if}
      </div>
    </div>
  {/if}
</Dialog>

<style>
  .confirm {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .facts {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: var(--space-1) var(--space-4);
    font-size: var(--text-sm);
  }

  .facts dt {
    color: var(--color-text-secondary);
  }

  .facts dd {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .confirm__line {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .confirm__acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-3);
    margin-block-start: var(--space-3);
  }
</style>
