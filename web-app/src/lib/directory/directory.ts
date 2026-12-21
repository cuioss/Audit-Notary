/**
 * What the pages of the directory know (rest-api.adoc, Directory and Catalog Requests): who may administer it, the
 * limits of the import and of the prefill, the words of a person and of a membership, the reasons the import leaves an
 * entity out, whether the own entry is due for its confirmation, and the tags of a person: their catalogs, the order of
 * their chips and the tag filter of the persons table.
 */
import {
  ApiClient,
  apiClient,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_DOCUMENTS,
  MAX_MEMBERSHIPS,
  MAX_PERSONS_PER_REQUEST,
} from '../api/client';
import type { FieldError } from '../api/errors';
import type {
  CatalogEntry,
  DeclaredCatalog,
  ImportDocument,
  Membership,
  PersonState,
  PersonSummary,
  Session,
} from '../api/types';
import { humanizeKey, hasMessage } from '../i18n';
import { errorKey } from '../forms/fieldErrors';
import { labelOf } from '../forms/texts';
import { CATALOG_CATEGORY, entryName, loadDeclaredCatalogs, localText } from '../catalogs/catalogs';

export { MAX_IMPORT_BYTES, MAX_IMPORT_DOCUMENTS, MAX_MEMBERSHIPS, MAX_PERSONS_PER_REQUEST };

/** The address of the person directory. */
export const PERSONS_ADDRESS = '/directory/persons';

/** The address of the Backstage import. */
export const IMPORT_ADDRESS = '/directory/import';

/** The address of the own directory entry. */
export const PROFILE_ADDRESS = '/settings/profile';

/**
 * @param session the session, `null` while it is not read
 * @returns whether the own entry is due for its confirmation: the shell then shows a notice with a link to the page of
 * the entry (never a gate)
 */
export function confirmationDue(session: Session | null): boolean {
  return session?.directoryConfirmationDue === true && !session.firstLoginRequired;
}

/**
 * @param text a text
 * @returns its size in bytes as UTF-8, the unit of the import's limit
 */
export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** What the chosen descriptors come to against the limits of the import. */
export interface ImportBudget {
  /** The number of documents. */
  count: number;
  /** Their size together, in bytes of UTF-8. */
  bytes: number;
  /** More documents than one import takes. */
  tooMany: boolean;
  /** More bytes than one import takes. */
  tooLarge: boolean;
}

/**
 * @param documents the chosen descriptors
 * @returns their number and size, and whether either is above its limit
 */
export function importBudget(documents: ImportDocument[]): ImportBudget {
  const bytes = documents.reduce((sum, document) => sum + byteLength(document.content), 0);
  return {
    count: documents.length,
    bytes,
    tooMany: documents.length > MAX_IMPORT_DOCUMENTS,
    tooLarge: bytes > MAX_IMPORT_BYTES,
  };
}

/**
 * @param bytes a size
 * @param locale the language the value is written in: its decimal mark and its group separator
 * @returns it in the unit a person reads: bytes below one KiB, then KiB with at most one decimal, then MiB; the unit is
 * the last part of a catalogue key (`import.unit.<unit>`)
 */
export function sizeParts(
  bytes: number,
  locale: string,
): { value: string; unit: 'B' | 'KiB' | 'MiB' } {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  if (bytes < 1024) return { value: format.format(bytes), unit: 'B' };
  if (bytes < 1024 * 1024) return { value: format.format(bytes / 1024), unit: 'KiB' };
  return { value: format.format(bytes / (1024 * 1024)), unit: 'MiB' };
}

/**
 * @param reason a reason code of the import, `LIFECYCLE_UNMAPPED`
 * @returns the catalogue key of its text, `import.reason.lifecycle-unmapped`; a reason this web app does not know has the
 * key `import.reason.unknown`
 */
export function importReasonKey(reason: string): string {
  const key = `import.reason.${reason.toLowerCase().replaceAll('_', '-')}`;
  return hasMessage(key) ? key : 'import.reason.unknown';
}

/**
 * @param messages the catalogue
 * @param catalog the catalog the changed entry belongs to
 * @param path a dotted path of the entry's value, `owner.team`
 * @returns the label the form of the catalog shows for the field, or the path in words
 */
export function changedFieldLabel(
  messages: Record<string, string>,
  catalog: string,
  path: string,
): string {
  const segments = path.split('.');
  return labelOf(
    messages,
    CATALOG_CATEGORY,
    catalog,
    segments,
    humanizeKey(segments[segments.length - 1] ?? path),
  );
}

