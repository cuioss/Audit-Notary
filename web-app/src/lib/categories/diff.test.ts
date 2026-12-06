import { describe, expect, it } from 'vitest';
import type { DefinitionDiff } from '../api/types';
import { loadMessages } from '../../test/catalogue-fixture';
import { currentLocale } from '../i18n';
import { formatString } from '../i18n/format';
import { definitionGroups, placeOf, valueText } from './diff';

/** The diff of the files of a category as the person who activates it reads it (UC-KND-4). */
const en = loadMessages('en');
const t = (key: string, params?: Record<string, string | number>) =>
  formatString(en[key] ?? key, params, 'en');

const DIFF: DefinitionDiff = {
  category: 'test-note',
  from: '6d1e8b3',
  to: 'draft',
  sections: [
    {
      part: 'messages_de.properties',
      status: 'changed',
      changes: [
        { pointer: '/category.test-note.note.field.priority', before: null, after: 'Priorität' },
      ],
    },
    {
      part: 'note/schema.json',
      status: 'changed',
      changes: [
        { pointer: '/required', before: ['title'], after: ['title', 'priority'] },
        { pointer: '/properties/status/enum', before: ['open'], after: ['decided'] },
      ],
    },
    {
      part: 'note/extra.adoc',
      status: 'added',
      changes: [{ pointer: '', before: null, after: 'text' }],
    },
    {
      part: 'old.adoc',
      status: 'removed',
      changes: [{ pointer: '', before: 'gone', after: null }],
    },
  ],
};

