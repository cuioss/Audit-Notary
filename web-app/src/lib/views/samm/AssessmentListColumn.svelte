<script lang="ts">
  import { untrack } from 'svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import ScoreMeter from '../../components/ScoreMeter.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { SammScope } from '../../api/types';
  import { labelsOf, valueLabel } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { assessmentScore, formatScore } from '../../samm/scores';
  import { loadModel } from '../../samm/store';
  import { stateTone } from './workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The assessments of a scope as a list column, newest first. A draft says how far it is answered against the questions
   * of the model its own version names, never a number fixed in the view: another model version has another count.
   */
  interface Props {
    /** The scope, or `null` while loading. */
    scope: SammScope | null;
    /** The selected assessment. */
    selected: string | null;
  }

  let { scope, selected }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('scope');

  /** The words of the kind of a scope's subject (team, service, organisation), as the SAMM module serves them. */
  const sammLabels = servedLabels('samm');
  let subjectLabels = $derived(labelsOf(sammLabels.current, 'scope.subject'));

  /** The question count of each model version the list names, once its model is read. */
  let totals = $state<Record<string, number>>({});

  let versions = $derived(
    scope ? [...new Set(scope.assessments.map((entry) => entry.modelVersion))] : [],
  );

  $effect(() => {
    let current = true;
    for (const version of versions) {
      if (!version || untrack(() => totals[version]) !== undefined) continue;
      loadModel(version).then(
        (model) => {
          if (current) totals[version] = assessmentScore(model, {}).questions;
        },
        // A model that cannot be read leaves the count unsaid; the assessment's sheet says why.
        () => {},
      );
    }
    return () => {
      current = false;
    };
  });
</script>

{#if scope === null}
  {#if waiting()}
    <p class="column__loading">{$t('common.loading')}</p>
  {/if}
{:else}
  <ColumnHead
    kind="scope"
    kindLabel={$t('kind.scope')}
    title={scope.title}
    href="/samm/scope/{scope.id}"
  >
    {#snippet meta()}{valueLabel(scope.subject.kind, subjectLabels, $currentLocale)}{/snippet}
  </ColumnHead>
  <ul class="column__list" role="list" data-testid="assessment-list">
    {#each scope.assessments as entry (entry.id)}
      <li>
        <RowLink
          href="/samm/scope/{scope.id}/assessment/{entry.id}"
          selected={entry.id === selected}
          testId="assessment-{entry.id}"
        >
          <span class="row__title">{entry.title}</span>
          <span class="row__line">
            <StatusLabel tone={stateTone(entry.state)} label={$t(`workflow.${entry.state}`)} />
            <span class="row__meta">{formatDate(entry.date, $currentLocale)}</span>
          </span>
          {#if entry.overall !== null}
            <ScoreMeter
              value={entry.overall}
              text={formatScore(entry.overall, $currentLocale)}
              label={$t('samm.score.of', { score: formatScore(entry.overall, $currentLocale) })}
              tone={entry.state === 'released' ? 'ink' : 'muted'}
            />
          {:else}
            {@const total = totals[entry.modelVersion]}
            {#if total !== undefined}
              <span class="row__meta" data-testid="assessment-answered-{entry.id}"
                >{$t('samm.answered', { count: entry.answered, total })}</span
              >
            {/if}
          {/if}
        </RowLink>
      </li>
    {/each}
  </ul>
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
