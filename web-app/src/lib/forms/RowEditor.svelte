<script lang="ts">
  import { untrack } from 'svelte';
  import Button from '../components/Button.svelte';
  import type { FieldError } from '../api/errors';
  import { t } from '../i18n';
  import { provideForm, useForm, type FormContext } from './context';
  import { effectiveErrors, isAffectedBy, isWithin, placeOf } from './fieldErrors';
  import OtherErrors from './OtherErrors.svelte';
  import SchemaField from './SchemaField.svelte';
  import {
    childNodes,
    childPointer,
    fieldPointers,
    getAt,
    itemNode,
    setAt,
    type FieldNode,
  } from './schema';
  import { missingWith, validateWith } from './validate';

  /**
   * The editor of one row of a table: the fields of the row's properties (a scalar item is one field), over a copy of
   * the row. What the person changes stays in the copy until they apply it; cancelling leaves the row as it was. The
   * errors that stand at the row, the server's and the browser's, show at its fields.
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
    /** Called when the person gives up. */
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
  let touched: string[] = $state([]);

  // A row that was changed and not applied is content a page that is left would lose: the form is told while it holds it.
  $effect(() => {
    if (touched.length === 0) return;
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
    effectiveErrors(standing, validateWith(parent.root, item.schema, draft), touched),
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
    readonly: false,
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
    serverErrors: () => rowServer,
  };
  provideForm(context);

  let fields = $derived(item.kind === 'section' ? childNodes(item, parent.root) : [item]);
  let fieldsElement: HTMLElement | undefined = $state();

  /**
   * The first field of the row, which the dialog around the editor gives the focus when it opens (`initialFocus`).
   *
   * @returns the first control of the row's fields, or `undefined` before the editor is drawn
   */
  export function firstField(): HTMLElement | undefined {
    return (
      fieldsElement?.querySelector<HTMLElement>(
        'input:not([type="hidden"]), select, textarea, button, [tabindex]:not([tabindex="-1"])',
      ) ?? undefined
    );
  }
</script>

<div class="editor">
  <div class="editor__fields" bind:this={fieldsElement}>
    {#each fields as field (field.pointer)}
      <SchemaField node={field} />
    {/each}
  </div>
  <OtherErrors errors={unplaced} testId="row-other-errors" />
  <div class="editor__acts">
    <Button variant="ghost" onclick={oncancel}>{$t('common.cancel')}</Button>
    <Button variant="primary" onclick={() => onapply($state.snapshot(draft))}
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
