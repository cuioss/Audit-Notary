/**
 * What the web app knows of the tag catalogs (AUN-WEB-12, PROVISIONAL; rest-api.adoc, the tag block of
 * `GET /api/v1/catalogs`): which declared catalogs tag what, how many tags of one a document holds, the entries a tag
 * field offers, and how a held tag `<catalog>:<id>` is shown. The tag field of the form kit and the tag filter of a list
 * read it; it holds no list of catalogs of its own, only what the server declares.
 */
import type { CatalogEntry, CatalogTag, DeclaredCatalog } from '../api/types';
import {
  catalogTitle,
  declaredCatalog,
  entryName,
  localText,
  type DeclaredCatalogs,
} from './catalogs';

/** What a tag applies to that the documents' forms and lists ask about. */
export const DOCUMENTS = 'documents';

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
 * @param entry an entry of a tag catalog
 * @param locale the user's language
 * @returns its display descriptor: icon, colour and the description in the user's language
 */
export function describeTag(entry: CatalogEntry, locale: string): TagDescriptor {
  return {
    icon: entry.icon ?? null,
    color: entry.color ?? null,
    description: localText(entry.description, locale),
  };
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
    descriptor: describeTag(entry, locale),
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
 * What a tag filter offers: the entries of every catalog that tags the documents, retired ones included, because a
 * document may still hold one and the filter must find it; grouped by catalog where there are several.
 *
 * @param catalogs the declared catalogs
 * @param entries the entries read per catalog id; a catalog not read offers nothing
 * @param locale the user's language
 * @returns the options in the declared order of the catalogs and of their entries
 */
export function filterTagOptions(
  catalogs: DeclaredCatalogs,
  entries: ReadonlyMap<string, CatalogEntry[]>,
  locale: string,
): TagOption[] {
  const applicable = tagCatalogsFor(catalogs);
  return applicable.flatMap((catalog) =>
    tagOptions(
      catalog.id,
      entries.get(catalog.id) ?? [],
      locale,
      applicable.length > 1 ? catalogTitle(catalog, locale) : undefined,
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
    descriptor: describeTag(entry, locale),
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
