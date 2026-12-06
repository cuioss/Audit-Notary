/**
 * The diff of a category's files as the person who activates it reads it (UC-KND-4, rest-api.adoc, The Review: the Diff of
 * the Files): one section per file, every change of it as the page of a release draws a change of a document.
 */
import { get } from 'svelte/store';
import type { DefinitionDiff } from '../api/types';
import { formatList } from '../format';
import { pointerTokens } from '../forms/schema';
import { labelOf, optionOf } from '../forms/texts';
import { currentLocale, humanizeKey } from '../i18n';
import type { ReleaseChange, ReleaseGroup } from '../views/documents/ReleaseFlow.svelte';
import type { Translate } from '../documents/saveLabel';

/**
 * @param pointer the JSON Pointer of a change: a place in a file of JSON or YAML, a key of a `.properties` file, `""` for the
 * whole text of a file
 * @returns the place in words, empty for the whole file
 */
export function placeOf(pointer: string): string {
  return pointerTokens(pointer).join(' › ');
}

/** What the words of a change need to know of the definition: its texts and what each file is. */
export interface DiffWords {
  /** The category id. */
  category: string;
  /** The texts the names are read from: the draft's own, then the catalogue's. */
  messages: Record<string, string>;
  /** @returns what a file is (`schema`, `messages`, …) and the document type it belongs to; `null` for a path that is none */
  fileOf: (path: string) => { type: string; kind: string | null } | null;
  /** @returns the name of a document type */
  kindName: (kind: string) => string;
}

/** What a part of a schema or a messages file is called in words; the catalogue's `definition.place.<name>`. */
const PLACE_WORDS = new Set([
  'required',
  'enum',
  'type',
  'format',
  'maxLength',
  'minLength',
  'minimum',
  'maximum',
  'default',
  'pattern',
  'maxItems',
  'minItems',
]);

/** The step of a pointer into a schema that is followed by the name of a field. */
const NAMES_FIELD = new Set(['properties']);

/** The steps of a pointer into a schema that have no words: a row has the label of its table. */
const NO_LABEL = new Set(['items']);

/**
 * The place of a change in a file of fields in words: the label of the field, then what of it changed ("Offered values").
 *
 * @param tokens the reference tokens of the pointer
 * @param kind the document type of the file
 * @param words the words
 * @param t the translation function
 * @returns the place, its parts joined by " › "
 */
function fieldPlace(tokens: string[], kind: string, words: DiffWords, t: Translate): string {
  const names: string[] = [];
  const parts: string[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (NAMES_FIELD.has(token) && index + 1 < tokens.length) {
      names.push(tokens[index + 1]);
      parts.push(
        labelOf(words.messages, words.category, kind, names, humanizeKey(tokens[index + 1])),
      );
      index += 1;
    } else if (NO_LABEL.has(token)) {
      // A row has no label of its own: the table's label says it.
    } else if (PLACE_WORDS.has(token)) {
      parts.push(t(`definition.place.${token}`));
    } else {
      parts.push(token);
    }
  }
  return parts.join(' › ');
}

/**
 * The place of a change of a text in words: the document type, the field and what of it the text is (its label, its help or
 * one of its options), not the key of the text.
 *
 * @param key the key of the text
 * @param words the words
 * @param t the translation function
 * @returns the place, its parts joined by " › "
 */
function textPlace(key: string, words: DiffWords, t: Translate): string {
  const prefix = `category.${words.category}.`;
  if (!key.startsWith(prefix)) return humanizeKey(key);
  const rest = key.slice(prefix.length).split('.');
  if (rest.length === 1 && rest[0] === 'name') return t('definition.place.category-name');
  if (rest[0] === 'transition') return [t('definition.place.act'), humanizeKey(key)].join(' › ');
  const kind = rest[0];
  const kindName = words.kindName(kind);
  if (rest.length === 2 && rest[1] === 'name') {
    return [kindName, t('definition.place.name')].join(' › ');
  }
  if (rest[1] !== 'field' || rest.length < 3) return humanizeKey(key);
  const tail = rest.slice(2);
  let suffix: string | null = null;
  let option: string | null = null;
  const optionAt = tail.lastIndexOf('option');
  if (optionAt > 0 && optionAt === tail.length - 2) {
    option = tail[optionAt + 1];
    tail.length = optionAt;
  } else if (tail.length > 1 && tail[tail.length - 1] === 'help') {
    suffix = t('definition.place.help');
    tail.pop();
  }
  const parts = [kindName];
  tail.forEach((_, index) =>
    parts.push(
      labelOf(
        words.messages,
        words.category,
        kind,
        tail.slice(0, index + 1),
        humanizeKey(tail[index]),
      ),
    ),
  );
  if (option !== null) parts.push(optionOf(words.messages, words.category, kind, tail, option));
  if (suffix !== null) parts.push(suffix);
  return parts.join(' › ');
}

