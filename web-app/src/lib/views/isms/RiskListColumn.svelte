<script lang="ts">
  import { onDestroy } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Chip from '../../components/Chip.svelte';
  import ColumnHead from '../../components/ColumnHead.svelte';
  import Disclosure from '../../components/Disclosure.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import RowLink from '../../components/RowLink.svelte';
  import Select from '../../components/Select.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TagChips from '../../components/TagChips.svelte';
  import TagFilter from '../../components/TagFilter.svelte';
  import TagsUnread from '../../components/TagsUnread.svelte';
  import { apiClient } from '../../api/client';
  import type { RegisterRisk } from '../../api/types';
  import {
    emptyTagFilter,
    tagFilterSet,
    tagsMatch,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import {
    descriptorOptions,
    enumOptions,
    enumValues,
    labelsOf,
    stateWord,
    statesOf,
    valueLabel,
  } from '../../choices/choices';
  import { Served, servedLabels, servedStates } from '../../choices/served.svelte';
  import { versionOfTag } from '../../documents/history';
  import { formatDate } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { ISMS_CATEGORY, REGISTER_ADDRESS, reviewOf } from '../../isms/model';
  import {
    NO_FILTER,
    filterRisks,
    isFiltered,
    newRiskAddress,
    ratingChoice,
    RISK_KIND,
    RISK_RATING_LABELS,
    RISK_RATING_POINTER,
    RISK_TREATMENT_LABELS,
    RISK_TREATMENT_POINTER,
    stateChoice,
    treatmentChoice,
    type RiskFilter,
  } from '../../isms/risks';
  import { ratingTone } from '../../reports/reports';
  import { filterAnnouncer } from '../../shell/filterAnnouncer';
  import { now } from '../../stores/clock';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The list of the risk register (UC-ISMS-2): every entry in every state, ordered by its running number. A row says what the
   * register is about, the risk with its number, its rating and, in words, where it stands: the release it holds, the working
   * version with who changed it last, the treatment, the owning team, the review date and its tags as chips. A risk with a
   * release request waiting is a box, because someone needs to act. The list is filtered by rating, treatment, state and
   * tags (all of, any of, none of) in the browser, which is complete while the server holds no more entries than the list
   * (`truncated`); a change of the tags is announced once the filter rests. The act *New risk* needs the edit right and says
   * so when it is missing.
   */
  interface Props {
    /** The entries, or `null` while they are read. */
    risks: RegisterRisk[] | null;
    /** Whether the server holds more entries than the list. */
    truncated?: boolean;
    /** Whether the person may not read the register. */
    forbidden?: boolean;
    /** The selected entry, `r-018`. */
    selected: string | null;
    /** Whether the person may record a risk (the right `edit` on the register). */
    canCreate: boolean;
    /** Whether the list is the page's object, with no risk beside it: it has room. */
    object?: boolean;
  }

  let {
    risks,
    truncated = false,
    forbidden = false,
    selected,
    canCreate,
    object = false,
  }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('register');

  /** What says that the person may not read the register. */
  let refusalEl: HTMLElement | undefined = $state();

  /** @returns that place while it is drawn: it takes the focus of the retry it answers */
  export function refusal(): HTMLElement | undefined {
    return refusalEl;
  }

  /** On a phone the risks come first: the filters stand folded, one tap away. */
  // A media query of the window, not a container query, on purpose: it decides the first state of the disclosure once,
  // in script, before the column is laid out, so there is no container width to ask yet; the person folds it after.
  const NARROW = '(max-width: 599px)';
  const roomForFilters =
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : !window.matchMedia(NARROW).matches;

  /**
   * What the filters offer, as the server serves it: the ratings and the treatments are the `enum`s of the schema of a
   * risk with the served labels, the states the workflow states of the document type `risk`.
   */
  const schemas = new Served(() => apiClient.getCategorySchema(ISMS_CATEGORY));
  const labels = servedLabels(ISMS_CATEGORY);
  const states = servedStates(ISMS_CATEGORY);
  let riskSchema = $derived(
    schemas.current?.kinds.find((kind) => kind.id === RISK_KIND)?.schema ?? null,
  );
  let ratingLabels = $derived(labelsOf(labels.current, RISK_RATING_LABELS));
  let treatmentLabels = $derived(labelsOf(labels.current, RISK_TREATMENT_LABELS));
  let ratingOptions = $derived(
    enumOptions(enumValues(riskSchema, RISK_RATING_POINTER), ratingLabels, $currentLocale),
  );
  let treatmentOptions = $derived(
    enumOptions(enumValues(riskSchema, RISK_TREATMENT_POINTER), treatmentLabels, $currentLocale),
  );
  let stateOptions = $derived(
    descriptorOptions(statesOf(states.current, RISK_KIND), $currentLocale),
  );

  /** The filters hold only *All* while a read of their options failed: the column says so and reads again. */
  let optionsFailed = $derived(schemas.failed || labels.failed || states.failed);
  function retryOptions() {
    for (const read of [schemas, labels, states]) if (read.failed) read.retry();
  }

  let filter = $state<RiskFilter>({ ...NO_FILTER });
  let tagFilter = $state<TagFilterState>(emptyTagFilter());
  let shown = $derived(
    filterRisks(risks ?? [], filter).filter((risk) => tagsMatch(risk.tags, tagFilter)),
  );
  let filtered = $derived(isFiltered(filter) || tagFilterSet(tagFilter));

  /** The tag catalogs of the documents; `null` while they are read. A failed read leaves the tags as references, unfiltered. */
  const readCatalogs = readTagCatalogs();
  /** The head of the list and its filters: the focus goes there once a retry has read the tags. */
  let head: ColumnHead | undefined = $state();
  let filters: Disclosure | undefined = $state();
  let tagCatalogs = $derived(readCatalogs.current);

  const announcer = filterAnnouncer(() =>
    shown.length === 0
      ? $t('documents.list.none-match.announce')
      : $t('documents.list.matches', { count: shown.length }),
  );
  onDestroy(() => announcer.stop());

  function clearFilters() {
    filter = { ...NO_FILTER };
    tagFilter = emptyTagFilter();
    // Only the person's own edits of the filters call the announcer: the count of the restored list is said here.
    announcer.changed();
  }

  /** @returns the sentence of the review date of an entry, in words: the date alone while it is far off */
  function reviewText(date: string | null): string | null {
    const review = reviewOf(date, $now);
    if (!review) return null;
    const day = formatDate(review.date, $currentLocale);
    return review.standing === 'overdue'
      ? $t('isms.review.overdue', { date: day, count: -review.days })
      : review.standing === 'due-soon'
        ? $t('isms.review.soon', { date: day, count: review.days })
        : day;
  }
</script>

<div class={['column', object && 'column--object']} data-testid="risks-column">
  <ColumnHead
    bind:this={head}
    kind="category"
    kindLabel={$t('isms.register.kind')}
    title={$t('isms.register.title')}
    href={REGISTER_ADDRESS}
  >
    {#snippet meta()}
      {#if risks !== null}
        {filtered
          ? $t('isms.register.filtered', { shown: shown.length, count: risks.length })
          : $t(truncated ? 'isms.register.count-more' : 'isms.register.count', {
              count: risks.length,
            })}
      {/if}
    {/snippet}
  </ColumnHead>

  <div class="column__acts" data-testid="risk-new">
    {#if canCreate}
      <Link href={newRiskAddress()} look="primary" shortcut="create" data-testid="new-risk">
        {$t('isms.register.new')}
      </Link>
    {:else}
      <!-- The act stands at the start of the column: the reason that it is not available reads from the start too. -->
      <Button
        icon="act.next"
        disabledReason={$t('isms.register.new.no-right')}
        reasonAlign="start"
        shortcut="create"
      >
        {$t('isms.register.new')}
      </Button>
    {/if}
  </div>

  {#if forbidden}
    <div data-testid="register-forbidden" tabindex="-1" bind:this={refusalEl}>
      <EmptyState
        icon="state.lock"
        title={$t('isms.register.forbidden.title')}
        body={$t('isms.register.forbidden.body')}
      />
    </div>
  {:else if risks === null}
    {#if waiting()}
      <p class="column__loading">{$t('common.loading')}</p>
    {/if}
  {:else if risks.length === 0}
    <div data-testid="register-empty">
      <EmptyState
        icon="state.na"
        title={$t('isms.register.empty.title')}
        body={canCreate ? $t('isms.register.empty.body') : $t('isms.register.empty.read-only')}
      />
    </div>
  {:else}
    <Disclosure bind:this={filters} open={object && roomForFilters} testId="risk-filters">
      {#snippet summary()}{$t('documents.list.filter')}{/snippet}
      <div class="column__filters">
        {#if optionsFailed}
          <Notice tone="attention" title={$t('isms.register.filter.failed')} live>
            {#snippet actions()}
              <Button onclick={retryOptions} data-testid="filter-options-retry">
                {$t('common.retry')}
              </Button>
            {/snippet}
          </Notice>
        {/if}
        <Select
          label={$t('isms.register.filter.rating')}
          options={ratingOptions}
          value={filter.rating}
          placeholder={$t('documents.list.filter.all')}
          onchange={(value) => (filter = { ...filter, rating: ratingChoice(value, ratingOptions) })}
          testId="filter-rating"
        />
        <Select
          label={$t('isms.register.filter.treatment')}
          options={treatmentOptions}
          value={filter.treatment}
          placeholder={$t('documents.list.filter.all')}
          onchange={(value) =>
            (filter = { ...filter, treatment: treatmentChoice(value, treatmentOptions) })}
          testId="filter-treatment"
        />
        <Select
          label={$t('documents.list.filter.state')}
          options={stateOptions}
          value={filter.state}
          placeholder={$t('documents.list.filter.all')}
          onchange={(value) => (filter = { ...filter, state: stateChoice(value, stateOptions) })}
          testId="filter-state"
        />
        {#if tagCatalogs && tagCatalogs.length > 0}
          <TagFilter
            catalogs={tagCatalogs}
            bind:filter={tagFilter}
            onchange={() => announcer.changed()}
            testId="filter-tags"
          />
        {/if}
      </div>
    </Disclosure>
    {#if readCatalogs.failed}
      <div class="column__failure">
        <TagsUnread
          reader={readCatalogs}
          focusTo={[() => filters?.control(), () => head?.heading()]}
        />
      </div>
    {/if}

    {#if shown.length === 0}
      <div data-testid="register-none-match">
        <EmptyState
          icon="state.na"
          title={$t('isms.register.none-match.title')}
          body={truncated
            ? $t('isms.register.none-match.truncated', { count: risks.length })
            : $t('isms.register.none-match.body')}
        >
          {#snippet actions()}
            <Button onclick={clearFilters} data-testid="filter-clear">
              {$t('isms.register.filter.clear')}
            </Button>
          {/snippet}
        </EmptyState>
      </div>
    {:else}
      <ul class="column__list" data-testid="risk-list">
        {#each shown as risk (risk.id)}
          {@const review = reviewText(risk.reviewDue)}
          <li>
            <RowLink
              href={risk.address}
              selected={risk.entry === selected}
              testId="risk-{risk.entry}"
            >
              <span class="row__title">{risk.title}</span>
              <span class="row__line">
                <Chip value={risk.id} label={$t('isms.risk.number')} />
                {#if risk.rating}
                  <StatusLabel
                    tone={ratingTone(risk.rating)}
                    label={valueLabel(risk.rating, ratingLabels, $currentLocale)}
                    testId="risk-rating-{risk.entry}"
                  />
                {/if}
                {#if risk.requested}
                  <ReasonBadge label={$t('documents.list.requested')} />
                {/if}
              </span>
              <span class="row__meta" data-testid="risk-state-{risk.entry}">
                {#if risk.state === 'released' && risk.release}
                  {$t('isms.risk.row.released', {
                    version: versionOfTag(risk.release.tag),
                    date: formatDate(risk.release.at, $currentLocale),
                  })}
                {:else}
                  {$t('isms.risk.row.open', {
                    state: stateWord(
                      risk.state,
                      statesOf(states.current, RISK_KIND),
                      $currentLocale,
                      $messagesStore,
                    ),
                    version: risk.version,
                    date: formatDate(risk.updatedAt, $currentLocale),
                    name: risk.updatedBy.name,
                  })}
                {/if}
              </span>
              <span class="row__meta">
                {risk.treatment
                  ? $t('isms.risk.row.treatment', {
                      treatment: valueLabel(risk.treatment, treatmentLabels, $currentLocale),
                    })
                  : $t('isms.risk.row.treatment-none')}
              </span>
              <span class="row__meta">
                {risk.owner
                  ? $t('isms.risk.row.owner', { name: risk.owner.name })
                  : $t('isms.risk.row.owner-none')}
              </span>
              {#if review}
                <span class="row__meta" data-testid="risk-review-{risk.entry}">
                  {$t('isms.risk.row.review', { date: review })}
                </span>
              {/if}
              {#if risk.origin}
                <span class="row__meta">
                  {$t('isms.risk.row.origin', { title: risk.origin.title })}
                </span>
              {/if}
              {#if tagCatalogs}
                <TagChips
                  catalogs={tagCatalogs}
                  tags={risk.tags ?? []}
                  label={$t('documents.list.tags')}
                  testId="risk-{risk.entry}"
                />
              {/if}
            </RowLink>
          </li>
        {/each}
      </ul>
    {/if}
    {#if truncated}
      <p class="column__note" data-testid="register-truncated">
        {$t('isms.register.truncated', { count: risks.length })}
      </p>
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

  .column__filters {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-block-end: var(--space-3);
    max-inline-size: 20rem;
  }

  .column__failure {
    padding-block: var(--space-3);
  }

  .column__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
  }

  .column__loading,
  .column__note {
    padding: var(--space-4);
    color: var(--color-text-muted);
  }

  .column__note {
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
    display: block;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