describe('the diff of the files', () => {
  it('groups the changes by file, in the words of the file, with the place of each change', () => {
    const groups = definitionGroups(DIFF, (path) => `<${path}>`, t);
    expect(groups.map((group) => group.title)).toEqual([
      '<messages_de.properties>',
      '<note/schema.json>',
      '<note/extra.adoc>, new',
      '<old.adoc>, removed',
    ]);
    expect(groups[1].changes.map((change) => change.label)).toEqual([
      'required',
      'properties › status › enum',
    ]);
    expect(groups[0].changes[0].label).toBe('category.test-note.note.field.priority');
    // The whole text of a file has no place of its own: the title of the group says it.
    expect(groups[2].changes[0].label).toBe('');
    expect(new Set(groups.flatMap((group) => group.changes.map((change) => change.key))).size).toBe(
      5,
    );
  });

  it('names the place and the lists in the words of the draft, never as keys and data', () => {
    const messages: Record<string, string> = {
      ...en,
      'category.test-note.note.name': 'Note',
      'category.test-note.note.field.priority': 'Priority',
      'category.test-note.note.field.status': 'Status',
      'category.test-note.note.field.status.option.decided': 'Decided',
      'category.test-note.note.field.status.option.open': 'Open',
      'category.test-note.note.field.title': 'Title',
      'category.test-note.note.field.actions': 'Actions',
      'category.test-note.note.field.actions.what': 'What',
    };
    const words = {
      category: 'test-note',
      messages,
      fileOf: (path: string) =>
        path === 'note/schema.json'
          ? { type: 'schema', kind: 'note' }
          : path.startsWith('messages')
            ? { type: 'messages', kind: null }
            : null,
      kindName: (kind: string) => (kind === 'note' ? 'Note' : kind),
    };
    const diff: DefinitionDiff = {
      category: 'test-note',
      from: null,
      to: 'draft',
      sections: [
        {
          part: 'messages_en.properties',
          status: 'changed',
          changes: [
            { pointer: '/category.test-note.note.field.priority', before: null, after: 'Priority' },
            {
              pointer: '/category.test-note.note.field.status.option.decided',
              before: null,
              after: 'Decided',
            },
            {
              pointer: '/category.test-note.note.field.status.help',
              before: 'Old help',
              after: 'New help',
            },
            { pointer: '/category.test-note.note.field.actions.what', before: null, after: 'What' },
            { pointer: '/category.test-note.note.name', before: 'Notiz', after: 'Note' },
            { pointer: '/category.test-note.name', before: null, after: 'Test notes' },
            {
              pointer: '/category.test-note.transition.test-note.submit',
              before: null,
              after: 'Go',
            },
            { pointer: '/other.key', before: null, after: 'x' },
          ],
        },
        {
          part: 'note/schema.json',
          status: 'changed',
          changes: [
            { pointer: '/required', before: ['title'], after: ['title', 'priority'] },
            { pointer: '/properties/status/enum', before: ['open'], after: ['open', 'decided'] },
            { pointer: '/properties/actions/items/required', before: [], after: ['what'] },
            { pointer: '/properties/priority/maxLength', before: 10, after: 20 },
            { pointer: '/properties/priority', before: null, after: { type: 'string' } },
            { pointer: '/properties/priority/x-unknown', before: null, after: 'x' },
          ],
        },
        {
          part: 'kinds.yaml',
          status: 'changed',
          changes: [{ pointer: '/note/requires', before: ['a'], after: ['a', 'b'] }],
        },
      ],
    };
    const groups = definitionGroups(diff, (path) => path, t, words);
    expect(groups[0].changes.map((change) => change.label)).toEqual([
      'Note › Priority',
      'Note › Status › Decided',
      'Note › Status › Help text',
      'Note › Actions › What',
      'Note › Name',
      'Name of the category',
      'Step › Submit',
      'Key',
    ]);
    expect(groups[1].changes.map((change) => change.label)).toEqual([
      'Required fields',
      'Status › Offered values',
      'Actions › Required fields',
      'Priority › Longest text',
      'Priority',
      'Priority › x-unknown',
    ]);
    expect(groups[1].changes.map((change) => [change.before, change.after])).toEqual([
      ['Title', 'Title and Priority'],
      ['Open', 'Open and Decided'],
      ['Nothing', 'What'],
      [10, 20],
      [null, { type: 'string' }],
      [null, 'x'],
    ]);
    // A file the words do not know keeps the steps of its pointer, a list of names is words all the same.
    expect(groups[2].changes[0].label).toBe('note › requires');
    expect(groups[2].changes[0].after).toBe('a, b');
  });

  it('joins the required fields and the offered values as a list of the language, in English and in German', () => {
    const words = (messages: Record<string, string>) => ({
      category: 'test-note',
      messages,
      fileOf: () => ({ type: 'schema', kind: 'note' }),
      kindName: () => 'Note',
    });
    const diff: DefinitionDiff = {
      category: 'test-note',
      from: null,
      to: 'draft',
      sections: [
        {
          part: 'note/schema.json',
          status: 'changed',
          changes: [
            { pointer: '/required', before: [], after: ['title', 'priority', 'status'] },
            {
              pointer: '/properties/status/enum',
              before: [],
              after: ['open', 'decided', 'dropped'],
            },
          ],
        },
      ],
    };
    const english = {
      ...en,
      'category.test-note.note.field.title': 'Title',
      'category.test-note.note.field.priority': 'Priority',
      'category.test-note.note.field.status': 'Status',
      'category.test-note.note.field.status.option.open': 'Open',
      'category.test-note.note.field.status.option.decided': 'Decided',
      'category.test-note.note.field.status.option.dropped': 'Dropped',
    };
    const afterOf = () =>
      definitionGroups(diff, (path) => path, t, words(english))[0].changes.map(
        (change) => change.after,
      );
    expect(afterOf()).toEqual(['Title, Priority, and Status', 'Open, Decided, and Dropped']);
    const german = {
      ...english,
      'category.test-note.note.field.title': 'Titel',
      'category.test-note.note.field.priority': 'Priorität',
      'category.test-note.note.field.status.option.open': 'Offen',
      'category.test-note.note.field.status.option.decided': 'Entschieden',
      'category.test-note.note.field.status.option.dropped': 'Verworfen',
    };
    currentLocale.set('de');
    try {
      expect(
        definitionGroups(diff, (path) => path, t, words(german))[0].changes.map(
          (change) => change.after,
        ),
      ).toEqual(['Titel, Priorität und Status', 'Offen, Entschieden und Verworfen']);
    } finally {
      currentLocale.set('en');
    }
  });

  it('reads a place of the pointer decoded, and a whole file as empty', () => {
    expect(placeOf('/a~1b/c~0d')).toBe('a/b › c~d');
    expect(placeOf('')).toBe('');
  });

  it('draws a text as it is and any other value as compact data', () => {
    expect(valueText('Priorität')).toBe('Priorität');
    expect(valueText(['a', 1])).toBe('["a",1]');
    expect(valueText(null)).toBe('null');
    expect(valueText(undefined)).toBe('');
  });
});
