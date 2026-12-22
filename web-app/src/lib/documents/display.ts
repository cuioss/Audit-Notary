/**
 * A value of a document as one plain line, for the places that name a value without a form around it: the two sides of a
 * conflict. A section or a list is told by its size and then spelled out, so that two lists of the same size still read
 * differently and the person can tell which side to keep. The entries of a list and the members of a section are joined
 * as the language joins a list (`formatList`), never by hand; an entry of a list that holds the words of that join itself
 * is set off in the quotes of the language, so that the boundaries between the entries stay visible.
 */
import { fieldLabel } from './categories';
import type { FieldLabels } from '../choices/choices';
import { optionText } from '../forms/texts';
import { formatDate, formatDateTime, formatList } from '../format';
import { currentLocale } from '../i18n';
import { get } from 'svelte/store';
import { pointerTokens } from '../forms/schema';
import type { Translate } from './saveLabel';

/**
 * How deep a list or a section is spelled out; below it a value is told by its size alone. Four levels reach the ids of a
 * list inside a row of a list (a countermeasure's issues), which two lists of the same size would otherwise not tell apart.
 */
const SPELLED_DEPTH = 4;

/** An instant as the documents store it: ISO 8601 in UTC. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T[\d:.]{5,18}Z$/;

/** A day as the documents store it. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Marks that stand in for the entries of a list while its words are read off: three characters of Unicode's private use
 * area (U+E000 to U+E002), which no text of a document holds.
 */
const MARKS = [0xe000, 0xe001, 0xe002].map((code) => String.fromCodePoint(code));

/**
 * @param locale the language
 * @returns the words the language joins a list with, as `formatList` writes them between two entries and between three
 *     (`" and "`, `", "`, `", and "` in English)
 */
function listWords(locale: string): string[] {
  const words = new Set<string>();
  for (const marks of [MARKS.slice(0, 2), MARKS]) {
    let text = formatList(marks, locale);
    for (const mark of MARKS) text = text.replaceAll(mark, '\n');
    for (const word of text.split('\n')) {
      if (word !== '') words.add(word);
    }
  }
  return [...words];
}

/** Where the words of a value come from. */
export interface ValueWords {
  /** The catalogue. */
  messages: Record<string, string>;
  /** The category id. */
  category: string;
  /** The document type id. */
  kind: string;
  /** The served labels of the fields of the document; absent where the server serves none. */
  labels?: FieldLabels;
}

/**
 * @param words where the words of the value come from
 * @param pointer the JSON Pointer of the field the value belongs to
 * @param value the value
 * @param t the translation function
 * @returns the value as a line of text: an option by its served label or the text of the catalogue, a switch as yes or
 *     no, an empty value as such, a list or a section by its size followed by its content
 */
export function plainValue(
  words: ValueWords,
  pointer: string,
  value: unknown,
  t: Translate,
): string {
  return line(words, pointer, value, t, 0);
}

function line(
  words: ValueWords,
  pointer: string,
  value: unknown,
  t: Translate,
  depth: number,
): string {
  if (value === null || value === undefined || value === '') return t('form.read.empty');
  if (typeof value === 'boolean') return t(value ? 'form.read.yes' : 'form.read.no');
  const locale = get(currentLocale);
  if (Array.isArray(value)) {
    const size = t('documents.value.entries', { count: value.length });
    if (value.length === 0 || depth >= SPELLED_DEPTH) return size;
    const joins = listWords(locale);
    const content = formatList(
      value.map((item, index) => {
        const entry = line(words, `${pointer}/${index}`, item, t, depth + 1);
        // An entry that holds the words the list is joined with is set off in quotes, so that its own words are not read
        // as the boundary between two entries: ['a and b', 'c'] and ['a', 'b and c'] read differently.
        return joins.some((word) => entry.includes(word))
          ? t('documents.value.quoted', { value: entry })
          : entry;
      }),
      locale,
    );
    return t('documents.value.with-content', { size, content });
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    const size = t('documents.value.group', { count: entries.length });
    if (entries.length === 0 || depth >= SPELLED_DEPTH) return size;
    const content = formatList(
      entries.map(([key, member]) => {
        const at = `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
        const label = fieldLabel(words.messages, words.category, words.kind, at);
        return `${label}: ${line(words, at, member, t, depth + 1)}`;
      }),
      locale,
      'unit',
    );
    return t('documents.value.with-content', { size, content });
  }
  if (typeof value === 'string') {
    // A moment or a day is told as the person reads it, never as the ISO text the document stores.
    if (INSTANT.test(value)) return formatDateTime(value, locale);
    if (DAY.test(value)) return formatDate(value, locale);
  }
  const path = pointerTokens(pointer).filter((token) => !/^\d+$/.test(token));
  return optionText({ ...words, locale }, path, value as string | number);
}
