<script lang="ts" module>
  /**
   * The display descriptor of a catalog entry (doc/concepts/choices-and-catalogs.adoc, The Display Descriptor): the icon
   * and the colour drawn before the label, through the glyphs of `CatalogLabel`, and the description in the user's
   * language.
   */
  export interface ComboboxDescriptor {
    /** The icon, a name of the application's set written with `-` (`state-lock`). */
    icon?: string | null;
    /** The colour, a name of the closed set or its `#rrggbb` code. */
    color?: string | null;
    /** The description, already in the user's language; the detail line of an option that has no `detail`. */
    description?: string | null;
  }

  /** One option of a combobox. */
  export interface ComboboxOption {
    value: string;
    label: string;
    /** The heading of the group the option stands under; none for an option of no group. */
    group?: string;
    /** A second line under the label (a role, a path). */
    detail?: string;
    /** Initials shown in an avatar before the label (a person). */
    initials?: string;
    /**
     * The descriptor of a catalog entry: its icon and colour stand before the label and its description is the detail
     * line, so that it is read with the option.
     */
    descriptor?: ComboboxDescriptor;
    /**
     * `option` (the default) is a value to hold; `narrow` is no value but narrows the list: choosing it sets the
     * narrowing chip in the field, and the caller offers what lies within it.
     */
    kind?: 'option' | 'narrow';
  }

  /**
   * The mark of a held value, as `ResolvedValue` shows it: `unknown` for a person the directory does not know,
   * `not-found` for a reference that names no entry.
   */
  export type ComboboxMark = 'retired' | 'former' | 'unknown' | 'not-found';

  /** How a held value is shown: its label and its mark. */
  export interface ComboboxHeld {
    value: string;
    label: string;
    mark?: ComboboxMark;
    /** The descriptor of a held catalog entry: its chip shows the icon and the colour; by default the option's. */
    descriptor?: ComboboxDescriptor;
  }

  /** An option with its place in the list (the order of the popup, the groups together). */
  interface Entry {
    option: ComboboxOption;
    index: number;
    key: string;
  }

  /** A group of the popup; `label` is null for the options of no group. */
  interface Group {
    label: string | null;
    key: string;
    entries: Entry[];
  }

  /**
   * @param options the options in the order they come
   * @returns the groups in the order of their first option, each option numbered in the order the popup shows it; the key
   * of an entry is unique within its group, also for two options of one value (one person under two teams of one path)
   */
  function groupEntries(options: ComboboxOption[]): Group[] {
    const groups: Group[] = [];
    for (const option of options) {
      const label = option.group ?? null;
      const found = label === null ? undefined : groups.find((group) => group.label === label);
      const base = `${option.kind ?? 'option'}:${option.value}`;
      const entry = { option, index: 0, key: base };
      if (found) {
        for (let again = 1; found.entries.some((other) => other.key === entry.key); again += 1) {
          entry.key = `${base}#${again}`;
        }
        found.entries.push(entry);
      } else
        groups.push({
          label,
          key: label === null ? `o:${groups.length}` : `g:${label}`,
          entries: [entry],
        });
    }
    let index = 0;
    for (const group of groups) {
      for (const entry of group.entries) entry.index = index++;
    }
    return groups;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { focusAfter } from '../focus';
  import { t } from '../i18n';
  import Avatar from './Avatar.svelte';
  import CatalogLabel from './CatalogLabel.svelte';
  import FieldFrame from './FieldFrame.svelte';
  import Icon from './Icon.svelte';
  import IconButton from './IconButton.svelte';
  import ReasonBadge from './ReasonBadge.svelte';
  import StatusLabel from './StatusLabel.svelte';
  import { uniqueId } from './uniqueId';

  /**
   * A text field that finds a value in a list: an editable combobox with a listbox popup and list autocomplete, after
   * the WAI-ARIA Authoring Practices combobox pattern (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/, sections
   * "Keyboard Interaction" and "WAI-ARIA Roles, States, and Properties") and the MDN page of the combobox role
   * (https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/combobox_role). The focus stays in
   * the input and the option in reach is named by `aria-activedescendant`; Down and Up move through the options (Down on
   * a closed list opens it on the first, Up on the last), Home and End go to the first and the last while the list is
   * open, Enter chooses, Alt+Down opens without moving, Alt+Up closes, Escape closes the list and a second Escape clears
   * the text. The open button is outside the tab order (tabindex -1), as the MDN page asks of a visible control beside
   * the combobox.
   *
   * The caller hands in the options that fit the text (the component does not filter), and the held values are shown as
   * chips before the input: one in the single mode, several in the mode `multiple`; each chip is a button that removes
   * it, named "Remove …". A `narrow` option sets the narrowing chip instead, removed by its button or by Backspace in an
   * empty field. The component announces nothing itself: the caller says the end states (the count, nobody matches).
   * An option of a catalog entry carries its descriptor: the icon and the colour stand before its label and on the chip
   * of the held entry, hidden from assistive technology, and the description is the option's detail line.
   */
  interface Props {
    /** The label. */
    label: string;
    /** Whether the label is read by assistive technology only. */
    labelHidden?: boolean;
    /** The options that fit the text, in the order the caller wants them; options of one group are shown together. */
    options: ComboboxOption[];
    /** Whether several values are held (chips) instead of one. */
    multiple?: boolean;
    /** The held value of the single mode, bindable; empty while nothing is held. */
    value?: string;
    /** The held values of the mode `multiple`, bindable. */
    values?: string[];
    /**
     * How the held values are shown (label and mark). A held value the caller does not describe is shown by the label of
     * its option, else by the value itself: a caller whose values must never be shown describes every held value.
     */
    held?: ComboboxHeld[];
    /** The typed text, bindable. */
    text?: string;
    /** The narrowing option that is set, bindable; null while the list is not narrowed. */
    narrowing?: ComboboxOption | null;
    /** The field error. */
    error?: string | null;
    /** Whether a value is required. */
    required?: boolean;
    /** The word after the label that says the choice is mandatory (the schema's `required`); no native validation. */
    mark?: string;
    /** One or more lines of help. */
    hint?: string | string[];
    /**
     * Called after a held value changed: with the value chosen or removed and the held values after the change (the
     * single mode holds at most one; an empty value there means that the value was removed).
     */
    onchange?: (value: string, values: string[]) => void;
    /** Called with the text after the person changed it (typed, cleared by Escape, emptied by a choice). */
    oninput?: (text: string) => void;
    /** Called with the narrowing option after it was set, or with null after it was removed. */
    onnarrow?: (option: ComboboxOption | null) => void;
    /** Content below the field: notes of what is offered or held, part of the field's description. */
    after?: Snippet;
    /**
     * A test id, on the input; in the single mode the icon and the colour of the held value carry it with the suffix
     * `-glyphs`.
     */
    testId?: string;
  }

  let {
    label,
    labelHidden = false,
    options,
    multiple = false,
    value = $bindable(''),
    values = $bindable([]),
    held = [],
    text = $bindable(''),
    narrowing = $bindable(null),
    error = null,
    required = false,
    mark,
    hint,
    onchange,
    oninput,
    onnarrow,
    after,
    testId,
  }: Props = $props();

  const id = uniqueId('combobox');
  const listId = `${id}-list`;
  // Element references read only in handlers: plain variables, not state (UA-120).
  let input: HTMLInputElement | undefined;
  let root: HTMLElement | undefined;

  /** Whether the person asked for the list; it shows only while there are options. */
  let open = $state(false);
  let groups = $derived(groupEntries(options));
  let entries = $derived(groups.flatMap((group) => group.entries));
  let expanded = $derived(open && entries.length > 0);
  /** The option in reach (`aria-activedescendant`); none again whenever the options change. */
  let active = $derived.by(() => {
    void entries;
    return -1;
  });

  let heldValues = $derived(multiple ? values : value ? [value] : []);
  let heldEntries = $derived(
    heldValues.map((held_value) => {
      const described = held.find((candidate) => candidate.value === held_value);
      const option = options.find(
        (candidate) => candidate.value === held_value && candidate.kind !== 'narrow',
      );
      return {
        value: held_value,
        label: described?.label ?? option?.label ?? held_value,
        mark: described?.mark,
        descriptor: described?.descriptor ?? option?.descriptor,
      };
    }),
  );

  /**
   * @param index the number of an option
   * @returns the id of its element
   */
  function optionId(index: number): string {
    return `${id}-option-${index}`;
  }

  /** @param next the text after an act of the person */
  function setText(next: string) {
    text = next;
    oninput?.(next);
  }

  /** @param option the option the person chose */
  function choose(option: ComboboxOption) {
    if (option.kind === 'narrow') {
      narrowing = option;
      setText('');
      open = true;
      onnarrow?.(option);
    } else if (multiple) {
      if (!values.includes(option.value)) values = [...values, option.value];
      setText('');
      open = false;
      onchange?.(option.value, values);
    } else {
      value = option.value;
      setText('');
      open = false;
      onchange?.(option.value, [option.value]);
    }
    input?.focus();
  }

  /** @param removed the held value whose chip the person removed */
  function remove(removed: string) {
    if (multiple) {
      values = values.filter((candidate) => candidate !== removed);
      onchange?.(removed, values);
    } else {
      value = '';
      onchange?.('', []);
    }
    void focusAfter(() => input);
  }

  function clearNarrowing() {
    narrowing = null;
    onnarrow?.(null);
    void focusAfter(() => input);
  }

  function toggle() {
    open = !expanded;
    input?.focus();
  }

  /** @param event a key on the input */
  function onkeydown(event: KeyboardEvent) {
    // A key that composes a character in an input method belongs to the composition, as in Dialog (MDN, Element:
    // keydown event, "keydown events with IME", https://developer.mozilla.org/en-US/docs/Web/API/Element/keydown_event).
    if (event.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (event.altKey) {
          open = true;
        } else if (!expanded) {
          open = true;
          active = entries.length > 0 ? 0 : -1;
        } else {
          active = Math.min(active + 1, entries.length - 1);
        }
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (event.altKey) {
          open = false;
        } else if (!expanded || active === -1) {
          open = true;
          active = entries.length - 1;
        } else {
          active = Math.max(active - 1, 0);
        }
        break;
      case 'Home':
      case 'End':
        // With the list closed the keys stay with the text (the cursor), as the pattern lets them.
        if (expanded) {
          event.preventDefault();
          active = event.key === 'Home' ? 0 : entries.length - 1;
        }
        break;
      case 'Enter':
        if (expanded && active >= 0) {
          event.preventDefault();
          choose(entries[active].option);
        }
        break;
      case 'Escape':
        // A key event that is cancelled sends no close request, so a surrounding modal dialog stays open
        // (https://html.spec.whatwg.org/multipage/interaction.html#close-requests).
        if (expanded) {
          event.preventDefault();
          open = false;
        } else if (text !== '') {
          event.preventDefault();
          open = false;
          setText('');
        }
        break;
      case 'Backspace':
        if (text === '' && narrowing) {
          event.preventDefault();
          clearNarrowing();
        }
        break;
      default:
        break;
    }
  }

  /** @param event the focus leaving an element of the combobox */
  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget;
    if (next instanceof Node && root?.contains(next)) return;
    open = false;
  }

  // The option in reach stays in sight in a list that scrolls.
  $effect(() => {
    if (!expanded || active < 0) return;
    document.getElementById(optionId(active))?.scrollIntoView?.({ block: 'nearest' });
  });

  const MARK_TEXT = {
    retired: 'form.mark.retired',
    former: 'form.mark.former',
    unknown: 'form.mark.unknown-person',
    'not-found': 'form.mark.not-found',
  } as const;
