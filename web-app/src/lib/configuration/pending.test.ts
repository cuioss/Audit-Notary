import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../api/types';
import { PENDING_KEY, personOf, rememberEdit, takeEdit } from './pending';

/** The person who types. */
const ME = 'p-noor';

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

/** The edit that waits for the confirmation of the identity. */
describe('the kept edit', () => {
  it('is taken back once, for the commit it was typed on', () => {
    expect(rememberEdit('d41c7a9', { fetch: { interval: 'PT1M' } }, ME)).toBe(true);
    expect(takeEdit('d41c7a9', ME)).toEqual({
      kind: 'restored',
      value: { fetch: { interval: 'PT1M' } },
    });
    // The note is used up.
    expect(takeEdit('d41c7a9', ME)).toEqual({ kind: 'none' });
  });

  it('is told as stale where the configuration moved meanwhile', () => {
    rememberEdit('d41c7a9', { a: 1 }, ME);
    expect(takeEdit('a19e3d4', ME)).toEqual({ kind: 'stale' });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it('is the empty head for an installation without a commit', () => {
    rememberEdit(null, { a: 1 }, ME);
    expect(takeEdit(null, ME)).toEqual({ kind: 'restored', value: { a: 1 } });
  });

  it('is never given back to another person, and is used up all the same', () => {
    rememberEdit('d41c7a9', { a: 1 }, ME);
    expect(takeEdit('d41c7a9', 'p-sam')).toEqual({ kind: 'none' });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
    expect(takeEdit('d41c7a9', ME)).toEqual({ kind: 'none' });
  });

  it('names the person by the pseudonym, and nobody without one: a name is no identity', () => {
    const session = (pseudonym: string | null) =>
      ({ user: { pseudonym, name: 'Noor Haddad' } }) as Session;
    expect(personOf(session('p-noor'))).toBe('p-noor');
    expect(personOf(session(null))).toBe('');
    expect(personOf(null)).toBe('');
  });

  it('keeps nothing for nobody, and gives nothing back to nobody', () => {
    expect(rememberEdit('d41c7a9', { a: 1 }, '')).toBe(false);
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ head: 'd41c7a9', person: '', value: { a: 1 } }),
    );
    expect(takeEdit('d41c7a9', '')).toEqual({ kind: 'none' });
  });

  it('ignores a note that is not an edit', () => {
    window.sessionStorage.setItem(PENDING_KEY, 'not json');
    expect(takeEdit('x', ME)).toEqual({ kind: 'none' });
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ head: 1, value: {} }));
    expect(takeEdit('x', ME)).toEqual({ kind: 'none' });
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ head: '', person: ME, value: [] }));
    expect(takeEdit(null, ME)).toEqual({ kind: 'none' });
  });

  it('survives a storage that refuses', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    // The page learns that the edit is kept nowhere, so that it still asks before the person leaves.
    expect(rememberEdit('x', {}, ME)).toBe(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(takeEdit('x', ME)).toEqual({ kind: 'none' });
  });
});
