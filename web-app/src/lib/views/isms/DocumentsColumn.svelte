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
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TagChips from '../../components/TagChips.svelte';
  import TagFilter from '../../components/TagFilter.svelte';
  import TagsUnread from '../../components/TagsUnread.svelte';
  import type { DocumentSummary } from '../../api/types';
  import { stateWord, statesOf } from '../../choices/choices';
  import { servedStates } from '../../choices/served.svelte';
  import {
    emptyTagFilter,
    tagFilterSet,
    tagsMatch,
    type TagFilterField,
    type TagFilterState,
  } from '../../catalogs/tags';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import { kindName } from '../../documents/categories';
  import { versionOfTag } from '../../documents/history';
  import { formatDate } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { ISMS_CATEGORY, documentsAddress, newDocumentAddress } from '../../isms/model';
  import { filterAnnouncer } from '../../shell/filterAnnouncer';
  import { stateTone } from '../samm/workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The second column of the lens ISMS (UC-ISMS-1): the documents of one type, or of every type, newest change first. A row
   * says where the document stands: its state, the release it holds (a document is released more than once, so the version
   * of the last release says how many there were), who changed it last, and its tags as chips. A document with a release
   * request waiting is a box, because someone needs to act; the act *New document* needs the edit right and says so when it
   * is missing. The tags filter the list (all of, any of, none of): in the browser while the list is complete, else the
   * holder of the filter asks the server; a refused tag is said at the filter, never as an empty list, and the count of
   * the documents that match is announced once the filter rests.
   */
  interface Props {
    /** The document type; `null` lists every type. */
    kind: string | null;
    /** The documents, newest change first, or `null` while they are read. */
    documents: DocumentSummary[] | null;
    /** Whether the server holds more documents than the list. */
    truncated?: boolean;
    /** The selected document. */
    selected: string | null;
    /** Whether the person may create a document (the right `edit` on the repository). */
    canCreate: boolean;
    /** Whether the list is the page's object, with no document beside it: it has room. */
    object?: boolean;
    /** The tag filter, bindable. */
    tagFilter?: TagFilterState;
    /** The server's refusals of the tag filter, by field; the list is not shown while the filter is refused. */
    tagErrors?: Partial<Record<TagFilterField, string>>;
    /** Whether the list is being read again for the tag filter: its count is said once the answer is in. */
    reading?: boolean;
  }

  let {
    kind,
    documents,
    truncated = false,
    selected,
    canCreate,
    object = false,
    tagFilter = $bindable(emptyTagFilter()),
    tagErrors = {},
    reading = false,
  }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('documents', 'filtered');

  /**
   * The words of the workflow states as the server serves them per document type (AUN-WEB-4, Choices by Their Source), as
   * the sheet of a document shows them; while they are not read, the words of the catalogue.
   */
  const states = servedStates(ISMS_CATEGORY);

  /** The tag catalogs of the documents; `null` while they are read. A failed read leaves the tags as references, unfiltered. */
  const readCatalogs = readTagCatalogs();
  /** The head of the list and its filters: the focus goes there once a retry has read the tags. */
  let head: ColumnHead | undefined = $state();
  let filters: Disclosure | undefined = $state();
  let tagCatalogs = $derived(readCatalogs.current);

  /** On a phone the documents come first: the filter stands folded, one tap away. */
  const NARROW = '(max-width: 599px)';
  const roomForFilters =
    typeof window === 'undefined' || typeof window.matchMedia !== 'function'
      ? true
      : !window.matchMedia(NARROW).matches;

  let ofKind = $derived((documents ?? []).filter((entry) => kind === null || entry.kind === kind));
  let shown = $derived(ofKind.filter((entry) => tagsMatch(entry.tags, tagFilter)));
  let tagged = $derived(tagFilterSet(tagFilter));
  let refused = $derived(Object.keys(tagErrors).length > 0);
  /**
   * Whether a tag filter has something to work on: rows of the type, a filter that is set or refused, or a page that is
   * cut at its limit, beyond which the server may hold documents of the type. The filter is offered then, and so is the
   * notice that the tag catalogs cannot be read.
   */
  let filterable = $derived(
    documents !== null && (ofKind.length > 0 || tagged || refused || truncated),
  );

  const announcer = filterAnnouncer(
    () =>
      refused
        ? $t('tags.filter.refused')
        : shown.length === 0 && truncated
          ? $t('isms.documents.truncated-none', { count: (documents ?? []).length })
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
</script>

<div class={['column', object && 'column--object']} data-testid="documents-column">
  <ColumnHead
    bind:this={head}
    kind="category"
    kindLabel={$t('isms.kind.type')}
    title={kind ? kindName($messagesStore, ISMS_CATEGORY, kind) : $t('isms.types.all')}
    href={documentsAddress(kind)}
  >
    {#snippet meta()}
      {#if documents !== null}{$t('documents.list.count', { count: shown.length })}{/if}
    {/snippet}
  </ColumnHead>

  <div class="column__acts" data-testid="document-new">
    {#if canCreate}
      <Link
        href={newDocumentAddress(kind)}
        look="primary"
        shortcut="create"
        data-testid="new-document"
      >
        {$t('documents.new')}
      </Link>
    {:else}
      <!-- The act stands at the start of the column: the reason that it is not available reads from the start too. -->
      <Button
        icon="act.next"
        disabledReason={$t('documents.list.new.no-right')}
        reasonAlign="start"
        shortcut="create"
      >
        {$t('documents.new')}
      </Button>
    {/if}
  </div>

  {#if filterable && tagCatalogs && tagCatalogs.length > 0}
    <Disclosure bind:this={filters} open={object && roomForFilters} testId="document-filters">
      {#snippet summary()}{$t('documents.list.filter')}{/snippet}
      <div class="column__filters">
        <TagFilter
          catalogs={tagCatalogs}
          bind:filter={tagFilter}
          errors={tagErrors}
          onchange={() => announcer.changed()}
          testId="filter-tags"
        />
      </div>
    </Disclosure>
  {/if}
  {#if readCatalogs.failed && filterable}
    <div class="column__refused">
      <TagsUnread
        reader={readCatalogs}
        focusTo={[() => filters?.control(), () => head?.heading()]}
      />
    </div>
  {/if}

  {#if documents === null}
    {#if waiting()}
      <p class="column__loading">{$t('common.loading')}</p>
    {/if}
  {:else if refused}
    <!-- The refusal stands at its field and here: the list of an earlier filter is not shown under it. -->
    <div class="column__refused" data-testid="filter-tags-refused">
      <Notice tone="danger" title={$t('tags.filter.refused')} />
    </div>
  {:else if shown.length === 0 && tagged && !truncated}
    <!-- Only a complete list can say that no document matches: a cut one may hold matches of this type beyond its page. -->
    <EmptyState
      icon="state.na"
      title={$t('documents.list.none-match.title')}
      body={$t('documents.list.none-match.body')}
    />
  {:else if shown.length === 0 && truncated}
    <!-- The page holds none of this type, but the server holds more: the list is not complete, so it is no empty list. -->
    <p class="column__note" data-testid="documents-incomplete">
      {$t('isms.documents.truncated-none', { count: (documents ?? []).length })}
    </p>
  {:else if shown.length === 0}
    <EmptyState
      icon="state.na"
      title={$t('documents.list.empty.title')}
      body={canCreate ? $t('documents.list.empty.body') : $t('documents.list.empty.read-only')}
    />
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
              <StatusLabel
                tone={stateTone(entry.state)}
                label={entry.state === 'released' && entry.release
                  ? $t('workflow.released-as', { version: versionOfTag(entry.release.tag) })
                  : stateWord(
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
            {#if kind === null}
              <span class="row__meta">{kindName($messagesStore, ISMS_CATEGORY, entry.kind)}</span>
            {/if}
            {#if entry.release}
              <span class="row__meta">
                {$t('isms.row.release', {
                  version: versionOfTag(entry.release.tag),
                  date: formatDate(entry.release.at, $currentLocale),
                })}
              </span>
            {/if}
            {#if entry.state !== 'released'}
              <span class="row__meta">
                {$t('isms.row.working', {
                  version: entry.version,
                  date: formatDate(entry.updatedAt, $currentLocale),
                  name: entry.updatedBy.name,
                })}
              </span>
            {/if}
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
    {#if truncated}
      <p class="column__note">{$t('documents.list.truncated', { count: shown.length })}</p>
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
    display: block;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
