<script lang="ts">
  import ColumnHead from '../../components/ColumnHead.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import type { Category } from '../../api/types';
  import { kindName } from '../../documents/categories';
  import { formatList } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import DefinitionsSection from '../categories/DefinitionsSection.svelte';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The first column of the documents lens: the categories whose documents it shows (UC-DOC-1). A row opens the
   * category's documents; its second line names the document types. A user with a right on categories finds the section
   * *Definitions* under them (UC-KND-2).
   */
  interface Props {
    /** The categories the lens shows, or `null` while loading. */
    categories: Category[] | null;
    /** The selected category. */
    selected: string | null;
    /** Whether the user holds a right on categories: the definitions are offered. */
    administer?: boolean;
    /** Opens an address inside the app. */
    onnavigate?: (href: string, options?: { replace?: boolean }) => void;
  }

  let { categories, selected, administer = false, onnavigate = () => {} }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('categories');
</script>

<ColumnHead
  kind="category"
  kindLabel={$t('lens.categories')}
  title={$t('documents.categories.title')}
  href="/categories"
/>
{#if categories === null}
  {#if waiting()}
    <p class="column__loading">{$t('common.loading')}</p>
  {/if}
{:else if categories.length === 0}
  <EmptyState
    icon="state.na"
    title={$t('documents.categories.empty.title')}
    body={$t('documents.categories.empty.body')}
  />
{:else}
  <ul class="column__list" data-testid="category-list">
    {#each categories as category (category.id)}
      <li>
        <RowLink
          href="/categories/{category.id}"
          selected={category.id === selected}
          testId="category-{category.id}"
        >
          <span class="row__title">{$elementName(category.id)}</span>
          <span class="row__meta">
            {$t('documents.categories.types', {
              types: formatList(
                category.kinds.map((kind) => kindName($messagesStore, category.id, kind.id)),
                $currentLocale,
              ),
            })}
          </span>
        </RowLink>
      </li>
    {/each}
  </ul>
{/if}
{#if administer}
  <DefinitionsSection {onnavigate} />
{/if}

<style>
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

  .row__title {
    font-weight: var(--weight-medium);
  }

  .row__meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
