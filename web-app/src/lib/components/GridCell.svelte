<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { GridHead } from './GridTable.svelte';

  /**
   * A cell of a `GridTable` after the row head, named by the head of its column where a row is stacked. A head that is a
   * word of the interface is the cell's `data-label`, as every other cell carries it. A head in another language than the
   * interface (a text of the SAMM model) is drawn as a label element with its `lang` instead, because the text that
   * `data-label` draws carries no language (https://www.w3.org/TR/WCAG22/#language-of-parts, SC 3.1.2 Language of
   * Parts; doc/specification/category-samm.adoc, Marking the Language).
   */
  interface Props {
    /** The head of the cell's column, as `GridTable` takes it. */
    label: GridHead;
    /** The value of the cell. */
    children: Snippet;
    /** A test id. */
    testId?: string;
  }

  let { label, children, testId }: Props = $props();

  let text = $derived(typeof label === 'string' ? label : label.text);
  let lang = $derived(typeof label === 'string' ? undefined : label.lang);
</script>

{#if lang}
  <td data-testid={testId}><span class="grid__label" {lang}>{text}</span>{@render children()}</td>
{:else}
  <td data-label={text} data-testid={testId}>{@render children()}</td>
{/if}
