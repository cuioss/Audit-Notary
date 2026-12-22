<script lang="ts">
  import Combobox, {
    type ComboboxHeld,
    type ComboboxOption,
  } from '../../components/Combobox.svelte';
  import { catalogDescription, catalogTitle } from '../../catalogs/catalogs';
  import {
    heldChip,
    heldTag,
    offeredTags,
    tagCatalogOf,
    uniqueTags,
    type TagCatalog,
  } from '../../catalogs/tags';
  import { currentLocale, t } from '../../i18n';

  /**
   * The tags of a person entry (rest-api.adoc, the rows of `PUT /api/v1/directory/me` and of
   * `POST /api/v1/directory/persons`, PROVISIONAL): one combobox per tag catalog that applies to persons, in declared
   * order, labelled by the catalog's name with its description as hint; several tags in a catalog of cardinality `many`,
   * one in a catalog of cardinality `one` (which shows every tag it holds when it holds several, refused as
   * `MAX_ITEMS`, so that each can be removed). A field offers the entries that are not retired, each with its descriptor; a
   * held retired tag keeps its mark and stays until it is removed. Nothing is sent from here: the holder of the list
   * sends it, and hands the refusals back by catalog.
   */
  interface Props {
    /** The tag catalogs that apply to persons, with their entries. */
    catalogs: TagCatalog[];
    /** The tag references, bindable; the tags of every catalog in one list. */
    tags: string[];
    /** The catalogue key of the error of a catalog's field, by catalog id. */
    errors?: Record<string, string>;
    /** A test id prefix; the field of a catalog is `<testId>-<catalog>`. */
    testId: string;
  }

  let { catalogs, tags = $bindable(), errors = {}, testId }: Props = $props();

  /** The text typed in the field of each catalog, by catalog id. */
  let typed = $state<Record<string, string>>({});

  /**
   * @param tagCatalog a tag catalog with its entries
   * @returns the entries that are not retired and whose name contains the typed text, upper and lower case alike
   */
  function optionsOf(tagCatalog: TagCatalog): ComboboxOption[] {
    const needle = (typed[tagCatalog.catalog.id] ?? '').trim().toLocaleLowerCase($currentLocale);
    return offeredTags(tagCatalog.catalog.id, tagCatalog.entries, $currentLocale)
      .filter((option) => option.label.toLocaleLowerCase($currentLocale).includes(needle))
      .map((option) => ({
        value: option.value,
        label: option.label,
        descriptor: option.descriptor,
      }));
  }

  /**
   * @param catalog a catalog id
   * @returns the tags of that catalog, in the order they are held and each once: nothing keeps the list a person's
   * entry holds from naming a tag twice, and a chip is keyed by its tag
   */
  function heldOf(catalog: string): string[] {
    return uniqueTags(tags).filter((tag) => tagCatalogOf(tag) === catalog);
  }

  /**
   * @param tagCatalog a tag catalog with its entries
   * @returns how each held tag of the catalog is shown: the entry's name, descriptor and the mark of a retired entry; a
   * tag the catalog does not list is shown by its id
   */
  function describeHeld(tagCatalog: TagCatalog): ComboboxHeld[] {
    const id = tagCatalog.catalog.id;
    return heldOf(id).map((tag) =>
      heldChip(heldTag(tag, id, tagCatalog.entries, $currentLocale), 'id'),
    );
  }

  /**
   * Replaces the tags of one catalog, keeping the tags of the others.
   *
   * @param catalog the catalog id
   * @param values the tags of that catalog after the change
   */
  function setTags(catalog: string, values: string[]) {
    tags = uniqueTags([...tags.filter((tag) => tagCatalogOf(tag) !== catalog), ...values]);
  }
</script>

<div class="tags" data-testid={testId}>
  {#each catalogs as tagCatalog (tagCatalog.catalog.id)}
    {@const id = tagCatalog.catalog.id}
    {@const held = heldOf(id)}
    {@const many = tagCatalog.catalog.tag?.cardinality === 'many' || held.length > 1}
    {@const error = errors[id]}
    <Combobox
      label={catalogTitle(tagCatalog.catalog, $currentLocale)}
      hint={catalogDescription(tagCatalog.catalog, $currentLocale) ?? undefined}
      options={optionsOf(tagCatalog)}
      multiple={many}
      values={many ? held : []}
      value={many ? '' : (held[0] ?? '')}
      held={describeHeld(tagCatalog)}
      text={typed[id] ?? ''}
      error={error ? $t(error) : null}
      oninput={(text) => (typed[id] = text)}
      onchange={(_, values) => setTags(id, values)}
      testId="{testId}-{id}"
    />
  {/each}
</div>

<style>
  .tags {
    display: grid;
    /* A column narrower than one field (a list column of a TriagePage) holds one field of its own width. */
    grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
    gap: var(--space-4);
  }
</style>
