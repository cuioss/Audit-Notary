<script lang="ts">
  import Button from '../../components/Button.svelte';
  import Notice from '../../components/Notice.svelte';
  import TagChips from '../../components/TagChips.svelte';
  import type { ConflictField, JsonSchema } from '../../api/types';
  import { readTagCatalogs } from '../../catalogs/tagCatalogs.svelte';
  import { DOCUMENTS, heldValues } from '../../catalogs/tags';
  import type { FieldLabels } from '../../choices/choices';
  import { fieldLabel } from '../../documents/categories';
  import { plainValue } from '../../documents/display';
  import { schemaAt, tagFieldOf } from '../../forms/schema';
  import { messagesStore, t } from '../../i18n';
  import { tick } from 'svelte';

  /**
   * The conflict of a save (UC-DOC-4, AUN-WEB-5): each field that someone else changed meanwhile, with the own and the
   * other version side by side and the person's decision per field. Nothing is saved until every field is decided; the
   * own changes are kept as a draft meanwhile.
   *
   * A side is one plain line of words. The tags of a tag field (AUN-WEB-12) are the exception: both sides show them as
   * the lists do (`TagChips`), each by the name of its entry, a retired one marked. Which field is a tag field is read
   * from the schema, never from the form of a value: a text that looks like a tag stays the text it is. While the tag
   * catalogs are read, or when they cannot be read, a tag stands as its reference.
   */
  interface Props {
    /** The fields to decide, by JSON Pointer. */
    conflicts: Record<string, ConflictField>;
    /** The category id, for the labels. */
    category: string;
    /** The document type id, for the labels. */
    kind: string;
    /** The schema the pointers of the conflicts lead into, for its tag fields; without it every side is a plain line. */
    schema?: JsonSchema | null;
    /** The labels the server serves for the values of the document's fields; absent where it serves none. */
    labels?: FieldLabels;
    /** Whether nothing can be decided now (the sheet cannot be edited). */
    locked: boolean;
    /** Decides one field. */
    onresolve: (pointer: string, keep: 'own' | 'other') => void;
    /** Called after the last field was decided and the panel is gone: where the keyboard goes on. */
    ondecided?: () => void;
    /** Tells a value of a field in the words of the lens; `null` leaves it to the generic reading of a value. */
    describe?: (pointer: string, value: unknown, other: unknown) => string | null;
  }

  let { conflicts, category, kind, schema, labels, locked, onresolve, ondecided, describe }: Props =
    $props();

  /** The tag catalogs, read only once a tag field is in conflict: most sheets never show one. */
  const tagCatalogs = readTagCatalogs(DOCUMENTS, () =>
    Object.keys(conflicts).some((pointer) => holdsTags(pointer)),
  );

  /** @returns whether the schema declares the field of a pointer as a tag field: one tag, or a list of them */
  function holdsTags(pointer: string): boolean {
    if (!schema) return false;
    const field = schemaAt(schema, pointer);
    return field !== null && tagFieldOf(field, schema) !== null;
  }

  /** @returns the value of a side of a conflict as one plain line; `other` is the other side of the same conflict */
  function lineOf(pointer: string, value: unknown, other: unknown): string {
    return (
      describe?.(pointer, value, other) ??
      plainValue({ messages: $messagesStore, category, kind, labels }, pointer, value, $t)
    );
  }

  let entries = $derived(Object.entries(conflicts));
  let panel: HTMLElement | undefined = $state();

  /**
   * Decides one field. The decided field leaves the list together with the button that was pressed, so the focus moves
   * on to the next field to decide, or to `ondecided` after the last one, and never falls to the page.
   */
  async function decide(pointer: string, keep: 'own' | 'other') {
    const index = entries.findIndex(([key]) => key === pointer);
    onresolve(pointer, keep);
    await tick();
    const rows = panel?.querySelectorAll<HTMLElement>('.conflict') ?? [];
    if (rows.length === 0) {
      ondecided?.();
      return;
    }
    rows[Math.min(index, rows.length - 1)].querySelector<HTMLElement>('button')?.focus();
  }
</script>

{#if entries.length > 0}
  <section class="conflicts" data-testid="conflict-panel" bind:this={panel}>
    <Notice
      tone="attention"
      title={$t('documents.conflict.title', { count: entries.length })}
      body={$t('documents.conflict.body')}
      live
    />
    <ul class="conflicts__list">
      {#each entries as [pointer, conflict] (pointer)}
        {@const tagged = holdsTags(pointer)}
        {@const ownLabel = $t('documents.conflict.own')}
        {@const otherLabel = $t('documents.conflict.other', { name: conflict.by.name })}
        <li class="conflict" data-testid="conflict-{pointer}">
          <!-- A field in conflict stands right under the sheet's title, beside the sections of the form: a level 2. -->
          <h2 class="conflict__field">{fieldLabel($messagesStore, category, kind, pointer)}</h2>
          <dl class="conflict__versions">
            <div>
              <dt>{ownLabel}</dt>
              <dd data-testid="conflict-own-{pointer}">
                {#if tagged}
                  <TagChips
                    catalogs={tagCatalogs.current ?? []}
                    tags={heldValues(conflict.own)}
                    label={ownLabel}
                    none={$t('form.read.empty')}
                  />
                {:else}
                  {lineOf(pointer, conflict.own, conflict.other)}
                {/if}
              </dd>
            </div>
            <div>
              <dt>{otherLabel}</dt>
              <dd data-testid="conflict-other-{pointer}">
                {#if tagged}
                  <TagChips
                    catalogs={tagCatalogs.current ?? []}
                    tags={heldValues(conflict.other)}
                    label={otherLabel}
                    none={$t('form.read.empty')}
                  />
                {:else}
                  {lineOf(pointer, conflict.other, conflict.own)}
                {/if}
              </dd>
            </div>
          </dl>
          <div class="conflict__acts">
            <Button
              onclick={() => void decide(pointer, 'own')}
              disabledReason={locked ? $t('documents.conflict.locked') : null}
              data-testid="keep-own-{pointer}"
            >
              {$t('documents.conflict.keep-own')}
            </Button>
            <Button
              onclick={() => void decide(pointer, 'other')}
              disabledReason={locked ? $t('documents.conflict.locked') : null}
              data-testid="take-other-{pointer}"
            >
              {$t('documents.conflict.take-other', { name: conflict.by.name })}
            </Button>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .conflicts {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    margin-block-end: var(--space-8);
  }

  .conflicts__list {
    display: flex;
    flex-direction: column;
    list-style: none;
  }

  .conflict {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-block: var(--space-4);
    border-block-start: 1px solid var(--color-border-strong);
  }

  .conflict__field {
    font-size: var(--text-base);
    font-weight: var(--weight-semibold);
  }

  .conflict__versions {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--space-3);
  }

  .conflict__versions dt {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-medium);
    color: var(--color-text-secondary);
  }

  .conflict__versions dd {
    font-family: var(--font-serif);
    font-size: var(--text-base);
    overflow-wrap: anywhere;
  }

  .conflict__acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
</style>
