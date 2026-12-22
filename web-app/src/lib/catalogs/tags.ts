/**
 * What the web app knows of the tag catalogs (AUN-WEB-12, PROVISIONAL; rest-api.adoc, the tag block of
 * `GET /api/v1/catalogs` and The Tag Filter): which declared catalogs tag what, how many tags of one a document holds,
 * the entries a tag field offers, how a held tag `<catalog>:<id>` is shown, the order of the chips of a row, and the tag
 * filter of a list (all of, any of, none of). The tag field of the form kit, the tag chips and the tag filter of the
 * lists, the person directory and the command palette read it; it holds no list of catalogs of its own, only what the
 * server declares.
 */
import { apiClient, type ApiClient } from '../api/client';
import type { FieldError } from '../api/errors';
import type { CatalogEntry, CatalogTag, DeclaredCatalog, TagFilterState } from '../api/types';
import { errorKey } from '../forms/fieldErrors';
import {
  catalogTitle,
  declaredCatalog,
  entryName,
  loadDeclaredCatalogs,
  localText,
  type DeclaredCatalogs,
} from './catalogs';

/** What a tag applies to that the documents' forms and lists ask about. */
export const DOCUMENTS = 'documents';

/** What a tag applies to that the person directory asks about. */
export const PERSONS = 'persons';

/** A tag catalog with its entries: what the chips of a row show and what a tag filter offers. */
export interface TagCatalog {
  catalog: DeclaredCatalog;
  /** The entries in their declared order, retired ones included (a field does not offer a retired entry it does not hold). */
  entries: CatalogEntry[];
}

/**
 * @param entry an entry of a tag catalog
 * @param locale the user's language
 * @returns its display descriptor as the combobox draws it: icon, colour and the description in the user's language
 */
export function tagDescriptor(entry: CatalogEntry, locale: string): TagDescriptor {
  return {
    icon: entry.icon ?? null,
    color: entry.color ?? null,
    description: localText(entry.description, locale),
  };
}

/**
 * @param tag a tag reference, `company:gip`
 * @returns the id of its catalog, `company`, or `null` for a text that is no reference
 */
export function tagCatalogOf(tag: string): string | null {
  const split = tag.indexOf(':');
  return split > 0 ? tag.slice(0, split) : null;
}

/**
 * @param tag a tag reference, `company:gip`
 * @returns the id of its entry, `gip`; the text itself when it is no reference
 */
export function tagIdOf(tag: string): string {
  return tag.slice(tag.indexOf(':') + 1);
}

/**
 * @param tag a tag reference
 * @param catalogs the tag catalogs with their entries
 * @returns the entry the reference names, or `null` when its catalog or its entry is not listed there
 */
export function tagEntry(tag: string, catalogs: readonly TagCatalog[]): CatalogEntry | null {
  const id = tagIdOf(tag);
  return (
    catalogs
      .find((candidate) => candidate.catalog.id === tagCatalogOf(tag))
      ?.entries.find((candidate) => candidate.id === id) ?? null
  );
}

/**
 * @param tags tag references
 * @returns the tags without a repeat, each where it first stands. Nothing forbids a list that names a tag twice (a
 * schema without `uniqueItems`, an answer of the server), and a chip is keyed by its tag: every piece that draws tags
 * as chips takes them through this
 */
export function uniqueTags(tags: readonly string[]): string[] {
  return [...new Set(tags)];
}

/**
 * @param tags tag references of a row, in whatever order the server listed them
 * @param catalogs the tag catalogs in declared order, with their entries
 * @returns the tags in the order their chips stand: by the declared order of their catalog, then by the order of the
 * entry in it; a tag of a catalog or an entry not listed there follows the others, in the order it came. A tag listed
 * twice stands once
 */
export function orderTags(tags: readonly string[], catalogs: readonly TagCatalog[]): string[] {
  const held = uniqueTags(tags);
  const rank = (tag: string): number => {
    const catalog = tagCatalogOf(tag);
    const at = catalogs.findIndex((candidate) => candidate.catalog.id === catalog);
    if (at < 0) return Number.MAX_SAFE_INTEGER;
    const id = tagIdOf(tag);
    const entry = catalogs[at].entries.findIndex((candidate) => candidate.id === id);
    if (entry < 0) return Number.MAX_SAFE_INTEGER;
    return at * 100_000 + entry;
  };
  return held
    .map((tag, position) => ({ tag, position, rank: rank(tag) }))
    .sort((left, right) => left.rank - right.rank || left.position - right.position)
    .map((item) => item.tag);
}

/**
 * Reads the tag catalogs that apply to a target and their entries: the declared list once per session, then the entries
 * of each such catalog.
 *
 * @param target what is tagged, the documents by default
 * @param client the client, {@link apiClient} by default
 * @returns the tag catalogs in declared order with their entries; empty when no declared catalog tags the target
 * @throws the error of the declared list or of a catalog's entries when either cannot be read
 */
