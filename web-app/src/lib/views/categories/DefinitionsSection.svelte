<script lang="ts">
  import { onMount } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Notice from '../../components/Notice.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError, readFailureKey } from '../../api/errors';
  import { CATEGORY_EVENTS, type DefinitionRow } from '../../api/types';
  import { editAddress } from '../../categories/model';
  import { categoryName } from '../../documents/categories';
  import { messagesStore, t } from '../../i18n';
  import NewCategoryDialog, { type CopyChoice } from './NewCategoryDialog.svelte';

  /**
   * The section *Definitions* of the first column of the lens Documents, for a user with a right on categories
   * (UC-KND-2; decided provisionally, points 102 and 103): every category of the installation, delivered or custom, on or
   * off, each a link to its definition and its editor, and the act *New category*. The list of the definitions is no page of
   * its own, so this section is where a category administrator starts. It reads the list again when a category was
   * activated or a configuration applied.
   */
  interface Props {
    /** Opens an address inside the app. */
    onnavigate: (href: string, options?: { replace?: boolean }) => void;
  }

  let { onnavigate }: Props = $props();

  let rows = $state<DefinitionRow[] | null>(null);
  /** The user holds the right on the page but the server refused the list: the session is stale. */
  let forbidden = $state(false);
  let failure = $state<string | null>(null);
  let creating = $state(false);

  let choices: CopyChoice[] = $derived(
    (rows ?? []).map((row) => ({ id: row.id, label: categoryName($messagesStore, row.id) })),
  );

  /** The number of the latest read; the answer of an older one is dropped. */
  let latest = 0;

  async function read() {
    const ticket = ++latest;
    try {
      const answer = await apiClient.listDefinitions();
      if (ticket !== latest) return;
      rows = answer.categories;
      forbidden = false;
      failure = null;
    } catch (error) {
      if (ticket !== latest) return;
      if (isApiError(error) && error.outcome === 'FORBIDDEN') forbidden = true;
      else failure = readFailureKey(error);
    }
  }

  onMount(() => {
    void read();
    const stop = apiClient.subscribeEvents((event) => {
      if ((CATEGORY_EVENTS as readonly string[]).includes(event)) void read();
    });
    return () => {
      latest += 1;
      stop();
    };
  });
</script>

<section class="definitions" aria-labelledby="definitions-title" data-testid="definitions">
  <div class="definitions__head">
    <h2 class="definitions__title" id="definitions-title">{$t('definition.list.title')}</h2>
    {#if !forbidden}
      <Button onclick={() => (creating = true)} data-testid="definition-new">
        {$t('definition.new.title')}
      </Button>
    {/if}
  </div>
  <p class="definitions__lede">{$t('definition.list.lede')}</p>
  {#if forbidden}
    <div class="definitions__notice" data-testid="definitions-forbidden">
      <Notice
        tone="info"
        title={$t('definition.list.forbidden.title')}
        body={$t('definition.list.forbidden.body')}
      />
    </div>
  {:else if failure}
    <div class="definitions__notice" data-testid="definitions-failure">
      <Notice tone="danger" title={$t(failure)} live>
        {#snippet actions()}
          <Button onclick={() => void read()}>{$t('common.retry')}</Button>
        {/snippet}
      </Notice>
    </div>
  {:else if rows === null}
    <p class="definitions__loading">{$t('common.loading')}</p>
  {:else}
    <ul class="definitions__list" data-testid="definition-list">
      {#each rows as row (row.id)}
        <li>
          <RowLink href={editAddress(row.id)} testId="definition-{row.id}">
            <span class="row__title">{categoryName($messagesStore, row.id)}</span>
            <span class="row__line">
              <span class="row__meta">{$t(`definition.origin.${row.origin}`)}</span>
              <StatusLabel
                tone={row.enabled ? 'success' : 'neutral'}
                label={$t(row.enabled ? 'definition.state.on' : 'definition.state.off')}
              />
            </span>
            <span class="row__line">
              <span class="row__meta">
                {$t('definition.row.types', { count: row.kinds.length })}
              </span>
              <span class="row__meta">
                {$t('definition.row.documents', {
                  count: row.kinds.reduce((sum, kind) => sum + kind.documents, 0),
                })}
              </span>
            </span>
            {#if row.draft}
              <span class="row__meta">{$t('definition.row.draft')}</span>
            {/if}
          </RowLink>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<NewCategoryDialog bind:open={creating} {choices} {onnavigate} />

<style>
  .definitions {
    margin-block-start: var(--space-6);
    padding-block-start: var(--space-4);
    border-block-start: 1px solid var(--color-border);
  }

  .definitions__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-3);
    padding-inline: var(--space-4);
  }

  .definitions__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .definitions__lede,
  .definitions__loading {
    padding: var(--space-1) var(--space-4) var(--space-3);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .definitions__notice {
    padding: 0 var(--space-4) var(--space-3);
  }

  .definitions__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
  }

  .row__title {
    font-weight: var(--weight-medium);
  }

  .row__line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
  }

  .row__meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
