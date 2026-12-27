/**
 * What the Catalogs lens knows of the catalogs (rest-api.adoc, Directory and Catalog Requests): which the server
 * declares, who may change them, the words of a catalog and of an entry in the user's language, the colour and the icon
 * of a display descriptor, the schema of an entry that is changed, and the signed history worded for the margin.
 *
 * The web app holds no list of catalogs: the declared list is read from the server once per session
 * ({@link loadDeclaredCatalogs}), and a list that is not read, or could not be read, names no catalog.
 */
import { get, writable, type Readable } from 'svelte/store';
import { apiClient, type ApiClient } from '../api/client';
import type {
  CatalogHistoryLine,
  DeclaredCatalog,
  EffectiveNeeds,
  JsonSchema,
  LocalText,
  Session,
} from '../api/types';
import type { HistoryEntry } from '../components/HistoryList.svelte';
import { isObject } from '../forms/schema';
import { formatAgo, formatDateTime } from '../format';
import { humanizeKey, LOCALES } from '../i18n';
import { uiIconUrl, type IconName } from '../icons/uiIcons';
import { parseCatalogReference, referenceId } from './reference';

/** The repository whose rights govern the catalogs (rest-api.adoc, Decided provisionally for the directory and the catalogs, point 10). */
export const CATALOG_REPOSITORY = 'directory';

/** The category the form kit is given for the form of an entry; the kind is the catalog's id. */
export const CATALOG_CATEGORY = 'catalog';

/** What the web app holds of the declared catalogs: not read yet, read in the server's order, or a read that failed. */
export type DeclaredCatalogs =
  | { state: 'unread' }
  | { state: 'read'; catalogs: DeclaredCatalog[] }
  | { state: 'failed'; error: unknown };

const declared = writable<DeclaredCatalogs>({ state: 'unread' });

/** The declared catalogs of this session; written only by {@link loadDeclaredCatalogs}. */
export const declaredCatalogs: Readable<DeclaredCatalogs> = { subscribe: declared.subscribe };

/** The read under way, shared by every caller that asks meanwhile. */
let pending: Promise<DeclaredCatalogs> | null = null;
/** Counts the forgettings: the answer of a read started before one is dropped. */
let generation = 0;

/**
 * @param record one record of the declared list, as the server answered it
 * @returns whether it holds what the web app reads of every declared catalog: an object with a non-empty string `id`
 * and an object `descriptor` (whose members may each be absent)
 */
function isDeclaredCatalog(record: unknown): record is DeclaredCatalog {
  return (
    isObject(record) &&
    typeof record.id === 'string' &&
    record.id !== '' &&
    isObject(record.descriptor)
  );
}

/**
 * @param answer what `GET /api/v1/catalogs` answered: the client hands an empty or unparseable body on as `null`
 * @returns the list read, or the failed state for an answer that is no object holding a `catalogs` array, or whose array
 * holds a record that is no object, has no non-empty string `id` or has no object `descriptor` (the error names the
 * first such record by its index); an empty array is a list read
 */
function declaredFrom(answer: unknown): DeclaredCatalogs {
  if (!isObject(answer) || !Array.isArray(answer.catalogs)) {
    return {
      state: 'failed',
      error: new Error('GET /api/v1/catalogs answered no list of catalogs'),
    };
  }
  const records: unknown[] = answer.catalogs;
  const malformed = records.findIndex((record) => !isDeclaredCatalog(record));
  if (malformed >= 0) {
    return {
      state: 'failed',
      error: new Error(`GET /api/v1/catalogs answered a malformed catalog at index ${malformed}`),
    };
  }
  return { state: 'read', catalogs: records as DeclaredCatalog[] };
}

/**
 * Reads the declared catalogs once per session (`GET /api/v1/catalogs`). A list that was read is kept and not asked
 * again; a read that failed, answered no list, or answered a list holding a malformed record, is kept as failed until
 * the next call, which asks again (*Try again*).
 *
 * @param client the client, {@link apiClient} by default
 * @returns what the store holds after the read; the promise never rejects
 */