/**
 * @param pointer the pointer of a change
 * @param file what the file is
 * @param words the words
 * @param t the translation function
 * @returns the place in words; the pointer's own steps for a file the words do not know
 */
function placeIn(
  pointer: string,
  file: { type: string; kind: string | null } | null,
  words: DiffWords | undefined,
  t: Translate,
): string {
  if (!words || !file) return placeOf(pointer);
  const tokens = pointerTokens(pointer);
  if (file.type === 'messages' && tokens.length === 1) return textPlace(tokens[0], words, t);
  if (file.type === 'schema' && file.kind) return fieldPlace(tokens, file.kind, words, t);
  return placeOf(pointer);
}

/**
 * One side of a change as the record draws it: a list of names as words (the fields that are required, the values a field
 * offers), anything else as it is.
 *
 * @param value the side
 * @param pointer the pointer of the change
 * @param file what the file is
 * @param words the words
 * @param t the translation function
 * @returns the value to draw
 */
function sideIn(
  value: unknown,
  pointer: string,
  file: { type: string; kind: string | null } | null,
  words: DiffWords | undefined,
  t: Translate,
): unknown {
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) return value;
  if (value.length === 0) return t('definition.diff.empty');
  const tokens = pointerTokens(pointer);
  if (words && file?.type === 'schema' && file.kind) {
    const kind = file.kind;
    const last = tokens.at(-1);
    const owner: string[] = [];
    for (let index = 0; index + 1 < tokens.length; index += 1) {
      if (tokens[index] === 'properties') owner.push(tokens[index + 1]);
    }
    if (last === 'required') {
      // The fields a row or the form requires are named by the labels they have.
      return formatList(
        value.map((name) =>
          labelOf(words.messages, words.category, kind, [...owner, name], humanizeKey(name)),
        ),
        get(currentLocale),
      );
    }
    if (last === 'enum') {
      return formatList(
        value.map((member) => optionOf(words.messages, words.category, kind, owner, member)),
        get(currentLocale),
      );
    }
  }
  // Raw values of a file, not words: joined by hand, so that a value is never read as part of a sentence of the language.
  return value.join(', ');
}

/**
 * @param diff the diff
 * @param nameOf the words of a file, by its path
 * @param t the translation function
 * @param words what the places and the lists are named by; without it the pointer's own steps are the place
 * @returns the sections of the record, one per file in the order of the diff
 */
export function definitionGroups(
  diff: DefinitionDiff,
  nameOf: (path: string) => string,
  t: Translate,
  words?: DiffWords,
): ReleaseGroup[] {
  return diff.sections.map((section) => {
    const file = words?.fileOf(section.part) ?? null;
    return {
      key: section.part,
      title:
        section.status === 'changed'
          ? nameOf(section.part)
          : t(`definition.diff.${section.status}`, { file: nameOf(section.part) }),
      changes: section.changes.map((change, index): ReleaseChange => ({
        key: `${section.part}:${index}`,
        pointer: change.pointer,
        label: placeIn(change.pointer, file, words, t),
        before: sideIn(change.before, change.pointer, file, words, t),
        after: sideIn(change.after, change.pointer, file, words, t),
      })),
    };
  });
}

/**
 * @param value one side of a change
 * @returns it as text: a string as it is, any other value as compact JSON
 */
export function valueText(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value) ?? '';
}
