<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import GridTable from '../../components/GridTable.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import StatusLabel, { type StatusTone } from '../../components/StatusLabel.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError, readFailureKey } from '../../api/errors';
  import type { ConfigurationCommit, ConfigurationDiff } from '../../api/types';
  import { configurationGroups } from '../../configuration/diff';
  import { configurationAddress } from '../../configuration/model';
  import { focusAfter } from '../../focus';
  import { formatDateTime } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import DiffRecord from '../documents/DiffRecord.svelte';

  /**
   * The history of the configuration file (UC-OPS-6; rest-api.adoc, The History and the Differences): the changes, newest first,
   * each with who made it, when, what became of it (in force, replaced since, not applied) and how many things it changed;
   * with `at` the changes of one of them as the record of a release reads them, a list row by row. The commits of the categories
   * are no part of it: the history of a category is part of its definition.
   *
   * The list is read again when the commit in force changes (`reading`), so that a save or a change by another person shows.
   */
  interface Props {
    /** The commit whose changes are shown; `undefined` for none. */
    at?: string;
    /** Changes whenever the history is to be read again. */
    reading: string;
    /** The catalogue with the names of the document types and the offered values. */
    messages: Record<string, string>;
  }

  let { at, reading, messages }: Props = $props();

  let commits = $state<ConfigurationCommit[] | null>(null);
  let truncated = $state(false);
  let failure = $state<string | null>(null);
  let diff = $state<ConfigurationDiff | null>(null);
  /** Why the changes of the chosen commit are not shown: the catalogue key; `null` for none. */
  let diffFailure = $state<string | null>(null);
  let latest = 0;
  let latestDiff = 0;

  async function readHistory(): Promise<void> {
    const ticket = ++latest;
    try {
      const answer = await apiClient.getConfigurationHistory();
      if (ticket !== latest) return;
      commits = answer.commits;
      truncated = answer.truncated;
      failure = null;
    } catch (error) {
      // A failure is told after a first read too: the list that stays is the one of an earlier state.
      if (ticket === latest) failure = readFailureKey(error);
    }
  }

  /** The commit whose changes were read to the end, with their record or their failure; `null` while a read runs. */
  let diffRead = $state<string | null>(null);

  async function readDiff(commit: string | undefined): Promise<void> {
    const ticket = ++latestDiff;
    diff = null;
    diffFailure = null;
    diffRead = null;
    if (!commit) return;
    try {
      const answer = await apiClient.getConfigurationDiff(commit);
      if (ticket !== latestDiff) return;
      diff = answer;
      diffRead = commit;
    } catch (error) {
      if (ticket !== latestDiff) return;
      diffFailure =
        isApiError(error) && error.outcome === 'UNREADABLE'
          ? 'configuration.history.unreadable'
          : isApiError(error) && error.outcome === 'NOT_FOUND'
            ? 'configuration.history.unknown'
            : readFailureKey(error);
      diffRead = commit;
    }
  }

  onMount(() => {
    void readHistory();
  });
  // The history is read again when the commit in force moves; the first read is the mount's.
  let first = true;
  $effect(() => {
    void reading;
    untrack(() => {
      if (first) first = false;
      else void readHistory();
    });
  });
  // The changes of the chosen commit are read when it is chosen, and again when the history moves.
  $effect(() => {
    void reading;
    const commit = at;
    untrack(() => void readDiff(commit));
  });

  /** The commit whose changes the person asked to see, until they stand on the page; `null` on the first load. */
  let asked = $state<string | null>(null);
  let changesHeading: HTMLElement | undefined = $state();
  // "Show changes" keeps the focus across the navigation; once the changes of the commit asked for stand on the page (their
  // read has ended, with the record or with the notice of its failure, both under the heading), their heading takes the
  // focus. While the read runs, the request waits. An address opened directly moves nothing.
  $effect(() => {
    const commit = at;
    const read = diffRead;
    untrack(() => {
      if (asked === null || asked !== commit || read !== commit) return;
      asked = null;
      void focusAfter(() => changesHeading);
    });
  });

  /**
   * @param event the click on "Show changes"
   * @returns whether the click opens the changes on this page: a plain primary click. A click with a modifier key or with
   * another button opens a tab or a window, and the page that stays must not move its focus when it later comes to show
   * that commit.
   */
  function isPlainClick(event: MouseEvent): boolean {
    return (
      event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
    );
  }

  /** The state a commit is in, as the dot says it. */
  const TONES: Record<ConfigurationCommit['status'], StatusTone> = {
    APPLIED: 'success',
    SUPERSEDED: 'neutral',
    REJECTED: 'danger',
    SKIPPED: 'attention',
  };

  let chosen = $derived(commits?.find((commit) => commit.commit === at) ?? null);
  let groups = $derived(
    diff ? configurationGroups(diff, { messages, t: $t, locale: $currentLocale }) : [],
  );

  /** @returns who made a commit; the words for a commit that names no one */
  function whoOf(commit: ConfigurationCommit): string {
    return commit.by?.name ?? $t('configuration.history.unknown-author');
  }
