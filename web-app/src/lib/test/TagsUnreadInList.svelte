<script lang="ts">
  import TagsUnread from '../components/TagsUnread.svelte';
  import { readTagCatalogs } from '../catalogs/tagCatalogs.svelte';

  /**
   * For the tests of `TagsUnread`: the notice inside a list as the lenses draw one, with the head of the list, the
   * filters that appear once the tag catalogs are read and hold a tag catalog, a wrapper around the notice and a row.
   */
  interface Props {
    /** The title of the list. */
    title: string;
    /** The summary of the filters of the list. */
    filters: string;
    /** The text of the row of the list. */
    row: string;
    /** Whether the list draws the notice: a list can take it away while its reader lives on. */
    noticed?: boolean;
  }

  let { title, filters, row, noticed = true }: Props = $props();

  const reader = readTagCatalogs();

  let headEl: HTMLElement | undefined = $state();
  let filtersEl: HTMLElement | undefined = $state();
</script>

<section data-testid="list">
  <h2 bind:this={headEl} tabindex="-1">{title}</h2>
  {#if reader.current && reader.current.length > 0}
    <details data-testid="filters"><summary bind:this={filtersEl}>{filters}</summary></details>
  {/if}
  {#if noticed}<div><TagsUnread {reader} focusTo={[() => filtersEl, () => headEl]} /></div>{/if}
  <a href="/row" data-testid="row">{row}</a>
</section>
