/**
 * What the pages of the configuration know (UC-OPS-1, UC-OPS-2, UC-OPS-6; rest-api.adoc, Category and Configuration Requests,
 * Reading the Configuration, Saving the Configuration): who may open them, their address, what the state of the head asks the
 * page to say, the way an edit that was overtaken is carried over to the newer state, and the places of a violation in words.
 */
import type { ConfigurationRead, ConfigurationViolation, JsonObject, Session } from '../api/types';
import type { FieldError } from '../api/errors';
import { kindName } from '../documents/categories';
import type { Translate } from '../documents/saveLabel';
import { errorKey } from '../forms/fieldErrors';
import { jsonEqual, pointerTokens } from '../forms/schema';
import { labelOf } from '../forms/texts';
import { humanizeKey } from '../i18n';
import { formatAddress } from '../routes';

/** The category and the document type the form kit is given for the configuration (the labels' keys). */
export const CONFIGURATION_CATEGORY = 'configuration';
export const CONFIGURATION_KIND = 'audit-notary';

/** The reserved alias the right of the configuration is listed under (rest-api.adoc, The Rights and Where the Requests Live). */
const CONFIGURATION_ALIAS = 'configuration';

/**
 * @param session the session
 * @returns whether the user holds the right to administer the configuration
 */
export function canConfigure(session: Session | null): boolean {
  return (
    session?.rights.some(
      (right) =>
        right.repository === CONFIGURATION_ALIAS &&
        right.actions.includes('administer-configuration'),
    ) ?? false
  );
}

/**
 * @param at the commit of the history whose changes are shown; none for the page without one
 * @returns the address of the editor
 */
export function configurationAddress(at?: string | null): string {
  return formatAddress({
    route: 'settings.configuration',
    params: {},
    ...(at ? { query: { at } } : {}),
  });
}

/** What the state of the read asks the page to say before the form. */
export type HeadKind = 'current' | 'rejected' | 'newer' | 'empty' | 'empty-rejected';

/**
 * @param read the configuration as read
 * @returns what the page says: the head in force, a head that was rejected, one written by a newer version, an installation
 * without a configuration, or one whose only commit was rejected
 */
export function headKindOf(read: ConfigurationRead): HeadKind {
  switch (read.state) {
    case 'REJECTED_HEAD':
      return 'rejected';
    case 'NEWER_VERSION_HEAD':
      return 'newer';
    case 'EMPTY':
      return read.head && read.head.status !== 'APPLIED' ? 'empty-rejected' : 'empty';
    default:
      return 'current';
  }
}

/**
 * @param read the configuration as read
 * @returns the commit a save is made on top of: the head of the repository, `null` for a repository without a commit
 */
export function headOf(read: ConfigurationRead): string | null {
  return read.head?.commit ?? null;
}

/**
 * @param read the configuration as read
 * @returns whether the head is not in force: the next save, even of the unchanged form, replaces it with the applied value
 */
export function headNeedsRepair(read: ConfigurationRead): boolean {
  return read.head !== null && read.head.status !== 'APPLIED';
}

/**
 * The names of the top-level sections whose content differs between two values.
 *
 * @param a a value
 * @param b another value
 * @returns the names, in the order of the first value and then of the second
 */
export function changedSections(a: JsonObject, b: JsonObject): string[] {
  const names = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return names.filter((name) => !jsonEqual(a[name], b[name]));
}

/** What an edit that was overtaken becomes on the newer state. */
export interface Carried {
  /** The value to show: the sections the person left alone as the newer state has them, the others as they were typed. */
  value: JsonObject;
  /** The sections the person changed and the other change touched too: the person's content replaces the other one. */
  replaced: string[];
}

/**
 * Carries a person's edit over to the state that overtook it (AUN-CONF-5: refused, not merged; the editor "offers the
 * person's value on the new state"). A section the person did not change takes the newer state's content, so saving does not
 * undo the other change; a section they changed is kept as they typed it, and one that both changed is named, because their
 * content replaces the other's.
 *
 * @param typed what the person typed
 * @param before what the editor read when it was opened
 * @param after what the newer state holds
 * @returns the value on the newer state and the sections that both changed
 */