export function loadDeclaredCatalogs(client: ApiClient = apiClient): Promise<DeclaredCatalogs> {
  const current = get(declared);
  if (current.state === 'read') return Promise.resolve(current);
  if (pending) return pending;
  const started = generation;
  const read = client
    .listCatalogs()
    .then(declaredFrom, (error: unknown): DeclaredCatalogs => ({ state: 'failed', error }));
  pending = read.then((result) => {
    if (started !== generation) return get(declared);
    pending = null;
    declared.set(result);
    return result;
  });
  return pending;
}

/** Forgets the declared catalogs: the next {@link loadDeclaredCatalogs} reads them again. For a new session and tests. */
export function forgetDeclaredCatalogs(): void {
  generation += 1;
  pending = null;
  declared.set({ state: 'unread' });
}

/**
 * @param id a catalog id
 * @param catalogs the declared catalogs, what the store holds now by default
 * @returns the declared catalog of that id, or `null` while the list is not read or names no such catalog
 */
export function declaredCatalog(
  id: string,
  catalogs: DeclaredCatalogs = get(declared),
): DeclaredCatalog | null {
  return catalogs.state === 'read'
    ? (catalogs.catalogs.find((catalog) => catalog.id === id) ?? null)
    : null;
}

/**
 * @param id an address segment
 * @param catalogs the declared catalogs, what the store holds now by default (a view passes `$declaredCatalogs`, so
 * that it follows the store)
 * @returns whether the declared list names it; never while the list is not read or could not be read
 */
export function isCatalog(id: string, catalogs: DeclaredCatalogs = get(declared)): boolean {
  return declaredCatalog(id, catalogs) !== null;
}

/**
 * @param session the session
 * @returns whether the user holds the right `administer-catalogs`; without it every catalog is read-only
 */
export function canAdminister(session: Session | null): boolean {
  return (
    session?.rights.some(
      (right) =>
        right.repository === CATALOG_REPOSITORY && right.actions.includes('administer-catalogs'),
    ) ?? false
  );
}

/**
 * @param text a text per language, or nothing
 * @param locale the user's language
 * @returns the text in the user's language, else in the first other language that holds one, else `null`
 */
export function localText(text: LocalText | null | undefined, locale: string): string | null {
  if (!text) return null;
  const order = [locale, ...LOCALES.filter((other) => other !== locale)];
  for (const language of order) {
    const value = (text as Record<string, unknown>)[language];
    if (typeof value === 'string' && value.trim() !== '') return value;
  }
  return null;
}

/**
 * @param name the name of an entry: a plain text or a text per language
 * @param locale the user's language
 * @param id the entry's id, the name of an entry that has none
 * @returns the name in the user's language, else in the other language, else the plain text, else the id
 */
export function entryName(
  name: string | LocalText | null | undefined,
  locale: string,
  id = '',
): string {
  if (typeof name === 'string') return name.trim() === '' ? id : name;
  return localText(name, locale) ?? id;
}

/**
 * @param catalog a declared catalog, or the id of one the list does not hold
 * @param locale the user's language
 * @returns the catalog's name in the user's language, else in the other language, else the id in words
 */
export function catalogTitle(catalog: DeclaredCatalog | string, locale: string): string {
  if (typeof catalog === 'string') return humanizeKey(catalog);
  return localText(catalog.descriptor.name, locale) ?? humanizeKey(catalog.id);
}

/**
 * @param catalog a declared catalog
 * @param locale the user's language
 * @returns what the catalog holds, in the user's language, else in the other language, else `null`
 */
export function catalogDescription(catalog: DeclaredCatalog, locale: string): string | null {
  return localText(catalog.descriptor.description, locale);
}

/**
 * The closed set of colours and the token each is drawn with (doc/concepts/choices-and-catalogs.adoc, The Colours): the
 * name, and the hex digits of the `#rrggbb` code the library stores for it. The code only names the colour, it is never
 * drawn (what is drawn is the token, in either theme), so it is kept as its digits and not as a colour literal.
 */
const COLOURS: { name: string; hex: string; token: string }[] = [
  { name: 'grey', hex: '6f7889', token: '--color-neutral' },
  { name: 'blue', hex: '257de0', token: '--color-series-1' },
  { name: 'orange', hex: 'f47230', token: '--color-series-2' },
  { name: 'green', hex: '00b894', token: '--color-series-3' },
  { name: 'yellow', hex: 'f2a600', token: '--color-series-4' },
  { name: 'pink', hex: 'ee7fac', token: '--color-series-5' },
];

