<script lang="ts" module>
  /** A category a new one can be copied from. */
  export interface CopyChoice {
    id: string;
    /** The name of the category. */
    label: string;
  }
</script>

<script lang="ts">
  import Button from '../../components/Button.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import Notice from '../../components/Notice.svelte';
  import Select from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import { uniqueId } from '../../components/uniqueId';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError } from '../../api/errors';
  import { CATEGORY_ID, editAddress } from '../../categories/model';
  import { t } from '../../i18n';
  import { isAppAddress } from '../../routes';

  /**
   * The act that starts a category (UC-KND-2, UC-KND-3): a blank one, or a copy of another, delivered or custom, under a new id.
   * One request creates the draft; nothing is written to Git and nothing is active until the person activates it
   * (decided provisionally, point 108). The dialog is the one place of the id and the copy, so that the list of the
   * definitions needs no address for "new" (point 102). With `copyOf` the copy is fixed (the *Copy* of a category's page);
   * with `choices` the person may choose the category to copy or none (*New category*). The save key runs the create act
   * as its button does, Return keeps the form's own submit, and a typed id or a chosen copy asks before the dialog is
   * closed.
   */
  interface Props {
    /** Whether the dialog is open, bindable. */
    open?: boolean;
    /** The category to copy, fixed; `null` for a new category. */
    copyOf?: string | null;
    /** The name of the category to copy, for the title. */
    copyName?: string;
    /** The categories a new one may be copied from; the person may also choose none. */
    choices?: CopyChoice[];
    /** Opens an address inside the app. */
    onnavigate: (href: string, options?: { replace?: boolean }) => void;
  }

  let {
    open = $bindable(false),
    copyOf = null,
    copyName = '',
    choices = [],
    onnavigate,
  }: Props = $props();

  let id = $state('');
  let chosen = $state('');
  let busy = $state(false);
  /** The words of a refusal that belongs to the id. */
  let idError = $state<string | null>(null);
  /** The words of any other refusal. */
  let failure = $state<string | null>(null);

  let source = $derived(copyOf ?? (chosen === '' ? null : chosen));
  /** Whether the dialog holds something that closing it would lose: a typed id or a chosen copy. */
  let changed = $derived(id.trim() !== '' || chosen !== '');
  /** The dialog, read only by the Cancel act, which asks it to close. */
  let dialog: Dialog | undefined;
  /** The id of the create act, which the save key runs. */
  const submitId = uniqueId('new-category-submit');

  /**
   * The number of the request that is waited for. Closing the dialog moves it on (`reset`), and a confirmed discard
   * moves it on at once (`discard`, called synchronously by "Discard changes", before the queued close events), so that
   * the answer of a request sent before is ignored: it neither navigates nor touches a draft started since.
   */
  let attempt = 0;

  /** "Discard changes" was chosen: the answer of a request still pending is ignored from now on. */
  function discard() {
    attempt += 1;
    busy = false;
  }

  function reset() {
    attempt += 1;
    busy = false;
    id = '';
    chosen = '';
    idError = null;
    failure = null;
  }

  async function create() {
    if (busy) return;
    idError = null;
    failure = null;
    const wanted = id.trim();
    if (wanted === '') {
      idError = 'definition.new.id-required';
      return;
    }
    if (!CATEGORY_ID.test(wanted)) {
      idError = 'definition.new.id-pattern';
      return;
    }
    busy = true;
    const mine = (attempt += 1);
    try {
      const created = await apiClient.createDefinition(wanted, source ?? undefined);
      if (mine !== attempt) return;
      open = false;
      reset();
      // The server names the address of the editor; it is followed only when it is an address of the app.
      const named = isAppAddress(created.address) && created.address !== '/';
      onnavigate(named ? created.address : editAddress(created.id));
    } catch (error) {
      if (mine !== attempt) return;
      if (isApiError(error) && error.outcome === 'ID_TAKEN') {
        idError = 'definition.new.id-taken';
      } else if (isApiError(error) && error.outcome === 'VALIDATION') {
        const first = error.errors.find((entry) => entry.pointer === '/id');
        if (first)
          idError =
            first.code === 'PATTERN' ? 'definition.new.id-pattern' : 'definition.new.id-required';
        else failure = errorMessageKey(error);
      } else if (isApiError(error) && error.outcome === 'NOT_FOUND') {
        failure = 'definition.new.copy-gone';
      } else {
        failure = errorMessageKey(error);
      }
    } finally {
      if (mine === attempt) busy = false;
    }
  }
</script>

<Dialog
  bind:this={dialog}
  bind:open
  title={copyOf ? $t('definition.copy.title', { name: copyName }) : $t('definition.new.title')}
  closeLabel={$t('common.close')}
  saveAct={() => document.getElementById(submitId)}
  {changed}
  ondiscard={discard}
  onclose={reset}
>
  <form
    class="new"
    onsubmit={(event) => {
      event.preventDefault();
      void create();
    }}
    data-testid="new-category-form"
  >
    <p class="new__lede">{$t('definition.new.lede')}</p>
    {#if source}
      <p class="new__lede">{$t('definition.copy.prefix')}</p>
    {/if}
    {#if failure}
      <Notice tone="danger" title={$t(failure)} live />
    {/if}
    <TextField
      label={$t('definition.new.id')}
      hint={$t('definition.new.id.hint')}
      bind:value={id}
      error={idError ? $t(idError) : null}
      autocomplete="off"
      testId="new-category-id"
    />
    {#if !copyOf && choices.length > 0}
      <Select
        label={$t('definition.new.copy')}
        hint={$t('definition.new.copy.hint')}
        placeholder={$t('definition.new.copy.none')}
        options={choices.map((choice) => ({ value: choice.id, label: choice.label }))}
        bind:value={chosen}
        testId="new-category-copy"
      />
    {/if}
    <div class="new__acts">
      <Button onclick={() => dialog?.requestClose()} data-testid="new-category-cancel">
        {$t('common.cancel')}
      </Button>
      <Button
        id={submitId}
        type="submit"
        variant="primary"
        {busy}
        data-testid="new-category-submit"
      >
        {copyOf || source ? $t('definition.copy.act') : $t('definition.new.act')}
      </Button>
    </div>
  </form>
</Dialog>

<style>
  .new {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .new__lede {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .new__acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-3);
  }
</style>
