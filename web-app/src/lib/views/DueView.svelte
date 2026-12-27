<script lang="ts">
  import { onMount } from 'svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import KindMark, { type Kind } from '../components/KindMark.svelte';
  import Link from '../components/Link.svelte';
  import Notice from '../components/Notice.svelte';
  import ReasonBadge from '../components/ReasonBadge.svelte';
  import Sheet from '../components/Sheet.svelte';
  import MascotFigure from '../brand/MascotFigure.svelte';
  import Button from '../components/Button.svelte';
  import { apiClient } from '../api/client';
  import { errorMessageKey } from '../api/errors';
  import type { DueItem, RailAnswer, RepositoryDeleted } from '../api/types';
  import {
    isExpired,
    retentionWords,
    takeDeletion,
    type ExpiredItem,
  } from '../configuration/expired';
  import { dayParts, daysFrom, formatDate, formatRelativeDay } from '../format';
  import { currentLocale, t } from '../i18n';
  import { moduleOfRoute } from '../modules/registry';
  import { lensName } from '../shell/place';
  import { parseHref } from '../routes';
  import { session } from '../stores/app';
  import { now } from '../stores/clock';
  import { railRead } from '../stores/rail';
  import DashboardPage from '../templates/DashboardPage.svelte';
  import ConfigurationStartNotice from './configuration/ConfigurationStartNotice.svelte';
  import ExpiredRepositoryDialog from './configuration/ExpiredRepositoryDialog.svelte';

  /**
   * The start page (lens *Due*, UC-DOC-9): the person's daybook. Deadlines, reviews and releases waiting for them,
   * grouped into overdue, today, this week and later, one day after the other with the day in the gutter, as a
   * register's daybook is kept. An overdue entry carries a box, because it needs the person; every other entry says
   * its day quietly. The grouping follows the clock, so "today" becomes "overdue" without a reload. The summary above
   * the list says in text what its counts count, as the week it counts includes today, which has a group of its own.
   *
   * A release request (UC-DOC-8) shows who asked and the comment on its entry, the requester's `release` item and the
   * approvers' `review` item alike, so the comment is read before the document is opened. The list is read again when
   * the event stream names a request or a document that moved along its workflow.
   */
  let answered = $state<DueItem[] | null>(null);
  let failure = $state<string | null>(null);
  /** Whether the notice of the configuration asks for attention: the calm figure of an empty daybook is left out then. */
  let configurationAttention = $state(false);

  /**
   * An entry the list shows: an item with an address the app has a view for, or the end of a retention, which has no page
   * and opens the confirmation of a deletion (rest-api.adoc, Expired Repositories). The deadlines of a module or a
   * document category that is switched off are not shown (UC-KND-5, Variations): its page would answer as an unknown one.
   */
  type Listed = DueItem & { address: string; lens: Exclude<DueItem['lens'], 'settings'> };
  type Entry = Listed | ExpiredItem;

  /** The entries of the list, those of the elements the rail offers; a rail that is not known hides none. */
  let items = $derived(answered?.filter((item) => isListed(item, $railRead.list)) ?? null);

  function isListed(item: DueItem, rail: RailAnswer | null): item is Entry {
    if (isExpired(item)) return true;
    if (item.address === null || item.lens === 'settings') return false;
    const address = parseHref(item.address);
    if (address === null) return false;
    const element = moduleOfRoute(address.route)?.id ?? address.params.category;
    return (
      rail === null ||
      rail.groups.some((group) => group.entries.some((entry) => entry.element === element))
    );
  }

  /** @returns a key that is unique in a day: an expired repository has no address */
  function keyOf(item: Entry): string {
    return `${item.kind}:${isExpired(item) ? item.repository : item.address}`;
  }

  const KINDS: Record<Listed['lens'], Kind> = {
    samm: 'samm',
    'threat-models': 'threat-model',
    incidents: 'incident',
    isms: 'isms',
    // The neutral document mark of the generic documents lens.
    categories: 'document',
  };

  const GROUPS = ['overdue', 'today', 'week', 'later'] as const;
  type Group = (typeof GROUPS)[number];

  /** The number of the latest reading; the answer of an older one is dropped. */
  let latest = 0;

  /** The repository whose deletion is asked about, and whether the question is open. */
  let deleting = $state<ExpiredItem | null>(null);
  let asking = $state(false);
  /** Whether the person comes back from confirming their identity: the question is asked again with a note. */
  let returned = $state(false);
  /** The deletion that was made in this visit, for the notice above the list. */
  let deleted = $state<RepositoryDeleted | null>(null);

  async function load() {
    const read = ++latest;
    failure = null;
    try {
      const list = await apiClient.getDue();
      if (read !== latest) return;
      answered = list.items;
      reopen();
    } catch (error) {
      if (read === latest) failure = errorMessageKey(error);
    }
  }

  /** Opens the question again for the repository the person asked about before they left to confirm their identity. */
  function reopen(): void {
    const alias = takeDeletion();
    const item = items?.find(
      (entry): entry is ExpiredItem => isExpired(entry) && entry.repository === alias,
    );
    if (!item) return;
    deleting = item;
    returned = true;
    asking = true;
  }

  /** @param item the repository the person asked to delete */
  function askToDelete(item: ExpiredItem): void {
    deleting = item;
    returned = false;
    asking = true;
  }

  /** @param result the deletion: the list is read again, and the notice says what was done */
  function wasDeleted(result: RepositoryDeleted): void {
    deleted = result;
    // The row goes at once: a read that fails after the deletion must not leave its act behind.
    answered =
      answered?.filter((entry) => !(isExpired(entry) && entry.repository === result.alias)) ?? null;
    void refresh();
  }

  function groupOf(days: number): Group {
    if (days < 0) return 'overdue';
    if (days === 0) return 'today';
    if (days < 7) return 'week';
    return 'later';
  }

  let grouped = $derived.by(() => {
    const result: { group: Group; days: { date: string; items: Entry[] }[] }[] = [];
    if (!items) return result;
    const sorted = items.toSorted((a, b) => a.due.localeCompare(b.due));
    for (const group of GROUPS) {
      const inGroup = sorted.filter((item) => groupOf(daysFrom(item.due, $now)) === group);
      if (inGroup.length === 0) continue;
      const days: { date: string; items: Entry[] }[] = [];
      for (const item of inGroup) {
        const day = days.at(-1);
        if (day && day.date === item.due) day.items.push(item);
        else days.push({ date: item.due, items: [item] });
      }
      result.push({ group, days });
    }
    return result;
  });

  let overdue = $derived(items?.filter((item) => daysFrom(item.due, $now) < 0).length ?? 0);
  let week = $derived(
    items?.filter((item) => {
      const days = daysFrom(item.due, $now);
      return days >= 0 && days < 7;
    }).length ?? 0,
  );

  /** Reads the list again after an event, without the loading state or a failure that would replace the list. */
  async function refresh() {
    const read = ++latest;
    try {
      const list = await apiClient.getDue();
      if (read !== latest) return;
      answered = list.items;
      failure = null;
      // The first read that applies a list asks the question again, whichever it is: the one of the start or one of an event.
      reopen();
    } catch (error) {
      // The list on the page stays: it was true when it was read. Only a page that has none says why.
      if (read === latest && items === null) failure = errorMessageKey(error);
    }
  }

  onMount(() => {
    void load();
    return apiClient.subscribeEvents((event) => {
      if (event === 'release-requested' || event === 'document-transitioned') void refresh();
    });
  });

  /**
   * @returns the words of an entry: for the deadline of an incident its title with the rule in the language of the person
   * (the server's title ends in the rule's id, rest-api.adoc, The Deadlines), else the server's title
   */
  function titleOf(item: DueItem): string {
    const deadline = item.deadline;
    if (!deadline) return item.title;
    const suffix = `: ${deadline.rule}`;
    if (!item.title.endsWith(suffix)) return item.title;
    return $t('incidents.due.title', {
      incident: item.title.slice(0, -suffix.length),
      rule: $t(`category.incident-reports.deadline.${deadline.rule}`),
    });
  }

  /** @returns who asked for the release, in the words of the person looking: "You" for their own request */
  function askedBy(item: DueItem): string {
    return item.requestedBy?.pseudonym && item.requestedBy.pseudonym === $session?.user.pseudonym
      ? $t('due.request.own')
      : $t('due.request.by', { name: item.requestedBy?.name ?? '' });
  }
