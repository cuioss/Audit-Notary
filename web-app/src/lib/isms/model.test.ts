import { describe, expect, it } from 'vitest';
import type { Revision } from '../api/types';
import { parseHref } from '../routes';
import {
  DOCUMENT_KINDS,
  ISMS_DOCUMENTS,
  compareAddress,
  documentAddress,
  documentsAddress,
  isDocumentKind,
  neighbourPairs,
  newDocumentAddress,
  releaseAddress,
  releasesOf,
  reviewOf,
} from './model';
import { NOOR_HADDAD } from '../test/personIds';

/**
 * What the lens ISMS knows of its documents: the addresses, the releases and the pairs of them, the review date. The present
 * is always handed in, never read from the clock (the day of the mock is 2026-11-26).
 */
const ID = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
const TODAY = new Date('2026-11-26T10:00:00Z');

/** @returns a revision of the list, newest first as the server lists them */
function revision(ref: string, kind: Revision['kind'], tag: string | null = null): Revision {
  return {
    ref,
    commit: ref,
    kind,
    tag,
    version: 1,
    at: '2026-01-01T00:00:00Z',
    by: { pseudonym: NOOR_HADDAD, name: 'Noor Haddad' },
  };
}

describe('the category', () => {
  it('has the four document types of isms-core and is no generic category', () => {
    expect(DOCUMENT_KINDS).toEqual(['policy', 'isms-scope', 'audit-report', 'management-review']);
    expect(ISMS_DOCUMENTS.generic).toBe(false);
    expect(ISMS_DOCUMENTS.kinds.map((kind) => kind.repository)).toEqual(
      DOCUMENT_KINDS.map(() => 'isms-core'),
    );
  });

  it('knows a document type, and the risk is none of them', () => {
    expect(isDocumentKind('policy')).toBe(true);
    expect(isDocumentKind('risk')).toBe(false);
    expect(isDocumentKind(null)).toBe(false);
    expect(isDocumentKind(undefined)).toBe(false);
  });
});

describe('the addresses', () => {
  it.each([
    [documentsAddress(), '/isms/documents'],
    [documentsAddress(null), '/isms/documents'],
    [documentsAddress('policy'), '/isms/policy'],
    [newDocumentAddress(), '/isms/new'],
    [newDocumentAddress(null), '/isms/new'],
    [newDocumentAddress('isms-scope'), '/isms/isms-scope/new'],
    [documentAddress('policy', ID), `/isms/policy/${ID}`],
    [documentAddress('policy', ID, 'v2'), `/isms/policy/${ID}?at=v2`],
    [documentAddress('policy', ID, null), `/isms/policy/${ID}`],
    [documentAddress('audit-report', ID), `/isms/audit-report/${ID}`],
    [releaseAddress('policy', ID), `/isms/policy/${ID}/release`],
    [compareAddress('policy', ID), `/isms/policy/${ID}/compare`],
    [compareAddress('policy', ID, 'v1', 'v2'), `/isms/policy/${ID}/compare?from=v1&to=v2`],
    [compareAddress('policy', ID, 'v2'), `/isms/policy/${ID}/compare?from=v2`],
    [
      compareAddress('management-review', ID, 'v1', 'v2'),
      `/isms/management-review/${ID}/compare?from=v1&to=v2`,
    ],
  ])('writes %s', (written, expected) => {
    expect(written).toBe(expected);
  });

  it('reads every address it writes back to its route', () => {
    expect(parseHref(documentsAddress())).toEqual({ route: 'isms.documents', params: {} });
    expect(parseHref(documentsAddress('policy'))).toEqual({
      route: 'isms.documents.type',
      params: { type: 'policy' },
    });
    expect(parseHref(newDocumentAddress())).toEqual({ route: 'isms.documents.new', params: {} });
    expect(parseHref(newDocumentAddress('policy'))).toEqual({
      route: 'isms.documents.type.new',
      params: { type: 'policy' },
    });
    expect(parseHref(documentAddress('policy', ID))).toEqual({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: ID },
    });
    expect(parseHref(documentAddress('policy', ID, 'v2'))).toEqual({
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: ID },
      query: { at: 'v2' },
    });
    expect(parseHref(compareAddress('policy', ID))).toEqual({
      route: 'isms.document.compare',
      params: { type: 'policy', ismsdocument: ID },
    });
    expect(parseHref(compareAddress('policy', ID, 'v1', 'v2'))).toEqual({
      route: 'isms.document.compare',
      params: { type: 'policy', ismsdocument: ID },
      query: { from: 'v1', to: 'v2' },
    });
    expect(parseHref(releaseAddress('policy', ID))).toEqual({
      route: 'isms.document.release',
      params: { type: 'policy', ismsdocument: ID },
    });
  });

  it.each(DOCUMENT_KINDS)('reads the addresses of the type %s back to the type', (kind) => {
    expect(parseHref(documentsAddress(kind))?.params).toEqual({ type: kind });
    expect(parseHref(newDocumentAddress(kind))?.params).toEqual({ type: kind });
    expect(parseHref(documentAddress(kind, ID))?.params).toEqual({ type: kind, ismsdocument: ID });
  });

  it('keeps `new` apart from a document', () => {
    expect(parseHref('/isms/new')?.route).toBe('isms.documents.new');
    expect(parseHref('/isms/policy/new')?.route).toBe('isms.documents.type.new');
  });
});

