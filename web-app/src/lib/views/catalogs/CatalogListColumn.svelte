<script lang="ts">
  import ColumnHead from '../../components/ColumnHead.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import type { DeclaredCatalog } from '../../api/types';
  import { catalogDescription, catalogTitle } from '../../catalogs/catalogs';
  import { IMPORT_ADDRESS, PERSONS_ADDRESS } from '../../directory/directory';
  import { currentLocale, t } from '../../i18n';

  /**
   * The first column of the Catalogs lens: the catalogs the server declares, in their declared order, each by the name
   * and the description of its descriptor in the user's language, and under them the way to the two pages of the
   * directory (the persons, the Backstage import). It makes no request: the view hands in the declared list.
   */
  interface Props {
    /** The declared catalogs, in their declared order. */
    catalogs: DeclaredCatalog[];
    /** The selected catalog. */
    selected: string | null;
  }

  let { catalogs, selected }: Props = $props();
</script>

<ColumnHead
  kind="catalog"
  kindLabel={$t('lens.catalogs')}
  title={$t('lens.catalogs')}
  href="/catalogs"
/>
<ul class="column__list" data-testid="catalog-list">
  {#each catalogs as catalog (catalog.id)}
    {@const description = catalogDescription(catalog, $currentLocale)}
    <li>
      <RowLink
        href="/catalogs/{catalog.id}"
        selected={catalog.id === selected}
        testId="catalog-{catalog.id}"
      >
        <span class="row__title">{catalogTitle(catalog, $currentLocale)}</span>
        {#if description}<span class="row__meta">{description}</span>{/if}
      </RowLink>
    </li>
  {/each}
</ul>
<nav class="directory" aria-label={$t('directory.nav')} data-testid="directory-nav">
  <ul class="column__list">
    <li>
      <RowLink href={PERSONS_ADDRESS} testId="directory-persons">
        <span class="row__title">{$t('directory.persons.title')}</span>
      </RowLink>
    </li>
    <li>
      <RowLink href={IMPORT_ADDRESS} testId="directory-import">
        <span class="row__title">{$t('import.title')}</span>
      </RowLink>
    </li>
  </ul>
</nav>

<style>
  .directory {
    display: flex;
    flex-direction: column;
    margin-block-start: var(--space-4);
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--color-border);
  }

  .column__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
  }

  .row__title {
    font-weight: var(--weight-medium);
  }

  .row__meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
