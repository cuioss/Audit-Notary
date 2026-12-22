<script lang="ts">
  import { untrack } from 'svelte';
  import Button from '../components/Button.svelte';
  import { uniqueId } from '../components/uniqueId';
  import type { FieldError } from '../api/errors';
  import { t } from '../i18n';
  import { provideForm, useForm, type FormContext } from './context';
  import { EVERY_PLACE, effectiveErrors, isAffectedBy, isWithin, placeOf } from './fieldErrors';
  import OtherErrors from './OtherErrors.svelte';
  import SchemaField from './SchemaField.svelte';
  import {
    childNodes,
    childPointer,
    fieldPointers,
    getAt,
    holdsDateTime,
    itemNode,
    jsonEqual,
    setAt,
    type FieldNode,
  } from './schema';
  import { missingWith, validateWith } from './validate';
  import ZoneNote from './ZoneNote.svelte';

  /**
   * The editor of one row of a table: the fields of the row's properties (a scalar item is one field), over a copy of
   * the row. What the person changes stays in the copy until they apply it; cancelling leaves the row as it was. The
   * errors that stand at the row, the server's and the browser's, show at its fields; a browser error shows once its field
   * is left, and applying the row counts as leaving every field of it. The dialog around the editor takes its apply act
   * as its save act (`applyAct()`) and asks before a changed row is closed (`changed()`). A row with a date-and-time field
   * names the time zone once above its first field, as the form does: the page under the dialog is inert, so the form's own
   * line is out of reach while the row is edited.
   */
  interface Props {
    /** The table. */
    node: FieldNode;
    /** The row's index, or `null` for a row that is added. */
    index: number | null;
    /** The row as the form holds it, if it has one. */
    initial?: unknown;
    /** Called with the row as edited. */
    onapply: (row: unknown) => void;
    /** Called when the person gives up: the host asks the dialog to close, which asks first about a changed row. */
    oncancel: () => void;
  }

  let { node, index, initial, onapply, oncancel }: Props = $props();

  const parent = useForm();
  const item = untrack(() => itemNode(node, parent.root));
  const prefix = untrack(() => (index === null ? null : childPointer(node.pointer, index)));

  let draft: unknown = $state(
    untrack(() => {
      const copy = $state.snapshot(initial);
      return copy === undefined && item.kind === 'section' ? {} : copy;
    }),
  );
  /** The row as the editor opened on it (the draft's own starting value), what the draft is compared with. */
  const opened: unknown = untrack(() => $state.snapshot(draft));
  /** The places the person has changed: the history the browser errors read, kept even when a value is restored. */
  let touched: string[] = $state([]);
  /** The places of the row the person has left, each kept once: their browser errors show. */
  let left: string[] = $state([]);
  /** Whether the row is applied: every field of it counts as left. */
  let applied = $state(false);
  /** Whether the draft differs from the row as it opened: a value that was changed and put back is no change. */
  let dirty = $derived(!jsonEqual($state.snapshot(draft), opened));

  // A row that was changed and not applied is content a page that is left would lose: the form is told while it holds it.
  $effect(() => {
    if (!dirty) return;
    // The count the form keeps is written, not read: the effect depends on the draft alone.
    return untrack(() => parent.holdDraft?.());
  });

  /** The errors of the server that stand at this row, with pointers into the row. */
  let rowServer = $derived.by((): FieldError[] | null => {
    const server = parent.serverErrors();
    if (server === null || prefix === null) return null;
    return server
      .filter((error) => isWithin(prefix, error.pointer))
      .map((error) => ({
        pointer: error.pointer.slice(prefix.length),
        code: error.code,
        ...(error.detail ? { detail: error.detail } : {}),
      }));
  });
  /** The errors of the server that the person has not answered by changing the field since. */
  let standing = $derived(
    rowServer === null
      ? null
      : rowServer.filter((error) => !touched.some((place) => isAffectedBy(place, error.pointer))),
  );
  let shown = $derived(
    effectiveErrors(
      standing,
      validateWith(parent.root, item.schema, draft),
      touched,
      parent.showMissing || applied ? EVERY_PLACE : left,
    ),
  );
  let known = $derived(fieldPointers(parent.root, draft, item));
  /**
   * The error of a scalar row stands at the row itself, which is the one control; the errors of an object row that
   * name none of its fields are listed under them.
   */
  let placed = $derived(
    shown.map((error) => ({
      ...error,
      place:
        placeOf(error.pointer, known) ??
        (item.kind !== 'section' && error.pointer === '' ? '' : null),
    })),
  );
  let unplaced = $derived(placed.filter((error) => error.place === null));
  let missing = $derived(new Set(missingWith(parent.root, item, draft)));

  const context: FormContext = {
    category: parent.category,
    kind: parent.kind,
    root: parent.root,
    messages: parent.messages,
    get labels() {
      return parent.labels;
    },
    readonly: false,
    get zoneNote() {
      return zoned ? zoneId : undefined;
    },
    holdDraft: parent.holdDraft,
    headingLevel: parent.headingLevel + 1,
    showMissing: parent.showMissing,
    valueAt: (pointer) => getAt(draft, pointer),
    change(pointer, next, place) {
      draft = setAt(draft, pointer, next);
      touched = [...touched, place ?? pointer];
    },
    errorsAt: (pointer) => [
      ...new Set(placed.filter((error) => error.place === pointer).map((error) => error.code)),
    ],
    detailAt: (pointer, code) =>
      placed.find((error) => error.place === pointer && error.code === code)?.detail,
    hasErrorWithin: (pointer) =>
      placed.some((error) => error.place !== null && isWithin(pointer, error.place)),
    isMissing: (pointer) => parent.showMissing && missing.has(pointer),
    leave(place) {
      if (!left.includes(place)) left = [...left, place];
    },
    serverErrors: () => rowServer,
  };
  provideForm(context);

  /**
   * Applies the row: it counts as leaving every field of the row, and the form is told that the row (or the table, for a
   * row that is added) was left, so that the row's browser errors show at the table.
   */
  function apply(): void {
    applied = true;
    parent.leave?.(prefix ?? node.pointer);
    onapply($state.snapshot(draft));
  }

  let fields = $derived(item.kind === 'section' ? childNodes(item, parent.root) : [item]);
  /** The id of the row's own line that names the time zone. */
  const zoneId = uniqueId('row-zone');
  /** Whether the row holds a date-and-time control, so that the editor names the time zone. */
  let zoned = $derived(holdsDateTime(fields, parent.root));
  let fieldsElement: HTMLElement | undefined = $state();
  /** The id of the apply act, so that the editor finds its own act and not that of a row editor stacked in its fields. */
  const applyId = uniqueId('row-editor-apply');

  /**
   * @returns whether the draft differs from the row as the editor opened: closing it without applying would lose that
   */
  export function changed(): boolean {
    return dirty;
  }

  /** @returns the apply act ("Apply changes", or "Add" for a new row), which the dialog runs on the save key */
  export function applyAct(): HTMLElement | null {
    return document.getElementById(applyId);
  }

  /**
   * @param control a candidate control of the row
   * @param within the element of the row's fields
   * @returns whether the control can take the focus: it is not `disabled`, and neither it nor an ancestor up to the
   * editor is `hidden` or `inert`
   */
  function canTakeFocus(control: HTMLElement, within: HTMLElement): boolean {
    if (control.matches(':disabled')) return false;
    for (let node: HTMLElement | null = control; node && node !== within; node = node.parentElement) {
      if (node.hasAttribute('hidden') || node.hasAttribute('inert')) return false;
    }
    return true;
  }

  /**
   * The first field of the row, which the dialog around the editor gives the focus when it opens (`initialFocus`): the
   * first control in document order that can take the focus, skipping one that is `disabled`, `hidden` or `inert` or
   * stands inside a `hidden` or `inert` ancestor.
   *
   * @returns the first control of the row's fields that can take the focus, or `undefined` before the editor is drawn
   * and when no control can
   */
  export function firstField(): HTMLElement | undefined {
    const within = fieldsElement;
    if (!within) return undefined;
    return [
      ...within.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])',
      ),
    ].find((control) => canTakeFocus(control, within));
  }
</script>

<div class="editor">
  <div class="editor__fields" bind:this={fieldsElement}>
    {#if zoned}
      <ZoneNote id={zoneId} />
    {/if}
    {#each fields as field (field.pointer)}
      <SchemaField node={field} />
    {/each}
  </div>
  <OtherErrors errors={unplaced} testId="row-other-errors" />
  <div class="editor__acts">
    <Button variant="ghost" onclick={oncancel}>{$t('common.cancel')}</Button>
    <Button id={applyId} variant="primary" onclick={apply}
      >{index === null ? $t('form.table.editor.add-act') : $t('form.table.editor.apply')}</Button
    >
  </div>
</div>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .editor__fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .editor__acts {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
</style>
