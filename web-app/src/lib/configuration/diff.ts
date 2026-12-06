/**
 * The changes of a commit of the configuration as a person reads them (UC-OPS-6, rest-api.adoc, The History and the
 * Differences): one section per part of the configuration, each change by the words of its field. A list that the server
 * names as one change (the repositories, the rights, the categories) is read row by row: a row that is new, a row that is gone
 * and the fields of a row that changed.
 */
import type { ConfigurationDiff } from '../api/types';
import type { Translate } from '../documents/saveLabel';
import { formatList } from '../format';
import { isObject, pointerTokens } from '../forms/schema';
import { labelOf, optionOf } from '../forms/texts';
import { humanizeKey } from '../i18n';
import type { ReleaseChange, ReleaseGroup } from '../views/documents/ReleaseFlow.svelte';
import { CONFIGURATION_CATEGORY, CONFIGURATION_KIND, ROW_KEYS } from './model';
import { PERIOD_FIELDS, periodWords } from './period';

/** What the words of a change need: the texts, the translation and the language of the person. */
export interface DiffWords {
  /** The texts the labels are read from. */
  messages: Record<string, string>;
  /** The translation function. */
  t: Translate;
  /** The language. */
  locale: string;
}

/** One side of a change as the record draws it: a text, or the lines of a row; `null` where the side does not exist. */
export type Side = string | string[] | null;

/**
 * @param path the property names of a field
 * @param name the name shown when the catalogue has no label
 * @param words the words
 * @returns the label of the field
 */
function label(path: string[], name: string, words: DiffWords): string {
  return labelOf(words.messages, CONFIGURATION_CATEGORY, CONFIGURATION_KIND, path, name);
}

/**
 * One scalar as a person reads it: the text of an option, a period in words, yes or no.
 *
 * @param value the value
 * @param path the property names of its field
 * @param words the words
 * @returns the text
 */
function scalarWords(value: unknown, path: string[], words: DiffWords): string {
  if (typeof value === 'boolean') return words.t(value ? 'form.read.yes' : 'form.read.no');
  if (typeof value === 'string') {
    const last = path.at(-1) ?? '';
    if (PERIOD_FIELDS.has(last)) {
      return periodWords(value, words.locale, words.t('configuration.period.unlimited')) ?? value;
    }
    return optionOf(words.messages, CONFIGURATION_CATEGORY, CONFIGURATION_KIND, path, value);
  }
  return String(value);
}

/**
 * The lines of an object: "Label: value", a nested object with the labels of its path.
 *
 * @param value the object
 * @param path the property names of the object's field
 * @param words the words
 * @returns the lines
 */
function lines(value: Record<string, unknown>, path: string[], words: DiffWords): string[] {
  return Object.entries(value).flatMap(([name, member]) => {
    const here = [...path, name];
    if (isObject(member)) return lines(member, here, words);
    return [`${label(here, humanizeKey(name), words)}: ${sideWords(member, here, words)}`];
  });
}

/**
 * @param value one side of a change
 * @param path the property names of the field
 * @param words the words
 * @returns the side: nothing for a side that does not exist, a text for a scalar or a list of scalars, lines for a row
 */
export function sideWords(value: unknown, path: string[], words: DiffWords): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return words.t('configuration.diff.empty');
    return formatList(
      value.map((member) =>
        isObject(member) ? lines(member, path, words).join('; ') : scalarWords(member, path, words),
      ),
      words.locale,
    );
  }
  if (isObject(value)) return lines(value, path, words).join('; ');
  return scalarWords(value, path, words);
}

/**
 * @param value one side of a change
 * @param path the property names of the field
 * @param words the words
 * @returns the side as the record draws it
 */
function side(value: unknown, path: string[], words: DiffWords): Side {
  if (value === undefined || value === null) return null;
  if (isObject(value)) return lines(value, path, words);
  return sideWords(value, path, words);
}

/**
 * @param section the list: `repositories`, `rights` or `categories`
 * @param row a row of it
 * @param words the words
 * @returns the name of the row a person knows it by
 */
