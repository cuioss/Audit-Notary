<script lang="ts">
  import { onMount } from 'svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import ScoreMeter from '../../components/ScoreMeter.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey } from '../../api/errors';
  import type { ReportsSummary } from '../../api/types';
  import { enumValues, labelsOf, valueLabel } from '../../choices/choices';
  import { Served, servedLabels } from '../../choices/served.svelte';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { ISMS_CATEGORY } from '../../isms/model';
  import { RISK_KIND, RISK_RATING_LABELS, RISK_RATING_POINTER } from '../../isms/risks';
  import {
    RISK_REGISTER_ADDRESS,
    SAMM_COMPARE_ADDRESS,
    SAMM_TREND_ADDRESS,
    THREAT_EVALUATION_ADDRESS,
    trendAddress,
  } from '../../reports/reports';
  import { formatDelta, formatScore } from '../../samm/scores';
  import DashboardPage from '../../templates/DashboardPage.svelte';

  /**
   * The dashboard of the lens Reports (`/reports`): one section for each register the person may read, with its figures
   * and the link to its report. The figures come from one request, so a figure and its report never disagree; a section
   * of a register the person may not read is not drawn. A figure that needs attention is written in the colour of its
   * state, and its term says the same in words.
   */
  let summary = $state<ReportsSummary | null>(null);
  let failure = $state<string | null>(null);

  onMount(() => {
    let current = true;
    apiClient.getReportsSummary().then(
      (loaded) => {
        if (current) summary = loaded;
      },
      (error: unknown) => {
        if (current) failure = errorMessageKey(error);
      },
    );
    return () => {
      current = false;
    };
  });

  let empty = $derived(
    summary !== null && !summary.samm && !summary.threatModels && !summary.risks,
  );

  /**
   * The ratings of the risk register as the server serves them: the `enum` of the schema of a risk, the highest first, with
   * the served labels. While the schema is not read, the ratings the summary counts are drawn, so that no figure is hidden.
   */
  const schemas = new Served(() => apiClient.getCategorySchema(ISMS_CATEGORY));
  const ismsLabels = servedLabels(ISMS_CATEGORY);
  let ratingLabels = $derived(labelsOf(ismsLabels.current, RISK_RATING_LABELS));
  let ratings = $derived.by(() => {
    const schema =
      schemas.current?.kinds.find((kind) => kind.id === RISK_KIND)?.schema ?? null;
    const served = enumValues(schema, RISK_RATING_POINTER);
    return served.length > 0
      ? served.toReversed()
      : Object.keys(summary?.risks?.byRating ?? {});
  });
  /** The counts of the summary by the served rating ids, which are strings and not the type `RiskRating`. */
  let countsByRating = $derived((summary?.risks?.byRating ?? {}) as Record<string, number>);
</script>

