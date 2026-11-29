<script lang="ts">
  import GridTable from '../../components/GridTable.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { ConfigurationRepository } from '../../api/types';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';

  /**
   * What the installation does with the repositories the configuration in force lists (UC-OPS-2, UC-OPS-4; rest-api.adoc, Reading
   * the Configuration): a repository that is served needs no word, one that is not yet served is fetched again with every
   * update, and one that was deleted after its retention ended stays listed until the person removes its entry. The states are
   * those of the configuration in force, not of what is typed.
   */
  interface Props {
    /** The repositories of the configuration in force. */
    repositories: ConfigurationRepository[];
  }

  let { repositories }: Props = $props();

  let notable = $derived(repositories.filter((repository) => repository.state !== 'SERVED'));
</script>

<section
  class="states"
  aria-labelledby="configuration-repositories"
  data-testid="repository-states"
>
  <h2 class="states__title" id="configuration-repositories">
    {$t('configuration.repositories.title')}
  </h2>
  {#if repositories.length === 0}
    <p class="states__text">{$t('configuration.repositories.none')}</p>
  {:else if notable.length === 0}
    <p class="states__text">
      {$t('configuration.repositories.all-served', { count: repositories.length })}
    </p>
  {:else}
    <p class="states__text">
      {$t('configuration.repositories.some', {
        count: notable.length,
        total: repositories.length,
      })}
    </p>
    <GridTable
      caption={$t('configuration.repositories.caption')}
      heads={[$t('configuration.repositories.repository'), $t('configuration.repositories.state')]}
      testId="repository-states-table"
    >
      {#each notable as repository (repository.alias)}
        <tr data-testid="repository-state-{repository.alias}">
          <th scope="row">{repository.alias}</th>
          <td data-label={$t('configuration.repositories.state')}>
            <span class="cell">
              <StatusLabel
                tone={repository.state === 'DELETED' ? 'neutral' : 'running'}
                label={$t(`configuration.repositories.state.${repository.state}`)}
              />
              <span class="cell__note">
                {repository.state === 'DELETED' && repository.deletedOn
                  ? $t('configuration.repositories.deleted-note', {
                      date: formatDate(repository.deletedOn, $currentLocale),
                    })
                  : $t('configuration.repositories.pending-note')}
              </span>
            </span>
          </td>
        </tr>
      {/each}
    </GridTable>
  {/if}
</section>

<style>
  .states {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .states__title {
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .states__text {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .cell {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .cell__note {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }
</style>
