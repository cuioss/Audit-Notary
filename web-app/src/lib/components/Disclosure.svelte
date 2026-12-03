<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import { uniqueId } from './uniqueId';

  /**
   * Content folded away behind its summary: the quality criteria of a question, a practice of the release record.
   * The native `<details>`, so keyboard and screen readers know it.
   *
   * With `heading`, the summary is a section heading of that level which folds its section: the heading wraps a button
   * with `aria-expanded` and `aria-controls`, so the outline of the page keeps the heading while the button says the
   * state. The folded content stays in the document as `hidden="until-found"`: where the browser knows the value, a search
   * of the page or a link into it opens the section (`beforematch`), as it opens a native `<details>`; a browser that does
   * not know it reads the attribute as plain `hidden` and keeps the section folded until the button opens it.
   */
  interface Props {
    /** The summary, always visible. */
    summary: Snippet;
    /** Whether it starts open. */
    open?: boolean;
    /** The level of the heading the summary is, for a disclosure that folds a section; none for the native one. */
    heading?: 2 | 3 | 4 | 5 | 6;
    /** A test id. */
    testId?: string;
    /** The folded content. */
    children: Snippet;
  }

  let { summary, open = false, heading, testId, children }: Props = $props();

  const bodyId = uniqueId('disclosure');
  /** The state the person chose; until then the disclosure follows `open`. */
  let toggled: boolean | null = $state(null);
  let expanded = $derived(toggled ?? open);
</script>

{#if heading}
  <div
    class={['disclosure', 'disclosure--heading', expanded && 'disclosure--open']}
    data-testid={testId}
  >
    <svelte:element this={`h${heading}`} class="disclosure__heading">
      <button
        type="button"
        class="disclosure__summary disclosure__toggle"
        aria-expanded={expanded}
        aria-controls={bodyId}
        onclick={() => (toggled = !expanded)}
      >
        <span class="disclosure__chevron"><Icon name="act.next" size={16} /></span>
        <span class="disclosure__label">{@render summary()}</span>
      </button>
    </svelte:element>
    <div
      class="disclosure__body"
      id={bodyId}
      hidden={expanded ? undefined : 'until-found'}
      onbeforematch={() => (toggled = true)}
    >
      {@render children()}
    </div>
  </div>
{:else}
  <details class="disclosure" {open} data-testid={testId}>
    <summary class="disclosure__summary">
      <span class="disclosure__chevron"><Icon name="act.next" size={16} /></span>
      <span class="disclosure__label">{@render summary()}</span>
    </summary>
    <div class="disclosure__body">{@render children()}</div>
  </details>
{/if}

<style>
  /* The summary is a target of 44 px under the phone trigger (tokens.css, `--target-min`). */
  .disclosure__summary {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: max(32px, var(--target-min));
    cursor: pointer;
    list-style: none;
    color: var(--color-text-secondary);
    border-radius: var(--radius-sm);
  }

  .disclosure__summary::-webkit-details-marker {
    display: none;
  }

  .disclosure__summary:hover {
    color: var(--color-text-primary);
  }

  .disclosure__summary:focus-visible {
    outline: 2px solid transparent;
    box-shadow: var(--focus-ring);
  }

  /* The heading keeps its own type; the button in it takes the heading's font and fills its line. */
  .disclosure__heading {
    margin: 0;
  }

  .disclosure__toggle {
    inline-size: 100%;
    padding: 0;
    border: none;
    background: none;
    font: inherit;
    text-align: start;
  }

  .disclosure__label {
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  .disclosure__chevron {
    display: inline-flex;
    transition: transform var(--duration-fast) var(--ease-standard);
  }

  .disclosure[open] > .disclosure__summary .disclosure__chevron,
  .disclosure--open .disclosure__chevron {
    transform: rotate(90deg);
  }

  .disclosure__body {
    padding: var(--space-2) 0 var(--space-2) var(--space-6);
  }
</style>