/**
 * @param color the colour of a descriptor: a name of the closed set or the `#rrggbb` code of one
 * @returns the colour token it is drawn with, or `null` for a colour outside the set (drawn grey, and the Catalogs lens
 * marks it); no nearest colour is computed
 */
export function colourToken(color: string | null | undefined): string | null {
  if (!color) return null;
  const wanted = color.trim().toLowerCase();
  return (
    COLOURS.find((colour) => colour.name === wanted || `#${colour.hex}` === wanted)?.token ?? null
  );
}

/**
 * @param icon the icon of a descriptor, a name of the set written with `-` for its `.` (`state-lock`)
 * @returns the name of the set it stands for (`state.lock`), or `null` for a name the set does not have (no icon is drawn,
 * and the Catalogs lens marks it)
 */
export function iconName(icon: string | null | undefined): IconName | null {
  if (!icon) return null;
  const split = icon.indexOf('-');
  if (split <= 0) return null;
  const name = `${icon.slice(0, split)}.${icon.slice(split + 1)}`;
  return uiIconUrl(name) === null ? null : (name as IconName);
}

/**
 * @param catalog the catalog
 * @param id the entry id
 * @returns the canonical address of the entry
 */
export function entryAddress(catalog: string, id: string): string {
  return `/catalogs/${encodeURIComponent(catalog)}/${encodeURIComponent(id)}`;
}

/**
 * @param ref a reference, `catalogs/<catalog>/<id>`
 * @param catalogs the declared catalogs, what the store holds now by default
 * @returns the canonical address of the entry it names, or `null` for a text that is no reference to a declared catalog,
 * and while the declared list is not read or could not be read
 */
export function refAddress(ref: string, catalogs: DeclaredCatalogs = get(declared)): string | null {
  const parts = parseCatalogReference(ref);
  return parts !== null && isCatalog(parts.catalog, catalogs)
    ? entryAddress(parts.catalog, parts.id)
    : null;
}

/**
 * The name a reference goes by in a sentence: the name of the entry in the user's language when the service's own reads
 * know it, else the id.
 *
 * @param ref a reference, `catalogs/<catalog>/<id>`
 * @param own the reference of the service being read, and its name
 * @param effective what the service's dependencies come to
 * @param locale the user's language
 * @returns the name
 */
export function nameOfRef(
  ref: string,
  own: { ref: string; name: string | LocalText },
  effective: EffectiveNeeds | null,
  locale: string,
): string {
  const id = referenceId(ref);
  if (ref === own.ref) return entryName(own.name, locale, id);
  const dependency = effective?.dependencies.find((entry) => entry.ref === ref);
  return dependency ? entryName(dependency.name, locale, id) : id;
}

/**
 * The schema of an entry as the form shows it: for an entry that exists the `id` is read, never edited, and is not
 * mandatory (the address decides it); a new entry asks for it.
 *
 * @param schema the schema of the catalog
 * @param existing whether the entry exists
 * @returns the schema to hand to the form
 */
export function formSchema(schema: JsonSchema, existing: boolean): JsonSchema {
  if (!existing || !isObject(schema.properties)) return schema;
  const properties = schema.properties as Record<string, unknown>;
  const required = Array.isArray(schema.required)
    ? schema.required.filter((name) => name !== 'id')
    : [];
  return {
    ...schema,
    required,
    properties: {
      ...properties,
      id: { ...(isObject(properties.id) ? properties.id : {}), readOnly: true },
    },
  };
}

/** The words of the history, as the catalogue holds them. */
type Translate = (key: string, params?: Record<string, string | number>) => string;

/**
 * @param lines the history of an entry, newest first
 * @param t the translation function
 * @param locale the language
 * @param now the present
 * @returns the worded lines
 */
export function catalogHistory(
  lines: CatalogHistoryLine[],
  t: Translate,
  locale: string,
  now: Date = new Date(),
): HistoryEntry[] {
  return lines.map((line, index) => {
    const recent = now.getTime() - new Date(line.at).getTime() < 86_400_000;
    return {
      key: `${line.at}-${index}`,
      who: line.by.name,
      what: t(`catalogs.history.${line.kind}`),
      when: recent ? formatAgo(line.at, locale, now) : formatDateTime(line.at, locale),
      datetime: line.at,
    };
  });
}