</script>

<DashboardPage title={$t('due.title')} intro={$t('due.intro')} testId="due-view">
  <ConfigurationStartNotice bind:attention={configurationAttention} />
  {#if deleted}
    <div data-testid="due-deleted">
      <Notice
        tone="success"
        title={$t('due.expired.deleted.title', {
          repository: deleted.alias,
          date: formatDate(deleted.deletedOn, $currentLocale, 'long'),
        })}
        body={$t('due.expired.deleted.body')}
        live
      />
    </div>
  {/if}
  {#if failure}
    <Notice tone="danger" title={$t(failure)} live />
  {:else if items === null}
    <p class="due__loading">{$t('common.loading')}</p>
  {:else if items.length === 0}
    <div class="due__calm">
      {#if !configurationAttention}
        <MascotFigure pose="at-work" />
      {/if}
      <EmptyState title={$t('due.empty')} body={$t('due.empty.body')} />
    </div>
  {:else}
    <!-- What the counts count is said in text beside them: the week of the summary includes today, its group does not. -->
    <p class="due__summary" data-testid="due-summary">
      {$t('due.summary', { overdue, week })}
      <span class="due__basis" data-testid="due-summary-basis">{$t('due.summary.basis')}</span>
    </p>
    <div class="due__sheet">
      <Sheet testId="due-list">
        <div class="daybook">
          {#each grouped as { group, days } (group)}
            <section class="daybook__group" aria-labelledby="due-{group}">
              <h2
                class={[
                  'daybook__group-title',
                  group === 'overdue' && 'daybook__group-title--overdue',
                ]}
                id="due-{group}"
              >
                {$t(`due.group.${group}`)}
              </h2>
              {#each days as day (day.date)}
                {@const parts = dayParts(day.date, $currentLocale)}
                <div class="daybook__day">
                  <p class="daybook__date">
                    <span class="sr-only">{formatDate(day.date, $currentLocale, 'long')}</span>
                    <span class="daybook__numeral" aria-hidden="true">{parts.day}</span>
                    <span class="daybook__month" aria-hidden="true"
                      >{parts.month} {parts.weekday}</span
                    >
                  </p>
                  <ul class="daybook__entries">
                    {#each day.items as item (keyOf(item))}
                      {@const days = daysFrom(item.due, $now)}
                      <li class="entry" data-kind={item.kind} data-lens={item.lens}>
                        <span class="entry__mark">
                          <KindMark
                            kind={isExpired(item) ? 'settings' : KINDS[item.lens]}
                            label={$lensName(item.lens, item.address)}
                            iconOnly
                          />
                        </span>
                        <span class="entry__body">
                          <span class="entry__title">
                            {#if isExpired(item)}
                              {$t('due.expired.title', { repository: item.repository })}
                            {:else}
                              <Link
                                href={item.address}
                                touchTarget="flush"
                                titleInk
                                aria-label={$t('due.open', { title: titleOf(item) })}
                              >
                                {titleOf(item)}
                              </Link>
                            {/if}
                          </span>
                          <span class="entry__meta">
                            {$t('due.kind-in', {
                              kind: $t(`due.kind.${item.kind}`),
                              lens: $lensName(item.lens, item.address),
                            })}
                          </span>
                          {#if isExpired(item)}
                            <span class="entry__facts" data-testid="due-expired-facts">
                              {retentionWords(item, $currentLocale, $t)}
                            </span>
                            <span class="entry__act">
                              <Button
                                onclick={() => askToDelete(item)}
                                aria-label={$t('due.expired.open', { repository: item.repository })}
                                data-testid="due-expired-act"
                              >
                                {$t('due.expired.review')}
                              </Button>
                            </span>
                          {:else if item.requestedBy && item.comment !== undefined}
                            <span class="entry__request" data-testid="due-request">
                              <span class="entry__asked">{askedBy(item)}</span>
                              <span class="entry__comment">{item.comment}</span>
                            </span>
                          {/if}
                        </span>
                        <span class="entry__when">
                          {#if days < 0}
                            <ReasonBadge
                              tone="danger"
                              label={$t('due.overdue', { count: -days })}
                              testId="due-overdue"
                            />
                          {:else}
                            <span class="entry__relative">
                              {$t('due.due-relative', {
                                when: formatRelativeDay(item.due, $currentLocale, $now),
                              })}
                            </span>
                          {/if}
                        </span>
                      </li>
                    {/each}
                  </ul>
                </div>
              {/each}
            </section>
          {/each}
        </div>
      </Sheet>
    </div>
  {/if}
</DashboardPage>

<ExpiredRepositoryDialog
  item={deleting}
  bind:open={asking}
  {returned}
  ondeleted={wasDeleted}
  onstale={() => void refresh()}
/>

<style>
  .due__sheet {
    max-inline-size: 68rem;
  }

  .due__loading {
    color: var(--color-text-muted);
  }

  .due__summary {
    margin-block-start: calc(var(--space-2) * -1);
    color: var(--color-text-primary);
    font-weight: var(--weight-medium);
  }

  .due__basis {
    color: var(--color-text-secondary);
    font-weight: var(--weight-regular);
  }

  .due__calm {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-block: var(--space-8);
  }

  .due__calm :global(.mascot) {
    max-inline-size: 9rem;
  }

  .daybook {
    display: flex;
    flex-direction: column;
    gap: var(--space-10);
  }

  .daybook__group-title {
    padding-block-end: var(--space-2);
    margin-block-end: var(--space-1);
    border-block-end: 2px solid var(--color-text-primary);
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .daybook__group-title--overdue {
    color: var(--color-danger);
    border-block-end-color: var(--color-danger);
  }

  .daybook__day {
    display: grid;
    grid-template-columns: 5.5rem minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: var(--space-4);
    border-block-end: 1px solid var(--color-border);
  }

  .daybook__date {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .daybook__numeral {
    font-family: var(--font-serif);
    font-size: var(--text-3xl);
    line-height: 1;
    font-weight: var(--weight-semibold);
    font-feature-settings: 'lnum' 1;
  }

  .daybook__month {
    margin-block-start: var(--space-1);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  .daybook__entries {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    list-style: none;
  }

  .entry {
    display: grid;
    grid-template-columns: 1.5rem minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--space-3);
  }

  .entry__mark {
    display: inline-flex;
    padding-block-start: 3px;
  }

  .entry__body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-inline-size: 0;
  }

  .entry__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .entry__meta,
  .entry__relative {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .entry__facts {
    max-inline-size: var(--measure);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .entry__act {
    margin-block-start: var(--space-1);
  }

  .entry__request {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-block-start: var(--space-1);
    max-inline-size: var(--measure);
  }

  .entry__asked {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-secondary);
  }

  .entry__comment {
    padding-inline-start: var(--space-3);
    border-inline-start: 3px solid var(--color-border-strong);
    font-family: var(--font-serif);
    font-size: var(--text-sm);
    overflow-wrap: anywhere;
  }

  .entry__when {
    padding-block-start: 4px;
    white-space: nowrap;
  }

  @media (max-width: 599px) {
    .daybook__day {
      grid-template-columns: 3.5rem minmax(0, 1fr);
      gap: var(--space-3);
    }

    .entry {
      grid-template-columns: 1.25rem minmax(0, 1fr);
    }

    .entry__when {
      grid-column: 2;
      padding-block-start: 0;
    }
  }
</style>
