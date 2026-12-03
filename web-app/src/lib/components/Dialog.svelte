<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { focusAfter, type FocusTarget } from '../focus';
  import {
    createAnnouncementRegions,
    enterAnnouncementScope,
    leaveAnnouncementScope,
  } from '../shell/announcer.svelte';
  import LiveRegions from '../shell/LiveRegions.svelte';
  import IconButton from './IconButton.svelte';
  import { uniqueId } from './uniqueId';

  /**
   * A modal dialog on the native `<dialog>` element: focus is trapped and Escape closes it. The dialog is named by its
   * visible heading (`aria-labelledby`). However it closes (the close button, Escape, or `open` set to `false`), the
   * native `close` event is the one path to `onclose`, so it runs once per close. While it is open, what is announced
   * is said in live regions of its own, because the page under a modal dialog is inert; a dialog over it takes them over
   * until it closes.
   */
  interface Props {
    /** Whether the dialog is open, bindable. */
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
    /** Called once after the dialog closed. */
    onclose?: () => void;
    /** The content. */
    children: Snippet;
  }

  let {
    open = $bindable(false),
    title,
    closeLabel,
    initialFocus,
    onclose,
    children,
  }: Props = $props();

  const titleId = uniqueId('dialog-title');
  let element: HTMLDialogElement | undefined = $state();
  /** The live regions of the dialog: the page under it is inert, so what is announced while it is open is said here. */
  const regions = createAnnouncementRegions();

  $effect(() => {
    if (!element) return;
    if (open && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
      enterAnnouncementScope(regions);
      const target = untrack(() => initialFocus);
      if (target) void focusAfter(target);
    } else if (!open && element.open) {
      closeElement();
    }
  });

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

  // A dialog that goes away while it is open leaves its scope as well.
  $effect(() => () => leaveAnnouncementScope(regions));

  function handleClose() {
    leaveAnnouncementScope(regions);
    open = false;
    onclose?.();
  }
</script>

<dialog bind:this={element} class="dialog" aria-labelledby={titleId} onclose={handleClose}>
  <header class="dialog__header">
    <h2 class="dialog__title" id={titleId}>{title}</h2>
    <IconButton icon="act.close" label={closeLabel} onclick={closeElement} />
  </header>
  <div class="dialog__body">{@render children()}</div>
  <LiveRegions {regions} testIdPrefix="dialog-announcer" />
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
</style>