</script>

<FieldFrame {hint} {error}>
  {#snippet children(described)}
    <div class="combobox" bind:this={root} {onfocusout}>
      <label class={['combobox__label', labelHidden && 'sr-only']} for={id}
        >{label}{#if mark}<span class="combobox__mark">{mark}</span>{/if}</label
      >
      <!-- data-focus-frame: the box draws the input's focus ring (below), and says so to the keyboard sweep of web-e2e. -->
      <div class={['combobox__box', error && 'combobox__box--invalid']} data-focus-frame>
        {#each heldEntries as entry (entry.value)}
          <span class="combobox__held">
            <button
              type="button"
              class="combobox__chip"
              aria-label={$t('combobox.remove', { label: entry.label })}
              onclick={() => remove(entry.value)}
              >{#if entry.descriptor}<CatalogLabel
                  name={entry.label}
                  icon={entry.descriptor.icon}
                  color={entry.descriptor.color}
                  glyphsOnly
                  testId={testId && !multiple ? `${testId}-glyphs` : undefined}
                />{/if}<span class="combobox__chip-text">{entry.label}</span><Icon
                name="act.close"
                size={16}
              /></button
            >
            {#if entry.mark === 'unknown' || entry.mark === 'not-found'}
              <ReasonBadge label={$t(MARK_TEXT[entry.mark])} />
            {:else if entry.mark}
              <StatusLabel
                tone={entry.mark === 'retired' ? 'attention' : 'neutral'}
                label={$t(MARK_TEXT[entry.mark])}
              />
            {/if}
          </span>
        {/each}
        {#if narrowing}
          <button
            type="button"
            class="combobox__chip combobox__chip--narrow"
            aria-label={$t('combobox.clear-narrowing', { label: narrowing.label })}
            onclick={clearNarrowing}
            ><span class="combobox__chip-text">{narrowing.label}</span><Icon
              name="act.close"
              size={16}
            /></button
          >
        {/if}
        <input
          bind:this={input}
          {id}
          class="combobox__input"
          type="text"
          role="combobox"
          autocomplete="off"
          value={text}
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          aria-required={required ? 'true' : undefined}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={[
            heldEntries.length > 0 ? `${id}-held` : null,
            after ? `${id}-after` : null,
            described,
          ]
            .filter(Boolean)
            .join(' ') || undefined}
          data-testid={testId}
          oninput={(event) => {
            open = true;
            setText(event.currentTarget.value);
          }}
          {onkeydown}
        />
        <IconButton
          icon="act.down"
          label={$t('combobox.toggle')}
          tabindex={-1}
          aria-expanded={expanded}
          aria-controls={listId}
          onclick={toggle}
        />
      </div>
      {#if heldEntries.length > 0}
        <span class="sr-only" id="{id}-held"
          >{heldEntries.map((entry) => entry.label).join(', ')}</span
        >
      {/if}
      <!-- The pointer chooses without taking the focus from the input: the focus stays there and the option in reach is
           named by aria-activedescendant, so the list takes no focus of its own (the pattern's own examples give it no
           tabindex). -->
      <!-- svelte-ignore a11y_interactive_supports_focus -->
      <div
        class="combobox__list"
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!expanded}
        onmousedown={(event) => event.preventDefault()}
      >
        {#each groups as group, groupIndex (group.key)}
          {#if group.label === null}
            {#each group.entries as entry (entry.key)}
              {@render row(entry)}
            {/each}
          {:else}
            <!-- The heading id is the number of the group: a label holds blanks, which aria-labelledby reads as the
                 separator of several ids. -->
            <div class="combobox__group" role="group" aria-labelledby="{id}-group-{groupIndex}">
              <div class="combobox__group-label" role="presentation" id="{id}-group-{groupIndex}">
                {group.label}
              </div>
              {#each group.entries as entry (entry.key)}
                {@render row(entry)}
              {/each}
            </div>
          {/if}
        {/each}
      </div>
      {#if after}
        <div class="combobox__after" id="{id}-after">{@render after()}</div>
      {/if}
    </div>
  {/snippet}
</FieldFrame>

{#snippet row(entry: Entry)}
  {@const detail = entry.option.detail ?? entry.option.descriptor?.description}
  <!-- The keys of an option are taken by the input, which holds the focus (aria-activedescendant). -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    class={[
      'combobox__option',
      entry.index === active && 'combobox__option--active',
      entry.option.kind === 'narrow' && 'combobox__option--narrow',
    ]}
    id={optionId(entry.index)}
    role="option"
    tabindex="-1"
    aria-selected={entry.index === active}
    onclick={() => choose(entry.option)}
  >
    {#if entry.option.initials}
      <Avatar name={entry.option.label} initials={entry.option.initials} size="sm" />
    {/if}
    {#if entry.option.descriptor}
      <CatalogLabel
        name={entry.option.label}
        icon={entry.option.descriptor.icon}
        color={entry.option.descriptor.color}
        glyphsOnly
      />
    {/if}
    <span class="combobox__option-text">
      <span class="combobox__option-label">{entry.option.label}</span>
      {#if detail}
        <span class="combobox__option-detail">{detail}</span>
      {/if}
    </span>
    {#if entry.option.kind === 'narrow'}
      <Icon name="act.next" size={16} />
    {/if}
  </div>
{/snippet}

<style>
  .combobox {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .combobox__label {
    font-weight: var(--weight-medium);
  }

  .combobox__mark {
    margin-inline-start: var(--space-2);
    font-size: var(--text-xs);
    font-weight: var(--weight-regular);
    color: var(--color-text-muted);
  }

  .combobox__box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    min-height: var(--control-height);
    padding-inline: var(--space-1);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
    background-color: var(--control-bg);
  }

  .combobox__box--invalid {
    border-color: var(--color-danger);
  }

  /* The ring of the focused input is drawn around the whole field, the chips and the open button included; the input
     keeps the transparent outline of base.css, which forced colours paint. */
  .combobox__box:has(.combobox__input:focus-visible) {
    box-shadow: var(--focus-ring);
  }

  .combobox__input:focus-visible {
    box-shadow: none;
  }

  .combobox__held {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
  }

  .combobox__chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-block-size: var(--target-min);
    max-inline-size: 100%;
    padding-inline: var(--space-2) var(--space-1);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-sm);
    background-color: var(--color-bg-subtle);
    color: var(--color-text-primary);
    font-size: var(--text-sm);
    transition: background-color var(--duration-fast);
  }

  .combobox__chip:hover {
    background-color: var(--color-bg-sunken);
  }

  .combobox__chip--narrow {
    border-color: var(--color-brand);
    background-color: var(--color-brand-subtle);
  }

  .combobox__chip-text {
    overflow-wrap: anywhere;
    text-align: start;
  }

  .combobox__input {
    /* The input asks 8rem beside the chips before it takes a line of its own, and never more than the field leaves
       beside the open button: in a field narrower than both, the button stays on the input's line. */
    flex: 1 1 min(8rem, calc(100% - var(--control-height) - var(--space-2)));
    min-inline-size: 0;
    /* The input is the target: it fills the field inside its border, and under the phone trigger it is at least the
       target size itself (--target-min), so the field grows by its border rather than cutting the target short. */
    min-height: max(calc(var(--control-height) - 2px), var(--target-min));
    padding: 0 var(--space-2);
    border: 0;
    border-radius: var(--control-radius);
    background-color: transparent;
  }

  .combobox__list {
    position: absolute;
    inset-block-start: 100%;
    inset-inline: 0;
    z-index: var(--layer-menu);
    max-block-size: 20rem;
    overflow-y: auto;
    margin-block-start: var(--space-1);
    padding-block: var(--space-1);
    border: 1px solid var(--color-border);
    border-radius: var(--control-radius);
    background-color: var(--color-bg-raised);
    box-shadow: var(--shadow-overlay);
  }

  .combobox__list[hidden] {
    display: none;
  }

  /* In a dialog, which scrolls inside, a list laid over the content would be cut off at the dialog's edge: there it
     stands in the flow and the dialog grows with it, up to its own limit. */
  :global(dialog) .combobox__list {
    position: static;
    box-shadow: none;
  }

  .combobox__group + .combobox__group,
  .combobox__option + .combobox__group,
  .combobox__group + .combobox__option {
    border-block-start: 1px solid var(--color-border);
  }

  .combobox__group-label {
    padding: var(--space-2) var(--space-3) var(--space-1);
    font-size: var(--text-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .combobox__option {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: var(--target-min);
    padding: var(--space-1) var(--space-3);
    cursor: default;
  }

  .combobox__option:hover {
    background-color: var(--color-bg-subtle);
  }

  .combobox__option--active,
  .combobox__option--active:hover {
    outline: 2px solid transparent;
    outline-offset: -2px;
    background-color: var(--color-brand-subtle);
    box-shadow: inset 3px 0 0 var(--color-brand);
  }

  .combobox__option-text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-inline-size: 0;
  }

  .combobox__option-detail {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  .combobox__after {
    font-size: var(--text-sm);
  }

  .combobox__after:empty,
  .combobox__after:has(> :global(:only-child:empty)) {
    display: none;
  }

  @media (forced-colors: active) {
    .combobox__option--active,
    .combobox__option--active:hover {
      outline-color: Highlight;
    }

    .combobox__chip--narrow {
      border-color: Highlight;
    }
  }
</style>
