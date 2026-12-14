<script lang="ts" module>
  /** The head of a column: its word, or a text in another language than the interface with its `lang`. */
  export type GridHead = string | { text: string; lang?: string };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  /**
   * A table of facts read row by row: the import's result, the persons of the directory. The first cell of a row is its
   * row head (`<th scope="row">`), each further cell carries `data-label`, the word of its column, which names it on a
   * narrow column where a row stands as a block of labelled lines and nothing scrolls sideways. A label drawn from
   * `data-label` carries no language, so a cell whose column head is in another language than the interface is a
   * `GridCell`, which draws the label as an element with its `lang`. A link of a stacked row is a touch target of 44 px
   * (its padding, not a box).
   */
  interface Props {
    /** The name of the table for a screen reader; not drawn. */
    caption: string;
    /**
     * The heads of the columns, in order. A head in another language than the interface (a text of the SAMM model) is
     * given with its `lang`.
     */
    heads: GridHead[];
    /** The rows, as `<tr>` with their cells. */
    children: Snippet;
    /** A test id. */
    testId?: string;
    /**
     * For a long table in a narrow column: a stacked row keeps its row head on a line of its own and the labelled cells run
     * on one line after it (wrapping where they must), so a row is two lines and not one line per cell.
     */
    compact?: boolean;
  }

  let { caption, heads, children, testId, compact = false }: Props = $props();
</script>

<div class="grid-frame">
  <table class={['grid', compact && 'grid--compact']} data-testid={testId}>
    <caption class="sr-only">{caption}</caption>
    <thead class="grid__head">
      <tr>
        {#each heads as head, position (position)}
          {#if typeof head === 'string'}
            <th scope="col">{head}</th>
          {:else}
            <th scope="col" lang={head.lang}>{head.text}</th>
          {/if}
        {/each}
      </tr>
    </thead>
    <tbody>{@render children()}</tbody>
  </table>
</div>

<style>
  .grid-frame {
    container-type: inline-size;
  }

  .grid {
    inline-size: 100%;
    border-collapse: collapse;
  }

  .grid :global(th),
  .grid :global(td) {
    padding: var(--space-2) var(--space-3) var(--space-2) 0;
    text-align: start;
    vertical-align: middle;
    border-block-end: 1px solid var(--color-border);
    font-weight: var(--weight-regular);
    overflow-wrap: break-word;
  }

  .grid :global(thead th) {
    font-size: var(--text-xs);
    font-weight: var(--weight-medium);
    color: var(--color-text-muted);
  }

  /* The label element of a `GridCell` stands only where a row is stacked; the column head names the cell elsewhere. */
  .grid :global(.grid__label) {
    display: none;
  }

  /* A name is read whole: the row head keeps room before the other columns take the rest. */
  .grid :global(tbody th) {
    min-inline-size: 8rem;
    font-weight: var(--weight-medium);
  }

  @container (max-width: 40rem) {
    .grid,
    .grid :global(tbody),
    .grid :global(tr),
    .grid :global(th),
    .grid :global(td) {
      display: block;
    }

    /*
     * A stacked row names each cell by its `data-label` for the eye. The heads of the columns stay in the accessibility
     * tree, visually hidden as `sr-only` hides (never `display: none` or `visibility: hidden`, which would take them out of
     * it): a screen reader keeps the column heads that name the cells. Hidden this way, the head takes no room and leaves
     * no gap, and none of the chrome of a stacked row (its padding, its rule) is drawn for it.
     */
    .grid__head {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }

    .grid :global(tbody tr) {
      padding-block: var(--space-2);
      border-block-end: 1px solid var(--color-border);
    }

    .grid :global(th),
    .grid :global(td) {
      border-block-end: none;
      padding-block: var(--space-1);
      min-inline-size: 0;
    }

    .grid :global(td) {
      display: grid;
      grid-template-columns: minmax(5rem, 9rem) minmax(0, 1fr);
      gap: var(--space-2);
      align-items: baseline;
    }

    .grid :global(a) {
      display: inline-block;
      padding-block: var(--space-3);
    }

    /* A control in a stacked cell keeps its own width instead of filling the column. */
    .grid :global(td > *),
    .grid :global(td .btn) {
      justify-self: start;
    }

    .grid :global(td[data-label])::before {
      content: attr(data-label);
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }

    /* The same label as an element, for a head in another language than the interface: it carries its `lang`. */
    .grid :global(.grid__label) {
      display: inline;
      font-size: var(--text-xs);
      color: var(--color-text-muted);
    }
  }

  @container (max-width: 40rem) {
    .grid.grid--compact :global(tr) {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--space-1) var(--space-5);
    }

    .grid.grid--compact :global(th) {
      flex: 1 0 100%;
      padding-block-end: 0;
    }

    .grid.grid--compact :global(td) {
      grid-template-columns: auto auto;
      gap: var(--space-2);
    }
  }

  /* A list column of a lens is narrower than a phone: the label stands over its value, so a badge keeps its room. */
  @container (max-width: 20rem) {
    .grid :global(td) {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
  }
</style>
