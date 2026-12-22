<script lang="ts">
  import Combobox, { type ComboboxHeld, type ComboboxMark } from '../components/Combobox.svelte';
  import { DOCUMENTS, heldTag, heldValues, offeredTags, type HeldTag } from '../catalogs/tags';
  import { currentLocale, t } from '../i18n';
  import { useLookup } from './lookup.svelte';
  import { useFormServices } from './services';

  /**
   * The tag field (AUN-WEB-12, PROVISIONAL; rule 2 of AUN-WEB-4): a `Combobox` that finds a tag of one tag catalog by
   * its name and holds the chosen tags as chips. It offers the entries that are not retired, by their names in the
   * user's language and in the catalog's declared order; a held tag that is retired stays, with the mark *retired*, and
   * is never offered again; a held tag that names no entry of the catalog stays as its reference, with the mark *not
   * found*. A field of one tag, or of a catalog whose tags are one per document, holds at most one. A
   * catalog whose tags do not apply to documents offers nothing and says so. The value is `<catalog>:<id>`, or a list of
   * them for a field that holds a list.
   */
  interface Props {
    /** The label. */
    label: string;
    /** The tag catalog the field names. */
    catalog: string;
    /** Whether the field holds a list of tags (`type: array`) and not one tag. */
    list: boolean;
    /** The held value: one tag, a list of them, or nothing. */
    value: unknown;
    /** The field error. */
    error?: string | null;
    /** The word that says the field is mandatory. */
    mark?: string;
    /** The lines of help. */
    hint?: string | string[];
    /** Called with the new value: the tag or the list, or `undefined` once nothing is held. */
    onchange: (next: string | string[] | undefined) => void;
    /** A test id, on the input. */
    testId?: string;
  }

  let { label, catalog, list, value, error = null, mark, hint, onchange, testId }: Props =
    $props();

  const services = useFormServices();

  const entries = useLookup(() => services.catalog(catalog));
  /** The tag block of the catalog (what its tags apply to, how many a document holds), as the server declares it. */
  const block = useLookup(() => services.tagBlock?.(catalog) ?? null);

  let read = $derived(entries.current.state === 'found' ? entries.current.value : null);
  /**
   * Whether the tag block of the catalog is known. A form kit that supplies the optional `tagBlock` service says what the
   * tags apply to and how many a document holds, so nothing is offered before it has answered; one that does not supply
   * it leaves the field unrestricted.
   */
  let blockKnown = $derived(services.tagBlock === undefined || block.current.state === 'found');
  /** Whether the supplied tag block could not be read. */
  let blockFailed = $derived(services.tagBlock !== undefined && block.current.state === 'failed');
  /** Whether the catalog's tags apply to documents; `null` while that is not known. */
  let applies = $derived(
    block.current.state === 'found'
      ? block.current.value?.appliesTo.includes(DOCUMENTS) === true
      : null,
  );
  /** Whether a list holds one tag at most: the catalog's tags are one per document. */
  let oneOnly = $derived(
    list && block.current.state === 'found' && block.current.value?.cardinality === 'one',
  );
  /**
   * The mark of a held tag by its state: a retired one is marked retired, one that names no entry of the field's catalog
   * (or an entry of another catalog) *not found*, as the read-only view and the catalog picker mark it.
   */
  const MARKS: Record<HeldTag['state'], ComboboxMark | undefined> = {
    current: undefined,
    retired: 'retired',
    unknown: 'not-found',
  };

  /**
   * The held tags without a repeat: the note schema does not forbid one, and a chip is keyed by its tag. Only what is
   * shown is without repeats; the stored value changes when the person changes the field.
   */
  let held = $derived([...new Set(heldValues(value))]);
  let shown = $derived(held.map((tag) => heldTag(tag, catalog, read, $currentLocale)));
  let descriptions = $derived(
    shown.map(
      (tag): ComboboxHeld => ({
        value: tag.value,
        label: tag.label,
        mark: MARKS[tag.state],
        descriptor: tag.descriptor,
      }),
    ),
  );

  /** The typed text, which narrows the options. */
  let text = $state('');

  /** What the field offers: nothing for a catalog that does not tag documents, or once its one tag is held. */
  let offered = $derived(
    read === null || !blockKnown || applies === false || (oneOnly && held.length > 0)
      ? []
      : offeredTags(catalog, read, $currentLocale).filter(
          (option) => !held.includes(option.value),
        ),
  );
  let options = $derived.by(() => {
    const typed = text.trim().toLocaleLowerCase($currentLocale);
    return offered
      .filter((option) => typed === '' || option.label.toLocaleLowerCase($currentLocale).includes(typed))
      .map((option) => ({
        value: option.value,
        label: option.label,
        descriptor: option.descriptor,
      }));
  });

  let unavailable = $derived(entries.current.state === 'failed' || blockFailed);
  let nothing = $derived(
    applies !== false && blockKnown && read !== null && offeredTags(catalog, read, $currentLocale).length === 0,
  );
  let retiredHeld = $derived(shown.some((tag) => tag.state === 'retired'));
  /** The notes below the field; the field is described by none while there is nothing to say. */
  let noted = $derived(applies === false || unavailable || nothing || retiredHeld);

  /** @param values the tags held after the person's act */
  function changeList(values: string[]): void {
    onchange(values.length === 0 ? undefined : values);
  }
</script>

{#if list}
  <Combobox
    {label}
    {options}
    multiple
    values={held}
    held={descriptions}
    bind:text
    {error}
    {mark}
    {hint}
    onchange={(_value, values) => changeList(values)}
    after={noted ? after : undefined}
    {testId}
  />
{:else}
  <Combobox
    {label}
    {options}
    value={held[0] ?? ''}
    held={descriptions}
    bind:text
    {error}
    {mark}
    {hint}
    onchange={(next) => onchange(next === '' ? undefined : next)}
    after={noted ? after : undefined}
    {testId}
  />
{/if}

{#snippet after()}
  {#if applies === false}
    <span class="tag__note">{$t('form.tag.not-applicable')}</span>
  {:else if unavailable}
    <span class="tag__note">{$t('form.picker.unavailable')}</span>
  {:else if nothing}
    <span class="tag__note">{$t('form.tag.nothing')}</span>
  {/if}
  {#if retiredHeld}
    <span class="tag__note">{$t('form.tag.retired')}</span>
  {/if}
{/snippet}

<style>
  .tag__note {
    display: block;
    color: var(--color-text-muted);
  }
</style>
