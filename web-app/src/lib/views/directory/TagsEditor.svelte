<script lang="ts">
  import Combobox, {
    type ComboboxHeld,
    type ComboboxOption,
  } from '../../components/Combobox.svelte';
  import type { CatalogEntry } from '../../api/types';
  import {
    catalogDescription,
    catalogTitle,
    entryName,
    localText,
  } from '../../catalogs/catalogs';
  import { tagCatalogOf, type TagCatalog } from '../../directory/directory';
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
   * @param entry an entry of a tag catalog
   * @returns its name in the user's language
   */
  function nameOf(entry: CatalogEntry): string {
    return entryName(entry.name, $currentLocale, entry.id);
  }

  /**
   * @param entry an entry of a tag catalog
   * @returns its descriptor as the combobox draws it
   */
  function descriptorOf(entry: CatalogEntry) {
    return {
      icon: entry.icon ?? null,
      color: entry.color ?? null,
      description: localText(entry.description, $currentLocale),
    };
  }

  /**
   * @param tagCatalog a tag catalog with its entries
   * @returns the entries that are not retired and whose name contains the typed text, upper and lower case alike
   */
  function optionsOf(tagCatalog: TagCatalog): ComboboxOption[] {
    const needle = (typed[tagCatalog.catalog.id] ?? '').trim().toLocaleLowerCase($currentLocale);
    return tagCatalog.entries
      .filter((entry) => !entry.retired)
      .filter((entry) => nameOf(entry).toLocaleLowerCase($currentLocale).includes(needle))
      .map((entry) => ({
        value: `${tagCatalog.catalog.id}:${entry.id}`,
        label: nameOf(entry),
        descriptor: descriptorOf(entry),
      }));
  }

  /**
   * @param catalog a catalog id
   * @returns the tags of that catalog, in the order they are held
   */
  function heldOf(catalog: string): string[] {
    return tags.filter((tag) => tagCatalogOf(tag) === catalog);
  }

  /**
   * @param tagCatalog a tag catalog with its entries
   * @returns how each held tag of the catalog is shown: the entry's name, descriptor and the mark of a retired entry; a
   * tag the catalog does not list is shown by its id
   */
  function describeHeld(tagCatalog: TagCatalog): ComboboxHeld[] {
    return heldOf(tagCatalog.catalog.id).map((tag) => {
      const id = tag.slice(tag.indexOf(':') + 1);
      const entry = tagCatalog.entries.find((candidate) => candidate.id === id);
      if (!entry) return { value: tag, label: id };
      return {
        value: tag,
        label: nameOf(entry),
        mark: entry.retired ? 'retired' : undefined,
        descriptor: descriptorOf(entry),
      };
    });
  }

  /**
   * Replaces the tags of one catalog, keeping the tags of the others.
   *
   * @param catalog the catalog id
   * @param values the tags of that catalog after the change
   */
  function setTags(catalog: string, values: string[]) {
    tags = [...tags.filter((tag) => tagCatalogOf(tag) !== catalog), ...values];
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
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--space-4);
  }
</style>