export async function loadTagCatalogs(
  target: string = DOCUMENTS,
  client: ApiClient = apiClient,
): Promise<TagCatalog[]> {
  const declared = await loadDeclaredCatalogs(client);
  if (declared.state === 'failed') throw declared.error;
  if (declared.state !== 'read') return [];
  const catalogs = tagCatalogsFor(declared, target);
  const lists = await Promise.all(catalogs.map((catalog) => client.getCatalog(catalog.id)));
  return catalogs.map((catalog, index) => ({ catalog, entries: lists[index].entries }));
}

/** The three fields of a tag filter: the field names, as the filter state holds them. */
export const TAG_FILTER_FIELDS = ['all', 'any', 'none'] as const;

/** A field of a tag filter. */
export type TagFilterField = (typeof TAG_FILTER_FIELDS)[number];

// The one shape of a tag filter is the client's (`api/types.ts`); it is named here as well, where its helpers live.
export type { TagFilterState };

/** The query parameter of each field of a tag filter. */
const TAG_FILTER_PARAMETERS = { all: 'tagAll', any: 'tagAny', none: 'tagNone' } as const;

/** @returns a tag filter that keeps every row */
export function emptyTagFilter(): TagFilterState {
  return { all: [], any: [], none: [] };
}

/**
 * @param filter a tag filter
 * @returns whether it names a tag in any field
 */
export function tagFilterSet(filter: TagFilterState): boolean {
  return TAG_FILTER_FIELDS.some((field) => filter[field].length > 0);
}

/**
 * @param tags the tags of a row; none when the row leaves them out
 * @param filter a tag filter
 * @returns whether the tags pass the filter as the server applies it: every tag of `all`, at least one of `any` when it
 * names one, none of `none`
 */
export function tagsMatch(tags: readonly string[] | undefined, filter: TagFilterState): boolean {
  const held = new Set(tags ?? []);
  return (
    filter.all.every((tag) => held.has(tag)) &&
    (filter.any.length === 0 || filter.any.some((tag) => held.has(tag))) &&
    !filter.none.some((tag) => held.has(tag))
  );
}

/**
 * Places the refusals of a tag filter at its fields: a pointer `/tagAll/<n>` names the n-th tag of the field "all of"
 * as it was sent (rest-api.adoc, The Tag Filter).
 *
 * @param errors the field errors of a `422 VALIDATION` of a request that carried the filter
 * @returns the catalogue key of the first error of each field, by field
 */
export function tagFilterErrors(
  errors: readonly FieldError[],
): Partial<Record<TagFilterField, string>> {
  const result: Partial<Record<TagFilterField, string>> = {};
  for (const field of TAG_FILTER_FIELDS) {
    const base = `/${TAG_FILTER_PARAMETERS[field]}/`;
    const error = errors.find(
      (candidate) =>
        candidate.pointer.startsWith(base) && /^\d+$/.test(candidate.pointer.slice(base.length)),
    );
    if (error) result[field] = errorKey(error.code);
  }
  return result;
}

/** One tag as a field or a filter offers it: the reference it stores and the name it is shown by. */
export interface TagOption {
  /** The reference, `<catalog>:<id>`. */
  value: string;
  /** The name of the entry in the user's language. */
  label: string;
  /** The name of the catalog, for the group of a list of several catalogs. */
  group?: string;
  /** Whether the entry is retired: a filter offers it, a field never does. */
  retired: boolean;
  /** The display descriptor of the entry: icon, colour and the description in the user's language. */
  descriptor: TagDescriptor;
}

/** The display descriptor of a tag's entry as the combobox draws it. */
export interface TagDescriptor {
  icon: string | null;
  color: string | null;
  description: string | null;
}

/** One held tag as it is shown: its name, and whether it is retired or names no entry of its catalog. */
export interface HeldTag {
  value: string;
  label: string;
  state: 'current' | 'retired' | 'unknown';
  /** The entry's descriptor; none for a tag that names no entry, or while the entries are not read. */
  descriptor?: TagDescriptor;
}

/**
 * @param catalog the id of a catalog
 * @param catalogs the declared catalogs
 * @returns the tag block of that catalog; `null` for a catalog that tags nothing, is not declared, or while the list is
 * not read
 */
export function tagBlockOf(catalog: string, catalogs: DeclaredCatalogs): CatalogTag | null {
  return declaredCatalog(catalog, catalogs)?.tag ?? null;
}

/**
 * @param catalogs the declared catalogs
 * @param target what is tagged, the documents by default
 * @returns the declared catalogs whose tags apply to it, in the declared order; none while the list is not read
 */
export function tagCatalogsFor(
  catalogs: DeclaredCatalogs,
  target: string = DOCUMENTS,
): DeclaredCatalog[] {
  if (catalogs.state !== 'read') return [];
  return catalogs.catalogs.filter((catalog) => catalog.tag?.appliesTo.includes(target) === true);
}

/**
 * @param catalog the id of a catalog
 * @param catalogs the declared catalogs
 * @param target what is tagged, the documents by default
 * @returns `true` when the catalog's tags apply to it, `false` when they do not (or it tags nothing), `null` while the
 * declared list is not read and so nothing is known
 */
