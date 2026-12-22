<script lang="ts">
  import { flushSync, untrack } from 'svelte';
  import type { FieldError } from '../api/errors';
  import type { FieldLabels } from '../choices/choices';
  import { uniqueId } from '../components/uniqueId';
  import { provideForm, type FormContext } from './context';
  import {
    EVERY_PLACE,
    effectiveErrors,
    isAffectedBy,
    isWithin,
    placeOf,
    type LeftPlaces,
  } from './fieldErrors';
  import OtherErrors from './OtherErrors.svelte';
  import SchemaField from './SchemaField.svelte';
  import {
    childNodes,
    fieldPointers,
    getAt,
    holdsDateTime,
    isObject,
    rootNode,
    setAt,
    type JsonObject,
    type JsonSchema,
  } from './schema';
  import { createFormServices, provideFormServices, type FormServices } from './services';
  import { missingRequired, validate } from './validate';
  import ZoneNote from './ZoneNote.svelte';

  /**
   * The state a form reports with every change, and when leaving a field shows errors it did not show before: the errors it
   * shows, and the mandatory fields that are empty.
   */
  interface FormState {
    /**
     * The errors shown at the fields: the browser's own at the fields the person has left, or the server's once its verdict
     * has come.
     */
    errors: FieldError[];
    /** The JSON Pointers of the mandatory fields that are empty (a missing field is no error before a transition). */
    missing: string[];
  }

  /**
   * The form of a document, generated from the JSON Schema of its kind (AUN-WEB-4): the first rule that matches picks
   * the component of every property, sections come from the nesting, and the texts come from the catalogue under
   * `category.<category>.<kind>.` and never from the schema. It edits one JSON value, the data of the part it shows, and
   * names a field by the JSON Pointer of its place in that value. A form that is edited and holds a date-and-time field
   * names the time zone once, in a line above its first field, to which each of those fields refers.
   *
   * The browser checks the value without a validator library. Its error of a field shows once the person has left the
   * field, and from then on follows every input, so it goes as soon as the value is right; with `showMissing` (a refused
   * transition) every field counts as left. A `422 VALIDATION` that the caller passes as `errors` replaces every error of
   * the browser, and the server's error of a field goes when the field changes. With `readonly` the same form shows a
   * document that is read: a revision, a document as of a date.
   */
  interface Props {
    /** The schema of the kind, as the file holds it. */
    schema: JsonSchema;
    /** The category id, for the keys of the texts. */
    category: string;
    /** The kind id, for the keys of the texts. */
    kind: string;
    /**
     * The texts of the form where they are not the catalogue's (the form of a draft in the editor of a category, whose texts
     * are the typed messages): the keys are the same, `category.<category>.<kind>.field.<path>`.
     */
    messages?: Record<string, string>;
    /**
     * The labels the server serves for the values of the form's kept `enum`s (`fieldLabels` of `choices.ts`, over the
     * answer of the element the form belongs to). Absent, a value shows the text of the catalogue, or itself.
     */
    labels?: FieldLabels;
    /** The value, bindable: the data the form edits. */
    value?: JsonObject;
    /** Whether the form shows its value and offers no control. */
    readonly?: boolean;
    /** The errors of a `422 VALIDATION`, with pointers into the value; `null` while there is none. */
    errors?: FieldError[] | null;
    /** Whether the mandatory fields that are empty say so (after a transition was refused for them). */
    showMissing?: boolean;
    /** The level of the heading of a first-level section. */
    headingLevel?: number;
    /**
     * Whether the heading above the form already names its only part (the title of a step of a wizard): the title of
     * that section, or the caption of that table, then stays for a screen reader and is not drawn a second time. A form of
     * several parts draws them all.
     */
    untitled?: boolean;
    /**
     * Whether a table has the whole width of the form, so that its rows read as a table where the form is wide enough and
     * not as blocks of labelled lines (a form of lists, the configuration); a field of text keeps the measure.
     */
    wide?: boolean;
    /**
     * Whether the titled sections at the top of the form fold behind their heading and start folded (the configuration page:
     * nine settings sections behind their headings). A section that shows an error opens itself; a table, an untitled
     * section and a nested section are not folded. Off by default: every other form shows its sections open. A section folds
     * as a heading of its level, so the form needs a `headingLevel` of 2 or more (a heading of level 1 is the page's own); with
     * a lower one the sections are drawn open.
     */
    foldSections?: boolean;
    /** The reading services, replaced in tests. */
    services?: FormServices;
    /**
     * Called after every change with the new value and the state of the form. It is also called when the person leaves a
     * field and the form then shows a browser error it did not show before: the value is the one the form holds, unchanged,
     * so that a consumer that counts the errors (a step that does not go on) sees them at once.
     */
    onchange?: (value: JsonObject, state: FormState) => void;
    /** A test id. */
    testId?: string;
  }

  let {
    schema,
    category,
    kind,
    messages,
    labels,
    value = $bindable({}),
    readonly = false,
    errors = null,
    showMissing = false,
    headingLevel = 2,
    untitled = false,
    wide = false,
    foldSections = false,
    services,
    onchange,
    testId,
  }: Props = $props();

  provideFormServices(untrack(() => services) ?? createFormServices());

  /**
   * The errors of the server that still stand: the places changed since the verdict are gone from it. A new verdict
   * starts it again; a change writes over it.
   */
  let server: FieldError[] | null = $derived(errors === null ? null : [...errors]);
  /** The places changed since the verdict of the server; a new verdict starts it empty again. */
  let touched: string[] = $derived.by(() => {
    void errors;
    return [];
  });

  /**
   * The places the person has left, each kept once: their browser errors show. It is not `touched`, which only clears the
   * errors of the server.
   */
  let left: string[] = $state([]);
  /** The places whose browser errors show: every place once a transition was refused for the mandatory fields. */
  let leftOrEvery: LeftPlaces = $derived(showMissing ? EVERY_PLACE : left);

  let browser = $derived(validate(schema, value));
  let missing = $derived(missingRequired(schema, value));
  let shown = $derived(effectiveErrors(server, browser, touched, leftOrEvery));
  let known = $derived(fieldPointers(schema, value));
  let placed = $derived(shown.map((error) => ({ ...error, place: placeOf(error.pointer, known) })));
  let unplaced = $derived(placed.filter((error) => error.place === null));
  let missingSet = $derived(new Set(missing));

  /** The number of the row editors that hold changes not applied yet. */
  let drafts = $state(0);

  /** The folded sections now in the form, by their pointers, each with the call that opens it. */
  const folds = new Map<string, () => void>();

  /** @returns whether a row editor of the form holds changes that are not applied yet: a page that is left would lose them */
  export function holdsDraft(): boolean {
    return drafts > 0;
  }

  const context: FormContext = {
    holdDraft() {
      drafts += 1;
      return () => {
        drafts -= 1;
      };
    },
    get category() {
      return category;
    },
    get kind() {
      return kind;
    },
    get root() {
      return schema;
    },
    get messages() {
      return messages;
    },
    get labels() {
      return labels;
    },
    get readonly() {
      return readonly;
    },
    get zoneNote() {
      return zoned ? zoneId : undefined;
    },
    get headingLevel() {
      return headingLevel;
    },
    get untitled() {
      return untitled && fields.length === 1;
    },
    get wide() {
      return wide;
    },
    get foldSections() {
      return foldSections;
    },
    registerFold(place, open) {
      folds.set(place, open);
      return () => {
        if (folds.get(place) === open) folds.delete(place);
      };
    },
    problemsWithin: (pointer) =>
      [
        ...placed
          .filter((error) => error.place !== null && isWithin(pointer, error.place))
          .map((error) => `${error.place} ${error.code}`),
        ...(showMissing
          ? missing.filter((place) => isWithin(pointer, place)).map((place) => `${place} missing`)
          : []),
      ].join('\n'),
    get showMissing() {
      return showMissing;
    },
    valueAt: (pointer) => getAt(value, pointer),
    change(pointer, next, place) {
      const changed = place ?? pointer;
      const updated = setAt(value, pointer, next);
      const nextValue = isObject(updated) ? (updated as JsonObject) : {};
      server =
        server === null ? null : server.filter((error) => !isAffectedBy(changed, error.pointer));
      // Only a verdict of the server makes the places changed since it matter; each place is kept once.
      if (server !== null && !touched.includes(changed)) touched = [...touched, changed];
      value = nextValue;
      onchange?.(nextValue, {
        errors: effectiveErrors(server, validate(schema, nextValue), touched, leftOrEvery),
        missing: missingRequired(schema, nextValue),
      });
    },
    errorsAt: (pointer) => [
      ...new Set(placed.filter((error) => error.place === pointer).map((error) => error.code)),
    ],
    detailAt: (pointer, code) =>
      placed.find((error) => error.place === pointer && error.code === code)?.detail,
    hasErrorWithin: (pointer) =>
      placed.some((error) => error.place !== null && isWithin(pointer, error.place)),
    isMissing: (pointer) => showMissing && missingSet.has(pointer),
    leave(place) {
      if (left.includes(place)) return;
      const before = shown.length;
      left = [...left, place];
      // Leaving changes no value; it only shows the browser errors of the place. Only a place that now shows more of them
      // is reported, so a consumer that takes the report for an edit finds the value it already holds.
      const now = effectiveErrors(server, browser, touched, leftOrEvery);
      if (now.length !== before) onchange?.(value, { errors: now, missing });
    },
    serverErrors: () => server,
  };
  provideForm(context);

  let fields = $derived(childNodes(rootNode(schema), schema));
  /** The id of the line that names the time zone, unique on the page: a row editor over the form has one of its own. */
  const zoneId = uniqueId('form-zone');
  /** Whether the form names the time zone: it is edited and holds a date-and-time control outside its tables. */
  let zoned = $derived(!readonly && holdsDateTime(fields, schema));
  let root: HTMLElement | undefined = $state();

  /**
   * Moves the focus to a field and shows it, for a list of the mandatory fields that are empty and of the violations of a
   * save. A field in a row of a table, which has no control until the row is opened, leads to the first act of that row.
   *
   * @param pointer the JSON Pointer of the field
   * @returns whether a field of the form was found
   */
  export function focusField(pointer: string): boolean {
    // A folded section holds no control the focus can reach: the sections around the field open first.
    let revealed = false;
    for (const [place, open] of folds) {
      if (isWithin(place, pointer)) {
        open();
        revealed = true;
      }
    }
    // The opened sections must be in the page before the field is looked up below: `flushSync` draws the pending updates now
    // ("Synchronously flush any pending updates", https://svelte.dev/docs/svelte/svelte#flushSync, read 2026-12-08). That
    // page names no place the function may not be called from, so none is claimed here. The only caller that folds anything,
    // `ConfigurationView.jump`, calls from a button handler, and no other place is tested.
    if (revealed) flushSync();
    let current = pointer;
    while (true) {
      const holder = [...(root?.querySelectorAll<HTMLElement>('[data-pointer]') ?? [])].find(
        (element) => element.dataset.pointer === current,
      );
      if (holder) {
        const row = /^\/(\d+)(?:\/|$)/.exec(pointer.slice(current.length));
        // The toggle of a folded section is no field of it: the first control below the heading is, and the toggle only
        // where the section holds none.
        const control =
          (row ? holder.querySelector<HTMLElement>(`tr[data-row="${row[1]}"] button`) : null) ??
          holder.querySelector<HTMLElement>(
            'input, select, textarea, button:not(.disclosure__toggle)',
          ) ??
          holder.querySelector<HTMLElement>('.disclosure__toggle');
        const target = control ?? holder;
        target.focus();
        target.scrollIntoView?.({ block: 'center' });
        return true;
      }
      const cut = current.lastIndexOf('/');
      if (cut < 0) return false;
      current = current.slice(0, cut);
      if (current === '') return false;
    }
  }
</script>

<div class="schema-form" bind:this={root} data-testid={testId}>
  <div class="schema-form__fields">
    {#if zoned}
      <ZoneNote id={zoneId} />
    {/if}
    {#each fields as field (field.pointer)}
      <SchemaField node={field} />
    {/each}
  </div>
  <OtherErrors errors={unplaced} testId="form-other-errors" />
</div>

<style>
  .schema-form__fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }
</style>
