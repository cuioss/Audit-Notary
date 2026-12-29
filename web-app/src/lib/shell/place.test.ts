import { get } from 'svelte/store';
import { afterEach, describe, expect, it } from 'vitest';
import { railOf } from '../../test/rail-fixture';
import { parseAddress } from '../routes';
import { session } from '../stores/app';
import { clearRail, railRead } from '../stores/rail';
import { answerOf, lensName, placeOf, unseenElement } from './place';
import * as threatAddresses from '../threats/model';
import * as ismsModel from '../isms/model';

/** Where an address stands: its entry in the rail, its title, its first step, and whether it answers (AUN-WEB-3). */
const place = (pathname: string) => get(placeOf)(parseAddress(pathname));

afterEach(() => {
  session.set(null);
  unseenElement.set(null);
});

describe('the place of an address', () => {
  it('is the entry of its module, with the name of the display descriptor as title and first step', () => {
    expect(place('/incident-reports/year/2026')).toEqual({
      answer: 'view',
      entry: 'incident-reports',
      title: 'Incident reports',
      root: { name: 'Incident reports', href: '/incident-reports' },
    });
  });

  it('is the entry of its document category, below the documents', () => {
    expect(place('/test-note')).toEqual({
      answer: 'view',
      entry: 'test-note',
      title: 'Documents',
      root: { name: 'Documents', href: '/categories' },
    });
    expect(place('/categories').entry).toBeNull();
  });

  it('answers as an unknown address once the documents view found no element the person can see', () => {
    const unknown = { answer: 'unknown', entry: null, title: 'Address not found', root: null };
    unseenElement.set('nothing-like-it');
    expect(place('/nothing-like-it')).toEqual(unknown);
    expect(place('/nothing-like-it/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B')).toEqual(unknown);
    expect(place('/nothing-like-it/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B/release')).toEqual(unknown);
    // Another element keeps its place, and so do the definitions, which name the category as a parameter too.
    expect(place('/test-note').entry).toBe('test-note');
    expect(place('/categories/nothing-like-it/edit').answer).toBe('view');
    unseenElement.set(null);
    expect(place('/nothing-like-it').answer).toBe('view');
  });

  it('is a fixed lens, or no entry at all', () => {
    expect(place('/')).toEqual({
      answer: 'view',
      entry: 'due',
      title: 'Due',
      root: { name: 'Due', href: '/' },
    });
    expect(place('/welcome')).toMatchObject({ answer: 'view', entry: null, root: null });
    expect(place('/no/such/address/at-all')).toEqual({
      answer: 'unknown',
      entry: null,
      title: 'Address not found',
      root: null,
    });
  });

  it('is unknown for every address of a module that is switched off, and says nothing of the module', async () => {
    railRead.set({ state: 'ready', list: await railOf('rail-module-off.json') });
    for (const address of ['/threat-models', threatAddresses.serviceAddress('payment-api')]) {
      expect(place(address)).toEqual(place('/no/such/address/at-all'));
    }
    expect(place('/isms').answer).toBe('view');
  });

  it('is unknown for a module the user may not read', async () => {
    const rights = [{ repository: 'samm-assessments', actions: ['read'] }];
    railRead.set({ state: 'ready', list: await railOf('rail.json', rights) });
    expect(place('/isms').answer).toBe('unknown');
    expect(place('/samm').answer).toBe('view');
  });

  it('waits for the first read of the list, and answers with the view when it failed', () => {
    clearRail();
    expect(place('/samm')).toEqual({
      answer: 'pending',
      entry: 'samm',
      title: 'Loading…',
      root: null,
    });
    expect(place('/catalogs').answer).toBe('view');
    railRead.set({ state: 'failed', list: null });
    expect(place('/samm')).toMatchObject({ answer: 'view', title: 'SAMM' });
  });

  it('answers with its view for a session without a right, which the page tells in place of every view', async () => {
    railRead.set({ state: 'ready', list: await railOf('rail.json', []) });
    session.set({
      user: { pseudonym: 'p', name: 'Alex Example' },
      rights: [],
      csrfToken: 't',
      firstLoginRequired: false,
    });
    expect(get(answerOf)('samm')).toBe('view');
    // The list names no module to this session, so the page is named by what it says.
    expect(place('/samm')).toEqual({ answer: 'view', entry: null, title: 'No access', root: null });
  });
});

describe('the name of the lens of a due item', () => {
  it('is the one of the module, of the fixed lens, or of the document category its address names', () => {
    expect(get(lensName)('incidents', '/incident-reports/year/2026')).toBe('Incident reports');
    expect(get(lensName)('isms', ismsModel.REGISTER_ADDRESS)).toBe('ISMS');
    expect(get(lensName)('settings', '/settings')).toBe('Settings');
    expect(get(lensName)('categories', '/test-note?at=v1')).toBe('Test notes');
    expect(get(lensName)('categories', '/categories')).toBe('Documents');
    expect(get(lensName)('categories', null)).toBe('Documents');
  });
});
