<script lang="ts">
  import { onDestroy } from 'svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import Disclosure from '../../components/Disclosure.svelte';
  import Icon from '../../components/Icon.svelte';
  import Link from '../../components/Link.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TagChips from '../../components/TagChips.svelte';
  import TagFilter from '../../components/TagFilter.svelte';
  import TagsUnread from '../../components/TagsUnread.svelte';
  import type { CatalogEntry, IncidentRow, IncidentYearList } from '../../api/types';
  import {
    emptyTagFilter,
    tagFilterSet,
    tagsMatch,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import { catalogLabel, stateWord, statesOf } from '../../choices/choices';
  import { servedStates } from '../../choices/served.svelte';
  import { parseCatalogReference } from '../../catalogs/reference';
  import { useFormServices } from '../../forms/services';
  import { formatDate } from '../../format';
  import {
    INCIDENT_CATEGORY,
    INCIDENT_KIND,
    incidentAddress,
    newAddress,
    yearAddress,
  } from '../../incidents/model';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { filterAnnouncer } from '../../shell/filterAnnouncer';
  import { stateTone } from '../samm/workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The second column of the lens Incidents (UC-IR-1, UC-IR-2): the incidents of a year, newest awareness first. Each
   * row says where the report stands in words (the state, the severity), the status of each stage, the deadlines (how
   * many are missed, which is next) and its tags as chips. A missed deadline is a box because it needs the person;
   * everything else is information. The incidents are filtered by their tags (all of, any of, none of) in the browser,
   * and the count that matches is announced once the filter rests.
   */
  interface Props {
    /** The year's incidents, or `null` while they are read. */
    list: IncidentYearList | null;
    /** The year of the address. */
    year: string;
    /** The selected incident. */
    selected: string | null;
    /** Whether the year takes a new incident and the person may edit the repository it is written in. */
    canCreate?: boolean;
  }

  let { list, year, selected, canCreate = false }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('year');

  /** @returns the words of a stage: its name */
  function stageName(id: string): string {
    return $t(`category.${INCIDENT_CATEGORY}.stage.${id}`);
  }

  const services = useFormServices();
  /** The words of the workflow states of an incident, as the server serves them. */
  const states = servedStates(INCIDENT_CATEGORY);
  let stateWords = $derived(statesOf(states.current, INCIDENT_KIND));
  /** The entries of the catalog of the severities (`incident-severity`), retired ones included, once they are read. */
  let severities = $state.raw<CatalogEntry[]>([]);
  /** The catalog the severities of the rows refer into; `null` while no row holds one. */
  let severityCatalog = $derived(
    list?.incidents
      .map((row) => (row.severity === null ? null : parseCatalogReference(row.severity)?.catalog))
      .find((catalog) => typeof catalog === 'string') ?? null,
  );
  $effect(() => {
    const catalog = severityCatalog;
    if (catalog === null) return;
    let live = true;
    void services.catalog(catalog).then((answer) => {
      if (live && answer.state === 'found') severities = answer.value;
    });
    return () => {
      live = false;
    };
  });

  /**
   * @returns the name of the severity's catalog entry in the user's language (its id while the catalog is read), or
   * `null` for an unanswered one
   */
  function severityOf(row: IncidentRow): string | null {
    if (row.severity === null) return null;
    const parts = parseCatalogReference(row.severity);
    return parts ? catalogLabel(parts.id, severities, $currentLocale) : row.severity;
  }

  /** The tag catalogs of the documents; `null` while they are read. A failed read leaves the tags as references, unfiltered. */
  const readCatalogs = readTagCatalogs();
  /** The head of the list and its filters: the focus goes there once a retry has read the tags. */
  let head: ColumnHead | undefined = $state();
  let filters: Disclosure | undefined = $state();
  let tagCatalogs = $derived(readCatalogs.current);

  let tagFilter = $state<TagFilterState>(emptyTagFilter());
  let shown = $derived((list?.incidents ?? []).filter((row) => tagsMatch(row.tags, tagFilter)));

  const announcer = filterAnnouncer(() =>
    shown.length === 0
      ? $t('documents.list.none-match.announce')
      : $t('documents.list.matches', { count: shown.length }),
  );
  onDestroy(() => announcer.stop());
</script>

<ColumnHead
  bind:this={head}
  kind="entry"
  kindLabel={$t('incidents.kind.year')}
  title={$t('incidents.year.title', { year })}
  href={yearAddress(year)}
/>
{#if canCreate}
  <p class="column__act">
    <Link href={newAddress(year)} look="primary" shortcut="create" data-testid="new-incident-link">
      {$t('incidents.new.act')}
    </Link>
  </p>
{/if}
{#if list === null}
  {#if waiting()}
    <p class="column__loading">{$t('common.loading')}</p>
  {/if}
{:else if list.incidents.length === 0}
  <p class="column__empty" data-testid="year-no-incidents">
    {$t('incidents.year.empty', { year })}
  </p>
{:else}
  {#if tagCatalogs && tagCatalogs.length > 0}
    <div class="column__filters">
      <Disclosure bind:this={filters} testId="incident-filters">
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
  {#if readCatalogs.failed}
    <div class="column__filters">
      <TagsUnread
        reader={readCatalogs}
        focusTo={[() => filters?.control(), () => head?.heading()]}
      />
    </div>
  {/if}
  {#if shown.length === 0 && tagFilterSet(tagFilter)}
    <p class="column__empty" data-testid="incident-none-match">
      {$t('documents.list.none-match.announce')}
    </p>
  {:else}
    <ul class="column__list" data-testid="incident-list">
      {#each shown as row (row.id)}
        <li>
          <RowLink
            href={row.address || incidentAddress(year, row.id)}
            selected={row.id === selected}
            testId="incident-{row.id}"
          >
            <span class="row__title">{row.title}</span>
            <span class="row__line">
              <StatusLabel
                tone={stateTone(row.state)}
                label={row.release
                  ? $t('workflow.released-as', { version: `v${row.version}` })
                  : stateWord(row.state, stateWords, $currentLocale, $messagesStore)}
              />
              {#if severityOf(row)}
                <span class="row__meta">
                  {$t('incidents.row.severity', { severity: severityOf(row) ?? '' })}
                </span>
              {/if}
            </span>
            <ul class="row__stages" aria-label={$t('incidents.row.stages')}>
              {#each row.stages as stage (stage.id)}
                <li class="stage stage--{stage.status}" data-status={stage.status}>
                  <span class="stage__mark" aria-hidden="true">
                    {#if stage.status === 'completed'}
                      <Icon name="state.check" size={16} />
                    {:else if stage.status === 'open'}
                      <span class="stage__open"></span>
                    {:else}
                      <span class="stage__none"></span>
                    {/if}
                  </span>
                  <span class="stage__name">{stageName(stage.id)}</span>
                  <span class="sr-only">{$t(`incidents.stage.status.${stage.status}`)}</span>
                </li>
              {/each}
            </ul>
            <span class="row__line">
              {#if row.deadlines.missed > 0}
                {#if row.frozen}
                  <!-- A released incident: a deadline missed is a fact of the record, nothing is left to do. The state
                       is the row's one dot, so the fact is a line of meta text (one tag per fact). -->
                  <span class="row__meta" data-testid="incident-missed-{row.id}">
                    {$t('incidents.row.missed', { count: row.deadlines.missed })}
                  </span>
                {:else}
                  <ReasonBadge
                    tone="danger"
                    label={$t('incidents.row.missed', { count: row.deadlines.missed })}
                  />
                {/if}
              {/if}
              {#if row.deadlines.open + row.deadlines.met + row.deadlines.missed === 0}
                <span class="row__meta">{$t('incidents.row.no-deadlines')}</span>
              {:else}
                <span class="row__meta">
                  {$t('incidents.row.deadlines', {
                    open: row.deadlines.open,
                    met: row.deadlines.met,
                  })}
                </span>
              {/if}
            </span>
            {#if row.deadlines.next}
              <span class="row__meta">
                {$t('incidents.row.next', {
                  rule: $t(`category.${INCIDENT_CATEGORY}.deadline.${row.deadlines.next.rule}`),
                  when: formatDate(row.deadlines.next.due, $currentLocale),
                })}
              </span>
            {/if}
            {#if row.awareAt}
              <span class="row__meta">
                {$t('incidents.row.aware', { date: formatDate(row.awareAt, $currentLocale) })}
              </span>
            {/if}
            {#if tagCatalogs}
              <TagChips
                catalogs={tagCatalogs}
                tags={row.tags ?? []}
                label={$t('documents.list.tags')}
                testId="incident-{row.id}"
              />
            {/if}
          </RowLink>
        </li>
      {/each}
    </ul>
  {/if}
  {#if list.truncated}
    <p class="column__note" data-testid="incident-list-truncated">
      {$t('incidents.year.truncated', { count: list.incidents.length })}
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

  .column__note {
    padding: var(--space-4);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .column__act {
    padding: var(--space-2) var(--space-4) var(--space-3);
    font-size: var(--text-sm);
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

  .row__stages {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    list-style: none;
    padding: var(--space-1) 0;
  }

  .stage {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-secondary);
  }

  .stage--not-applicable {
    color: var(--color-text-muted);
  }

  .stage__mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 16px;
    block-size: 16px;
    color: var(--color-success);
  }

  /*
   * An open stage is an empty ring, one that does not apply a dash. The status in words is read by a screen reader only
   * (`sr-only`), as doc/concepts/visual-design.adoc decides for the stages of a row: the eye reads the glyph, its colour
   * and the stage's name.
   */
  .stage__open {
    inline-size: 10px;
    block-size: 10px;
    border: 2px solid var(--color-running);
    border-radius: var(--radius-full);
  }

  .stage__none {
    inline-size: 8px;
    block-size: 2px;
    background-color: var(--color-neutral);
  }

  @media (forced-colors: active) {
    .stage__open {
      border-color: CanvasText;
    }

    .stage__none {
      background-color: CanvasText;
    }
  }
</style>
