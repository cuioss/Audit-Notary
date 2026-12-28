<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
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
  import TextField from '../../components/TextField.svelte';
  import type { Category, DocumentSummary, ValueDescriptor } from '../../api/types';
  import {
    emptyTagFilter,
    tagFilterSet,
    tagsMatch,
    type TagFilterField,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import { descriptorOptions, stateWord, statesOf } from '../../choices/choices';
  import { servedStates } from '../../choices/served.svelte';
  import { actionsOn, kindName } from '../../documents/categories';
  import { formatDate } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { filterAnnouncer } from '../../shell/filterAnnouncer';
  import { session } from '../../stores/app';
  import { elementName } from '../../stores/rail';
  import { stateTone } from '../samm/workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The documents of a category as a list column (UC-DOC-1): title, state, version, the last change and the tags as
   * chips, newest first. The state, the title and the tags (all of, any of, none of) filter the list in the browser (the
   * list holds at most 500 documents, so a filter is complete while it is not `truncated`; while it is, the holder of the
   * tag filter reads the list again with it). A refused tag is said at the filter and in a notice, never as an empty list.
   * A document with a pending release request carries a box, because someone is waiting for it; the action *New* creates
   * a document of a document type of the category. Once the person stops changing a filter, the announcer says politely
   * how many documents match, or that none does.
   */
  interface Props {
    /** The category. */
    category: Category;
    /** The documents of every document type of the category, newest change first; `null` while loading. */
    documents: DocumentSummary[] | null;
    /** Whether the server holds more documents than the list. */
    truncated?: boolean;
    /** The selected document. */
    selected: string | null;
    /** Whether the list is the page's object, with no document beside it: it has room, and its filters stand open. */
    object?: boolean;
    /** The tag filter, bindable: its holder reads the list again with it while the list is cut at its limit. */
    tagFilter?: TagFilterState;
    /** The server's refusals of the tag filter, by field; the list is not shown while the filter is refused. */
    tagErrors?: Partial<Record<TagFilterField, string>>;
    /** Whether the list is being read again for the tag filter: its count is said once the answer is in. */
    reading?: boolean;
  }

  let {
    category,
    documents,
    truncated = false,
    selected,
    object = false,
    tagFilter = $bindable(emptyTagFilter()),
    tagErrors = {},
    reading = false,
  }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('documents');

  /** The tag catalogs of the documents; `null` while they are read. A failed read leaves the tags as references, unfiltered. */
  const readCatalogs = readTagCatalogs();
  /** The head of the list and its filters: the focus goes there once a retry has read the tags. */
  let head: ColumnHead | undefined = $state();
  let filters: Disclosure | undefined = $state();
  let tagCatalogs = $derived(readCatalogs.current);
  let refused = $derived(Object.keys(tagErrors).length > 0);

  /**
   * The states the filter offers: the workflow states the server serves for the document types of the category, in the
   * order of their workflow; a state two types share is offered once.
   */
  const states = servedStates(() => category.id);
  let stateOptions = $derived.by(() => {
    const seen = new Map<string, ValueDescriptor>();
    for (const kind of category.kinds) {
      for (const state of statesOf(states.current, kind.id)) {
        if (!seen.has(state.id)) seen.set(state.id, state);
      }
    }
    return descriptorOptions([...seen.values()], $currentLocale);
  });

  /** On a phone the documents come first: the filters stand folded, one tap away. */
  const NARROW = '(max-width: 599px)';
  const roomForFilters =
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : !window.matchMedia(NARROW).matches;

  let stateFilter = $state('');
  let title = $state('');

  let switchedOff = $derived(category.enabled === false);
  let name = $derived($elementName(category.id));
  let editable = $derived(
    category.kinds.filter((kind) => actionsOn($session, kind.repository).includes('edit')),
  );
  let shown = $derived(
    (documents ?? []).filter(
      (entry) =>
        (stateFilter === '' || entry.state === stateFilter) &&
        entry.title.toLowerCase().includes(title.trim().toLowerCase()) &&
        tagsMatch(entry.tags, tagFilter),
    ),
  );

  /** Once the filters rest, the count of the documents that match is said, or that none does. */
  const announcer = filterAnnouncer(
    () =>
      refused
        ? $t('tags.filter.refused')
        : shown.length === 0
          ? $t('documents.list.none-match.announce')
          : $t('documents.list.matches', { count: shown.length }),
    () => reading,
  );
  onDestroy(() => announcer.stop());
  // A count held back while the list was read again for the tag filter is said once the answer is in.
  $effect(() => {
    if (!reading) untrack(() => announcer.settled());
  });

  /** The person changed a filter. */
  function filterChanged() {
    announcer.changed();
  }
</script>

<div class={['column', object && 'column--object']}>
  <ColumnHead
    bind:this={head}
    kind="category"
    kindLabel={$t('kind.category')}
    title={name}
    href="/categories/{category.id}"
  >
    {#snippet meta()}
      {#if documents !== null}{$t('documents.list.count', { count: documents.length })}{/if}
    {/snippet}
  </ColumnHead>

  {#if !switchedOff}
    <div class="column__acts" data-testid="document-new">
      {#if editable.length === 0}
        <Button
          icon="act.next"
          disabledReason={$t('documents.list.new.no-right')}
          reasonAlign="start"
          shortcut="create"
        >
          {$t('documents.new')}
        </Button>
      {:else if category.kinds.length === 1}
        <Link
          href="/categories/{category.id}/new"
          look="primary"
          shortcut="create"
          data-testid="new-document"
        >
          {$t('documents.new')}
        </Link>
      {:else}
        {#each editable as kind (kind.id)}
          <Link
            href="/categories/{category.id}/new?kind={kind.id}"
            look="secondary"
            data-testid="new-document-{kind.id}"
          >
            {$t('documents.new-kind', { kind: kindName($messagesStore, category.id, kind.id) })}
          </Link>
        {/each}
      {/if}
    </div>
  {/if}

  {#if documents === null}
    {#if waiting()}
      <p class="column__loading">{$t('common.loading')}</p>
    {/if}
  {:else if documents.length === 0 && !tagFilterSet(tagFilter) && !refused}
    <!-- A list read again for a tag filter may come back empty: that is no empty category, and the filter stays. -->
    <EmptyState
      icon="state.na"
      title={$t('documents.list.empty.title')}
      body={editable.length > 0 && !switchedOff
        ? $t('documents.list.empty.body')
        : $t('documents.list.empty.read-only')}
    />
  {:else}
    <Disclosure bind:this={filters} open={object && roomForFilters} testId="document-filters">
      {#snippet summary()}{$t('documents.list.filter')}{/snippet}
      <div class="column__filters">
        <Select
          label={$t('documents.list.filter.state')}
          placeholder={$t('documents.list.filter.all')}
          bind:value={stateFilter}
          options={stateOptions}
          onchange={filterChanged}
          testId="filter-state"
        />
        <TextField
          label={$t('documents.list.filter.title')}
          bind:value={title}
          oninput={filterChanged}
          testId="filter-title"
        />
        {#if tagCatalogs && tagCatalogs.length > 0}
          <TagFilter
            catalogs={tagCatalogs}
            bind:filter={tagFilter}
            errors={tagErrors}
            onchange={filterChanged}
            testId="filter-tags"
          />
        {/if}
      </div>
    </Disclosure>
    {#if readCatalogs.failed}
      <div class="column__refused">
        <TagsUnread
          reader={readCatalogs}
          focusTo={[() => filters?.control(), () => head?.heading()]}
        />
      </div>
    {/if}
    {#if refused}
      <!-- The refusal stands at its field and here: the list of an earlier filter is not shown under it. -->
      <div class="column__refused" data-testid="filter-tags-refused">
        <Notice tone="danger" title={$t('tags.filter.refused')} />
      </div>
    {:else if shown.length === 0}
      <!-- Nothing is said of the matches while the list could not be read: the notice above the columns says that. -->
      {#if waiting()}
        <EmptyState
          icon="state.na"
          title={$t('documents.list.none-match.title')}
          body={$t('documents.list.none-match.body')}
        />
      {/if}
    {:else}
      <ul class="column__list" data-testid="document-list">
        {#each shown as entry (entry.id)}
          <li>
            <RowLink
              href={entry.address}
              selected={entry.id === selected}
              testId="document-{entry.id}"
            >
              <span class="row__title">{entry.title}</span>
              <span class="row__line">
                <!-- The word of the state is the one the server serves for the document's type, as the filter above
                     offers it; never a key of the catalogue. -->
                <StatusLabel
                  tone={stateTone(entry.state)}
                  label={stateWord(
                    entry.state,
                    statesOf(states.current, entry.kind),
                    $currentLocale,
                    $messagesStore,
                  )}
                />
                {#if entry.requested}
                  <ReasonBadge label={$t('documents.list.requested')} />
                {/if}
              </span>
              <span class="row__line">
                <span class="row__meta">
                  {$t('documents.list.version', { version: entry.version })}
                </span>
                <span class="row__meta">
                  {$t('documents.list.changed', {
                    date: formatDate(entry.updatedAt, $currentLocale),
                    name: entry.updatedBy.name,
                  })}
                </span>
              </span>
              {#if tagCatalogs}
                <TagChips
                  catalogs={tagCatalogs}
                  tags={entry.tags ?? []}
                  label={$t('documents.list.tags')}
                  testId="document-{entry.id}"
                />
              {/if}
            </RowLink>
          </li>
        {/each}
      </ul>
    {/if}
    {#if truncated && !refused}
      <p class="column__note">{$t('documents.list.truncated', { count: documents.length })}</p>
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

  .column__refused {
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
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
