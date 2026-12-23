<script lang="ts">
  import { untrack } from 'svelte';
  import Combobox, { type ComboboxHeld, type ComboboxOption } from '../components/Combobox.svelte';
  import Dialog from '../components/Dialog.svelte';
  import Icon from '../components/Icon.svelte';
  import Link from '../components/Link.svelte';
  import StatusLabel from '../components/StatusLabel.svelte';
  import {
    binding,
    characterKeys,
    SEQUENCE_JOIN_KEY,
    shortcutScope,
    strokeText,
  } from '../components/shortcuts';
  import { apiClient } from '../api/client';
  import { isApiError } from '../api/errors';
  import type { SearchResult } from '../api/types';
  import {
    emptyTagFilter,
    heldChip,
    heldTagOf,
    loadTagCatalogs,
    tagFilterErrors,
    tagFilterOptions,
    type TagCatalog,
  } from '../catalogs/tags';
  import { stateWord } from '../choices/choices';
  import { categoryName, hasDocumentsLens } from '../documents/categories';
  import { currentLocale, messagesStore, t } from '../i18n';
  import { checkReturn } from '../routes';
  import { stateTone } from '../views/samm/workflow';
  import { allItems, type NavItem } from './nav';

  /**
   * The search of the top bar: the views filter as you type, and from two characters the documents of every category
   * are searched through the index (`GET /api/v1/search`, UC-DOC-1), which also answers while the Git server cannot be
   * reached. Ctrl+K or Cmd+K opens it from anywhere. Enter opens the first match, views before documents; the arrow keys
   * move through the matches, each of which is an ordinary button or link, so Tab reaches them too. A document opens at
   * the address the server names. A search that cannot be made costs the documents only: the views stay.
   *
   * Beside the views stands the command *Keyboard shortcuts*, which opens the help (`ShortcutHelp.svelte`). Each view
   * and the command show their keys from the registry (`shortcuts.ts`): a view the go-to-lens sequence of its place in
   * the rail, the command the help key; while the single-key shortcuts are switched off, no keys are shown, as none act.
   * The keys shown act from the page, not inside the open palette, whose dialog refuses an unmodified global key: so no
   * item carries `aria-keyshortcuts`, which would claim the key for the focused item.
   *
   * The documents are also found by a tag (rest-api.adoc, The Tag Filter): a tag chosen under the search, from every tag
   * catalog of the documents (retired tags included, as a document may still carry one), is sent as `tagAll`, with the
   * text or without it; the text never matches a tag. A tag the server refuses is said at the field.
   */
  interface Props {
    /** Whether the palette is open, bindable. */
    open?: boolean;
    /** Opens an address inside the app. */
    onnavigate: (href: string) => void;
    /** Opens the keyboard shortcuts. */
    onhelp?: () => void;
  }

  let { open = $bindable(false), onnavigate, onhelp }: Props = $props();

  /** The fewest characters, after trimming, that search the documents (rest-api.adoc, decided provisionally). */
  const MIN_LENGTH = 2;
  /** The pause after the last key before the documents are asked. */
  const DEBOUNCE_MS = 250;

  /** What the search of the documents has come to. */
  type Documents =
    | { state: 'idle' }
    | { state: 'loading' }
    | { state: 'found'; results: SearchResult[]; truncated: boolean }
    | { state: 'failed' };

  // Every opening starts with an empty search: the query is derived from `open`, and typing writes over it.
  let query = $derived.by(() => {
    void open;
    return '';
  });
  /** The tag the documents must carry, a reference; every opening starts without one. */
  let tag = $derived.by(() => {
    void open;
    return '';
  });
  /** The text typed in the field of the tag; every opening starts without one. */
  let tagText = $derived.by(() => {
    void open;
    return '';
  });
  /** The catalogue key of the server's refusal of the tag, `null` for none. */
  let tagError = $state<string | null>(null);
  /** The tag catalogs of the documents; `null` until they are read, empty when the installation declares none. */
  let tagCatalogs = $state.raw<TagCatalog[] | null>(null);
  /** Whether a read of the tag catalogs is on its way; no state, nothing is drawn from it. */
  let readingTags = false;
  /** The number of the current opening of the palette. */
  let opening = 0;
  /** The opening in which the latest read of the tag catalogs was started. */
  let readOpening = 0;

  let input: HTMLInputElement | undefined = $state();
  let documents = $state<Documents>({ state: 'idle' });

  let needle = $derived(query.trim());
  /** The text is long enough to search the documents by it. */
  let textSearch = $derived(needle.length >= MIN_LENGTH);
  let searching = $derived(textSearch || tag !== '');

  /**
   * Reads the tag catalogs for the current opening. A read that fails offers no tag and is kept as no answer. When the
   * read that failed was started by an earlier opening (the palette was closed and opened again while it ran), the
   * opening that is on the screen has made no read of its own: it makes one now, so it does not stay without the search
   * by tag for a failure that is over. A read that this opening started is not made again: one read per opening.
   */
  function readTags() {
    readingTags = true;
    readOpening = opening;
    loadTagCatalogs().then(
      (catalogs) => {
        readingTags = false;
        tagCatalogs = catalogs;
      },
      () => {
        readingTags = false;
        if (open && readOpening !== opening) readTags();
      },
    );
  }

  // The tag catalogs are read when the palette is opened, until one read has answered. A failed read offers no tag in
  // this opening, so the next opening reads again and the search by tag comes back without a reload of the app.
  $effect(() => {
    if (!open) return;
    untrack(() => {
      opening += 1;
      if (tagCatalogs === null && !readingTags) readTags();
    });
  });

  /**
   * @returns the tags whose name contains the text typed in the field of the tag, upper and lower case alike, retired
   * ones included and marked, grouped by their catalog
   */
  function tagOptions(): ComboboxOption[] {
    const needle = tagText.trim().toLocaleLowerCase($currentLocale);
    return tagFilterOptions(tagCatalogs ?? [], $currentLocale)
      .filter((option) => option.label.toLocaleLowerCase($currentLocale).includes(needle))
      .map((option) => ({
        value: option.value,
        label: option.label,
        group: option.group,
        detail: option.retired ? $t('form.mark.retired') : undefined,
        descriptor: option.descriptor,
      }));
  }

  /** @returns how the chosen tag is shown: the entry's name and the mark of a retired one; an unlisted one by its id */
  function heldTag(): ComboboxHeld[] {
    return tag === '' ? [] : [heldChip(heldTagOf(tag, tagCatalogs ?? [], $currentLocale), 'id')];
  }

  let matches: NavItem[] = $derived.by(() => {
    const lower = needle.toLowerCase();
    return allItems($hasDocumentsLens).filter((item) =>
      $t(item.labelKey).toLowerCase().includes(lower),
    );
  });
  let hits = $derived(documents.state === 'found' ? documents.results : []);

  /** Whether the command that opens the keyboard shortcuts matches what is typed. */
  let helpMatches = $derived(
    $t('shortcut.help.command').toLowerCase().includes(needle.toLowerCase()),
  );

  const goToLens = binding('go-to-lens');
  const help = binding('help');

  /**
   * @param item a view
   * @returns the second key of its go-to-lens sequence, its place in the rail (1 to 9), or `null` past the ninth
   */
  function lensDigit(item: NavItem): string | null {
    const [first, last] = goToLens.keys[1].digits ?? [0, -1];
    const place = allItems($hasDocumentsLens).findIndex((other) => other.lens === item.lens) + 1;
    return place >= first && place <= last ? String(place) : null;
  }

  function openHelp() {
    open = false;
    onhelp?.();
  }

  /** The number of the latest search; the answer of an older one is dropped. */
  let latest = 0;

  // The documents are asked after a pause; typing on, closing the palette or an answer that comes late drops the question.
  $effect(() => {
    const text = textSearch ? needle : '';
    const chosen = tag;
    if (!open || (text === '' && chosen === '')) {
      documents = { state: 'idle' };
      // A refusal belongs to the tag it was given for: a palette with no tag, closed or reopened, shows none.
      if (chosen === '') tagError = null;
      return;
    }
    documents = { state: 'loading' };
    const timer = setTimeout(() => void search(text, chosen), DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      latest += 1;
    };
  });

  /**
   * @param text the text to search, empty to find by the tag alone
   * @param chosen the tag the documents must carry, empty for none
   */
  async function search(text: string, chosen: string) {
    const read = ++latest;
    try {
      const answer =
        chosen === ''
          ? await apiClient.search(text)
          : await apiClient.search(text, { ...emptyTagFilter(), all: [chosen] });
      if (read !== latest) return;
      tagError = null;
      // The address is the server's and is no more than data until it has passed the canonical-address check: an
      // address the app has no view for, or that is not a plain same-origin path, is not offered.
      documents = {
        state: 'found',
        results: answer.results.filter((hit) => checkReturn(hit.address) === hit.address),
        truncated: answer.truncated,
      };
    } catch (error) {
      if (read !== latest) return;
      // The server found the text too short or too long: the person is not told off, the documents just stay out. A tag
      // it refuses is said at the field of the tag.
      if (isApiError(error) && error.outcome === 'VALIDATION') {
        tagError = tagFilterErrors(error.errors).all ?? null;
        documents = { state: 'idle' };
      } else {
        tagError = null;
        documents = { state: 'failed' };
      }
    }
  }

  /**
   * @param value the tag chosen, empty when it was removed
   */
  function chooseTag(value: string) {
    tag = value;
    tagError = null;
  }

  function choose(item: NavItem) {
    open = false;
    onnavigate(item.href);
  }

  function openDocument(hit: SearchResult) {
    open = false;
    onnavigate(hit.address);
  }

  /** A click that opens the document in the page; with a modifier the browser opens it as the person asked. */
  function clicked(event: MouseEvent, hit: SearchResult) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    openDocument(hit);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      if (matches.length > 0) {
        event.preventDefault();
        choose(matches[0]);
      } else if (helpMatches) {
        event.preventDefault();
        openHelp();
      } else if (hits.length > 0) {
        event.preventDefault();
        openDocument(hits[0]);
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      items()[0]?.focus();
    }
  }

  /** @returns the matches in the order they stand: the views, then the documents */
  function items(): HTMLElement[] {
    return [...(list?.querySelectorAll<HTMLElement>('[data-palette-item]') ?? [])];
  }

  let list: HTMLElement | undefined = $state();

  /** Moves between the matches with the arrow keys; up from the first one returns to the input. */
  function handleListKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') all[Math.min(at + 1, all.length - 1)].focus();
    else if (at === 0) input?.focus();
    else all[at - 1].focus();
  }

  // Ctrl+K or Cmd+K opens the search from anywhere: the registry's binding of the shell (`shortcuts.ts`).
  $effect(() =>
    shortcutScope('global', {
      search: () => {
        open = true;
      },
    }),
  );

  /** @returns the name of the category of a hit: its own text, or the name of the lens of a delivered category */
  function kindOf(category: string): string {
    if (Object.hasOwn($messagesStore, `category.${category}.name`)) {
      return categoryName($messagesStore, category);
    }
    return Object.hasOwn($messagesStore, `lens.${category}`)
      ? $t(`lens.${category}`)
      : categoryName($messagesStore, category);
  }