</script>

<section
  class="history"
  aria-labelledby="configuration-history"
  data-testid="configuration-history"
>
  <h2 class="history__title" id="configuration-history">{$t('configuration.history.title')}</h2>
  {#if failure}
    <div data-testid="history-failure">
      <Notice tone="danger" title={$t(failure)} live />
    </div>
  {/if}
  {#if commits === null}
    {#if !failure}<p class="history__text">{$t('common.loading')}</p>{/if}
  {:else if commits.length === 0}
    <p class="history__text" data-testid="history-empty">{$t('configuration.history.none')}</p>
  {:else}
    <p class="history__text">{$t('configuration.history.lede')}</p>
    <GridTable
      caption={$t('configuration.history.caption')}
      heads={[
        $t('configuration.history.when'),
        $t('configuration.history.who'),
        $t('configuration.history.state'),
        $t('configuration.history.changes'),
        $t('configuration.history.details'),
      ]}
      testId="history-table"
    >
      {#each commits as commit (commit.commit)}
        <tr data-testid="history-{commit.commit}" data-current={commit.commit === at}>
          <th scope="row">{formatDateTime(commit.at, $currentLocale)}</th>
          <td data-label={$t('configuration.history.who')}>{whoOf(commit)}</td>
          <td data-label={$t('configuration.history.state')}>
            <span class="cell">
              <StatusLabel
                tone={TONES[commit.status]}
                label={$t(`configuration.history.status.${commit.status}`)}
              />
              {#if commit.reason}
                <span class="cell__note">
                  {$t(`configuration.history.reason.${commit.reason}`, {
                    version: commit.applicationVersion,
                  })}
                </span>
              {/if}
            </span>
          </td>
          <td data-label={$t('configuration.history.changes')}>{commit.changes}</td>
          <td data-label={$t('configuration.history.details')}>
            {#if commit.commit === at}
              <span>{$t('configuration.history.shown')}</span>
            {:else}
              <Link
                href={configurationAddress(commit.commit)}
                aria-label={$t('configuration.history.show-of', {
                  time: formatDateTime(commit.at, $currentLocale),
                })}
                data-sveltekit-reset="false"
                onclick={(event) => {
                  if (isPlainClick(event)) asked = commit.commit;
                }}
                data-testid="history-show-{commit.commit}"
              >
                {$t('configuration.history.show')}
              </Link>
            {/if}
          </td>
        </tr>
      {/each}
    </GridTable>
    {#if truncated}
      <p class="history__text" data-testid="history-truncated">
        {$t('configuration.history.truncated')}
      </p>
    {/if}
  {/if}

  {#if at}
    <section class="changes" aria-labelledby="configuration-changes" data-testid="history-diff">
      <h3
        class="changes__title"
        id="configuration-changes"
        tabindex="-1"
        bind:this={changesHeading}
      >
        {chosen
          ? $t('configuration.changes.title', {
              time: formatDateTime(chosen.at, $currentLocale),
              name: whoOf(chosen),
            })
          : $t('configuration.changes.title-plain')}
      </h3>
      {#if diffFailure}
        <Notice tone="attention" title={$t(diffFailure)} live />
      {:else if diff === null}
        <p class="history__text">{$t('common.loading')}</p>
      {:else if groups.length === 0}
        <p class="history__text">{$t('configuration.changes.none')}</p>
      {:else}
        <DiffRecord
          {groups}
          shortLabels
          count={(count) => $t('configuration.changes.count', { count })}
          testId="configuration-record"
        >
          {#snippet value(change, side)}
            {@const shown = side === 'before' ? change.before : change.after}
            {#if Array.isArray(shown)}
              <span class="lines">
                {#each shown as line, index (index)}
                  <span>{line}</span>
                {/each}
              </span>
            {:else}
              <span class="text">{shown}</span>
            {/if}
          {/snippet}
        </DiffRecord>
      {/if}
    </section>
  {/if}
</section>

<style>
  .history {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .history__title {
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .history__text {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .cell {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .cell__note {
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .changes {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin-block-start: var(--space-5);
  }

  .changes__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
  }

  .lines {
    display: flex;
    flex-direction: column;
  }

  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
</style>
