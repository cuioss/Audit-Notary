<script lang="ts">
  import Disclosure from '../components/Disclosure.svelte';
  import FieldFrame from '../components/FieldFrame.svelte';
  import Select, { type SelectOption } from '../components/Select.svelte';
  import TextArea from '../components/TextArea.svelte';
  import TextField from '../components/TextField.svelte';
  import Toggle from '../components/Toggle.svelte';
  import { uniqueId } from '../components/uniqueId';
  import { currentLocale, messagesStore, t } from '../i18n';
  import AsciiDocField from './AsciiDocField.svelte';
  import CatalogPicker from './CatalogPicker.svelte';
  import { useForm } from './context';
  import DateTimeField from './DateTimeField.svelte';
  import DocumentRefField from './DocumentRefField.svelte';
  import { errorKey, tagFieldErrorKey } from './fieldErrors';
  import PersonPicker from './PersonPicker.svelte';
  import ReadValue from './ReadValue.svelte';
  import SchemaField from './SchemaField.svelte';
  import {
    catalogsOf,
    childNodes,
    enumMembers,
    jsonEqual,
    tagFieldOf,
    type FieldNode,
  } from './schema';
  import TableField from './TableField.svelte';
  import TagField from './TagField.svelte';
  import { helpOf, labelOf, optionText } from './texts';

  /**
   * One property of a generated form, drawn by the component its schema calls for (AUN-WEB-4, Choosing the Component):
   * a section is a heading and its fields; a table is a `DataTable` with a row editor; every other kind is one control.
   * Where the form is read, or the property is `readOnly`, the value is shown as text with the same label, section and
   * hints, so that what is read has the shape of what was edited.
   */
  interface Props {
    /** The property. */
    node: FieldNode;
    /** How deep the property stands in sections; the heading level follows it. */
    depth?: number;
    /** Whether a section above is read-only: its properties are read, whatever they say themselves. */
    inheritedReadOnly?: boolean;
  }

  let { node, depth = 0, inheritedReadOnly = false }: Props = $props();

  const form = useForm();

  let words = $derived(form.messages ?? $messagesStore);
  let label = $derived(labelOf(words, form.category, form.kind, node.path, node.name));
  let help = $derived(helpOf(words, form.category, form.kind, node.path));
  let hints = $derived(
    [help, node.schema['x-free-text'] === true ? $t('form.hint.no-personal-notes') : null].filter(
      (line): line is string => !!line,
    ),
  );
  let mark = $derived(node.required && !form.readonly ? $t('form.required') : undefined);
  let value = $derived(form.valueAt(node.pointer));
  let error = $derived(
    [
      ...form
        .errorsAt(node.pointer)
        .map((code) =>
          $t(
            node.kind === 'tag' ? tagFieldErrorKey(code) : errorKey(code),
            form.detailAt?.(node.pointer, code),
          ),
        ),
      form.isMissing(node.pointer) ? $t('form.error.missing') : null,
    ]
      .filter((text): text is string => !!text)
      .join(' ') || null,
  );
  let reading = $derived(form.readonly || inheritedReadOnly || node.readOnly);
  /** The tag catalog of a tag field and whether it holds a list (rule 2); `null` for every other field. */
  let tagField = $derived(node.kind === 'tag' ? tagFieldOf(node.schema, form.root) : null);
  /**
   * A field the server owns (`readOnly`) that holds nothing, in a form that is edited, has neither a value to read nor one to
   * type: it is not drawn, so a form never says "No value" for what the person cannot give (the origin of a risk made from
   * nothing). A form that is read, or a section above that is, keeps the line.
   */
  let absent = $derived(
    node.readOnly &&
      !form.readonly &&
      !inheritedReadOnly &&
      node.kind !== 'section' &&
      node.kind !== 'table' &&
      (value === undefined || value === null || value === ''),
  );
  let level = $derived(Math.min(6, form.headingLevel + depth));
  /** The only part of a form whose heading above already names it: its title is for a screen reader alone. */
  let untitled = $derived(form.untitled === true && depth === 0);
  /** Unique on the page: a row editor over the form holds sections with the same pointers. */
  const sectionId = uniqueId('section');

  /**
   * Whether this is a titled section at the top of a form that folds its sections: its heading is then the toggle of a
   * `Disclosure` of the heading variant, at the same level. Nested sections, untitled ones and the row editor of a table
   * (whose context folds nothing) are drawn as they are.
   */
  let folded = $derived(
    node.kind === 'section' && form.foldSections === true && depth === 0 && !untitled && level >= 2,
  );
  /**
   * Whether the folded section is open. It is kept here, by the instance of the field (the fields are keyed by their
   * pointers), so that a save, a reload of the value and a change in another section leave it as the person left it.
   */
  let opened = $state(false);
  /**
   * What the person must see in the section: its errors and its mandatory fields that are empty, as one text (empty: nothing).
   * Only a folded section reads it: every other field of every form would otherwise ask the form for it and follow it.
   */
  let problems = $derived(folded ? (form.problemsWithin?.(node.pointer) ?? '') : '');

  /** The problems of the section the last time they were read (not reactive: only the effect below reads it). */
  let knownProblems = new Set<string>();

  // A folded section opens itself when a problem appears in it that it did not show a moment before (a new error, an error
  // that changed its code), and stays as it is when problems go: a correction of one field of several does not open a section
  // the person folded again. The same problems read again are the same text and run nothing.
  $effect(() => {
    if (!folded) return;
    const now = problems === '' ? [] : problems.split('\n');
    const appeared = now.some((line) => !knownProblems.has(line));
    knownProblems = new Set(now);
    if (appeared) opened = true;
  });

  // The form opens this section to take the focus to a field in it.
  $effect(() => {
    if (!folded) return;
    return form.registerFold?.(node.pointer, () => (opened = true));
  });

  /** @returns the options of a select: the members of the enum, and the held value when it is none of them */
  function selectOptions(): SelectOption[] {
    const members = enumMembers(node.schema) ?? [];
    const offered = members.map((member, index) => ({
      value: String(index),
      label: optionText(
        {
          messages: words,
          category: form.category,
          kind: form.kind,
          labels: form.labels,
          locale: $currentLocale,
        },
        node.path,
        member,
      ),
    }));
    return heldIndex() === 'held' ? [{ value: 'held', label: String(value) }, ...offered] : offered;
  }

  /** @returns the value of the select: the index of the held member, `held` for a value that is none, or empty */
  function heldIndex(): string {
    if (value === undefined || value === null) return '';
    const members = enumMembers(node.schema) ?? [];
    const index = members.findIndex((member) => jsonEqual(member, value));
    return index < 0 ? 'held' : String(index);
  }

  /** @param chosen the value the select reports */
  function choose(chosen: string): void {
    const members = enumMembers(node.schema) ?? [];
    if (chosen === '') form.change(node.pointer, undefined);
    else if (chosen !== 'held') form.change(node.pointer, members[Number(chosen)]);
  }

  /** @param typed the text of a number field @param input the input itself */
  function typeNumber(typed: string, input: HTMLInputElement): void {
    if (typed === '') {
      // `-` or `1e` read as empty while the number is half typed: the value stays until it is emptied for good.
      if (!input.validity.badInput) form.change(node.pointer, undefined);
      return;
    }
    const parsed = Number(typed);
    if (!Number.isNaN(parsed)) form.change(node.pointer, parsed);
  }

  /** @param typed the text of a text field */
  function typeText(typed: string): void {
    form.change(node.pointer, typed === '' ? undefined : typed);
  }

  /**
   * Tells the form that the person has left the field, so that its browser errors show. A move of the focus within the
   * field (to a picker's list, into the row editor of a table) is no leaving.
   *
   * @param event the `focusout` at the field's wrapper
   */
  function leaveField(event: FocusEvent): void {
    const wrapper = event.currentTarget;
    const next = event.relatedTarget;
    if (wrapper instanceof Node && next instanceof Node && wrapper.contains(next)) return;
    form.leave?.(node.pointer);
  }
