<script lang="ts">
  /**
   * An identifier a person compares or copies: a pseudonym, a release tag, a blob id. Monospace, quiet.
   */
  interface Props {
    /** The identifier. */
    value: string;
    /** What the identifier is, said to assistive technology before it (a code element takes no own name). */
    label?: string;
    /**
     * Whether a long identifier may break at any character to fit a narrow column (a blob id in a cell of a stacked row).
     * By default an identifier is never broken in the middle: it moves to a line of its own instead, and an identifier of
     * several parts (a release tag `policies/<id>/v3`) may wrap after a slash between its parts, never inside a part.
     */
    breakable?: boolean;
    /** A test id. */
    testId?: string;
  }

  let { value, label, breakable = false, testId }: Props = $props();

  // The parts between the slashes: a line may end after a slash (`<wbr>`), which adds no character to a copy.
  let parts = $derived(value.split('/'));
</script>

<code class={['chip', breakable && 'chip--breakable']} data-testid={testId}
  >{#if label}<span class="sr-only">{label}:&nbsp;</span
    >{/if}{#each parts as part, index (index)}{#if index > 0}/<wbr />{/if}{part}{/each}</code
>

<style>
  .chip {
    display: inline-block;
    max-inline-size: 100%;
    padding: 0 var(--space-2);
    border-radius: var(--radius-sm);
    background-color: var(--color-bg-subtle);
    border: 1px solid var(--color-border);
    color: var(--color-text-secondary);
    font-size: var(--text-xs);
    line-height: 1.5rem;
    overflow-wrap: normal;
    vertical-align: middle;
  }

  .chip--breakable {
    overflow-wrap: anywhere;
  }
</style>