describe('the releases of a document', () => {
  const list = [
    revision('a0879b6', 'submit'),
    revision('v3', 'release', `policies/${ID}/v3`),
    revision('6a8c177', 'save'),
    revision('v2', 'release', `policies/${ID}/v2`),
    revision('v1', 'release', `policies/${ID}/v1`),
    revision('88f2501', 'create'),
  ];

  it('picks the releases out of the revisions, newest first', () => {
    expect(releasesOf(list).map((entry) => entry.ref)).toEqual(['v3', 'v2', 'v1']);
    expect(releasesOf(null)).toEqual([]);
  });

  it('pairs neighbouring releases, the newest pair first', () => {
    expect(neighbourPairs(releasesOf(list)).map((pair) => [pair.from.ref, pair.to.ref])).toEqual([
      ['v2', 'v3'],
      ['v1', 'v2'],
    ]);
  });

  it('has no pair for fewer than two releases', () => {
    expect(neighbourPairs([])).toEqual([]);
    expect(neighbourPairs(releasesOf(list).slice(0, 1))).toEqual([]);
  });
});

describe('the review date', () => {
  it('is overdue before today, with the days that passed', () => {
    expect(reviewOf('2026-11-18', TODAY)).toEqual({
      date: '2026-11-18',
      standing: 'overdue',
      days: -8,
    });
  });

  it('is due soon today and up to thirty days ahead, and fine after that', () => {
    expect(reviewOf('2026-11-26', TODAY)?.standing).toBe('due-soon');
    expect(reviewOf('2026-12-26', TODAY)).toMatchObject({ standing: 'due-soon', days: 30 });
    expect(reviewOf('2026-12-27', TODAY)).toMatchObject({ standing: 'ok', days: 31 });
  });

  it('keeps the days that exist, the leap day among them', () => {
    expect(reviewOf('2028-02-29', TODAY)).toMatchObject({ date: '2028-02-29' });
    expect(reviewOf('2026-12-31', TODAY)).toMatchObject({ date: '2026-12-31', standing: 'ok' });
  });

  it('has none for a document without a date or with something else', () => {
    expect(reviewOf(undefined, TODAY)).toBeNull();
    expect(reviewOf(null, TODAY)).toBeNull();
    expect(reviewOf('', TODAY)).toBeNull();
    expect(reviewOf('soon', TODAY)).toBeNull();
    expect(reviewOf('2026-13-45', TODAY)).toBeNull();
    // Parsed, these are another day (2026-03-02, 2026-04-01): the day the person wrote is none.
    expect(reviewOf('2026-02-30', TODAY)).toBeNull();
    expect(reviewOf('2026-04-31', TODAY)).toBeNull();
    expect(reviewOf('2027-02-29', TODAY)).toBeNull();
    expect(reviewOf(20261126, TODAY)).toBeNull();
  });
});
