<script lang="ts">
  import Combobox, { type ComboboxHeld, type ComboboxOption } from './Combobox.svelte';
  import {
    heldChip,
    heldTagOf,
    TAG_FILTER_FIELDS,
    tagFilterOptions,
    uniqueTags,
    type TagCatalog,
    type TagFilterField,
    type TagFilterState,
    type TagOption,
  } from '../catalogs/tags';
  import { currentLocale, t } from '../i18n';

  /**
   * A tag filter of a list (rest-api.adoc, The Tag Filter, PROVISIONAL): three comboboxes that hold several tags each,
   * *all of*, *any of* and *none of*, combined with "and". Each offers the tags of every tag catalog it is given, grouped by
   * catalog in declared order, each tag with its descriptor; a retired tag is offered as well, since a filter accepts it
   * and a row may still hold it, and is marked. There is no limit to how many tags a field holds. Nothing is asked from
   * here: the holder of the filter filters its rows or asks the server, and hands the refusals back by field.
   */
  interface Props {
    /** The tag catalogs whose tags the list carries, with their entries. */
    catalogs: readonly TagCatalog[];
    /** The filter, bindable. */
    filter: TagFilterState;
    /** The catalogue key of the error of a field, by field. */
    errors?: Partial<Record<TagFilterField, string>>;
    /** Called after the person changed the filter, with the filter after the change. */
    onchange?: (filter: TagFilterState) => void;
    /** A test id prefix; the field is `<testId>-all`, `-any` or `-none`. */
    testId: string;
  }

  /** The catalogue key of the label of each field: the same words for documents and for persons. */
  const LABELS: Record<TagFilterField, string> = {
    all: 'tags.filter.all',
    any: 'tags.filter.any',
    none: 'tags.filter.none',
  };

  let {
    catalogs,
    filter = $bindable(),
    errors = {},
    onchange,
    testId,
  }: Props = $props();

  /** The text typed in each field. */
  let typed = $state<Record<TagFilterField, string>>({ all: '', any: '', none: '' });

  /**
   * @param option a tag the filter offers
   * @returns the detail line of the option: the mark of a retired entry, after its description
   */
  function detailOf(option: TagOption): string | undefined {
    if (!option.retired) return undefined;
    const description = option.descriptor.description;
    return description
      ? $t('form.person.option-marked', { option: description, mark: $t('form.mark.retired') })
      : $t('form.mark.retired');
  }

  /**
   * @param field a field of the filter
   * @returns the tags whose name contains the text typed in the field, upper and lower case alike, retired ones
   * included, grouped by their catalog
   */
  function optionsOf(field: TagFilterField): ComboboxOption[] {
    const needle = typed[field].trim().toLocaleLowerCase($currentLocale);
    return tagFilterOptions(catalogs, $currentLocale)
      .filter((option) => option.label.toLocaleLowerCase($currentLocale).includes(needle))
      .map((option) => ({
        value: option.value,
        label: option.label,
        group: option.group,
        detail: detailOf(option),
        descriptor: option.descriptor,
      }));
  }

  /**
   * @param field a field of the filter
   * @returns the tags the field holds, each once: a filter that names a tag twice says the same as one that names it
   * once, and a chip is keyed by its tag
   */
  function heldOf(field: TagFilterField): string[] {
    return uniqueTags(filter[field]);
  }

  /**
   * @param field a field of the filter
   * @returns how each tag the field holds is shown: the entry's name, descriptor and the mark of a retired entry; a tag
   * the catalogs do not list is shown by its id
   */
  function describeHeld(field: TagFilterField): ComboboxHeld[] {
    return heldOf(field).map((tag) => heldChip(heldTagOf(tag, catalogs, $currentLocale), 'id'));
  }

  /**
   * @param field a field of the filter
   * @param values the tags of the field after the change
   */
  function setField(field: TagFilterField, values: string[]) {
    filter = { ...filter, [field]: values };
    onchange?.(filter);
  }
</script>

<fieldset class="filter" data-testid={testId}>
  <legend class="filter__legend">{$t('tags.filter.title')}</legend>
  <div class="filter__fields">
    {#each TAG_FILTER_FIELDS as field (field)}
      {@const error = errors[field]}
      <Combobox
        label={$t(LABELS[field])}
        options={optionsOf(field)}
        multiple
        values={heldOf(field)}
        held={describeHeld(field)}
        text={typed[field]}
        error={error ? $t(error) : null}
        oninput={(text) => (typed[field] = text)}
        onchange={(_, values) => setField(field, values)}
        testId="{testId}-{field}"
      />
    {/each}
  </div>
</fieldset>

<style>
  .filter {
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: none;
  }

  .filter__legend {
    padding: 0;
    margin-block-end: var(--space-3);
    font-weight: var(--weight-medium);
    color: var(--color-text-secondary);
  }

  .filter__fields {
    display: grid;
    /* A column narrower than one field (a list column of a TriagePage) holds one field of its own width. */
    grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
    gap: var(--space-4);
  }
</style>