/** The names of the entries of a catalog, by id. */
export type Names = ReadonlyMap<string, string>;

/**
 * @param entries the entries of a catalog
 * @param locale the user's language
 * @returns their names by id, each in the user's language where the entry names itself per language
 */
export function namesOf(entries: CatalogEntry[], locale: string): Names {
  return new Map(entries.map((entry) => [entry.id, entryName(entry.name, locale, entry.id)]));
}

/**
 * @param reference a catalog reference, `team:payments`
 * @param names the names of the entries of its catalog
 * @returns the name of the entry, or its id when the catalog does not know it
 */
export function referenceName(reference: string, names: Names): string {
  const id = reference.slice(reference.indexOf(':') + 1);
  return names.get(id) ?? id;
}

/**
 * @param membership a membership
 * @param teams the names of the teams
 * @param roles the names of the roles
 * @param words puts the names of the team and of the role in a sentence (`directory.membership.text`)
 * @returns the membership in words, `Payments, Developer`
 */
export function membershipText(
  membership: Membership,
  teams: Names,
  roles: Names,
  words: (team: string, role: string) => string,
): string {
  return words(referenceName(membership.team, teams), referenceName(membership.role, roles));
}

/**
 * @param person a person of the directory
 * @returns whether the name of the person is known (a former member has none)
 */
export function hasName(person: PersonSummary): person is PersonSummary & { name: string } {
  return person.name !== null;
}

/**
 * @param state the state of a person entry
 * @returns the catalogue key of its word
 */
export function personStateKey(state: PersonState): string {
  return `directory.persons.state.${state}`;
}

/**
 * @param name a name
 * @returns it as the table compares names: trimmed, lower case, inner blanks as one
 */
export function nameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * @param text a text
 * @returns it as a person is matched: the name key with its diacritics removed (decomposed, NFD, without the combining
 * marks), so `Zoë Müller` reads `zoe muller`
 */
function foldedKey(text: string): string {
  return nameKey(text.normalize('NFD').replace(/\p{M}+/gu, ''));
}

/**
 * @param name a name
 * @returns its initials by the server's rule (rest-api.adoc, the row of `GET /api/v1/directory/persons`): the first
 * letter of the first and of the last word, upper case; one letter for a one-word name; empty for a blank name
 */
function initialsOfName(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words[0] === '') return '';
  const first = [...words[0]][0];
  if (words.length === 1) return first.toUpperCase();
  return (first + [...words[words.length - 1]][0]).toUpperCase();
}

/**
 * @param person a person of the directory
 * @returns the initials the row carries; for a row of an older server without them, the initials derived from the name
 * by the server's rule; empty for a former member
 */
export function personInitials(person: PersonSummary): string {
  if (typeof person.initials === 'string' && person.initials !== '') return person.initials;
  return initialsOfName(person.name ?? '');
}

/**
 * @param person a person of the directory
 * @param typed what was typed
 * @returns whether the name contains it or the initials start with it, upper and lower case and diacritics alike, as the
 * server matches `q` (rest-api.adoc, the row of `GET /api/v1/directory/persons`); nothing typed matches every person
 */
export function personMatches(person: PersonSummary, typed: string): boolean {
  const needle = foldedKey(typed);
  if (needle === '') return true;
  return (
    foldedKey(person.name ?? '').includes(needle) ||
    foldedKey(personInitials(person)).startsWith(needle)
  );
}

/**
 * @param persons the persons of the directory
 * @param typed what was typed in the search
 * @returns the persons {@link personMatches} keeps: the name contains it or the initials start with it; the server's
 * filter is the same, a complete answer is narrowed here as well (rest-api.adoc, the row of
 * `GET /api/v1/directory/persons` with `q`)
 */
export function narrowPersons(persons: PersonSummary[], typed: string): PersonSummary[] {
  if (foldedKey(typed) === '') return persons;
  return persons.filter((person) => personMatches(person, typed));
}

/** The teams and the roles of the catalogs, which a membership is picked from. */
export interface TeamsAndRoles {
  teams: CatalogEntry[];
  roles: CatalogEntry[];
}

/**
 * @returns the entries of the catalogs `team` and `role`, retired ones included (the pickers do not offer a retired entry
 * that is not held)
 * @throws ApiError when a catalog cannot be read
 */
export async function loadTeamsAndRoles(): Promise<TeamsAndRoles> {
  const [teams, roles] = await Promise.all([
    apiClient.getCatalog('team'),
    apiClient.getCatalog('role'),
  ]);
  return { teams: teams.entries, roles: roles.entries };
}

