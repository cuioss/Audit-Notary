<script lang="ts">
  import { onDestroy, tick, untrack, type Snippet } from 'svelte';
  import Button from '../../components/Button.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import SaveState, { type SaveStateKind } from '../../components/SaveState.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import SheetHead from '../../components/SheetHead.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError, type FieldError } from '../../api/errors';
  import type { Category, Created, JsonObject, JsonSchema } from '../../api/types';
  import { fieldLabels } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { kindName } from '../../documents/categories';
  import { diffFields, validationOf } from '../../documents/fields';
  import LeaveGuard from '../../documents/LeaveGuard.svelte';
  import SchemaForm from '../../forms/SchemaForm.svelte';
  import { jsonEqual } from '../../forms/schema';
  import { messagesStore, t } from '../../i18n';
  import { formatAddress } from '../../routes';
  import { StepUpHandler } from '../../stepup/stepUp';
  import StepUpDialog from '../../stepup/StepUpDialog.svelte';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * A new document (UC-DOC-3): the form of a document type with its value held in the page. Nothing is stored before the
   * first save, which creates the document and moves the page to its address; until then leaving the page asks, because
   * what was typed lives nowhere else (rest-api.adoc, Decided Provisionally, point 11). Without a `kind` the category's
   * document types are offered as a choice.
   *
   * A lens may start the form from a value the server prepared (`initial`, a risk made from a gap or a threat) and name the
   * origin the first save records; a form that has not been changed from it loses nothing when it is left, because the
   * server prepares it again. The create goes through the step-up handler like every request that can ask.
   */
  interface Props {
    /** The category. */
    category: Category;
    /** The document type to create; `null` asks which one. */
    kind: string | null;
    /** The schema of that type, `null` for the choice. */
    schema: JsonSchema | null;
    /** The repository of that type. */
    repository: string;
    /** Whether the user holds the right `edit` on it. */
    canCreate: boolean;
    /** Opens an address inside the app; `replace` takes the new document's place in the history. */
    onnavigate: (href: string, options?: { replace?: boolean }) => void;
    /** The address of the form of a document type, for a lens that has addresses of its own; the generic lens's by default. */
    newAddress?: (kind: string) => string;
    /** The address the way back leads to when the person may not create: the category's list by default. */
    backAddress?: string;
    /** The value the form starts from: what the server prepared. Nothing is stored; the person decides the rest. */
    initial?: JsonObject;
    /** The reference of what the document is made from; the first save names it (`origin` of the create). */
    origin?: string;
    /** The title of the sheet, for a lens whose act has words of its own (the act and the page then read the same). */
    title?: string;
    /** What a person without the right to create is told, in place of the generic sentence about a document. */
    noRight?: string;
    /** What the margin says in place of the note that nothing is stored before the first save. */
    note?: string;
    /** What the lens adds to the margin, under the note: the origin as a link. */
    aside?: Snippet;
    /** Called after the document was created, before the page moves to it: the lens may keep what the answer says. */
    oncreated?: (answer: Created) => void;
  }

  let {
    category,
    kind,
    schema,
    repository,
    canCreate,
    onnavigate,
    newAddress,
    backAddress,
    initial,
    origin,
    title,
    noRight,
    note,
    aside,
    oncreated,
  }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('schema');

  /** The single part of a document type with one file. */
  const PART = 'data';

  /** @returns a copy of a value that shares nothing with it (a value of a document is JSON) */
  function clone(source: JsonObject): JsonObject {
    return JSON.parse(JSON.stringify(source)) as JsonObject;
  }

  /** The value the form started from; the form is changed when it differs. */
  const started: JsonObject = untrack(() => clone(initial ?? {}));
  let value = $state<JsonObject>(clone(started));
  /**
   * The labels the server serves for the values of a module's kept `enum`s; a custom category is no element of the labels
   * request (rest-api.adoc, `GET /api/v1/labels/{element}`), so its form reads the texts of its messages.
   */
  const labels = servedLabels(() => (category.generic ? null : category.id));

  /** A form that is gone does not leave for the provider: the person may be writing on the page they went to. */
  const stepUp = new StepUpHandler(apiClient, undefined, () =>
    destroyed ? Promise.reject(new Error('The form is gone')) : Promise.resolve(),
  );
  const stepUpState = stepUp.state;
  let errors = $state<FieldError[] | null>(null);
  let failure = $state<string | null>(null);
  let form: SchemaForm | undefined = $state();
  let saving = $state(false);
  /** Whether the form is gone: a creation that returns later navigates nowhere. */
  let destroyed = false;
  onDestroy(() => {
    destroyed = true;
    stepUp.cancel();
  });
  let created = $state(false);

  /** Whether the person changed the form from what it started with: only then is something lost by leaving. */
  let dirty = $derived(!jsonEqual(value, started));
  /** The title the person typed, for the words of the confirmation. */
  let typedTitle = $derived(typeof value.title === 'string' ? value.title.trim() : '');
  /** Whether the form holds anything a save could write: what the person typed, or what the server prepared. */
  let filled = $derived(Object.keys(value).length > 0);
  let busy = $derived(saving || $stepUpState.working);
  let saveState = $derived<SaveStateKind>(
    busy ? 'saving' : errors || failure ? 'failed' : filled ? 'changed' : 'clean',
  );
  let label = $derived(
    busy
      ? $t('save.saving')
      : errors
        ? $t('documents.new.invalid')
        : failure
          ? $t('documents.new.failed')
          : dirty
            ? $t('documents.new.changed')
            : filled
              ? $t('documents.new.prefilled')
              : $t('documents.new.clean'),
  );

  async function save() {
    if (busy || !filled || kind === null) return;
    saving = true;
    failure = null;
    errors = null;
    try {
      const body = {
        kind,
        ...(origin ? { origin } : {}),
        parts: { [PART]: { fields: diffFields({}, value) } },
      };
      const result = await stepUp.run((password) =>
        apiClient.createDocument(repository, body, password),
      );
      if (result.status === 'done') {
        created = true;
        oncreated?.(result.value);
        // The person may have left while the request ran: the page they went to is not replaced then.
        if (!destroyed) onnavigate(result.value.address, { replace: true });
      } else if (result.status === 'refused') {
        const error = result.error;
        if (isApiError(error) && error.outcome === 'VALIDATION') {
          errors = validationOf(error, PART);
        }
        failure = errorMessageKey(error);
      }
    } finally {
      saving = false;
    }
    // A save refused for its entries (422 VALIDATION) takes the focus to the first field it names, once the form is
    // editable again.
    const refused = errors;
    if (refused && refused.length > 0) {
      await tick();
      refused.some((error) => form?.focusField(error.pointer));
    }
  }
