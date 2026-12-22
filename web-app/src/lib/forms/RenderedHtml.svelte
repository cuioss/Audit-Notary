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
    /* The number of columns of a table, which each table sets for itself (`SafeNodes`); one where it is not known. */
    --columns: 1;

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
   * head row in the small muted type of a column head. It never scrolls the page sideways, and no scrolling box is drawn:
   * it would need a focus of its own to be reached by keyboard, which the rendering's elements cannot carry.
   *
   * A cell keeps room for a short word, so a header such as "Reference" and a word in capitals such as "MISSED" are not
   * broken inside: `--cell-word` times the size of the cell's type. It is measured, not counted in `ch` (the width of the
   * digit zero; capitals are wider): in the serif of the record "Reference" is 4.77 times the size at 14 px and 4.93 times
   * at 10 px (the face is drawn wider at small sizes), a bold "MISSED" 3.85 to 3.97 times, and "Reference" in the sans of
   * a column head 4.88 times. A longer word is hyphenated where the language allows and broken where it must (the
   * `overflow-wrap` of the rendering). `--cell-gap` is the room after a cell, in the same measure.
   *
   * The floors of all columns must fit the record, so the type of a table follows the width it has: the table knows the
   * number of its columns (`--columns`, set by `SafeNodes`) and takes the size at which that many floors and the gaps
   * between them fill the width of the record (`100cqi`: the `sheet` container, `Sheet.svelte`; outside a sheet the
   * unit is the window's, and the type is the largest), never above the type of a table (`--text-base`) and never below
   * the smallest step of the scale (`--text-3xs`). Four columns keep the largest type in a record of 301 px or more; five
   * take about 12 px in a record of 332 px (a window of 390 px) and the smallest type below 270 px. Where even the
   * smallest type leaves the floors no room, a floor is the column's even share of the record and no more, so the table
   * still ends at the edge of the record: five columns in the 262 px of a window of 320 px (a page zoomed to 400 %) keep
   * 52 px each, which holds "Recipient" and "MISSED" in every column and "Reference" in the last, which has no gap.
   */
  .asciidoc__rendered :global(table) {
    --cell-word: 5;
    --cell-gap: 0.5;

    inline-size: 100%;
    border-collapse: collapse;
    font-size: clamp(
      var(--text-3xs),
      calc(100cqi / (var(--columns) * (var(--cell-word) + var(--cell-gap)) - var(--cell-gap))),
      var(--text-base)
    );
    /* The line height of the table's type (20 px at 14 px), as a number, so that it follows the size. */
    line-height: 1.43;
  }

  .asciidoc__rendered :global(th),
  .asciidoc__rendered :global(td) {
    /* The minimum counts the padding: the room of a short word and the gap after it, or the column's share. */
    min-inline-size: min(
      calc((var(--cell-word) + var(--cell-gap)) * 1em),
      calc(100cqi / var(--columns))
    );
    padding-block: var(--space-2);
    padding-inline: 0 calc(var(--cell-gap) * 1em);
    border-block-end: 1px solid var(--color-border);
    text-align: start;
    vertical-align: top;
    font-size: 1em;
    line-height: inherit;
    font-weight: var(--weight-regular);
    hyphens: auto;
  }

  /* A column head is set no larger than the cells below it. */
  .asciidoc__rendered :global(thead th) {
    font-family: var(--font-sans);
    font-size: min(var(--text-xs), 1em);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
  }

  /* The last column needs no room after it. */
  .asciidoc__rendered :global(th:last-child),
  .asciidoc__rendered :global(td:last-child) {
    min-inline-size: min(calc(var(--cell-word) * 1em), calc(100cqi / var(--columns)));
    padding-inline-end: 0;
  }
</style>
