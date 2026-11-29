import { afterEach, describe, expect, it, vi } from 'vitest';
import { PENDING_KEY, rememberEdit, takeEdit } from './pending';

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

/** The edit that waits for the confirmation of the identity. */
describe('the kept edit', () => {
  it('is taken back once, for the commit it was typed on', () => {
    expect(rememberEdit('d41c7a9', { fetch: { interval: 'PT1M' } })).toBe(true);
    expect(takeEdit('d41c7a9')).toEqual({
      kind: 'restored',
      value: { fetch: { interval: 'PT1M' } },
    });
    // The note is used up.
    expect(takeEdit('d41c7a9')).toEqual({ kind: 'none' });
  });

  it('is told as stale where the configuration moved meanwhile', () => {
    rememberEdit('d41c7a9', { a: 1 });
    expect(takeEdit('a19e3d4')).toEqual({ kind: 'stale' });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it('is the empty head for an installation without a commit', () => {
    rememberEdit(null, { a: 1 });
    expect(takeEdit(null)).toEqual({ kind: 'restored', value: { a: 1 } });
  });

  it('ignores a note that is not an edit', () => {
    window.sessionStorage.setItem(PENDING_KEY, 'not json');
    expect(takeEdit('x')).toEqual({ kind: 'none' });
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ head: 1, value: {} }));
    expect(takeEdit('x')).toEqual({ kind: 'none' });
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify({ head: '', value: [] }));
    expect(takeEdit(null)).toEqual({ kind: 'none' });
  });

  it('survives a storage that refuses', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    // The page learns that the edit is kept nowhere, so that it still asks before the person leaves.
    expect(rememberEdit('x', {})).toBe(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(takeEdit('x')).toEqual({ kind: 'none' });
  });
});
