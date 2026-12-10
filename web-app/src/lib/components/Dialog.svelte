<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { focusAfter, type FocusTarget } from '../focus';
  import { t } from '../i18n';
  import {
    createAnnouncementRegions,
    enterAnnouncementScope,
    leaveAnnouncementScope,
  } from '../shell/announcer.svelte';
  import LiveRegions from '../shell/LiveRegions.svelte';
  import Button from './Button.svelte';
  import Dialog from './Dialog.svelte';
  import IconButton from './IconButton.svelte';
  import { uniqueId } from './uniqueId';

  /**
   * A modal dialog on the native `<dialog>` element: focus is trapped and Escape closes it. The dialog is named by its
   * visible heading (`aria-labelledby`). However it closes (the close button, Escape, a close request or `open` set to
   * `false`), the native `close` event is the one path to `onclose`, so it runs once per close. While it is open, what is
   * announced is said in live regions of its own, because the page under a modal dialog is inert; a dialog over it takes
   * them over until it closes.
   *
   * The save key: while the dialog is open and topmost, Meta+S or Ctrl+S (without Alt and Shift) runs its save act
   * exactly as activating it does, and an act that cannot be taken now takes the focus instead, so its reason is read.
   * The browser's own default of the key (saving the page) is prevented inside every open dialog, with or without a save
   * act. Return is never intercepted.
   *
   * The discard question: a dialog whose host says it holds changes (`changed`) asks before Escape, the close button or
   * the host's Cancel (`requestClose`) closes it. Keeping on editing is the default; discarding closes it. An unchanged
   * dialog closes at once, and the save key on a changed dialog saves without asking. The host is told at the moment the
   * person chooses "Discard changes" (`ondiscard`), before the question and the dialog close through their queued close
   * events, so that it can end work that is still pending at once.
   */
  interface Props {
    /** Whether the dialog is open, bindable. Setting it to `false` closes the dialog without asking. */
    open?: boolean;
    /** The visible title, which names the dialog. */
    title: string;
    /** The label of the close button. */
    closeLabel: string;
    /**
     * The element that takes the focus when the dialog opens, or a getter that finds it once the content is drawn; the
     * field the dialog asks for, instead of the close button. Without one, the browser's own choice stands.
     */
    initialFocus?: FocusTarget;
    /**
     * The act the save key runs, or a getter that finds it once the content is drawn: the host's own save button
     * ("Apply changes", "Add", "Create"). The dialog marks it with the key (`aria-keyshortcuts`). Without one, the key
     * only keeps the browser from saving the page. A danger act is never the save act.
     */
    saveAct?: FocusTarget;
    /**
     * Whether the dialog holds changes that closing it would lose, derived by the host. A changed dialog asks before it
     * is closed by Escape, by its close button or by `requestClose`.
     */
    changed?: boolean;
    /**
     * Called synchronously when the person chooses "Discard changes", before the discard question and the dialog close.
     * The close events are queued, so a host that has work pending (a request whose answer must no longer act) ends it
     * here and not in `onclose`. It is not called on "Keep editing", nor when the dialog closes any other way.
     */
    ondiscard?: () => void;
    /** Called once after the dialog closed. */
    onclose?: () => void;
    /**
     * The content. It is handed the dialog's close request (`requestClose`), so that a Cancel act in the content asks
     * to close the dialog without holding a reference to it; a content that takes no argument ignores it.
     */
    children: Snippet<[{ requestClose: () => void }]>;
  }

  let {
    open = $bindable(false),
    title,
    closeLabel,
    initialFocus,
    saveAct,
    changed = false,
    ondiscard,
    onclose,
    children,
  }: Props = $props();

  /**
   * The keys of the save act in the notation of `aria-keyshortcuts`: the alternatives separated by a space, the modifiers
   * named `Meta` and `Control` (WAI-ARIA 1.2, aria-keyshortcuts, https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts).
   */
  const SAVE_KEYS = 'Meta+S Control+S';

  const titleId = uniqueId('dialog-title');
  let element: HTMLDialogElement | undefined = $state();
  /** The live regions of the dialog: the page under it is inert, so what is announced while it is open is said here. */
  const regions = createAnnouncementRegions();
  /** Whether the discard question is drawn: from the first time it is asked on, so an unasked dialog holds no second one. */
  let questionDrawn = $state(false);
  /** Whether the discard question is open. */
  let asking = $state(false);
  /** Whether the person chose to discard: the question closes first, then the dialog under it. */
  let discarding = false;
  /** The id of "Keep editing", so that this dialog finds its own act and not that of a question stacked in its content. */
  const keepId = uniqueId('dialog-discard-keep');

  /** @returns "Keep editing", the default act of the discard question, which takes the focus when it opens */
  function keepAct(): HTMLElement | null {
    return document.getElementById(keepId);
  }

  $effect(() => {
    if (!element) return;
    if (open && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
      enterAnnouncementScope(regions);
      const target = untrack(() => initialFocus);
      if (target) void focusAfter(target);
      void tick().then(markSaveAct);
    } else if (!open && element.open) {
      closeElement();
    }
  });

  /** @returns the save act as it now stands in the page, or `null` */
  function currentSaveAct(): HTMLElement | null {
    const act = typeof saveAct === 'function' ? saveAct() : saveAct;
    return act?.isConnected ? act : null;
  }

  /** Marks the save act with its keys, so that assistive technology names them with the act. */
  function markSaveAct() {
    currentSaveAct()?.setAttribute('aria-keyshortcuts', SAVE_KEYS);
  }

  /** Closes the element; the `close` event it fires calls `handleClose`. */
  function closeElement() {
    if (!element) return;
    if (typeof element.close === 'function') {
      element.close();
    } else {
      element.removeAttribute('open');
      element.dispatchEvent(new Event('close'));
    }
  }

  /**
   * Asks to close the dialog, as its close button does: a changed dialog asks whether to discard the changes first, an
   * unchanged one closes at once. A host's Cancel act calls this instead of setting `open` to `false`; the content is
   * handed it as the argument of its snippet.
   */
  export function requestClose(): void {
    if (!element?.open) return;
    if (changed) ask();
    else closeElement();
  }

  function ask() {
    questionDrawn = true;
    asking = true;
  }

  function discard() {
    discarding = true;
    ondiscard?.();
    asking = false;
  }

  /** The question has closed: after "Discard changes" the dialog under it closes too. */
  function questionClosed() {
    if (!discarding) return;
    discarding = false;
    closeElement();
  }

  /**
   * @param event a key pressed somewhere in the dialog, including in a dialog stacked inside it
   * @returns whether the key belongs to this dialog: its target lies in no other dialog inside this one, so of stacked
   *   dialogs only the topmost acts
   */
  function isOwnKey(event: KeyboardEvent): boolean {
    return event.target instanceof Element && event.target.closest('dialog') === element;
  }

  function isSaveKey(event: KeyboardEvent): boolean {
    return (
      (event.key === 's' || event.key === 'S') &&
      (event.metaKey || event.ctrlKey) &&
      !event.altKey &&
      !event.shiftKey
    );
  }

  function handleKeydown(event: KeyboardEvent) {
    // A key that composes a character in an input method belongs to the composition (MDN, Element: keydown event,
    // "keydown events with IME", https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event).
    if (event.isComposing || !isOwnKey(event)) return;
    if (isSaveKey(event)) {
      // Cancelling the keydown keeps the browser from taking its own default for the key, saving the page (MDN,
      // Event: preventDefault(), https://developer.mozilla.org/en-US/docs/Web/API/Event/preventDefault).
      event.preventDefault();
      runSaveAct();
    } else if (
      event.key === 'Escape' &&
      changed &&
      !event.defaultPrevented &&
      !(event.target instanceof HTMLSelectElement)
    ) {
      // An Escape that a control inside has handled (a combobox closing its list) is cancelled and is no close request
      // for the dialog, so it does not ask either.
      // An Escape from a select is left to the browser; when it goes on as a close request, `handleCancel` asks.
      // Escape is a close request, and the browser processes it only when its keydown is not cancelled (HTML,
      // 6.10.1 Close requests, https://html.spec.whatwg.org/multipage/interaction.html#close-requests). The `cancel`
      // event alone is not enough: a close request is cancelable only after a user activation, and a second one without
      // an activation in between may close the dialog without a cancelable `cancel` (MDN, HTMLDialogElement: cancel
      // event, https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/cancel_event).
      event.preventDefault();
      ask();
    }
  }

  /** Runs the save act as activating it does, so its own checks run; an act that cannot be taken now takes the focus. */
  function runSaveAct() {
    const act = currentSaveAct();
    if (!act) return;
    const unavailable =
      act.getAttribute('aria-disabled') === 'true' ||
      (act instanceof HTMLButtonElement && act.disabled);
    if (unavailable) void focusAfter(act);
    else act.click();
  }

  /**
   * A close request that reached the dialog (the back gesture on a phone, an Escape whose keydown was not seen): a
   * changed dialog asks instead of closing. Where the browser makes the event not cancelable, the dialog closes all the
   * same (MDN, HTMLDialogElement: cancel event).
   */
  function handleCancel(event: Event) {
    if (event.target !== element || !changed || !event.cancelable) return;
    event.preventDefault();
    ask();
  }

  // A dialog that goes away while it is open leaves its scope as well.
  $effect(() => () => leaveAnnouncementScope(regions));

  function handleClose(event: Event) {
    // The `close` event does not bubble; one of a dialog inside this one is not this dialog's close.
    if (event.target !== element) return;
    leaveAnnouncementScope(regions);
    asking = false;
    discarding = false;
    open = false;
    onclose?.();
  }