{#snippet figure(term: string, value: number, tone: 'plain' | 'danger' | 'attention' = 'plain')}
  <div class="figure figure--{tone}">
    <dt>{term}</dt>
    <dd>{value}</dd>
  </div>
{/snippet}

<DashboardPage
  title={$t('lens.reports')}
  intro={summary
    ? $t('reports.dashboard.intro', { date: formatDate(summary.today, $currentLocale) })
    : undefined}
  testId="reports-view"
>
  {#if failure}
    <Notice tone="danger" title={$t(failure)} live />
  {:else if summary === null}
    <p class="reports__muted">{$t('common.loading')}</p>
  {:else if empty}
    <EmptyState
      icon="state.na"
      title={$t('reports.dashboard.empty.title')}
      body={$t('reports.dashboard.empty.body')}
    />
  {:else}
    <div class="reports">
      {#if summary.samm}
        {@const samm = summary.samm}
        <section class="part" aria-labelledby="reports-samm" data-testid="reports-samm">
          <!-- One link per report: the heading names the section, the link under the figures opens the report. -->
          <h2 class="part__title" id="reports-samm">{$t('reports.samm.title')}</h2>
          <p class="part__lede">{$t('reports.samm.lede')}</p>
          <dl class="figures">
            {@render figure($t('reports.fig.scopes'), samm.scopes)}
            {@render figure($t('reports.fig.without-release'), samm.withoutRelease)}
            {@render figure($t('reports.fig.open'), samm.open)}
          </dl>
          {#if samm.latest.length === 0}
            <p class="reports__muted">{$t('reports.samm.latest.empty')}</p>
          {:else}
            <h3 class="part__sub">{$t('reports.samm.latest')}</h3>
            <ul class="latest" role="list">
              {#each samm.latest as entry (entry.scope)}
                <li class="latest__row" data-testid="reports-latest-{entry.scope}">
                  <span class="latest__name">
                    <Link href={trendAddress(entry.scope)} touchTarget>{entry.name}</Link>
                    <span class="latest__meta">{formatDate(entry.date, $currentLocale)}</span>
                  </span>
                  <ScoreMeter
                    value={entry.overall}
                    text={formatScore(entry.overall, $currentLocale)}
                    label={$t('samm.score.of', {
                      score: formatScore(entry.overall, $currentLocale),
                    })}
                  />
                  <span class="latest__change">
                    {entry.change === null
                      ? $t('reports.samm.change.none')
                      : $t('reports.samm.change', {
                          change: formatDelta(entry.change, $currentLocale),
                        })}
                  </span>
                </li>
              {/each}
            </ul>
          {/if}
          <p class="part__links">
            <Link href={SAMM_TREND_ADDRESS} data-testid="reports-open-trend" touchTarget
              >{$t('reports.samm.open-trend')}</Link
            >
            <Link href={SAMM_COMPARE_ADDRESS} data-testid="reports-open-compare" touchTarget
              >{$t('reports.samm.open-compare')}</Link
            >
          </p>
        </section>
      {/if}

      {#if summary.threatModels}
        {@const threats = summary.threatModels}
        <section class="part" aria-labelledby="reports-threats" data-testid="reports-threats">
          <h2 class="part__title" id="reports-threats">{$t('reports.threats.title')}</h2>
          <p class="part__lede">{$t('reports.threats.lede')}</p>
          <dl class="figures">
            {@render figure($t('reports.fig.services'), threats.services)}
            {@render figure($t('reports.fig.with-model'), threats.withModel)}
            {@render figure($t('reports.fig.without-model'), threats.withoutModel)}
            {@render figure($t('reports.fig.open-threats'), threats.openThreats)}
            {@render figure($t('reports.fig.untreated-threats'), threats.untreatedThreats)}
            {@render figure(
              $t('reports.fig.reviews-overdue'),
              threats.overdue,
              threats.overdue > 0 ? 'danger' : 'plain',
            )}
            {@render figure(
              $t('reports.fig.reviews-soon'),
              threats.dueSoon,
              threats.dueSoon > 0 ? 'attention' : 'plain',
            )}
          </dl>
          <p class="part__links">
            <Link href={THREAT_EVALUATION_ADDRESS} data-testid="reports-open-threats" touchTarget
              >{$t('reports.threats.open')}</Link
            >
          </p>
        </section>
      {/if}

      {#if summary.risks}
        {@const risks = summary.risks}
        <section class="part" aria-labelledby="reports-risks" data-testid="reports-risks">
          <h2 class="part__title" id="reports-risks">{$t('reports.risks.title')}</h2>
          <p class="part__lede">{$t('reports.risks.lede')}</p>
          <dl class="figures">
            {@render figure($t('reports.fig.risks'), risks.entries)}
            {#each ratings as rating (rating)}
              {@render figure(
                valueLabel(rating, ratingLabels, $currentLocale),
                countsByRating[rating] ?? 0,
              )}
            {/each}
            {@render figure(
              $t('reports.fig.risk-reviews-overdue'),
              risks.overdue,
              risks.overdue > 0 ? 'danger' : 'plain',
            )}
            {@render figure(
              $t('reports.fig.risk-reviews-soon'),
              risks.dueSoon,
              risks.dueSoon > 0 ? 'attention' : 'plain',
            )}
          </dl>
          <p class="part__lede">
            {risks.latestRelease
              ? $t('reports.risks.latest-release', {
                  date: formatDate(risks.latestRelease, $currentLocale),
                })
              : $t('reports.risks.none')}
          </p>
          <p class="part__links">
            <Link href={RISK_REGISTER_ADDRESS} data-testid="reports-open-risks" touchTarget
              >{$t('reports.risks.open')}</Link
            >
          </p>
        </section>
      {/if}
    </div>
  {/if}
</DashboardPage>

<style>
  /* The sections ask the width they are given, not the window's: the dashboard is a size container of its own. */
  .reports {
    container: reports / inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
    max-inline-size: 64rem;
  }

  .reports__muted {
    color: var(--color-text-muted);
  }

  .part {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-block-end: var(--space-8);
    border-block-end: 1px solid var(--color-border);
  }

  .part:last-child {
    border-block-end: none;
  }

  .part__title {
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
    font-weight: var(--weight-semibold);
  }

  .part__lede {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .part__sub {
    margin-block-start: var(--space-2);
    font-size: var(--text-base);
    font-weight: var(--weight-medium);
    color: var(--color-text-secondary);
  }

  .part__links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-6);
    /* A link under a section's figures is a target of its own: its line and a space above and below, 44 px on a phone. */
    --link-min-block-size: calc(1lh + 2 * var(--space-2));
  }

  .figures {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
    gap: var(--space-4) var(--space-5);
    margin: 0;
  }

  .figure {
    display: flex;
    flex-direction: column-reverse;
    /* The reversed column packs from the top: the figures of a row stand on one line whatever the length of the terms. */
    justify-content: flex-end;
    gap: var(--space-1);
    min-inline-size: 0;
  }

  .figure dt {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .figure dd {
    margin: 0;
    font-family: var(--font-serif);
    font-size: var(--text-2xl);
    line-height: 1;
    font-weight: var(--weight-semibold);
    font-feature-settings: 'lnum' 1;
  }

  .figure--danger dd {
    color: var(--color-danger);
  }

  .figure--attention dd {
    color: var(--color-attention-text);
  }

  .latest {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .latest__row {
    display: grid;
    grid-template-columns: minmax(8rem, 1fr) minmax(8rem, 12rem) minmax(8rem, 1fr);
    align-items: center;
    gap: var(--space-4);
    padding-block: var(--space-3);
    border-block-end: 1px solid var(--color-border);
  }

  .latest__name {
    display: flex;
    flex-direction: column;
    font-family: var(--font-serif);
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
  }

  .latest__meta,
  .latest__change {
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-weight: var(--weight-regular);
    color: var(--color-text-secondary);
  }

  /* A row of the latest scores stacks when the dashboard's own width is narrow, whatever the window. */
  @container reports (max-width: 40rem) {
    .latest__row {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-1);
    }
  }
</style>
