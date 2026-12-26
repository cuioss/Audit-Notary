<script lang="ts">
  import { onDestroy } from 'svelte';
  import Button from '../../components/Button.svelte';
  import CatalogLabel from '../../components/CatalogLabel.svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Link from '../../components/Link.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import TextField from '../../components/TextField.svelte';
  import type { CatalogEntry, DeclaredCatalog } from '../../api/types';
  import { catalogTitle, entryAddress, entryName } from '../../catalogs/catalogs';
  import { categoryName } from '../../documents/categories';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { formatAddress } from '../../routes';
  import { announce } from '../../shell/announcer.svelte';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The entries of one catalog as a list column (UC-CAT-1): each by the label of its descriptor (name, icon, colour, the
   * description as the tooltip, a retired one marked with a dot: information, not a box, nobody has to act) and its id, a
   * filter by name, and the act *New* for a person who may administer the catalogs (an act that says why not for one who
   * may not). A catalog the server declares read-only offers no new entry and says why; one that a module's configuration
   * tailors names the module and leads to the configuration. While the filter holds a name, the head says how many of the
   * entries it shows (*n of m*), and once the person stops typing the announcer says it politely.
   */
  interface Props {
    /** The declared catalog. */
    declared: DeclaredCatalog;
    /** Its entries, `null` while loading. */
    entries: CatalogEntry[] | null;
    /** The selected entry. */
    selected: string | null;
    /** Whether the user holds the right `administer-catalogs`. */
    canAdminister: boolean;
    /** Whether the list is the page's object, with no entry beside it: it has room. */
    object?: boolean;
  }

  let { declared, entries, selected, canAdminister, object = false }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('catalogs', 'entries');

  /** The address of the configuration, where a module tailors its catalogs. */
  const CONFIGURATION_ADDRESS = formatAddress({ route: 'settings.configuration', params: {} });

  let catalog = $derived(declared.id);
  let name = $state('');
  let title = $derived(catalogTitle(declared, $currentLocale));
  /** Why no entry can be created here, or `null` when one can. */
  let newReason = $derived(
    declared.readOnly
      ? $t('catalogs.read-only.reason')
      : canAdminister
        ? null
        : $t('catalogs.no-right'),
  );
  /** Whether entries can be changed here at all: for the words of an empty list. */
  let writable = $derived(canAdminister && !declared.readOnly);
  /** The entries, each with its name in the user's language. */
  let named = $derived(
    (entries ?? []).map((entry) => ({
      entry,
      name: entryName(entry.name, $currentLocale, entry.id),
    })),
  );
  let shown = $derived(
    named.filter((row) =>
      `${row.name} ${row.entry.id}`.toLowerCase().includes(name.trim().toLowerCase()),
    ),
  );
  let filtered = $derived(name.trim() !== '');

  /** How long the filter rests before its count is said: a name typed letter by letter is said once, at its end. */
  const FILTER_ANNOUNCE_DELAY_MS = 500;
  let filterTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => clearTimeout(filterTimer));

  /** The person changed the filter: once it rests, how many entries it shows is said, or that none matches. */
  function filterChanged() {
    clearTimeout(filterTimer);
    filterTimer = setTimeout(() => {
      const count = entries?.length ?? 0;
      announce(
        shown.length === 0
          ? $t('catalogs.list.none-match.announce')
          : filtered
            ? $t('catalogs.list.filtered', { shown: shown.length, count })
            : $t('catalogs.list.count', { count }),
      );
    }, FILTER_ANNOUNCE_DELAY_MS);
  }
</script>

<div class={['column', object && 'column--object']}>
  <ColumnHead kind="catalog" kindLabel={$t('lens.catalogs')} {title} href="/catalogs/{catalog}">
    {#snippet meta()}
      {#if entries !== null}
        {filtered
          ? $t('catalogs.list.filtered', { shown: shown.length, count: entries.length })
          : $t('catalogs.list.count', { count: entries.length })}
      {/if}
    {/snippet}
  </ColumnHead>

  <div class="column__acts" data-testid="catalog-new">
    {#if newReason === null}
      <Link href="/catalogs/{catalog}/new" look="primary" shortcut="create" data-testid="new-entry">
        {$t('catalogs.new')}
      </Link>
    {:else}
      <Button
        icon="act.next"
        disabledReason={newReason}
        reasonAlign="start"
        shortcut="create"
        data-testid="new-entry"
      >
        {$t('catalogs.new')}
      </Button>
    {/if}
  </div>

  {#if declared.readOnly}
    <p class="column__source" data-testid="catalog-source">
      {#if declared.tailoredIn}
        <span
          >{$t('catalogs.tailored-in', {
            module: categoryName($messagesStore, declared.tailoredIn),
          })}</span
        >
        <Link href={CONFIGURATION_ADDRESS} touchTarget data-testid="catalog-configuration">
          {$t('catalogs.tailored-in.link')}
        </Link>
      {:else}
        {$t('catalogs.read-only.fixed')}
      {/if}
    </p>
  {/if}

  {#if entries === null}
    {#if waiting()}
      <p class="column__loading">{$t('common.loading')}</p>
    {/if}
  {:else if entries.length === 0}
    <EmptyState
      icon="state.na"
      title={$t('catalogs.list.empty.title')}
      body={writable ? $t('catalogs.list.empty.body') : $t('catalogs.list.empty.read-only')}
    />
  {:else}
    <div class="column__filter">
      <TextField
        label={$t('catalogs.list.filter')}
        bind:value={name}
        oninput={filterChanged}
        testId="filter-name"
      />
    </div>
    {#if shown.length === 0}
      <EmptyState
        icon="state.na"
        title={$t('catalogs.list.none-match.title')}
        body={$t('catalogs.list.none-match.body')}
      />
    {:else}
      <ul class="column__list" data-testid="entry-list">
        {#each shown as { entry } (entry.id)}
          <li>
            <RowLink
              href={entryAddress(catalog, entry.id)}
              selected={entry.id === selected}
              testId="entry-{entry.id}"
            >
              <CatalogLabel
                name={entry.name}
                id={entry.id}
                description={entry.description}
                icon={entry.icon}
                color={entry.color}
                retired={entry.retired === true}
                marks
                strong
                testId="entry-{entry.id}-label"
              />
              <span class="row__meta">{entry.id}</span>
            </RowLink>
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>

<style>
  .column--object {
    max-inline-size: 44rem;
  }

  .column__acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding-block: var(--space-3);
  }

  .column__source {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-2);
    padding-block-end: var(--space-3);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    color: var(--color-text-secondary);
  }

  .column__filter {
    padding-block-end: var(--space-3);
  }

  .column__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
  }

  .column__loading {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }

  .row__meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
