<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';
  import { t } from '../i18n';
  import { guardLeaving } from './leave';

  /**
   * The question before a page is left while it holds what is stored nowhere (rest-api.adoc, Decided Provisionally, point
   * 11): a new scope or a new assessment, the targets of a scope not yet saved. It guards the moves inside the app and the
   * departure from it, and asks in a dialog of its own. Mount it once in the sheet that holds the content.
   */
  interface Props {
    /** Whether the page holds content that would be lost. */
    dirty: () => boolean;
    /** Whether a move to an address keeps the content because the page stays: such a move is not asked about. */
    stays?: (to: URL) => boolean;
  }

  let { dirty, stays }: Props = $props();

  let asking = $state(false);
  let proceed: (() => void) | null = null;

  guardLeaving(
    () => dirty(),
    (go) => {
      proceed = go;
      asking = true;
    },
    (to) => stays?.(to) ?? false,
  );

  function leave() {
    asking = false;
    proceed?.();
    proceed = null;
  }
</script>

<Dialog
  bind:open={asking}
  title={$t('documents.new.leave.title')}
  closeLabel={$t('common.close')}
  onclose={() => (proceed = null)}
>
  <!-- The layout of a danger confirmation, the same as TableField's: the way out first, then the danger act. -->
  <div class="leave">
    <p>{$t('documents.new.leave.body')}</p>
    <div class="leave__acts">
      <Button variant="secondary" onclick={() => (asking = false)} data-testid="leave-stay">
        {$t('documents.new.leave.stay')}
      </Button>
      <Button variant="danger" onclick={leave} data-testid="leave-confirm">
        {$t('documents.new.leave.confirm')}
      </Button>
    </div>
  </div>
</Dialog>

<style>
  .leave {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .leave__acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
