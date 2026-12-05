<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  /**
   * The calm answer of a view that has nothing to show: a title, a sentence and an optional act. On a page whose own
   * heading already names the answer (an address that names no view) the block goes without a title: it then carries the
   * sentence and the act only, and is no landmark of its own, so the name of the page is not heard twice.
   */
  interface Props {
    /** The title; left out where the heading of the page names the answer. */
    title?: string;
    /** The sentence below the title. */
    body?: string;
    /** The icon above the title. */
    icon?: string;
    /** An optional act below. */
    actions?: Snippet;
    /** A test id. */
    testId?: string;
  }

  let { title, body, icon = 'state.check', actions, testId = 'empty-state' }: Props = $props();
</script>

<svelte:element this={title ? 'section' : 'div'} class="empty" data-testid={testId}>
  <span class="empty__icon"><Icon name={icon} size={24} /></span>
  {#if title}
    <h2 class="empty__title">{title}</h2>
  {/if}
  {#if body}
    <p class="empty__body">{body}</p>
  {/if}
  {#if actions}
    <div class="empty__actions">{@render actions()}</div>
  {/if}
</svelte:element>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-12) var(--space-6);
    text-align: center;
    color: var(--color-text-secondary);
  }

  .empty__icon {
    color: var(--color-text-muted);
  }

  .empty__title {
    font-size: var(--text-md);
    line-height: var(--line-height-md);
    color: var(--color-text-primary);
  }

  .empty__body {
    max-inline-size: 40ch;
  }

  .empty__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    margin-block-start: var(--space-4);
    /* A link as the act of an empty state is a target like a button (the custom properties of `Link`). */
    --link-display: inline-flex;
    --link-min-block-size: 44px;
  }
</style>
