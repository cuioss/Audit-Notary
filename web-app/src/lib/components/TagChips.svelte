<script lang="ts">
  import { orderTags, tagEntry, tagIdOf, type TagCatalog } from '../catalogs/tags';
  import CatalogLabel from './CatalogLabel.svelte';

  /**
   * The tags of a row as chips (AUN-WEB-12; rest-api.adoc, The Tag Filter): each by the display descriptor of its entry,
   * as `CatalogLabel` draws it (the name in the user's language, the icon before it, the colour as a swatch beside it, the
   * description as the tooltip), in the order of the declared catalogs and of their entries, each tag once although a row
   * may list one twice (a chip is keyed by its tag). A retired tag keeps its name
   * and says *retired* with a dot; a reference the catalogs do not list is shown as the reference itself, or by its id
   * where the caller says so (the person directory). Never the monospace `Chip`, which stays for identifiers.
   */
  interface Props {
    /** The tag catalogs in declared order, with their entries. */
    catalogs: readonly TagCatalog[];
    /** The tag references of the row, in whatever order the server listed them. */
    tags: readonly string[];
    /** The accessible name of the list of chips. */
    label: string;
    /** The text shown in place of the list when the row has no tag; nothing is shown without one. */
    none?: string;
    /** How a reference the catalogs do not list is shown: the reference itself (default) or its id. */
    unresolved?: 'reference' | 'id';
    /** A test id prefix: a chip carries `<testId>-tag-<reference>`. */
    testId?: string;
  }

  let { catalogs, tags, label, none, unresolved = 'reference', testId }: Props = $props();

  let chips = $derived(
    orderTags(tags, catalogs).map((tag) => ({ tag, entry: tagEntry(tag, catalogs) })),
  );
</script>

{#if chips.length > 0}
  <ul class="chips" aria-label={label}>
    {#each chips as chip (chip.tag)}
      <li>
        <CatalogLabel
          name={chip.entry?.name}
          id={chip.entry || unresolved === 'id' ? tagIdOf(chip.tag) : chip.tag}
          description={chip.entry?.description ?? null}
          icon={chip.entry?.icon ?? null}
          color={chip.entry?.color ?? null}
          retired={chip.entry?.retired === true}
          testId={testId ? `${testId}-tag-${chip.tag}` : undefined}
        />
      </li>
    {/each}
  </ul>
{:else if none}
  <span class="chips__none">{none}</span>
{/if}

<style>
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    list-style: none;
    padding: 0;
  }

  .chips__none {
    color: var(--color-text-muted);
  }
</style>