export function appliesTo(
  catalog: string,
  catalogs: DeclaredCatalogs,
  target: string = DOCUMENTS,
): boolean | null {
  if (catalogs.state !== 'read') return null;
  return tagBlockOf(catalog, catalogs)?.appliesTo.includes(target) === true;
}

/**
 * @param catalog the id of the tag catalog
 * @param entries its entries in the declared order
 * @param locale the user's language
 * @param group the heading of the options' group, none by default
 * @returns every entry as an option, retired ones included and marked, in the declared order
 */
export function tagOptions(
  catalog: string,
  entries: CatalogEntry[],
  locale: string,
  group?: string,
): TagOption[] {
  return entries.map((entry) => ({
    value: `${catalog}:${entry.id}`,
    label: entryName(entry.name, locale, entry.id),
    group,
    retired: entry.retired === true,
    descriptor: tagDescriptor(entry, locale),
  }));
}

/**
 * @param catalog the id of the tag catalog
 * @param entries its entries in the declared order
 * @param locale the user's language
 * @returns what a tag field offers: the entries that are not retired, in the declared order
 */
export function offeredTags(catalog: string, entries: CatalogEntry[], locale: string): TagOption[] {
  return tagOptions(catalog, entries, locale).filter((option) => !option.retired);
}

/**
 * What a tag filter offers: the entries of every tag catalog it is given, retired ones included and marked, because a
 * row may still hold one and the filter must find it; each under the name of its catalog.
 *
 * @param catalogs the tag catalogs of the list, in declared order, with their entries
 * @param locale the user's language
 * @returns the options in the declared order of the catalogs and of their entries
 */
export function tagFilterOptions(catalogs: readonly TagCatalog[], locale: string): TagOption[] {
  return catalogs.flatMap((tagCatalog) =>
    tagOptions(
      tagCatalog.catalog.id,
      tagCatalog.entries,
      locale,
      catalogTitle(tagCatalog.catalog, locale),
    ),
  );
}

/**
 * @param value a held tag, `<catalog>:<id>`
 * @param catalog the tag catalog of the field
 * @param entries its entries, or `null` while they are not read
 * @param locale the user's language
 * @returns the tag as it is shown: the entry's name and whether it is retired; a reference into another catalog or to
 * no entry is shown as it is and marked unknown; while the entries are not read, by its id
 */
export function heldTag(
  value: string,
  catalog: string,
  entries: CatalogEntry[] | null,
  locale: string,
): HeldTag {
  const prefix = `${catalog}:`;
  const id = value.startsWith(prefix) ? value.slice(prefix.length) : null;
  if (id === null || id === '') return { value, label: value, state: 'unknown' };
  if (entries === null) return { value, label: id, state: 'current' };
  const entry = entries.find((candidate) => candidate.id === id);
  if (!entry) return { value, label: value, state: 'unknown' };
  return {
    value,
    label: entryName(entry.name, locale, id),
    state: entry.retired === true ? 'retired' : 'current',
    descriptor: tagDescriptor(entry, locale),
  };
}

/**
 * @param value the value of a tag field: one tag, a list of them, or nothing
 * @returns the held tags, in their order; a value of another shape holds none
 */
export function heldValues(value: unknown): string[] {
  if (typeof value === 'string') return value === '' ? [] : [value];
  if (Array.isArray(value))
    return value.filter((item): item is string => typeof item === 'string' && item !== '');
  return [];
}

/**
 * @param tag a held tag of whatever tag catalog
 * @param catalogs the tag catalogs with their entries
 * @param locale the user's language
 * @returns the tag as it is shown, by the entry of its own catalog; a tag of a catalog not among them is unknown
 */
export function heldTagOf(tag: string, catalogs: readonly TagCatalog[], locale: string): HeldTag {
  const catalog = tagCatalogOf(tag);
  const found = catalogs.find((candidate) => candidate.catalog.id === catalog);
  return catalog !== null && found
    ? heldTag(tag, catalog, found.entries, locale)
    : { value: tag, label: tag, state: 'unknown' };
}

/** A held tag as the chip of a combobox: its name, its mark and the descriptor of its entry. */
export interface HeldChip {
  value: string;
  label: string;
  mark?: 'retired' | 'not-found';
  descriptor?: TagDescriptor;
}

/**
 * @param tag a held tag as it is shown
 * @param unresolved how a tag that names no entry stands: as its reference with the mark *not found* (a field of a
 * document, the default), or by its id without a mark (the person directory and a filter, which the server answers for)
 * @returns the chip of the tag: a retired tag keeps its name and is marked retired
 */
export function heldChip(tag: HeldTag, unresolved: 'reference' | 'id' = 'reference'): HeldChip {
  if (tag.state === 'unknown') {
    return unresolved === 'id'
      ? { value: tag.value, label: tagIdOf(tag.value) }
      : { value: tag.value, label: tag.label, mark: 'not-found' };
  }
  return {
    value: tag.value,
    label: tag.label,
    mark: tag.state === 'retired' ? 'retired' : undefined,
    descriptor: tag.descriptor,
  };
}
