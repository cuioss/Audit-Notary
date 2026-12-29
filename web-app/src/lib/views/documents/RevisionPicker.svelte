<script lang="ts" module>
  /** A revision the person chose, with the document it was chosen for. */
  interface Choice {
    /** The category id of the document. */
    category: string;
    /** The document id. */
    document: string;
    /** The chosen revision; `null` is the current state. */
    ref: string | null;
  }

  /**
   * The revision the person chose last, until the sheet of that revision is drawn (`undefined` for no choice): the choice
   * re-keys the sheet, so the picker that was chosen in is gone when the revision is shown. The choice belongs to its
   * document: the next picker drawn takes it up only when it is a picker of that document, and drops it otherwise, so a
   * choice whose navigation never came to its sheet (a read that failed, a navigation that was cancelled) is never
   * taken for a choice made in another document. A navigation that fails or is cancelled (the person stays on a sheet with
   * changes) leaves the picker that was chosen in standing: the choice is dropped then, so that a later picker of the same
   * document and revision, drawn for another reason, does not take it up.
   */
  let chosen: Choice | undefined = undefined;
</script>

<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import Select, { type SelectOption } from '../../components/Select.svelte';
  import type { Revision, RevisionAt } from '../../api/types';
  import { revisionKind } from '../../documents/history';
  import { focusAfter } from '../../focus';
  import { formatDateTime } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { formatAddress } from '../../routes';
  import { announce } from '../../shell/announcer.svelte';

  /**
   * The earlier states of a document (UC-DOC-2): a choice among the releases and the saves, which reads the document as it
   * was then at `?at=`. The current state is the empty choice. The link back from an earlier state is the one of the
   * sheet's notice "You are reading an earlier state" (UA-069): a sentence is said once on a screen, so the picker draws
   * no second one.
   *
   * A choice only changes what the page shows: once the sheet of the chosen revision is drawn its heading takes the
   * focus and the announcer says which revision is shown.
   */
  interface Props {
    /** The category id. */
    category: string;
    /** The id of the document type, which the address of the generic lens names; a lens with `addressFor` needs none. */
    type?: string;
    /** The document id. */
    document: string;
    /** The revisions, newest first; `null` while loading or when they could not be listed. */
    revisions: Revision[] | null;
    /** Whether the server holds more revisions than the list. */
    truncated?: boolean;
    /** Whether listing them failed. */
    failed?: boolean;
    /** What the open read says about its revision; `null` for the current state. */
    reading: RevisionAt | null;
    /**
     * Opens an address inside the app; `keepFocus` leaves the focus where the picker put it. A navigation that answers with
     * a promise tells the picker when it has ended, so that a choice it did not carry out is dropped.
     */
    onnavigate: (
      href: string,
      options?: { replace?: boolean; keepFocus?: boolean },
    ) => void | Promise<unknown>;
    /**
     * Whether a choice asks the navigation to keep the focus, for a lens whose choice re-keys the sheet: the heading of the
     * new sheet keeps the focus it takes. Without it a choice opens the address only.
     */
    keepFocus?: boolean;
    /**
     * The address of the document as it was at a revision (`null` for the current state), for a lens that has its own
     * address for its documents; the address of the generic lens by default.
     */
    addressFor?: (ref: string | null) => string;
  }

  let {
    category,
    type = '',
    document: id,
    revisions,
    truncated = false,
    failed = false,
    reading,
    onnavigate,
    keepFocus = false,
    addressFor,
  }: Props = $props();

  /** @returns the address of the document as it was at a revision, or the current state for none */
  function addressOf(ref: string | null): string {
    if (addressFor) return addressFor(ref);
    return formatAddress({
      route: 'categories.document',
      params: { category, type, document: id },
      ...(ref ? { query: { at: ref } } : {}),
    });
  }

  /** @returns the line that tells a revision apart: what it was, by whom, when */
  function describe(what: string, name: string, at: string): string {
    return $t('documents.revision.option', {
      what,
      name,
      when: formatDateTime(at, $currentLocale),
    });
  }

  let options: SelectOption[] = $derived.by(() => {
    const listed: SelectOption[] = (revisions ?? []).map((revision) => ({
      value: revision.ref,
      label: describe(revisionKind(revision, $t), revision.by.name, revision.at),
    }));
    // A revision the list does not hold (an address typed by hand) stays a choice, so the picker never shows another.
    if (reading && !listed.some((option) => option.value === reading.ref)) {
      listed.unshift({
        value: reading.ref,
        label: describe(revisionKind(reading, $t), reading.by.name, reading.at),
      });
    }
    return listed;
  });

  let root: HTMLDivElement | undefined = $state();

  /**
   * Shows the chosen revision. The navigation re-keys the sheet, whose heading then takes the focus; with `keepFocus` the
   * router leaves that focus alone, because the navigation was asked to keep it.
   */
  function choose(ref: string) {
    const choice: Choice = { category, document: id, ref: ref || null };
    chosen = choice;
    const going = keepFocus
      ? onnavigate(addressOf(choice.ref), { keepFocus: true })
      : onnavigate(addressOf(choice.ref));
    if (going instanceof Promise) {
      // A navigation that ended with this picker still standing did not re-key the sheet: it was cancelled or failed.
      const drop = () => {
        if (chosen === choice && mounted) chosen = undefined;
      };
      going.then(drop, () => {
        if (chosen === choice) chosen = undefined;
      });
    }
  }

  /** Whether this picker still stands; it goes with the sheet that a navigation re-keys. */
  let mounted = true;
  onDestroy(() => {
    mounted = false;
  });

  // The sheet of the chosen revision is drawn: its heading takes the focus, and the announcer says what is shown. A choice
  // made in another document is dropped here, unanswered: it is not this picker's to answer.
  onMount(() => {
    const choice = chosen;
    if (choice === undefined) return;
    chosen = undefined;
    if (choice.category !== category || choice.document !== id) return;
    const shown = choice.ref === (reading?.ref ?? null);
    if (!shown) return;
    void focusAfter(() => {
      const heading = root?.closest('.sheet-frame')?.querySelector<HTMLElement>('h1');
      if (heading) heading.tabIndex = -1;
      return heading;
    });
    announce(
      reading
        ? $t('documents.revision.shown', {
            what: describe(revisionKind(reading, $t), reading.by.name, reading.at),
          })
        : $t('documents.revision.shown.current'),
    );
  });
</script>

<div class="revisions" data-testid="revision-picker" bind:this={root}>
  {#if failed}
    <p class="revisions__note">{$t('documents.revision.failed')}</p>
  {:else if revisions !== null || reading}
    <Select
      label={$t('documents.revision.label')}
      placeholder={$t('documents.revision.current')}
      value={reading?.ref ?? ''}
      {options}
      onchange={choose}
      testId="revision-select"
    />
    {#if truncated}
      <p class="revisions__note">{$t('documents.revision.truncated')}</p>
    {/if}
  {/if}
</div>

<style>
  .revisions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .revisions :global(.field) {
    align-self: stretch;
  }

  .revisions__note {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }
</style>