</script>

<dialog
  bind:this={element}
  class="dialog"
  aria-labelledby={titleId}
  onclose={handleClose}
  oncancel={handleCancel}
  onkeydown={handleKeydown}
>
  <header class="dialog__header">
    <h2 class="dialog__title" id={titleId}>{title}</h2>
    <IconButton icon="act.close" label={closeLabel} onclick={requestClose} />
  </header>
  <div class="dialog__body">{@render children({ requestClose })}</div>
  <LiveRegions {regions} testIdPrefix="dialog-announcer" />
  {#if questionDrawn}
    <Dialog
      bind:open={asking}
      title={$t('dialog.discard.title')}
      closeLabel={$t('common.close')}
      initialFocus={keepAct}
      onclose={questionClosed}
    >
      <!-- The layout of a danger confirmation, the same as LeaveGuard's: the way out first, then the danger act. -->
      <div class="dialog__question">
        <p>{$t('dialog.discard.body')}</p>
        <div class="dialog__question-acts">
          <Button
            id={keepId}
            variant="secondary"
            onclick={() => (asking = false)}
            data-testid="dialog-discard-keep"
          >
            {$t('dialog.discard.keep')}
          </Button>
          <Button variant="danger" onclick={discard} data-testid="dialog-discard-confirm">
            {$t('dialog.discard.confirm')}
          </Button>
        </div>
      </div>
    </Dialog>
  {/if}
</dialog>

<style>
  .dialog {
    margin: 10vh auto auto;
    inline-size: min(36rem, calc(100vw - 2 * var(--space-4)));
    /* The room under the top margin only: the native limit (the whole window) lets a long dialog run past the lower edge. */
    max-block-size: calc(100dvh - 10vh - var(--space-4));
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background-color: var(--color-bg-raised);
    color: var(--color-text-primary);
    box-shadow: var(--shadow-overlay);
  }

  /*
   * A scroll that reaches the end of the dialog or runs on its backdrop does not scroll the page behind it.
   * `overscroll-behavior` applies to scroll containers only (CSS Overscroll Behavior, "Applies to"). The dialog is one
   * (the user agent gives it `overflow: auto`); the backdrop is not (`overflow: visible`), so it becomes a scroll
   * container that cannot scroll with `overflow: hidden`, while the dialog itself keeps scrolling its content
   * (https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/prevent-page-scroll-under-modal-dialog).
   * A progressive enhancement: a browser that honours it only for content that overflows may still move the page
   * behind; nothing depends on it.
   */
  .dialog:modal {
    overscroll-behavior: contain;
  }

  .dialog::backdrop {
    overflow: hidden;
    overscroll-behavior: contain;
    background-color: var(--color-overlay);
  }

  .dialog__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    border-block-end: 1px solid var(--color-border);
  }

  .dialog__title {
    font-size: var(--text-md);
  }

  .dialog__body {
    padding: var(--space-4);
  }

  .dialog__question {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .dialog__question-acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
