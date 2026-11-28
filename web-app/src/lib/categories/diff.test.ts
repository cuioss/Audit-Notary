import { describe, expect, it } from 'vitest';
import type { DefinitionDiff } from '../api/types';
import { loadMessages } from '../../test/catalogue-fixture';
import { formatString } from '../i18n/format';
import { definitionGroups, placeOf, valueText } from './diff';

/** The diff of the files of a category as the person who activates it reads it (UC-KND-4). */
const en = loadMessages('en');
const t = (key: string, params?: Record<string, string | number>) =>
  formatString(en[key] ?? key, params);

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
