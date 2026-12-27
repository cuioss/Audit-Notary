<script lang="ts">
  import ColumnHead from '../../components/ColumnHead.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Notice from '../../components/Notice.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { IncidentYear, IncidentYears } from '../../api/types';
  import { formatDate } from '../../format';
  import { INCIDENTS_ADDRESS, repositoryInForce, yearAddress } from '../../incidents/model';
  import { currentLocale, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The first column of the lens Incidents (UC-IR-1, UC-IR-2): the years the person may read, newest first, each with
   * the incidents it holds, how many are not released yet, how many have a deadline that was missed, and how long the
   * repository is kept: until a date, without an end, or not known because no repository is set for the year. The row leads
   * to the year only, never to a repository. When none is set up for today it is told, since a new incident needs it.
   */
  interface Props {
    /** The years, or `null` while they are read. */
    years: IncidentYears | null;
    /** The selected year. */
    selected: string | null;
  }

  let { years, selected }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('years');

  /** The year of today, when the server says it; the repository of that year is the one a new incident needs. */
  let todayYear = $derived(years?.today ? years.today.slice(0, 4) : null);
  let missingCurrent = $derived(
    years !== null && years.years.length > 0 && repositoryInForce(years) === null,
  );

  /** @returns how long the repository of the year is kept, in words */
  function retentionOf(year: IncidentYear): string {
    if (year.repository === null) return $t('incidents.year.no-repository');
    if (year.retentionEnd === null) return $t('incidents.year.retention-unlimited');
    return $t('incidents.year.retention', { date: formatDate(year.retentionEnd, $currentLocale) });
  }
</script>

<ColumnHead
  kind="incident"
  kindLabel={$elementName('incident-reports')}
  title={$t('incidents.years.title')}
  href={INCIDENTS_ADDRESS}
/>
<div class="column" data-testid="years-column">
  {#if years === null}
    {#if waiting()}
      <p class="column__loading">{$t('common.loading')}</p>
    {/if}
  {:else if years.years.length === 0}
    <div data-testid="years-none">
      <EmptyState title={$t('incidents.years.none.title')} body={$t('incidents.years.none.body')} />
    </div>
  {:else}
    {#if missingCurrent}
      <div class="column__notice" data-testid="year-missing">
        <Notice
          tone="attention"
          title={$t('incidents.years.missing.title', { year: todayYear ?? '' })}
          body={$t('incidents.years.missing.body')}
        />
      </div>
    {/if}
    <ul class="column__list" data-testid="year-list">
      {#each years.years as year (year.year)}
        <li>
          <RowLink
            href={year.address || yearAddress(year.year)}
            selected={String(year.year) === selected}
            testId="year-{year.year}"
          >
            <span class="row__title">{year.year}</span>
            <span class="row__line">
              {#if year.current}
                <StatusLabel tone="running" label={$t('incidents.year.current')} />
              {/if}
              {#if year.withMissedDeadline > 0}
                {#if year.open > 0}
                  <ReasonBadge
                    tone="danger"
                    label={$t('incidents.year.missed', { count: year.withMissedDeadline })}
                  />
                {:else}
                  <!-- Every incident of the year is released: a deadline missed is a fact of the record, nothing to do,
                       so it is a line of meta text and no mark (one tag per fact). -->
                  <span class="row__meta" data-testid="year-missed-{year.year}">
                    {$t('incidents.year.missed', { count: year.withMissedDeadline })}
                  </span>
                {/if}
              {/if}
            </span>
            <span class="row__meta">
              {$t('incidents.year.counts', { count: year.incidents, open: year.open })}
            </span>
            <span class="row__meta">
              {retentionOf(year)}
            </span>
          </RowLink>
        </li>
      {/each}
    </ul>
  {/if}
</div>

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

  .column__notice {
    padding: 0 var(--space-4) var(--space-3);
  }

  .row__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    font-weight: var(--weight-semibold);
  }

  .row__line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
  }

  .row__meta {
    display: block;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