function rowName(section: string, row: Record<string, unknown>, words: DiffWords): string {
  if (section === 'repositories') return String(row.alias ?? '');
  if (section === 'rights') {
    return words.t('configuration.diff.right', {
      group: String(row.group ?? ''),
      repository: String(row.repository ?? ''),
    });
  }
  const id = String(row.id ?? '');
  return optionOf(words.messages, CONFIGURATION_CATEGORY, CONFIGURATION_KIND, [section, 'id'], id);
}

/**
 * The changes a list that changed is made of, row by row.
 *
 * @param section the list
 * @param before the rows before
 * @param after the rows after
 * @param words the words
 * @param keyOf the first key of the changes
 * @returns one change per new row, per row that is gone and per field of a row that changed
 */
function rowChanges(
  section: string,
  before: unknown[],
  after: unknown[],
  words: DiffWords,
  keyOf: string,
): ReleaseChange[] {
  const keyFor = ROW_KEYS[section];
  const rows = (list: unknown[]) => list.filter(isObject).map((row) => ({ key: keyFor(row), row }));
  const was = rows(before);
  const is = rows(after);
  const heading = label([section], humanizeKey(section), words);
  const changes: ReleaseChange[] = [];
  let index = 0;
  const push = (name: string, beforeSide: Side, afterSide: Side, field?: string) => {
    changes.push({
      key: `${keyOf}:${index}`,
      pointer: `/${section}`,
      label: [heading, name, field].filter((part) => part !== undefined && part !== '').join(' › '),
      before: beforeSide,
      after: afterSide,
    });
    index += 1;
  };
  for (const { key, row } of is) {
    const old = was.find((candidate) => candidate.key === key)?.row;
    const name = rowName(section, row, words);
    if (!old) {
      push(name, null, lines(row, [section], words));
      continue;
    }
    for (const field of new Set([...Object.keys(old), ...Object.keys(row)])) {
      const [first, second] = [old[field], row[field]];
      if (JSON.stringify(first) === JSON.stringify(second)) continue;
      const path = [section, field];
      push(
        name,
        side(first, path, words),
        side(second, path, words) ?? words.t('configuration.diff.removed'),
        label(path, humanizeKey(field), words),
      );
    }
  }
  for (const { key, row } of was) {
    if (is.some((candidate) => candidate.key === key)) continue;
    push(
      rowName(section, row, words),
      lines(row, [section], words),
      words.t('configuration.diff.removed'),
    );
  }
  return changes;
}

/**
 * @param diff the diff the server answered for a commit
 * @param words the words
 * @returns the sections of the record, one per section of the configuration that changed, in the order of the diff
 */
export function configurationGroups(diff: ConfigurationDiff, words: DiffWords): ReleaseGroup[] {
  const groups = new Map<string, ReleaseGroup>();
  for (const section of diff.sections) {
    section.changes.forEach((change, position) => {
      const tokens = pointerTokens(change.pointer);
      const first = tokens[0] ?? '';
      let group = groups.get(first);
      if (!group) {
        group = {
          key: first === '' ? 'configuration' : first,
          title:
            first === ''
              ? words.t('configuration.diff.whole')
              : label([first], humanizeKey(first), words),
          changes: [],
        };
        groups.set(first, group);
      }
      const key = `${group.key}:${position}`;
      if (
        tokens.length === 1 &&
        ROW_KEYS[first] !== undefined &&
        Array.isArray(change.before) &&
        Array.isArray(change.after)
      ) {
        group.changes.push(...rowChanges(first, change.before, change.after, words, key));
        return;
      }
      const path = tokens.filter((token) => !/^\d+$/.test(token));
      const rest = path.slice(1);
      group.changes.push({
        key,
        pointer: change.pointer,
        label: rest
          .map((_, index) => label(path.slice(0, index + 2), humanizeKey(rest[index]), words))
          .join(' › '),
        before: side(change.before, path, words),
        after:
          change.after === undefined || change.after === null
            ? words.t('configuration.diff.removed')
            : side(change.after, path, words),
      });
    });
  }
  return [...groups.values()].filter((group) => group.changes.length > 0);
}
