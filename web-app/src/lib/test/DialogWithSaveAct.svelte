<script lang="ts" module>
  /** The texts of the harness, given by the test (test data, not user-facing texts of the catalogue). */
  export interface HarnessText {
    /** The title of the dialog. */
    title: string;
    /** The label of its field. */
    field: string;
    /** The label of its save act. */
    save: string;
    /** The label of its Cancel act, which asks to close through the close request the content is handed. */
    cancel: string;
    /** The title of the stacked dialog. */
    stackedTitle: string;
    /** The label of the field of the stacked dialog. */
    stackedField: string;
    /** The label of the save act of the stacked dialog. */
    stackedSave: string;
    /** The label of the close buttons. */
    close: string;
  }
</script>

<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';

  /**
   * A test harness: a dialog whose host gives it a save act (a `Button`, as the editors do) and says whether it holds
   * changes, so a unit test drives the save key and the discard question. With `stacked`, a second dialog with a save act
   * of its own stands open inside it.
   */
  interface Props {
    /** The texts of the harness. */
    text: HarnessText;
    /** Whether the dialog is open, bindable. */
    open?: boolean;
    /** Whether the dialog holds changes. */
    changed?: boolean;
    /** Why the save act cannot be taken now. */
    disabledReason?: string | null;
    /** Whether the save act is running. */
    busy?: boolean;
    /** Whether a second dialog stands open inside the first. */
    stacked?: boolean;
    /** Called when the save act of the dialog runs. */
    onsave?: () => void;
    /** Called when the save act of the stacked dialog runs. */
    onstackedsave?: () => void;
    /** Called when the person chooses "Discard changes". */
    ondiscard?: () => void;
    /** Called once after the dialog closed. */
    onclose?: () => void;
  }

  let {
    text,
    open = $bindable(false),
    changed = false,
    disabledReason = null,
    busy = false,
    stacked = false,
    onsave,
    onstackedsave,
    ondiscard,
    onclose,
  }: Props = $props();

  let dialog: { requestClose(): void } | undefined = $state();

  /**
   * @param testId the test id of an act of the harness
   * @returns the act, once it is drawn
   */
  function act(testId: string): HTMLElement | null {
    return document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  }

  /** Asks the dialog to close, as the Cancel act of a host does. */
  export function requestClose(): void {
    dialog?.requestClose();
  }
</script>

<Dialog
  bind:this={dialog}
  bind:open
  title={text.title}
  closeLabel={text.close}
  saveAct={() => act('harness-save')}
  {changed}
  {ondiscard}
  {onclose}
>
  {#snippet children({ requestClose: close })}
    <div>
      <input data-testid="harness-field" aria-label={text.field} />
      <Button variant="secondary" onclick={close} data-testid="harness-cancel">
        {text.cancel}
      </Button>
      <Button
        variant="primary"
        {disabledReason}
        {busy}
        onclick={() => onsave?.()}
        data-testid="harness-save"
      >
        {text.save}
      </Button>
    </div>
    {#if stacked}
      <Dialog
        open
        title={text.stackedTitle}
        closeLabel={text.close}
        saveAct={() => act('harness-stacked-save')}
      >
        <div>
          <input data-testid="harness-stacked-field" aria-label={text.stackedField} />
          <Button onclick={() => onstackedsave?.()} data-testid="harness-stacked-save">
            {text.stackedSave}
          </Button>
        </div>
      </Dialog>
    {/if}
  {/snippet}
</Dialog>