/**
 * @param errors the field errors of a `422 VALIDATION`
 * @returns the catalogue key of the text of each, by pointer; a pointer named twice keeps its first error
 */
export function errorKeysByPointer(errors: FieldError[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const error of errors) {
    if (!Object.hasOwn(result, error.pointer)) result[error.pointer] = errorKey(error.code);
  }
  return result;
}

/**
 * @param memberships the memberships of an entry as typed
 * @returns whether there are one to {@link MAX_MEMBERSHIPS} and every one names a team and a role
 */
export function membershipsComplete(memberships: Membership[]): boolean {
  return (
    memberships.length >= 1 &&
    memberships.length <= MAX_MEMBERSHIPS &&
    memberships.every((membership) => membership.team !== '' && membership.role !== '')
  );
}

/** A tag catalog that applies to persons, with its entries: what a tag field of a person offers. */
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
export function tagDescriptor(
  entry: CatalogEntry,
  locale: string,
): { icon: string | null; color: string | null; description: string | null } {
  return {
    icon: entry.icon ?? null,
    color: entry.color ?? null,
    description: localText(entry.description, locale),
  };
}

/**
 * @param catalogs the declared catalogs in their declared order
 * @returns the tag catalogs whose `appliesTo` names `persons`, in the same order (rest-api.adoc, the row of
 * `GET /api/v1/catalogs`, PROVISIONAL)
 */
export function personTagCatalogs(catalogs: readonly DeclaredCatalog[]): DeclaredCatalog[] {
  return catalogs.filter((catalog) => catalog.tag?.appliesTo.includes('persons') === true);
}

/**
 * Reads the tag catalogs that apply to persons and their entries: the declared list once per session, then the entries of
 * each such catalog.
 *
 * @param client the client, {@link apiClient} by default
 * @returns the tag catalogs in declared order with their entries; empty when no declared catalog tags persons
 * @throws the error of the declared list or of a catalog's entries when either cannot be read
 */
export async function loadPersonTagCatalogs(client: ApiClient = apiClient): Promise<TagCatalog[]> {
  const declared = await loadDeclaredCatalogs(client);
  if (declared.state === 'failed') throw declared.error;
  if (declared.state !== 'read') return [];
  const catalogs = personTagCatalogs(declared.catalogs);
  const lists = await Promise.all(catalogs.map((catalog) => client.getCatalog(catalog.id)));
  return catalogs.map((catalog, index) => ({ catalog, entries: lists[index].entries }));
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
 * @param left tag references
 * @param right tag references
 * @returns whether both hold the same tags, in whatever order: a person's tags are a set
 */
export function sameTags(left: readonly string[], right: readonly string[]): boolean {
  const held = new Set(left);
  return held.size === new Set(right).size && right.every((tag) => held.has(tag));
}

/**
 * @param code the code of a refusal of a tag
 * @returns the catalogue key of its text: `MAX_ITEMS` says that the catalog takes fewer tags, every other code has the
 * text of the form kit (`REFERENCE_NOT_FOUND`, `TAG_NOT_APPLICABLE`, `TAG_RETIRED`)
 */
function tagErrorKey(code: string): string {
  return code === 'MAX_ITEMS' ? 'directory.tags.error.max-items' : errorKey(code);
}

/**
 * Places the refusals of tags at the field of their catalog: a pointer `<base>/<n>` names the n-th tag of the list as it
 * was sent, and that tag's catalog is the field (rest-api.adoc, the rows of `PUT /api/v1/directory/me`, `/tags/<n>`, and
 * of `POST /api/v1/directory/persons`, `/persons/<r>/tags/<n>`).
 *
 * @param errors the field errors of a `422 VALIDATION`
 * @param base the pointer of the tag list, `/tags` or `/persons/0/tags`
 * @param sent the tag list as it was sent
 * @returns the catalogue key of the first error of each catalog, by catalog id
 */
export function tagErrors(
  errors: readonly FieldError[],
  base: string,
  sent: readonly string[],
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const error of errors) {
    if (!error.pointer.startsWith(`${base}/`)) continue;
    const rest = error.pointer.slice(base.length + 1);
    if (!/^\d+$/.test(rest)) continue;
    const tag = sent[Number(rest)];
    const catalog = tag === undefined ? null : tagCatalogOf(tag);
    if (catalog !== null && !Object.hasOwn(result, catalog)) result[catalog] = tagErrorKey(error.code);
  }
  return result;
}