</script>

<Dialog
  bind:open
  title={$t('shell.search.label')}
  closeLabel={$t('common.close')}
  initialFocus={() => input}
>
  <input
    bind:this={input}
    bind:value={query}
    class="palette__input"
    type="search"
    aria-label={$t('shell.search.label')}
    placeholder={$t('shell.search.placeholder')}
    onkeydown={handleKeydown}
    data-testid="search-input"
  />
  {#if tagCatalogs && tagCatalogs.length > 0}
    <div class="palette__tag">
      <Combobox
        label={$t('shell.search.tag')}
        options={tagOptions()}
        value={tag}
        held={heldTag()}
        text={tagText}
        error={tagError ? $t(tagError) : null}
        oninput={(text) => (tagText = text)}
        onchange={(value) => chooseTag(value)}
        testId="search-tag"
      />
    </div>
  {/if}
  <div class="palette__results" role="presentation" bind:this={list} onkeydown={handleListKeydown}>
    <!-- The heading of the views stands over a list or over the sentence that none matches, never over nothing. -->
    {#if searching && (matches.length > 0 || !helpMatches)}
      <h3 class="palette__group" id="palette-views">{$t('shell.search.group.views')}</h3>
    {/if}
    {#if matches.length === 0 && !helpMatches}
      <p class="palette__empty">{$t('shell.search.empty')}</p>
    {:else if matches.length > 0}
      <ul class="palette__list" aria-labelledby={searching ? 'palette-views' : undefined}>
        {#each matches as item (item.lens)}
          {@const digit = $characterKeys ? lensDigit(item) : null}
          <li>
            <button
              class="palette__item"
              type="button"
              onclick={() => choose(item)}
              data-palette-item
              data-testid="search-result-{item.lens}"
            >
              <Icon name={item.icon} size={20} />
              <span class="palette__name">{$t(item.labelKey)}</span>
              {#if digit}
                <span class="palette__keys" data-testid="search-result-keys-{item.lens}">
                  <kbd class="palette__key">{strokeText(goToLens.keys[0], $t)}</kbd>
                  <span>{$t(SEQUENCE_JOIN_KEY)}</span>
                  <kbd class="palette__key">{digit}</kbd>
                </span>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if helpMatches}
      {#if searching}
        <h3 class="palette__group" id="palette-commands">{$t('shell.search.group.commands')}</h3>
      {/if}
      <ul class="palette__list" aria-labelledby={searching ? 'palette-commands' : undefined}>
        <li>
          <button
            class="palette__item"
            type="button"
            onclick={openHelp}
            data-palette-item
            data-testid="search-command-help"
          >
            <Icon name="state.keyboard" size={20} />
            <span class="palette__name">{$t('shortcut.help.command')}</span>
            {#if $characterKeys}
              <span class="palette__keys" data-testid="search-command-help-keys">
                <kbd class="palette__key">{strokeText(help.keys[0], $t)}</kbd>
              </span>
            {/if}
          </button>
        </li>
      </ul>
    {/if}

    {#if searching}
      <h3 class="palette__group" id="palette-documents">{$t('shell.search.group.documents')}</h3>
      {#if documents.state === 'found' && hits.length > 0}
        <ul
          class="palette__list"
          aria-labelledby="palette-documents"
          data-testid="search-documents"
        >
          {#each hits as hit (`${hit.repository}/${hit.id}`)}
            <li class="palette__document">
              <Link
                href={hit.address}
                quiet
                look="row"
                onclick={(event: MouseEvent) => clicked(event, hit)}
                data-palette-item
                data-testid="search-document-{hit.id}"
              >
                <span class="palette__title">{hit.title}</span>
                <span class="palette__meta">
                  <span>{kindOf(hit.category)}</span>
                  <!-- The hits are of every category: the word of the catalogue, and the id of a state it has none
                       for, never its key. -->
                  <StatusLabel
                    tone={stateTone(hit.state)}
                    label={stateWord(hit.state, [], $currentLocale, $messagesStore)}
                  />
                </span>
              </Link>
            </li>
          {/each}
        </ul>
      {/if}
    {/if}
    <!-- One region that stays in the page, so what is written into it is announced politely. -->
    <div role="status" data-testid="search-live">
      {#if searching}
        <p class="palette__note" data-testid="search-status">
          {#if documents.state === 'loading'}
            {$t('shell.search.documents.loading')}
          {:else if documents.state === 'failed'}
            {$t('shell.search.documents.failed')}
          {:else if documents.state === 'found'}
            {#if hits.length === 0}
              {$t('shell.search.documents.none')}
            {:else if documents.truncated}
              {$t('shell.search.documents.truncated', { count: hits.length })}
            {:else}
              {$t('shell.search.documents.count', { count: hits.length })}
            {/if}
          {/if}
        </p>
      {:else if needle.length > 0}
        <p class="palette__note" data-testid="search-hint">{$t('shell.search.documents.hint')}</p>
      {/if}
    </div>
  </div>
</Dialog>

<style>
  .palette__input {
    inline-size: 100%;
    min-block-size: max(40px, var(--control-height));
    padding: 0 var(--space-3);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
  }

  .palette__tag {
    margin-block-start: var(--space-3);
  }

  .palette__results {
    max-block-size: 60vh;
    overflow-y: auto;
  }

  .palette__group {
    margin-block-start: var(--space-4);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .palette__list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin-block-start: var(--space-3);
    list-style: none;
  }

  /* A view is a button set like the documents beside it, which are links of the look `row`. */
  .palette__item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    inline-size: 100%;
    min-block-size: max(40px, var(--control-height));
    padding-inline: var(--space-2);
    border-radius: var(--radius-sm);
    text-align: start;
  }

  .palette__item:hover {
    background-color: var(--color-bg-subtle);
  }

  .palette__name {
    flex: 1 1 auto;
  }

  /* The keys of a view or a command stand at the end of its line, quieter than its name. */
  .palette__keys {
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-1);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    white-space: nowrap;
  }

  .palette__key {
    padding: 0 var(--space-1);
    border: 1px solid var(--color-border-field);
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .palette__title {
    font-family: var(--font-serif);
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
    color: var(--color-text-primary);
    overflow-wrap: anywhere;
  }

  .palette__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .palette__empty,
  .palette__note {
    margin-block-start: var(--space-3);
    color: var(--color-text-muted);
  }
</style>
