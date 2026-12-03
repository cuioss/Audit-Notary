import { describe, expect, it } from 'vitest';
import { messagesStore } from '../i18n';
import {
  EVERY_PLACE,
  effectiveErrors,
  errorKey,
  errorKeyOf,
  isAffectedBy,
  isWithin,
  placeOf,
} from './fieldErrors';
import { loadMessages } from '../../test/catalogue-fixture';
import { useMessages } from './testkit';
import { BROWSER_CODES, SERVER_CODES } from './validate';

describe('which errors the form shows', () => {
  const browser = [
    { pointer: '/title', code: 'MIN_LENGTH' },
    { pointer: '/closed', code: 'FORMAT' },
  ];
  const server = [{ pointer: '/related', code: 'REFERENCE_NOT_FOUND' }];

  it('shows the errors of the browser at the places left until the server has answered', () => {
    expect(effectiveErrors(null, browser, [], ['/title', '/closed'])).toEqual(browser);
  });

  it('shows no error of the browser at a place the person has not left', () => {
    expect(effectiveErrors(null, browser, [], [])).toEqual([]);
    expect(effectiveErrors(null, browser, [], ['/title'])).toEqual([
      { pointer: '/title', code: 'MIN_LENGTH' },
    ]);
  });

  it('shows the error of the browser at, above or below a place left', () => {
    const nested = [
      { pointer: '/actions/1/what', code: 'MAX_LENGTH' },
      { pointer: '/actions', code: 'MIN_ITEMS' },
      { pointer: '/other', code: 'TYPE' },
    ];
    expect(effectiveErrors(null, nested, [], ['/actions/1'])).toEqual(nested.slice(0, 2));
  });

  it('shows every error of the browser when every place counts as left', () => {
    expect(effectiveErrors(null, browser, [], EVERY_PLACE)).toEqual(browser);
  });

  it('replaces the errors of the browser with the server verdict, and checks a changed field again', () => {
    expect(effectiveErrors(server, browser, [], EVERY_PLACE)).toEqual(server);
    expect(effectiveErrors(server, browser, ['/title'], ['/title'])).toEqual([
      ...server,
      { pointer: '/title', code: 'MIN_LENGTH' },
    ]);
  });

  it('shows no checked-again error of the browser after a verdict at a changed place not left', () => {
    expect(effectiveErrors(server, browser, ['/title'], [])).toEqual(server);
    expect(effectiveErrors(server, browser, ['/title'], ['/closed'])).toEqual(server);
  });

  it('tells which places a change makes stale', () => {
    expect(isWithin('/actions', '/actions/1/what')).toBe(true);
    expect(isWithin('/actions', '/actionsx')).toBe(false);
    expect(isAffectedBy('/actions/1', '/actions')).toBe(true);
    expect(isAffectedBy('/actions', '/actions/1/what')).toBe(true);
    expect(isAffectedBy('/actions/0', '/actions/1/what')).toBe(false);
  });

  it('places an error at the nearest field of the form, or nowhere', () => {
    const known = new Set(['', '/a', '/a/b']);
    expect(placeOf('/a/b', known)).toBe('/a/b');
    expect(placeOf('/a/b/c/d', known)).toBe('/a/b');
    expect(placeOf('/x', known)).toBeNull();
    expect(placeOf('', known)).toBeNull();
  });

  it('names the text of a code, and falls back to the general one for a code it has no text for', () => {
    useMessages('en');
    expect(errorKey('MAX_LENGTH')).toBe('form.error.max-length');
    expect(errorKey('REFERENCE_NOT_FOUND')).toBe('form.error.reference-not-found');
    expect(errorKey('SOMETHING_NEW')).toBe('form.error.invalid');
    messagesStore.set({});
    expect(errorKey('MAX_LENGTH')).toBe('form.error.invalid');
  });

  it('has a text in both languages for every code the form knows', () => {
    for (const lang of ['en', 'de'] as const) {
      const messages = loadMessages(lang);
      for (const code of [...BROWSER_CODES, ...SERVER_CODES]) {
        const key = errorKeyOf(code);
        expect(Object.hasOwn(messages, key), `${lang} ${key}`).toBe(true);
      }
      expect(Object.hasOwn(messages, 'form.error.invalid')).toBe(true);
    }
  });
});