export function carryOver(typed: JsonObject, before: JsonObject, after: JsonObject): Carried {
  const mine = new Set(changedSections(typed, before));
  const theirs = new Set(changedSections(after, before));
  const value: JsonObject = {};
  for (const name of new Set([...Object.keys(typed), ...Object.keys(after)])) {
    const source = mine.has(name) ? typed : after;
    if (Object.hasOwn(source, name)) value[name] = source[name];
  }
  return { value, replaced: [...mine].filter((name) => theirs.has(name)) };
}

/**
 * The place a pointer names, in words: the labels of the sections and fields with the number of an entry of a list, "Repositories,
 * entry 4 › Alias".
 *
 * @param pointer a pointer into the value
 * @param messages the catalogue, for the labels
 * @param t the translation function
 * @returns the place; empty for the whole configuration
 */
export function placeWords(
  pointer: string,
  messages: Record<string, string>,
  t: Translate,
): string {
  const path: string[] = [];
  const parts: string[] = [];
  for (const token of pointerTokens(pointer)) {
    if (/^\d+$/.test(token)) {
      if (parts.length > 0) {
        parts[parts.length - 1] = t('configuration.place.entry', {
          name: parts[parts.length - 1],
          number: Number(token) + 1,
        });
      }
      continue;
    }
    path.push(token);
    parts.push(
      labelOf(messages, CONFIGURATION_CATEGORY, CONFIGURATION_KIND, path, humanizeKey(token)),
    );
  }
  return parts.join(' › ');
}

/**
 * Words for what the text of a violation needs, in place of the ids and pointers the server names it with: the other place of
 * a pair as its words, the document types a switch left out as their names.
 *
 * @param violation the violation
 * @param value the value that was sent, to find the category a pointer lies in
 * @param messages the catalogue (with the names of the document types)
 * @param t the translation function
 * @returns the violation as a field error, its `detail` in words
 */
export function worded(
  violation: ConfigurationViolation,
  value: JsonObject,
  messages: Record<string, string>,
  t: Translate,
): FieldError {
  const detail = violation.detail;
  if (!detail) return { pointer: violation.pointer, code: violation.code };
  const result: Record<string, string> = { ...detail };
  if (detail.with !== undefined) result.with = placeWords(detail.with, messages, t) || detail.with;
  if (detail.kind !== undefined) {
    const category = categoryAt(violation.pointer, value);
    result.kind = category ? kindName(messages, category, detail.kind) : humanizeKey(detail.kind);
    if (detail.requiredBy !== undefined) {
      result.requiredBy = category
        ? kindName(messages, category, detail.requiredBy)
        : humanizeKey(detail.requiredBy);
    }
  }
  return { pointer: violation.pointer, code: violation.code, detail: result };
}

/**
 * @param pointer a pointer into the value, `/categories/0/…`
 * @param value the value
 * @returns the id of the category the pointer lies in, `null` for a pointer that is in none
 */
function categoryAt(pointer: string, value: JsonObject): string | null {
  const [section, index] = pointerTokens(pointer);
  if (section !== 'categories' || index === undefined) return null;
  const rows = value.categories;
  const row = Array.isArray(rows) ? rows[Number(index)] : undefined;
  const id = row && typeof row === 'object' && !Array.isArray(row) ? row.id : undefined;
  return typeof id === 'string' ? id : null;
}

/** The sections of the value that are lists of rows, with what names a row. */
export const ROW_KEYS: Readonly<Record<string, (row: Record<string, unknown>) => string>> = {
  repositories: (row) => String(row.alias ?? ''),
  rights: (row) => `${String(row.group ?? '')}\u0000${String(row.repository ?? '')}`,
  categories: (row) => String(row.id ?? ''),
};

/**
 * A violation as one line a person reads: where it is, then what is wrong.
 *
 * @param error the violation, its `detail` already in words (`worded`)
 * @param messages the catalogue, for the labels of the place
 * @param t the translation function
 * @returns the place and the text of the code
 */
export function violationLine(
  error: FieldError,
  messages: Record<string, string>,
  t: Translate,
): { place: string; text: string } {
  return {
    place: placeWords(error.pointer, messages, t),
    text: t(errorKey(error.code), error.detail),
  };
}