</script>

{#if !canCreate}
  <Sheet testId="new-document-sheet">
    <EmptyState icon="state.lock" title={noRight ?? $t('documents.list.new.no-right')}>
      {#snippet actions()}
        <Link href={backAddress ?? `/categories/${category.id}`}>
          {$t('documents.new.back')}
        </Link>
      {/snippet}
    </EmptyState>
  </Sheet>
{:else if kind !== null && schema === null}
  {#if waiting()}
    <Sheet testId="new-document-loading"><p class="muted">{$t('common.loading')}</p></Sheet>
  {/if}
{:else if kind === null || schema === null}
  <Sheet testId="new-document-choice">
    <SheetHead
      kind="document"
      kindLabel={$t('kind.document')}
      title={$t('documents.new.choose.title')}
      lede={$t('documents.new.choose.body')}
      size="title"
    />
    <ul class="choice">
      {#each category.kinds as option (option.id)}
        <li>
          <Link
            href={newAddress
              ? newAddress(option.id)
              : formatAddress({
                  route: 'categories.new',
                  params: { category: category.id },
                  query: { kind: option.id },
                })}
            look="secondary"
            data-testid="choose-{option.id}"
          >
            {kindName($messagesStore, category.id, option.id)}
          </Link>
        </li>
      {/each}
    </ul>
  </Sheet>
{:else}
  <StepUpDialog
    handler={stepUp}
    lede={$t('documents.stepup.lede', {
      act: $t('documents.save'),
      title: typedTitle || kindName($messagesStore, category.id, kind),
    })}
    actLabel={$t('documents.save')}
    icon="act.save"
    testId="create"
  />
  <Sheet testId="new-document-sheet" marginLabel={$t('sheet.margin')}>
    <SheetHead
      kind="document"
      kindLabel={kindName($messagesStore, category.id, kind)}
      title={title ??
        $t('documents.new.title', { kind: kindName($messagesStore, category.id, kind) })}
      size="title"
    />
    {#if failure}
      <div class="notice">
        <Notice tone="danger" title={$t(failure)} live />
      </div>
    {/if}
    {#if $stepUpState.notice}
      <div class="notice">
        <Notice tone={$stepUpState.notice.tone} title={$t($stepUpState.notice.key)} live />
      </div>
    {/if}
    <!--
      While the create runs (and while the step-up dialog asks) the form keeps its look: it is only out of reach, so what
      is sent is what the person sees, and nothing flips to the read rendering of a stored document and back.
    -->
    <div inert={busy}>
      <SchemaForm
        bind:this={form}
        {schema}
        category={category.id}
        {kind}
        labels={fieldLabels(labels.current, kind)}
        bind:value
        {errors}
        testId="new-document-form"
      />
    </div>

    {#snippet status()}
      <div class="status">
        <SaveState state={saveState} {label} testId="save-state" />
        <Button
          variant="primary"
          icon="act.save"
          fill
          reasonAlign="start"
          {busy}
          onclick={() => void save()}
          disabledReason={filled ? null : $t('documents.new.nothing')}
          data-testid="save-everyone"
        >
          {$t('documents.save')}
        </Button>
      </div>
    {/snippet}

    {#snippet margin()}
      <p class="margin__note">{note ?? $t('documents.new.lede')}</p>
      {#if aside}{@render aside()}{/if}
    {/snippet}
  </Sheet>
{/if}

<LeaveGuard dirty={() => dirty && !created} />

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .notice {
    margin-block-end: var(--space-6);
  }

  .choice {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    list-style: none;
  }

  /* What the lens adds under the note stands apart from it, as the blocks of a sheet's margin do. */
  .margin__note {
    margin-block-end: var(--space-6);
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
  }

  .status {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    align-items: center;
    gap: var(--space-3);
  }
</style>
