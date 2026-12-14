<script lang="ts">
  import CatalogLabel from '../../components/CatalogLabel.svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { DeclaredCatalog } from '../../api/types';
  import { catalogDescription } from '../../catalogs/catalogs';
  import { IMPORT_ADDRESS, PERSONS_ADDRESS } from '../../directory/directory';
  import { formatList } from '../../format';
  import { currentLocale, humanizeKey, t } from '../../i18n';

  /**
   * The first column of the Catalogs lens: the catalogs the server declares, in their declared order, each by the label
   * of its descriptor (name, icon, colour) with its description as the line of the row, and under them the way to the two
   * pages of the directory (the persons, the Backstage import). A catalog whose entries tag other content says what it
   * tags and how many one holds; a catalog that cannot be changed here says it is read-only. It makes no request: the
   * view hands in the declared list.
   */
  interface Props {
    /** The declared catalogs, in their declared order. */
    catalogs: DeclaredCatalog[];
    /** The selected catalog. */
    selected: string | null;
  }

  let { catalogs, selected }: Props = $props();

  /** The texts of what a tag catalog applies to; another value reads as its words. */
  const APPLIES_TO: Record<string, string> = {
    persons: 'catalogs.tag.applies-to.persons',
    documents: 'catalogs.tag.applies-to.documents',
  };

  /** The texts of how many entries of a tag catalog one holds. */
  const CARDINALITY: Record<string, string> = {
    one: 'catalogs.tag.cardinality.one',
    many: 'catalogs.tag.cardinality.many',
  };

  /**
   * @param value what a tag catalog applies to
   * @returns its words
   */
  function appliesTo(value: string): string {
    return Object.hasOwn(APPLIES_TO, value) ? $t(APPLIES_TO[value]) : humanizeKey(value);
  }

  /**
   * @param value how many entries one holds
   * @returns its words
   */
  function cardinality(value: string): string {
    return Object.hasOwn(CARDINALITY, value) ? $t(CARDINALITY[value]) : humanizeKey(value);
  }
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
        <CatalogLabel
          name={catalog.descriptor.name}
          id={catalog.id}
          icon={catalog.descriptor.icon}
          color={catalog.descriptor.color}
          tooltip={false}
          marks
          strong
          testId="catalog-{catalog.id}-label"
        />
        {#if description}<span class="row__meta">{description}</span>{/if}
        {#if catalog.tag}
          <dl class="row__tag" data-testid="catalog-{catalog.id}-tag">
            <div>
              <dt>{$t('catalogs.tag.applies-to')}</dt>
              <dd>{formatList(catalog.tag.appliesTo.map(appliesTo), $currentLocale)}</dd>
            </div>
            <div>
              <dt>{$t('catalogs.tag.cardinality')}</dt>
              <dd>{cardinality(catalog.tag.cardinality)}</dd>
            </div>
          </dl>
        {/if}
        {#if catalog.readOnly}
          <span class="row__state">
            <StatusLabel
              tone="neutral"
              label={$t('catalogs.read-only.mark')}
              testId="catalog-{catalog.id}-read-only"
            />
          </span>
        {/if}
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

  .row__tag {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .row__tag div {
    display: flex;
    gap: var(--space-1);
  }

  .row__tag dt::after {
    content: ':';
  }

  .row__state {
    display: flex;
  }
</style>
