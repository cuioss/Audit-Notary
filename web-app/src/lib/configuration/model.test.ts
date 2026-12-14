import { describe, expect, it } from 'vitest';
import type { ConfigurationRead, Session } from '../api/types';
import { formatString } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import {
  canConfigure,
  carryOver,
  changedSections,
  configurationAddress,
  headKindOf,
  headNeedsRepair,
  headOf,
  placeWords,
  violationLine,
  worded,
} from './model';

const messages = loadMessages('en');
const t = (key: string, params?: Record<string, string | number>) =>
  formatString(messages[key] ?? key, params, 'en');

function session(...rights: { repository: string; actions: string[] }[]): Session {
  return {
    user: { pseudonym: 'p-1', name: 'Noor' },
    rights,
    csrfToken: 'x',
    firstLoginRequired: false,
  } as unknown as Session;
}

const HEAD = {
  commit: 'd41c7a9',
  at: '2026-11-24T16:40:00Z',
  by: null,
  applicationVersion: '0.1.0',
  status: 'APPLIED',
  reason: null,
  violations: [],
} as const;

function read(state: ConfigurationRead['state'], head: Partial<ConfigurationRead['head']> | null) {
  return {
    state,
    runningVersion: '0.1.0',
    applied: null,
    head: head === null ? null : { ...HEAD, ...head },
    value: {},
    schema: {},
    repositories: [],
  } as unknown as ConfigurationRead;
}

describe('who may open the configuration', () => {
  it('is a configuration administrator, on the reserved alias', () => {
    expect(
      canConfigure(session({ repository: 'configuration', actions: ['administer-configuration'] })),
    ).toBe(true);
    expect(
      canConfigure(session({ repository: 'configuration', actions: ['administer-categories'] })),
    ).toBe(false);
    expect(
      canConfigure(session({ repository: 'directory', actions: ['administer-catalogs'] })),
    ).toBe(false);
    expect(canConfigure(null)).toBe(false);
  });

  it('has the canonical address, with the change that is shown', () => {
    expect(configurationAddress()).toBe('/settings/configuration');
    expect(configurationAddress('d41c7a9')).toBe('/settings/configuration?at=d41c7a9');
    expect(configurationAddress(null)).toBe('/settings/configuration');
  });
});

describe('the state of the head', () => {
  it('tells the five things the page says', () => {
    expect(headKindOf(read('CURRENT', {}))).toBe('current');
    expect(headKindOf(read('REJECTED_HEAD', { status: 'REJECTED' }))).toBe('rejected');
    expect(headKindOf(read('NEWER_VERSION_HEAD', { status: 'SKIPPED' }))).toBe('newer');
    expect(headKindOf(read('EMPTY', null))).toBe('empty');
    expect(headKindOf(read('EMPTY', { status: 'REJECTED' }))).toBe('empty-rejected');
  });

  it('saves on top of the head, and repairs a head that is not in force', () => {
    expect(headOf(read('CURRENT', {}))).toBe('d41c7a9');
    expect(headOf(read('EMPTY', null))).toBeNull();
    expect(headNeedsRepair(read('CURRENT', {}))).toBe(false);
    expect(headNeedsRepair(read('REJECTED_HEAD', { status: 'REJECTED' }))).toBe(true);
    expect(headNeedsRepair(read('EMPTY', null))).toBe(false);
  });
});

describe('carrying an edit over to the state that overtook it', () => {
  const before = {
    fetch: { interval: 'PT5M' },
    drafts: { expiry: 'P30D' },
    save: { 'max-attempts': 3 },
  };

  it('names the sections that changed on both sides', () => {
    expect(changedSections(before, { ...before, save: { 'max-attempts': 4 } })).toEqual(['save']);
    expect(changedSections({ a: 1 }, { b: 2 })).toEqual(['a', 'b']);
  });

  it('takes the newer content of what the person left alone and keeps what they changed', () => {
    const typed = { ...before, fetch: { interval: 'PT1M' } };
    const after = { ...before, drafts: { expiry: 'P14D' } };
    const carried = carryOver(typed, before, after);
    expect(carried.value).toEqual({
      fetch: { interval: 'PT1M' },
      drafts: { expiry: 'P14D' },
      save: { 'max-attempts': 3 },
    });
    expect(carried.replaced).toEqual([]);
  });

  it('names a section both changed: the person’s content replaces the other one', () => {
    const typed = { ...before, drafts: { expiry: 'P7D' } };
    const after = { ...before, drafts: { expiry: 'P14D' } };
    const carried = carryOver(typed, before, after);
    expect(carried.value.drafts).toEqual({ expiry: 'P7D' });
    expect(carried.replaced).toEqual(['drafts']);
  });

  it('follows a section the other change added or removed', () => {
    const carried = carryOver(before, before, {
      fetch: before.fetch,
      mcp: { 'canonical-uri': 'https://x' },
    });
    expect(carried.value).toEqual({ fetch: before.fetch, mcp: { 'canonical-uri': 'https://x' } });
  });
});

