import { describe, expect, it } from 'vitest';
import {
  catalogReference,
  isTagReference,
  isTypedLink,
  parseCatalogReference,
  referenceId,
} from './reference';

/**
 * The texts the library's `TypedLinkTest` reads as a link
 * (https://github.com/cuioss/git-document-repository/blob/main/git-store/src/test/java/de/cuioss/git/document/store/TypedLinkTest.java),
 * the id of a document a ULID as the library generates one.
 */
const ACCEPTED = [
  'register/assessment/01JH0000000000000000000000',
  'register/risk/R_-042',
  'isms/assessment/01JH0000000000000000000000/practice/sm/finding/F_1',
  'catalogs/team/payments',
];

/** The texts the same test refuses, its table `malformed` and its cases of the form with a colon. */
const REFUSED = [
  '',
  'payments',
  'team/payments',
  'team:payments',
  'register:risk/R-042',
  'register:risk/R-042#part',
  'catalogs/team',
  'catalogs/team/payments/role/lead',
  'catalogs/team/payments/',
  'register/risk/R-042/v1',
  'register/risk/R-042/',
  'catalogs//payments',
  'catalogs/Team/payments',
  'catalogs/te am/payments',
  'catalogs/team/',
  'catalogs/team/pay ments',
  'catalogs/team/payments#part',
  'catalogs/team/pay.ments',
  'catalogs/team/pay:ments',
  'catalogs/team/pay\u0007ments',
  '/risk/R-042',
  'Register/risk/R-042',
  'register:x/risk/R-042',
  'register//R-042',
  'register/Risk/R-042',
  'register/ri.sk/R-042',
  'register/risk/',
  'register/risk/R-042#part',
  'register/risk/R\t042',
  'register/risk/R-042/Practice/sm',
  'register/risk/R-042//sm',
  'register/risk/R-042/practice/',
  'register/risk/R-042/practice/s.m',
];

describe('the reference module (GDR-STORE-28)', () => {
  it.each(ACCEPTED)('reads %j as a link, as the library does', (text) => {
    expect(isTypedLink(text)).toBe(true);
  });

  it.each(REFUSED)('refuses %j, as the library does', (text) => {
    expect(isTypedLink(text)).toBe(false);
    expect(isTagReference(text)).toBe(false);
    expect(parseCatalogReference(text)).toBeNull();
  });

  it('refuses a line end after the id, which a pattern that ends at `$` alone would pass', () => {
    expect(isTypedLink('catalogs/team/payments\n')).toBe(false);
    expect(isTypedLink('register/risk/R-042\n')).toBe(false);
  });

  it('takes a link to a catalog entry for a tag, and no link to a document', () => {
    expect(isTagReference('catalogs/team/payments')).toBe(true);
    expect(isTagReference('catalogs/company/gip')).toBe(true);
    expect(isTagReference('register/risk/R-042')).toBe(false);
    expect(isTypedLink('catalogs/risk/R-042/practice/sm')).toBe(false);
  });

  it('reads the catalog and the id of a link to a catalog entry', () => {
    expect(parseCatalogReference('catalogs/team/payments')).toEqual({
      catalog: 'team',
      id: 'payments',
    });
    expect(parseCatalogReference('catalogs/data-class/Secret_1')).toEqual({
      catalog: 'data-class',
      id: 'Secret_1',
    });
    expect(parseCatalogReference('register/risk/R-042')).toBeNull();
  });

  it('writes a link to a catalog entry in the form it reads', () => {
    const written = catalogReference('team', 'payments');

    expect(written).toBe('catalogs/team/payments');
    expect(parseCatalogReference(written)).toEqual({ catalog: 'team', id: 'payments' });
  });

  it('names the id of a link to a catalog entry, and a text that is none by itself', () => {
    expect(referenceId('catalogs/company/gip')).toBe('gip');
    expect(referenceId('company:gip')).toBe('company:gip');
    expect(referenceId('gip')).toBe('gip');
  });
});
