import { afterEach, describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors';
import type { Compatibility } from '../api/types';
import {
  rememberAcknowledgement,
  reportTotals,
  sortRefusal,
  takeAcknowledgement,
} from './activation';

/** What the review of an activation knows of the report and of the refusals of the activation (UC-KND-4). */
afterEach(() => window.sessionStorage.clear());

const REPORT: Compatibility = {
  category: 'test-note',
  draft: { at: 'x' },
  base: null,
  kinds: [
    {
      id: 'a',
      repository: 'r',
      checked: 3,
      failing: [],
      failingTotal: 2,
      released: [],
      releasedTotal: 1,
    },
    {
      id: 'b',
      repository: 'r',
      checked: 0,
      failing: [],
      failingTotal: 1,
      released: [],
      releasedTotal: 4,
    },
  ],
};

describe('the report', () => {
  it('counts the documents that would fail, over every changed document type', () => {
    expect(reportTotals(REPORT)).toEqual({ failing: 3, released: 5 });
    expect(reportTotals({ ...REPORT, kinds: [] })).toEqual({ failing: 0, released: 0 });
    expect(reportTotals(null)).toEqual({ failing: 0, released: 0 });
  });
});

describe('the refusals of the activation', () => {
  it('ask for a confirmation where saved documents would fail, with the counts of the server', () => {
    expect(
      sortRefusal(new ApiError('DOCUMENTS_WOULD_FAIL', 409, [], { failing: 1, released: 2 })),
    ).toEqual({ kind: 'confirm', failing: 1, released: 2 });
    expect(sortRefusal(new ApiError('DOCUMENTS_WOULD_FAIL', 409, [], { failing: 'x' }))).toEqual({
      kind: 'confirm',
      failing: 0,
      released: 0,
    });
  });

  it('name the version that came first, when the server names it', () => {
    const active = { commit: '4c8d0e1', at: 't', by: { pseudonym: 'p', name: 'Lea Brandt' } };
    expect(sortRefusal(new ApiError('OVERTAKEN', 409, [], { active }))).toEqual({
      kind: 'overtaken',
      active,
    });
    expect(sortRefusal(new ApiError('OVERTAKEN', 409, [], {}))).toEqual({
      kind: 'overtaken',
      active: null,
    });
  });

  it('keep the problems of an invalid draft, and sort the others by their outcome', () => {
    const problems = [{ file: 'a', line: 1, column: 1, severity: 'error', code: 'SYNTAX' }];
    expect(sortRefusal(new ApiError('CATEGORY_INVALID', 422, [], { problems }))).toEqual({
      kind: 'invalid',
      problems,
    });
    expect(sortRefusal(new ApiError('CATEGORY_INVALID', 422, [], {}))).toEqual({
      kind: 'invalid',
      problems: [],
    });
    expect(sortRefusal(new ApiError('CHANGED_SINCE_REVIEW', 409)).kind).toBe('changed');
    expect(sortRefusal(new ApiError('NO_DRAFT', 409)).kind).toBe('no-draft');
    expect(sortRefusal(new ApiError('NO_CHANGES', 409)).kind).toBe('no-changes');
    expect(sortRefusal(new ApiError('DELIVERED', 409)).kind).toBe('delivered');
    expect(sortRefusal(new ApiError('GIT_UNAVAILABLE', 503)).kind).toBe('git');
    expect(sortRefusal(new ApiError('REJECTED', 502)).kind).toBe('other');
  });
});

describe('the acknowledgement across the detour of a step-up', () => {
  it('is kept for exactly the draft that was reviewed, and used up when it is taken', () => {
    expect(takeAcknowledgement('test-note', 'a')).toBe(false);
    rememberAcknowledgement('test-note', 'a');
    expect(takeAcknowledgement('test-note', 'b')).toBe(false);
    rememberAcknowledgement('test-note', 'a');
    expect(takeAcknowledgement('test-note', 'a')).toBe(true);
    expect(takeAcknowledgement('test-note', 'a')).toBe(false);
  });

  it('is used up also when there is no draft to review', () => {
    rememberAcknowledgement('test-note', 'a');
    expect(takeAcknowledgement('test-note', null)).toBe(false);
    expect(takeAcknowledgement('test-note', 'a')).toBe(false);
  });

  it('is lost quietly where the storage is refused', () => {
    const spy = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new Error('refused');
      },
      configurable: true,
    });
    try {
      expect(() => rememberAcknowledgement('c', 'a')).not.toThrow();
      expect(takeAcknowledgement('c', 'a')).toBe(false);
    } finally {
      if (spy) Object.defineProperty(window, 'sessionStorage', spy);
    }
  });
});
