<script lang="ts">
  import SafeNodes from './SafeNodes.svelte';
  import type { SafeNode } from './sanitize';

  /**
   * The server's rendering of AsciiDoc, cut down to the allow-list, set in the type of the record: the preview of an AsciiDoc
   * field and the output of a template in the editor of a category. The nodes are drawn with elements of the app; nothing is
   * inserted as markup (AUN-WEB-4, AsciiDoc Preview).
   */
  interface Props {
    /** The nodes `sanitizeHtml` made of the server's HTML. */
    nodes: SafeNode[];
    /** How many levels the headings are moved down where the rendering stands inside a section (`SafeNodes`). */
    headingOffset?: number;
    /** A test id. */
    testId?: string;
  }

  let { nodes, headingOffset = 0, testId }: Props = $props();
</script>

<div class="asciidoc__rendered" data-testid={testId}><SafeNodes {nodes} {headingOffset} /></div>

<style>
  .asciidoc__rendered {
    font-family: var(--font-serif);
    font-size: var(--text-md);
    line-height: var(--line-height-md);
    overflow-wrap: anywhere;
  }

  .asciidoc__rendered :global(h2),
  .asciidoc__rendered :global(h3),
  .asciidoc__rendered :global(h4),
  .asciidoc__rendered :global(h5),
  .asciidoc__rendered :global(h6) {
    margin: var(--space-4) 0 var(--space-2);
    font-weight: var(--weight-semibold);
    line-height: var(--line-height-lg);
  }

  /* The size follows the level of the source, not the element a heading offset made of it. */
  .asciidoc__rendered :global([data-level='2']) {
    font-size: var(--text-xl);
  }

  .asciidoc__rendered :global([data-level='3']) {
    font-size: var(--text-lg);
  }

  /* Below them the steps of the scale go on, so an offset that draws two levels as `h6` keeps them apart. */
  .asciidoc__rendered :global([data-level='4']) {
    font-size: var(--text-md);
  }

  .asciidoc__rendered :global([data-level='5']) {
    font-size: var(--text-base);
  }

  .asciidoc__rendered :global([data-level='6']) {
    font-size: var(--text-sm);
  }

  .asciidoc__rendered :global(p),
  .asciidoc__rendered :global(ul),
  .asciidoc__rendered :global(ol),
  .asciidoc__rendered :global(dl),
  .asciidoc__rendered :global(blockquote),
  .asciidoc__rendered :global(pre),
  .asciidoc__rendered :global(table) {
    margin: 0 0 var(--space-3);
  }

  .asciidoc__rendered :global(ul),
  .asciidoc__rendered :global(ol) {
    padding-inline-start: var(--space-6);
  }

  .asciidoc__rendered :global(code),
  .asciidoc__rendered :global(pre) {
    font-family: var(--font-mono);
    font-size: var(--text-sm);
  }

  .asciidoc__rendered :global(pre) {
    padding: var(--space-3);
    background-color: var(--color-bg-subtle);
    overflow-x: auto;
  }

  .asciidoc__rendered :global(blockquote) {
    padding-inline-start: var(--space-4);
    border-inline-start: 2px solid var(--color-border-strong);
    color: var(--color-text-secondary);
  }

  /*
   * A description list reads as the record's facts: the term in the weight of a label, its value set in under it. The
   * list attached to a value keeps the indent of a list.
   */
  .asciidoc__rendered :global(dt) {
    font-weight: var(--weight-semibold);
  }

  .asciidoc__rendered :global(dd) {
    margin: 0 0 var(--space-2);
    padding-inline-start: var(--space-4);
  }

  .asciidoc__rendered :global(dd > ul),
  .asciidoc__rendered :global(dd > ol) {
    margin-block: var(--space-1) 0;
  }

  /*
   * A table has the look of the kit's tables: the full width of the record, rows divided by hairlines, no boxes; the
   * head row in the small muted type of a column head. It never scrolls the page sideways: the cells are set a step
   * smaller than the running text, and a word too long for its column is hyphenated where the language allows and broken
   * where it must (the `overflow-wrap` of the rendering), so five columns fit a phone. A cell keeps at least seven
   * characters of width and a small gap after it, so a short word is not broken letter by letter. No scrolling box is drawn: it would
   * need a focus of its own to be reached by keyboard, which the rendering's elements cannot carry.
   */
  .asciidoc__rendered :global(table) {
    inline-size: 100%;
    border-collapse: collapse;
  }

  .asciidoc__rendered :global(th),
  .asciidoc__rendered :global(td) {
    /* The minimum counts the padding: seven characters of text and the gap after them. */
    min-inline-size: calc(7ch + var(--space-2));
    padding-block: var(--space-2);
    padding-inline: 0 var(--space-2);
    border-block-end: 1px solid var(--color-border);
    text-align: start;
    vertical-align: top;
    font-size: var(--text-base);
    line-height: var(--line-height-base);
    font-weight: var(--weight-regular);
    hyphens: auto;
  }

  .asciidoc__rendered :global(thead th) {
    font-family: var(--font-sans);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
  }

  /* The last column needs no room after it. */
  .asciidoc__rendered :global(th:last-child),
  .asciidoc__rendered :global(td:last-child) {
    padding-inline-end: 0;
  }
</style>
