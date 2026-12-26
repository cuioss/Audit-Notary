<script lang="ts">
  import { onDestroy } from 'svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import Disclosure from '../../components/Disclosure.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TagChips from '../../components/TagChips.svelte';
  import TagFilter from '../../components/TagFilter.svelte';
  import TagsUnread from '../../components/TagsUnread.svelte';
  import type { ThreatModelService } from '../../api/types';
  import {
    emptyTagFilter,
    tagFilterSet,
    tagsMatch,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import { stateWord, statesOf, valueLabel } from '../../choices/choices';
  import { servedLabels, servedStates } from '../../choices/served.svelte';
  import { formatDate } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import {
    intervalMonths,
    linkTarget,
    protectionNeedLabels,
    statusTone,
  } from '../../reports/reports';
  import { filterAnnouncer } from '../../shell/filterAnnouncer';
  import {
    modelAddress,
    newAddress,
    serviceAddress,
    THREAT_CATEGORY,
    THREAT_KIND,
  } from '../../threats/model';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * A service of the lens Threat models (UC-TM-1, UC-TM-2): its threat models with the state of each, its review and its
   * tags as chips, the review interval its protection needs give, the recipes the person has started and the way to a new
   * model. The models are filtered by their tags (all of, any of, none of) in the browser, and the count that matches is
   * announced once the filter rests. A service that is retired keeps its models readable and gets no new one.
   */
  interface Props {
    /** The service page, or `null` while it is read. */
    service: ThreatModelService | null;
    /** The selected model. */
    selected: string | null;
    /** Whether the person may create a model. */
    canCreate?: boolean;
  }

  let { service, selected, canCreate = false }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('service');

  let months = $derived(service ? intervalMonths(service.service.reviewInterval) : null);
  /** The words of a protection need, as the directory serves them. */
  const directoryLabels = servedLabels('directory');
  /** The words of the workflow states of a threat model, as the server serves them. */
  const states = servedStates(THREAT_CATEGORY);
  let stateWords = $derived(statesOf(states.current, THREAT_KIND));

  /** The tag catalogs of the documents; `null` while they are read. A failed read leaves the tags as references, unfiltered. */
  const readCatalogs = readTagCatalogs();
  /** The head of the list and its filters: the focus goes there once a retry has read the tags. */
  let head: ColumnHead | undefined = $state();
  let filters: Disclosure | undefined = $state();
  let tagCatalogs = $derived(readCatalogs.current);

  let tagFilter = $state<TagFilterState>(emptyTagFilter());
  let shown = $derived((service?.models ?? []).filter((entry) => tagsMatch(entry.tags, tagFilter)));

  const announcer = filterAnnouncer(() =>
    shown.length === 0
      ? $t('documents.list.none-match.announce')
      : $t('documents.list.matches', { count: shown.length }),
  );
  onDestroy(() => announcer.stop());
</script>

{#if service === null}
  {#if waiting()}
    <p class="column__loading">{$t('common.loading')}</p>
  {/if}
{:else}
  <ColumnHead
    bind:this={head}
    kind="entry"
    kindLabel={$t('threats.kind.service')}
    title={service.service.name}
    href={serviceAddress(service.service.id)}
  >
    {#snippet meta()}
      <span class="meta-line">
        {$t('threats.review.need', {
          need: valueLabel(
            service.service.protectionNeed,
            protectionNeedLabels(directoryLabels.current),
            $currentLocale,
          ),
        })}
      </span>
      {#if months !== null}
        <span class="meta-line">{$t('reports.threat.interval', { months })}</span>
      {/if}
    {/snippet}
  </ColumnHead>
  {#if service.service.retired}
    <div class="column__notice" data-testid="service-retired">
      <Notice
        tone="info"
        title={$t('threats.service.retired.title')}
        body={$t('threats.service.retired.body')}
      />
    </div>
  {/if}
  {#if service.models.length > 0 && tagCatalogs && tagCatalogs.length > 0}
    <div class="column__filters">
      <Disclosure bind:this={filters} testId="model-filters">
        {#snippet summary()}{$t('documents.list.filter')}{/snippet}
        <div class="column__filter">
          <TagFilter
            catalogs={tagCatalogs}
            bind:filter={tagFilter}
            onchange={() => announcer.changed()}
            testId="filter-tags"
          />
        </div>
      </Disclosure>
    </div>
  {/if}
  {#if readCatalogs.failed && service.models.length > 0}
    <div class="column__notice">
      <TagsUnread
        reader={readCatalogs}
        focusTo={[() => filters?.control(), () => head?.heading()]}
      />
    </div>
  {/if}
  {#if service.models.length === 0}
    <p class="column__empty" data-testid="service-no-models">{$t('threats.service.no-models')}</p>
  {:else if shown.length === 0 && tagFilterSet(tagFilter)}
    <p class="column__empty" data-testid="model-none-match">
      {$t('documents.list.none-match.announce')}
    </p>
  {:else}
    <ul class="column__list" role="list" data-testid="model-list">
      {#each shown as entry (entry.model)}
        <li>
          <RowLink
            href={linkTarget(entry.address) ?? modelAddress(service.service.id, entry.model)}
            selected={entry.model === selected}
            testId="model-{entry.model}"
          >
            <span class="row__title">{entry.title}</span>
            <!-- One tag per row (the tag grammar): the review status is the mark, the workflow state a line of meta text. -->
            <span class="row__meta" data-testid="model-state-{entry.model}">
              {entry.version === null
                ? stateWord(entry.state, stateWords, $currentLocale, $messagesStore)
                : $t('workflow.released-as', { version: `v${entry.version}` })}
            </span>
            <span class="row__line">
              {#if entry.status === 'overdue'}
                <ReasonBadge
                  tone="danger"
                  label={$t('reports.due.overdue', { count: -(entry.dueInDays ?? 0) })}
                />
              {:else if entry.status === 'due-soon'}
                <ReasonBadge
                  tone="attention"
                  label={$t('reports.due.soon', { count: entry.dueInDays ?? 0 })}
                />
              {:else}
                <StatusLabel
                  tone={statusTone(entry.status)}
                  label={$t(`reports.threat.status.${entry.status}`)}
                />
              {/if}
            </span>
            <span class="row__meta">
              {$t('threats.counts.short', {
                open: entry.threats.open,
                untreated: entry.threats.untreated,
              })}
            </span>
            {#if entry.reviewDue}
              <span class="row__meta">
                {$t('threats.review.due-on', { date: formatDate(entry.reviewDue, $currentLocale) })}
              </span>
            {/if}
            {#if tagCatalogs}
              <TagChips
                catalogs={tagCatalogs}
                tags={entry.tags ?? []}
                label={$t('documents.list.tags')}
                testId="model-{entry.model}"
              />
            {/if}
          </RowLink>
        </li>
      {/each}
    </ul>
  {/if}
  {#if service.drafts.length > 0}
    <ul class="column__drafts" role="list" data-testid="recipe-drafts">
      {#each service.drafts as draft (draft.recipe)}
        <li>
          <Link
            href={newAddress(service.service.id, draft.recipe)}
            data-testid="continue-{draft.recipe}"
            touchTarget
          >
            {$t('threats.draft.continue', { recipe: draft.title })}
          </Link>
        </li>
      {/each}
    </ul>
  {/if}
  {#if canCreate && !service.service.retired}
    <p class="column__act">
      <Link
        href={newAddress(service.service.id)}
        shortcut="create"
        data-testid="new-threat-model-link"
        touchTarget
      >
        {$t('threats.new.act')}
      </Link>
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

  .column__loading,
  .column__empty {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }

  .column__filters {
    padding: 0 var(--space-4) var(--space-3);
  }

  .column__filter {
    padding-block-end: var(--space-3);
    max-inline-size: 20rem;
  }

  .column__notice {
    padding: 0 var(--space-4) var(--space-3);
  }

  .column__drafts {
    padding: var(--space-3) var(--space-4) 0;
    list-style: none;
    font-size: var(--text-sm);
  }

  .column__act {
    padding: var(--space-3) var(--space-4);
    font-size: var(--text-sm);
  }

  .meta-line {
    display: block;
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
