import { describe, expect, it } from 'vitest';
import type { ConfigurationDiff } from '../api/types';
import { formatString } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import { configurationGroups, sideWords, type DiffWords } from './diff';

const messages = loadMessages('en');
const words: DiffWords = {
  messages: {
    ...messages,
    'category.configuration.audit-notary.field.categories.id.option.samm': 'SAMM',
    'category.configuration.audit-notary.field.categories.id.option.isms': 'ISMS',
  },
  t: (key, params) => formatString(messages[key] ?? key, params, 'en'),
  locale: 'en',
};

function diff(
  ...changes: { pointer: string; before?: unknown; after?: unknown }[]
): ConfigurationDiff {
  return {
    from: 'a',
    to: 'b',
    sections: [{ part: 'configuration', changes }],
  } as ConfigurationDiff;
}

/** The changes of a commit as the record of a release reads them (UC-OPS-6). */
describe('configurationGroups', () => {
  it('groups the changes by the section of the configuration and words a period', () => {
    const groups = configurationGroups(
      diff(
        { pointer: '/step-up/max-age', before: 'PT10M', after: 'PT5M' },
        { pointer: '/fetch/interval', before: 'PT15M', after: 'PT5M' },
        { pointer: '/step-up/enabled', before: false, after: true },
      ),
      words,
    );
    expect(groups.map((group) => group.title)).toEqual([
      'Confirming identity again',
      'Updates from the Git server',
    ]);
    expect(groups[0].changes.map((change) => [change.label, change.before, change.after])).toEqual([
      ['How recent the confirmation must be', '10 minutes', '5 minutes'],
      ['Ask for the confirmation', 'No', 'Yes'],
    ]);
    expect(groups[1].changes[0].after).toBe('5 minutes');
  });

  it('reads a list row by row: a row that is new, a row that is gone and the field of a row that changed', () => {
    const was = [
      { alias: 'a', remote: 'https://x/a.git', confidentiality: 'restricted', retention: 'P5Y' },
      { alias: 'b', remote: 'https://x/b.git', confidentiality: 'restricted', retention: 'P5Y' },
    ];
    const is = [
      {
        alias: 'a',
        remote: 'https://x/a.git',
        confidentiality: 'restricted',
        retention: 'unlimited',
      },
      {
        alias: 'c',
        remote: 'https://x/c.git',
        confidentiality: 'strongly-restricted',
        retention: 'P1Y',
      },
    ];
    const [group] = configurationGroups(
      diff({ pointer: '/repositories', before: was, after: is }),
      words,
    );
    expect(group.title).toBe('Repositories');
    expect(group.changes.map((change) => change.label)).toEqual([
      'Repositories › a › Retention',
      'Repositories › c',
      'Repositories › b',
    ]);
    const [changed, added, removed] = group.changes;
    expect([changed.before, changed.after]).toEqual(['5 years', 'Without an end']);
    expect(added.before).toBeNull();
    expect(added.after).toEqual([
      'Alias: c',
      'Address on the Git server: https://x/c.git',
      'Confidentiality: Strongly restricted',
      'Retention: 1 year',
    ]);
    expect(removed.after).toBe('Removed');
    expect(removed.before).toContain('Alias: b');
  });

  it('names a right by its group and repository, a category by its name, and a list of scalars by its words', () => {
    const [rights] = configurationGroups(
      diff({
        pointer: '/rights',
        before: [{ group: 'g', repository: 'r', actions: ['read'] }],
        after: [{ group: 'g', repository: 'r', actions: ['read', 'approve'] }],
      }),
      words,
    );
    expect(rights.changes).toHaveLength(1);
    expect(rights.changes[0].label).toBe('Access › g in r › Rights');
    // An entry that holds an "and" of its own reads as a list of three: a known limit of a list of the language.
    expect([rights.changes[0].before, rights.changes[0].after]).toEqual([
      'Read',
      'Read and Approve and release',
    ]);
    const [categories] = configurationGroups(
      diff({
        pointer: '/categories',
        before: [{ id: 'samm' }],
        after: [{ id: 'samm' }, { id: 'isms' }],
      }),
      words,
    );
    expect(categories.changes.map((change) => change.label)).toEqual(['Categories › ISMS']);
  });

  it('has no change for a list whose rows only moved, and drops a field a row lost', () => {
    const rows = [
      { alias: 'a', remote: 'x', confidentiality: 'restricted', retention: 'P1Y' },
      { alias: 'b', remote: 'y', confidentiality: 'restricted', retention: 'P1Y' },
    ];
    expect(
      configurationGroups(
        diff({ pointer: '/repositories', before: rows, after: [...rows].reverse() }),
        words,
      ),
    ).toEqual([]);
    const [group] = configurationGroups(
      diff({
        pointer: '/categories',
        before: [{ id: 'samm', 'exclude-kinds': ['scope'] }],
        after: [{ id: 'samm' }],
      }),
      words,
    );
    expect(group.changes[0].label).toBe('Categories › SAMM › Document types left out');
    expect(group.changes[0].after).toBe('Removed');
  });

  it('shows a section that was added as the lines of what it holds, and one that was removed as removed', () => {
    const [web, mcp] = configurationGroups(
      diff(
        {
          pointer: '/web',
          after: {
            session: { 'idle-timeout': 'PT30M', 'max-lifetime': 'PT8H' },
            'information-text': 'info.adoc',
          },
        },
        { pointer: '/mcp/canonical-uri', before: 'https://x', after: undefined },
      ),
      words,
    );
    expect(web.changes[0].before).toBeNull();
    expect(web.changes[0].after).toEqual([
      'Sign out after being idle for: 30 minutes',
      'Sign out at the latest after: 8 hours',
      'Information text: info.adoc',
    ]);
    expect(web.changes[0].label).toBe('');
    expect(mcp.changes[0]).toMatchObject({
      label: 'Public address',
      before: 'https://x',
      after: 'Removed',
    });
  });

  it('keeps a change of the whole configuration, and a list of scalars on one line', () => {
    const [whole, mcp] = configurationGroups(
      diff(
        { pointer: '', before: { a: 1 }, after: { a: 2 } },
        { pointer: '/mcp/allowed-origins', before: [], after: ['https://a', 'https://b'] },
      ),
      words,
    );
    expect(whole.title).toBe('The whole configuration');
    expect(whole.changes[0].after).toEqual(['A: 2']);
    expect(mcp.changes[0].before).toBe('Nothing');
    expect(mcp.changes[0].after).toBe('https://a and https://b');
  });

  it('words a side by its kind', () => {
    expect(sideWords(['a', 'b'], ['x'], words)).toBe('a and b');
    expect(
      sideWords([{ from: 'p', to: 'active' }], ['directory', 'backstage', 'lifecycle'], words),
    ).toBe('In the imported catalog: p; Becomes: Active');
    expect(sideWords({ a: { b: true } }, ['x'], words)).toBe('B: Yes');
    expect(sideWords(5, ['x'], words)).toBe('5');
  });

  it('joins a list of scalars as a list of the language, in English and in German', () => {
    expect(sideWords(['Read', 'Edit', 'Approve'], ['x'], words)).toBe('Read, Edit, and Approve');
    const german: DiffWords = { ...words, locale: 'de' };
    expect(sideWords(['Lesen', 'Bearbeiten', 'Freigeben'], ['x'], german)).toBe(
      'Lesen, Bearbeiten und Freigeben',
    );
    expect(sideWords(['Lesen', 'Freigeben'], ['x'], german)).toBe('Lesen und Freigeben');
  });
});
