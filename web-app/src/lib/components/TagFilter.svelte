<script lang="ts">
  import Combobox, { type ComboboxHeld, type ComboboxOption } from './Combobox.svelte';
  import type { CatalogEntry } from '../api/types';
  import { catalogTitle, entryName, localText } from '../catalogs/catalogs';
  import {
    TAG_FILTER_FIELDS,
    tagDescriptor,
    tagEntry,
    type TagCatalog,
    type TagFilterField,
    type TagFilterState,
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
    /** The catalogue key of the legend of the group; the documents' by default. */
    legend?: string;
    /** The catalogue key of the label of each field; the documents' by default. */
    labels?: Record<TagFilterField, string>;
    /** Called after the person changed the filter, with the filter after the change. */
    onchange?: (filter: TagFilterState) => void;
    /** A test id prefix; the field is `<testId>-all`, `-any` or `-none`. */
    testId: string;
  }

  /** The labels of the fields of a filter of documents. */
  const DOCUMENT_LABELS: Record<TagFilterField, string> = {
    all: 'documents.list.filter.tags.all',
    any: 'documents.list.filter.tags.any',
    none: 'documents.list.filter.tags.none',
  };

  let {
    catalogs,
    filter = $bindable(),
    errors = {},
    legend = 'documents.list.filter.tags',
    labels = DOCUMENT_LABELS,
    onchange,
    testId,
  }: Props = $props();

  /** The text typed in each field. */
  let typed = $state<Record<TagFilterField, string>>({ all: '', any: '', none: '' });

  /**
   * @param entry an entry of a tag catalog
   * @returns its name in the user's language
   */
  function nameOf(entry: CatalogEntry): string {
    return entryName(entry.name, $currentLocale, entry.id);
  }

  /**
   * @param entry an entry of a tag catalog
   * @returns the detail line of its option: the description, and the mark of a retired entry
   */
  function detailOf(entry: CatalogEntry): string | undefined {
    if (!entry.retired) return undefined;
    const description = localText(entry.description, $currentLocale);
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
    return catalogs.flatMap((tagCatalog) =>
      tagCatalog.entries
        .filter((entry) => nameOf(entry).toLocaleLowerCase($currentLocale).includes(needle))
        .map((entry) => ({
          value: `${tagCatalog.catalog.id}:${entry.id}`,
          label: nameOf(entry),
          group: catalogTitle(tagCatalog.catalog, $currentLocale),
          detail: detailOf(entry),
          descriptor: tagDescriptor(entry, $currentLocale),
        })),
    );
  }

  /**
   * @param field a field of the filter
   * @returns how each tag the field holds is shown: the entry's name, descriptor and the mark of a retired entry; a tag
   * the catalogs do not list is shown by its id
   */
  function describeHeld(field: TagFilterField): ComboboxHeld[] {
    return filter[field].map((tag) => {
      const entry = tagEntry(tag, catalogs);
      if (!entry) return { value: tag, label: tag.slice(tag.indexOf(':') + 1) };
      return {
        value: tag,
        label: nameOf(entry),
        mark: entry.retired ? 'retired' : undefined,
        descriptor: tagDescriptor(entry, $currentLocale),
      };
    });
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
  <legend class="filter__legend">{$t(legend)}</legend>
  <div class="filter__fields">
    {#each TAG_FILTER_FIELDS as field (field)}
      {@const error = errors[field]}
      <Combobox
        label={$t(labels[field])}
        options={optionsOf(field)}
        multiple
        values={filter[field]}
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
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--space-4);
  }
</style>