/**
 * @param tags tag references of a person, in whatever order the server listed them
 * @param catalogs the tag catalogs that apply to persons, in declared order, with their entries
 * @returns the tags in the order their chips stand: by the declared order of their catalog, then by the order of the
 * entry in it; a tag of a catalog or an entry not listed there follows the others, in the order it came
 */
export function orderTags(tags: readonly string[], catalogs: readonly TagCatalog[]): string[] {
  const rank = (tag: string): number => {
    const catalog = tagCatalogOf(tag);
    const at = catalogs.findIndex((candidate) => candidate.catalog.id === catalog);
    if (at < 0) return Number.MAX_SAFE_INTEGER;
    const id = tag.slice(tag.indexOf(':') + 1);
    const entry = catalogs[at].entries.findIndex((candidate) => candidate.id === id);
    if (entry < 0) return Number.MAX_SAFE_INTEGER;
    return at * 100_000 + entry;
  };
  return tags
    .map((tag, position) => ({ tag, position, rank: rank(tag) }))
    .sort((left, right) => left.rank - right.rank || left.position - right.position)
    .map((item) => item.tag);
}

/** The three fields of the tag filter of the persons table: the field names, as the filter state holds them. */
export const TAG_FILTER_FIELDS = ['all', 'any', 'none'] as const;

/** A field of the tag filter. */
export type TagFilterField = (typeof TAG_FILTER_FIELDS)[number];

/**
 * The tag filter of the persons table (rest-api.adoc, The Tag Filter, PROVISIONAL): the tags a person must all carry,
 * the tags of which a person must carry at least one, and the tags a person must carry none of; the three combined with
 * "and".
 */
export type TagFilter = Record<TagFilterField, string[]>;

/** The query parameter of each field of the tag filter. */
const TAG_FILTER_PARAMETERS = { all: 'tagAll', any: 'tagAny', none: 'tagNone' } as const;

/** @returns a tag filter that keeps every person */
export function emptyTagFilter(): TagFilter {
  return { all: [], any: [], none: [] };
}

/**
 * @param filter a tag filter
 * @returns whether it names a tag in any field
 */
export function tagFilterSet(filter: TagFilter): boolean {
  return TAG_FILTER_FIELDS.some((field) => filter[field].length > 0);
}

/**
 * @param filter a tag filter
 * @returns the filter as the parameters of `GET /api/v1/directory/persons`, `tagAll`, `tagAny`, `tagNone`
 */
export function tagFilterParameters(filter: TagFilter): {
  tagAll: string[];
  tagAny: string[];
  tagNone: string[];
} {
  return { tagAll: [...filter.all], tagAny: [...filter.any], tagNone: [...filter.none] };
}

/**
 * @param person a person of the directory
 * @param filter a tag filter
 * @returns whether the tags of the person's row pass the filter as the server applies it: every tag of `all`, at least
 * one of `any` when it names one, none of `none`
 */
export function personMatchesTags(person: PersonSummary, filter: TagFilter): boolean {
  const held = new Set(person.tags ?? []);
  return (
    filter.all.every((tag) => held.has(tag)) &&
    (filter.any.length === 0 || filter.any.some((tag) => held.has(tag))) &&
    !filter.none.some((tag) => held.has(tag))
  );
}

/**
 * Places the refusals of the tag filter at its fields: a pointer `/tagAll/<n>` names the n-th tag of the field "all of"
 * as it was sent (rest-api.adoc, The Tag Filter).
 *
 * @param errors the field errors of a `422 VALIDATION` of the persons request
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

/** What the persons table says of its search and its filter once the answer is known. */
export interface FilterOutcome {
  /** The catalogue key of the sentence. */
  key: string;
  /** The count of the persons the table lists. */
  count: number;
}

/**
 * @param searched whether a search text is set
 * @param filter the tag filter
 * @param count the number of persons the table lists for them
 * @returns the sentence the table says of the search and the filter: how many persons it lists, or that nobody matches;
 * `null` when neither a search nor a tag narrows the table
 */
export function filterOutcome(
  searched: boolean,
  filter: TagFilter,
  count: number,
): FilterOutcome | null {
  if (!searched && !tagFilterSet(filter)) return null;
  return {
    key: count === 0 ? 'directory.persons.filter.none' : 'directory.persons.filter.count',
    count,
  };
}

/**
 * @param left memberships
 * @param right memberships
 * @returns whether both hold the same teams and roles in the same order
 */
export function sameMemberships(left: Membership[], right: Membership[]): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => item.team === right[index].team && item.role === right[index].role)
  );
}
