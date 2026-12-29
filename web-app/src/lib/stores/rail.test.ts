import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { railOf } from '../../test/rail-fixture';
import { ApiClient, apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { RailAnswer } from '../api/types';
import { currentLocale, messagesStore } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import { clearRail, elementName, railFailures, railNav, railRead, refreshRail } from './rail';

/**
 * The one list of the rail, the bottom bar, the command palette and the go-to keys (AUN-WEB-3, AUN-WEB-9): what it holds
 * before, during and after a read, which answer wins, and how an entry is named.
 */
const ids = () => get(railNav).items.map((item) => item.id);
const FIXED = ['due', 'catalogs', 'reports', 'settings'];
const EVERY = ['due', 'samm', 'threat-models', 'incident-reports', 'isms', 'test-note'];

/** A client whose reads of the rail the test answers one by one. */
function clientOf(...answers: (RailAnswer | Error | Promise<RailAnswer>)[]): ApiClient {
  const client = new ApiClient(() => {});
  const read = vi.spyOn(client, 'getRail');
  for (const answer of answers) {
    if (answer instanceof Error) read.mockRejectedValueOnce(answer);
    else read.mockReturnValueOnce(Promise.resolve(answer));
  }
  return client;
}

beforeEach(() => clearRail());

describe('the list of the rail', () => {
  it('holds the fixed lenses at their places while the first read runs', () => {
    expect(get(railRead).state).toBe('loading');
    expect(ids()).toEqual(FIXED);
    expect(get(railNav).groups.map((group) => [group.name, group.items.length])).toEqual([
      [null, 1],
      ['Registers', 2],
    ]);
    expect(get(railNav).foot?.id).toBe('settings');
  });

  it('holds the entries of the configuration in its order, Settings at the foot and last', async () => {
    await refreshRail(clientOf(await railOf()));
    expect(ids()).toEqual([...EVERY, 'catalogs', 'reports', 'settings']);
    expect(get(railNav).groups.map((group) => group.name)).toEqual([
      'Work',
      'Documents',
      'Registers',
    ]);
    expect(
      get(railNav)
        .groups.at(-1)
        ?.items.map((item) => item.id),
    ).toEqual(['catalogs', 'reports']);
    expect(get(railNav).items[3]).toEqual({
      id: 'incident-reports',
      source: 'module',
      href: '/incident-reports',
      name: 'Incident reports',
      description: 'Security incidents and personal data breaches with their deadlines',
      icon: 'lens.incidents',
      testId: 'nav-incident-reports',
    });
  });

  it('names the entries in the language of the page', async () => {
    await refreshRail(clientOf(await railOf()));
    currentLocale.set('de');
    messagesStore.set(loadMessages('de'));
    expect(get(railNav).items.find((item) => item.id === 'incident-reports')?.name).toBe(
      'Vorfallberichte',
    );
    expect(get(railNav).groups[0].name).toBe('Arbeit');
    expect(get(elementName)('test-note')).toBe('Testnotizen');
  });

  it('has no entry of a module that is switched off', async () => {
    await refreshRail(clientOf(await railOf('rail-module-off.json')));
    expect(ids()).not.toContain('threat-models');
    expect(ids()).toContain('isms');
  });

  it('has no entry of an element the user may not read, and no group without an entry', async () => {
    await refreshRail(clientOf(await railOf('rail.json', [])));
    expect(ids()).toEqual(FIXED);
  });

  it('gives an element without a name its id in words, and never another address than a canonical one', async () => {
    const entry = { source: 'category' as const, display: {} };
    await refreshRail(
      clientOf({
        groups: [
          {
            id: 'documents',
            name: { en: 'Documents' },
            entries: [
              { ...entry, element: 'supplier-review', address: '/supplier-review' },
              { ...entry, element: 'old-form', address: '/categories/supplier-review' },
              { ...entry, element: 'elsewhere', address: 'https://example.org/' },
              { ...entry, element: 'unknown', address: '/no/such/address/at-all' },
            ],
          },
        ],
      }),
    );
    expect(get(railNav).items).toEqual([
      expect.objectContaining({ id: 'supplier-review', name: 'Supplier review', icon: null }),
    ]);
    expect(get(railNav).items[0].description).toBeNull();
    expect(get(railNav).foot).toBeNull();
    expect(get(elementName)('not-listed')).toBe('Not listed');
  });
});

describe('reading the list again', () => {
  it('shows the new order', async () => {
    const client = clientOf(await railOf(), await railOf('rail-reordered.json'));
    await refreshRail(client);
    const before = ids();
    await refreshRail(client);
    expect(ids()).not.toEqual(before);
    expect([...ids()].sort()).toEqual([...before].sort());
  });

  it('keeps the newer answer when an older one arrives after it', async () => {
    let answerOld: (answer: RailAnswer) => void = () => {};
    const old = new Promise<RailAnswer>((resolve) => (answerOld = resolve));
    const client = clientOf(old, await railOf('rail-module-off.json'));
    const slow = refreshRail(client);
    await refreshRail(client);
    answerOld(await railOf());
    await slow;
    expect(ids()).not.toContain('threat-models');
  });

  it('keeps an older answer that arrives while the newer read still runs, until that one answers', async () => {
    let answerNew: (answer: RailAnswer) => void = () => {};
    const newer = new Promise<RailAnswer>((resolve) => (answerNew = resolve));
    const client = clientOf(await railOf(), newer);
    const first = refreshRail(client);
    const second = refreshRail(client);
    await first;
    expect(ids()).toContain('threat-models');
    answerNew(await railOf('rail-module-off.json'));
    await second;
    expect(ids()).not.toContain('threat-models');
  });

  it('leaves the list as it is when a later read fails, and says nothing', async () => {
    const client = clientOf(await railOf(), new ApiError('NETWORK', 0));
    await refreshRail(client);
    await refreshRail(client);
    expect(ids()).toContain('samm');
    expect(railFailures.list).toEqual([]);
  });

  it('says a failed first read once, keeps the fixed lenses, and takes the word back with the next answer', async () => {
    const client = clientOf(new ApiError('NETWORK', 0), new ApiError('NETWORK', 0), await railOf());
    await refreshRail(client);
    await refreshRail(client);
    expect(get(railRead)).toEqual({ state: 'failed', list: null });
    expect(ids()).toEqual(FIXED);
    expect(railFailures.list).toHaveLength(1);
    await refreshRail(client);
    expect(railFailures.list).toEqual([]);
    expect(ids()).toContain('samm');
  });

  it('reads the list again by the act of the notice', async () => {
    await refreshRail(clientOf(new ApiError('NETWORK', 0)));
    const read = vi.spyOn(apiClient, 'getRail').mockResolvedValue(await railOf());
    await railFailures.retry();
    expect(read).toHaveBeenCalledTimes(1);
    expect(railFailures.list).toEqual([]);
    expect(ids()).toContain('samm');
    read.mockRestore();
  });

  it('names a module by the catalogue while no list is held, in the language of the page', () => {
    expect(get(elementName)('isms')).toBe('ISMS');
    expect(get(elementName)('incident-reports')).toBe('Incident reports');
    messagesStore.set(loadMessages('de'));
    expect(get(elementName)('incident-reports')).toBe('Vorfallberichte');
    messagesStore.set(loadMessages('en'));
  });

  it('drops an answer that arrives after the list was forgotten', async () => {
    let answerLate: (answer: RailAnswer) => void = () => {};
    const late = new Promise<RailAnswer>((resolve) => (answerLate = resolve));
    const reading = refreshRail(clientOf(late));
    clearRail();
    answerLate(await railOf());
    await reading;
    expect(get(railRead)).toEqual({ state: 'loading', list: null });
  });

  it('drops a failure that arrives after the list was forgotten', async () => {
    let failLate: (error: Error) => void = () => {};
    const late = new Promise<RailAnswer>((_resolve, reject) => (failLate = reject));
    const reading = refreshRail(clientOf(late));
    clearRail();
    failLate(new ApiError('NETWORK', 0));
    await reading;
    expect(get(railRead).state).toBe('loading');
    expect(railFailures.list).toEqual([]);
  });
});