</script>

{#snippet sectionBody()}
  {#each hints as line, index (index)}
    <p class="field__hint">{line}</p>
  {/each}
  {#if error}<p class="field__error">{error}</p>{/if}
  <div class="fields">
    {#each childNodes(node, form.root) as child (child.pointer)}
      <SchemaField node={child} depth={depth + 1} inheritedReadOnly={reading} />
    {/each}
  </div>
{/snippet}

{#if absent}
  <!-- nothing to read, nothing to type -->
{:else if node.kind === 'section' && folded}
  <!-- The section keeps its place in the outline: a section named by its heading, which is the toggle of the fold. -->
  <section
    class="section section--folded"
    aria-labelledby={sectionId}
    data-pointer={node.pointer}
  >
    <Disclosure
      heading={level as 2 | 3 | 4 | 5 | 6}
      headingId={sectionId}
      bind:expanded={opened}
      testId="section-fold"
    >
      {#snippet summary()}
        <span class="section__title section__title--fold">{label}</span>
      {/snippet}
      <div class="section__body">
        {@render sectionBody()}
      </div>
    </Disclosure>
  </section>
{:else if node.kind === 'section'}
  <section
    class={['section', depth > 0 && 'section--nested', untitled && 'section--untitled']}
    aria-labelledby={sectionId}
    data-pointer={node.pointer}
  >
    <svelte:element
      this={`h${level}`}
      class={['section__title', untitled && 'sr-only']}
      id={sectionId}>{label}</svelte:element
    >
    {@render sectionBody()}
  </section>
{:else if node.kind === 'table'}
  <div
    class={['field', form.wide === true && 'field--wide']}
    data-pointer={node.pointer}
    onfocusout={leaveField}
  >
    <TableField {node} {label} {hints} {error} {reading} {untitled} />
  </div>
{:else if reading || node.kind === 'plain'}
  <div class="field" data-pointer={node.pointer}>
    <dl class="read">
      <dt class="read__label">{label}</dt>
      <dd class="read__value"><ReadValue {node} {value} /></dd>
    </dl>
    {#each hints as line, index (index)}
      <p class="field__hint">{line}</p>
    {/each}
    {#if node.kind === 'plain'}
      <p class="field__hint">{$t('form.plain.note')}</p>
    {/if}
    {#if error}<p class="field__error">{error}</p>{/if}
  </div>
{:else}
  <div class="field" data-pointer={node.pointer} onfocusout={leaveField}>
    {#if node.kind === 'text' && node.schema['x-free-text'] === true}
      <TextArea
        {label}
        value={typeof value === 'string' ? value : ''}
        hint={hints}
        {mark}
        {error}
        oninput={typeText}
      />
    {:else if node.kind === 'text'}
      <TextField
        {label}
        value={typeof value === 'string' ? value : ''}
        hint={hints}
        {mark}
        {error}
        oninput={typeText}
      />
    {:else if node.kind === 'number'}
      <TextField
        {label}
        type="number"
        step={node.schema.type === 'integer' ? '1' : 'any'}
        value={typeof value === 'number' ? String(value) : ''}
        hint={hints}
        {mark}
        {error}
        oninput={typeNumber}
      />
    {:else if node.kind === 'date-time' || node.kind === 'date'}
      <DateTimeField
        {label}
        format={node.kind}
        {value}
        hint={hints}
        zoneNote={form.zoneNote}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {:else if node.kind === 'select'}
      <Select
        {label}
        options={selectOptions()}
        value={heldIndex()}
        placeholder={$t('form.choose')}
        hint={hints}
        {mark}
        {error}
        onchange={choose}
      />
    {:else if node.kind === 'toggle'}
      <FieldFrame hint={hints} {error}>
        {#snippet children(described)}
          <Toggle
            {label}
            checked={value === true}
            describedby={described}
            invalid={!!error}
            onchange={(next) => form.change(node.pointer, next)}
          />
        {/snippet}
      </FieldFrame>
    {:else if node.kind === 'tag' && tagField}
      <TagField
        {label}
        catalog={tagField.catalog}
        list={tagField.list}
        {value}
        hint={hints}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {:else if node.kind === 'catalog'}
      <CatalogPicker
        {label}
        catalog={catalogsOf(node.schema)}
        value={typeof value === 'string' ? value : undefined}
        hint={hints}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {:else if node.kind === 'person'}
      <PersonPicker
        {label}
        value={typeof value === 'string' ? value : undefined}
        hint={hints}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {:else if node.kind === 'docref'}
      <DocumentRefField
        {label}
        value={typeof value === 'string' ? value : undefined}
        hint={hints}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {:else if node.kind === 'asciidoc'}
      <AsciiDocField
        {label}
        value={typeof value === 'string' ? value : undefined}
        hint={hints}
        {mark}
        {error}
        onchange={(next) => form.change(node.pointer, next)}
      />
    {/if}
  </div>
{/if}

<style>
  .fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .field {
    max-inline-size: var(--measure);
  }

  /* A table of a form of lists has the width of the form: its rows read as rows where the form is wide enough. */
  .field--wide {
    max-inline-size: none;
  }

  /*
   * In the table of such a form the acts of a row take the room they need and no more, on one line: the column of the acts
   * is as wide as its acts, and the other columns share the rest. A long value (a web address has no place to break at) may
   * break anywhere, so that the table never grows past the form instead; the heads and the first column keep their words. A list of one column
   * keeps its acts at the end of its rows. A stacked row (a narrow column) keeps its own rules.
   */
  @container (min-width: 44rem) {
    .field--wide :global(.table__actions) {
      inline-size: 1%;
    }

    .field--wide :global(.table__buttons) {
      flex-wrap: nowrap;
    }

    .field--wide :global(.table__grid tbody td) {
      overflow-wrap: anywhere;
    }

    /*
     * The first column names the row (an alias, a group): it breaks at its hyphens, and inside a word only where the name is
     * longer than the room. It keeps the room of a usual name, so that a table of names does not squeeze it; a name without a
     * place to break (`break-word` leaves its whole length to the table) must not widen the table past the form either.
     */
    .field--wide :global(.table__grid tbody td:first-child) {
      min-inline-size: 10rem;
    }
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding-block-start: var(--space-6);
    border-block-start: 1px solid var(--color-border);
  }

  .section--nested {
    padding-block-start: var(--space-3);
    border-block-start: none;
  }

  /* The heading above the form names this part: no second rule and no second title over it. */
  .section--untitled {
    padding-block-start: 0;
    border-block-start: none;
  }

  /* A folded section: the heading, which is the toggle, keeps the rule above it; the fold holds the rest. */
  .section--folded {
    gap: 0;
    padding-block-start: var(--space-2);
    /* The folded body keeps its padding in the layout: the section takes the room where it is open, in `.section__body`. */
    --disclosure-body-padding-block: 0;
  }

  .section__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding-block: var(--space-2);
  }

  .section__title--fold {
    display: block;
    color: var(--color-text-primary);
  }

  .section__title {
    margin: 0;
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
    font-weight: var(--weight-semibold);
  }

  .section--nested > .section__title {
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
  }

  .read {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .read__label {
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    color: var(--color-text-secondary);
  }

  .read__value {
    margin: 0;
    font-family: var(--font-serif);
    font-size: var(--text-md);
    line-height: var(--line-height-md);
  }

  .field__hint {
    margin: var(--space-1) 0 0;
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  .field__error {
    margin: var(--space-1) 0 0;
    color: var(--color-danger);
    font-size: var(--text-sm);
  }
</style>
