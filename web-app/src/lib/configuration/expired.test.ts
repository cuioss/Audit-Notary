import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DueItem } from '../api/types';
import { formatString } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import { isExpired, rememberDeletion, retentionWords, takeDeletion } from './expired';

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

const messages = loadMessages('en');
const t = (key: string, params?: Record<string, string | number>) =>
  formatString(messages[key] ?? key, params, 'en');

const ITEM: DueItem = {
  kind: 'expired',
  lens: 'settings',
  title: 'Repository isms-incidents-2018',
  address: null,
  due: '2025-12-31',
  repository: 'isms-incidents-2018',
  retention: 'P7Y',
  basis: 'YEAR_END',
  startedOn: '2018-12-31',
};

/** The expired repository of the Due list (UC-OPS-4). */
describe('an expired repository', () => {
  it('is the end of a retention with every member the contract names', () => {
    expect(isExpired(ITEM)).toBe(true);
    expect(isExpired({ ...ITEM, repository: undefined })).toBe(false);
    expect(isExpired({ ...ITEM, basis: undefined })).toBe(false);
    expect(isExpired({ ...ITEM, kind: 'deadline' })).toBe(false);
  });

  it('words the retention by what it counts from', () => {
    if (!isExpired(ITEM)) throw new Error('not expired');
    expect(retentionWords(ITEM, 'en', t)).toBe('Kept for 7 years from the end of 2018.');
    expect(
      retentionWords(
        { ...ITEM, retention: 'P1Y', basis: 'CREATION', startedOn: '2025-03-14' },
        'en',
        t,
      ),
    ).toBe('Kept for 1 year from March 14, 2025, the day it was created.');
    // A retention that is none of the periods stays as it was written.
    expect(retentionWords({ ...ITEM, retention: 'later' }, 'en', t)).toContain('later');
  });

  it('keeps the repository asked about while the app leaves for the identity, once', () => {
    rememberDeletion('pilot-notes');
    expect(takeDeletion()).toBe('pilot-notes');
    expect(takeDeletion()).toBeNull();
  });

  it('survives a storage that refuses', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(() => rememberDeletion('x')).not.toThrow();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(takeDeletion()).toBeNull();
  });
});
