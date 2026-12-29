<script lang="ts">
  import ColumnHead from '../../components/ColumnHead.svelte';
  import Link from '../../components/Link.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import ScoreMeter from '../../components/ScoreMeter.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { SammScopeList } from '../../api/types';
  import { labelsOf, valueLabel } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { currentLocale, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { formatScore } from '../../samm/scores';
  import { stateTone } from './workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The first column of the SAMM lens: every scope, with the score of its latest released assessment and the state
   * of an assessment still open.
   */
  interface Props {
    /** The scopes, or `null` while loading. */
    scopes: SammScopeList | null;
    /** The selected scope. */
    selected: string | null;
    /** Whether the user may create a scope: the link to the form is offered only then. */
    canCreate?: boolean;
  }

  let { scopes, selected, canCreate = false }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('scopes');

  /** The words of the kind of a scope's subject (team, service, organisation), as the SAMM module serves them. */
  const sammLabels = servedLabels('samm');
  let subjectLabels = $derived(labelsOf(sammLabels.current, 'scope.subject'));
</script>

<ColumnHead
  kind="samm"
  kindLabel={$elementName('samm')}
  title={$t('samm.scopes.title')}
  href="/samm"
/>
{#if scopes === null}
  {#if waiting()}
    <p class="column__loading">{$t('common.loading')}</p>
  {/if}
{:else}
  <ul class="column__list" data-testid="scope-list">
    {#each scopes.scopes as entry (entry.id)}
      <li>
        <RowLink
          href="/samm/scope/{entry.id}"
          selected={entry.id === selected}
          testId="scope-{entry.id}"
        >
          <span class="row__title">{entry.title}</span>
          <span class="row__meta"
            >{valueLabel(entry.subject.kind, subjectLabels, $currentLocale)}</span
          >
          {#if entry.latest}
            <ScoreMeter
              value={entry.latest.overall}
              text={formatScore(entry.latest.overall, $currentLocale)}
              label={$t('samm.score.of', {
                score: formatScore(entry.latest.overall, $currentLocale),
              })}
            />
          {:else}
            <span class="row__meta">{$t('samm.scope.none-released')}</span>
          {/if}
          {#if entry.open}
            <StatusLabel
              tone={stateTone(entry.open.state)}
              label={$t(`samm.open.${entry.open.state}`)}
            />
          {/if}
        </RowLink>
      </li>
    {/each}
  </ul>
  {#if canCreate}
    <p class="column__act">
      <Link href="/samm/scope/new" shortcut="create" data-testid="new-scope-link"
        >{$t('samm.new.scope.act')}</Link
      >
    </p>
  {/if}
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

  .column__act {
    padding: var(--space-3) var(--space-4);
    font-size: var(--text-sm);
  }

  .row__title {
    font-weight: var(--weight-medium);
  }

  .row__meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