describe('the places and the texts of a violation', () => {
  it('names a place by the labels of the form, with the number of an entry', () => {
    expect(placeWords('/repositories/3/alias', messages, t)).toBe('Repositories, entry 4 › Alias');
    expect(placeWords('/web/session/idle-timeout', messages, t)).toBe(
      'Web app › Sessions › Sign out after being idle for',
    );
    expect(placeWords('/rights/5/actions/1', messages, t)).toBe(
      'Access, entry 6 › Rights, entry 2',
    );
    expect(placeWords('', messages, t)).toBe('');
    // A property the catalogue has no label for shows its name in words.
    expect(placeWords('/unknown-thing', messages, t)).toBe('Unknown thing');
  });

  it('puts the other place of a pair and the names of the document types in words', () => {
    const value = { categories: [{ id: 'samm', 'exclude-kinds': ['scope'] }] };
    expect(
      worded(
        {
          pointer: '/web/session/idle-timeout',
          code: 'SESSION_LIFETIME',
          detail: { with: '/web/session/max-lifetime' },
        },
        value,
        messages,
        t,
      ).detail,
    ).toEqual({ with: 'Web app › Sessions › Sign out at the latest after' });
    const kind = worded(
      {
        pointer: '/categories/0/exclude-kinds/0',
        code: 'KIND_REQUIRED',
        detail: { kind: 'scope', requiredBy: 'assessment' },
      },
      value,
      {
        ...messages,
        'category.samm.scope.name': 'Scope',
        'category.samm.assessment.name': 'Assessment',
      },
      t,
    );
    expect(kind.detail).toEqual({ kind: 'Scope', requiredBy: 'Assessment' });
    // A violation without a detail, or whose category cannot be found, stays as it is or reads the id in words.
    expect(worded({ pointer: '/x', code: 'PERIOD' }, value, messages, t)).toEqual({
      pointer: '/x',
      code: 'PERIOD',
    });
    expect(
      worded(
        {
          pointer: '/rights/0/actions',
          code: 'KIND_REQUIRED',
          detail: { kind: 'scope', requiredBy: 'x-y' },
        },
        value,
        messages,
        t,
      ).detail,
    ).toEqual({ kind: 'Scope', requiredBy: 'X y' });
  });

  it('names the content language, a top-level key of its own, by the label of its field', () => {
    expect(placeWords('/content-language', messages, t)).toBe('Content language');
    const line = violationLine({ pointer: '/content-language', code: 'ENUM' }, messages, t);
    expect(line.place).toBe('Content language');
    expect(Object.values(messages)).toContain(line.text);
  });

  it('counts the content language as a section of its own when carrying an edit over', () => {
    const before = { 'content-language': 'en', fetch: { interval: 'PT5M' } };
    expect(changedSections(before, { ...before, 'content-language': 'de' })).toEqual([
      'content-language',
    ]);
    const carried = carryOver({ ...before, 'content-language': 'de' }, before, {
      ...before,
      fetch: { interval: 'PT1M' },
    });
    expect(carried.value).toEqual({ 'content-language': 'de', fetch: { interval: 'PT1M' } });
    expect(carried.replaced).toEqual([]);
  });

  it('words a violation as the place and the text of its code', () => {
    const line = violationLine(
      { pointer: '/repositories/4/alias', code: 'RESERVED_ALIAS' },
      messages,
      t,
    );
    expect(line.place).toBe('Repositories, entry 5 › Alias');
    expect(line.text).toMatch(/kept for the settings/);
    // A code the catalogue has no text for reads as the general one.
    expect(violationLine({ pointer: '', code: 'SOMETHING_NEW' }, messages, t)).toEqual({
      place: '',
      text: messages['form.error.invalid'],
    });
  });
});
