<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { focusAfter, type FocusTarget } from '../focus';
  import IconButton from './IconButton.svelte';
  import { uniqueId } from './uniqueId';

  /**
   * A modal dialog on the native `<dialog>` element: focus is trapped and Escape closes it. The dialog is named by its
   * visible heading (`aria-labelledby`). However it closes (the close button, Escape, or `open` set to `false`), the
   * native `close` event is the one path to `onclose`, so it runs once per close.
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

  $effect(() => {
    if (!element) return;
    if (open && !element.open) {
      if (typeof element.showModal === 'function') element.showModal();
      else element.setAttribute('open', '');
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

  function handleClose() {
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
   * A scroll that reaches the end of the dialog or runs on its backdrop does not scroll the page behind it. A progressive
   * enhancement: Safari honours it only in part, where the page behind may still move; nothing depends on it.
   */
  .dialog:modal,
  .dialog::backdrop {
    overscroll-behavior: contain;
  }

  .dialog::backdrop {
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
