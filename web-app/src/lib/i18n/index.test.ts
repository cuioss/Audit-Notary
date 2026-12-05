import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import {
  CATALOGUE_STORAGE_PREFIX,
  catalogueReady,
  LOCALE_STORAGE_KEY,
  currentLocale,
  detectInitialLocale,
  hasMessage,
  humanizeKey,
  initI18n,
  isLocale,
  loadCachedCatalogue,
  messagesStore,
  persistCatalogue,
  setLocale,
  storedLocale,
  t,
  translate,
  watchStoredLocale,
} from './index';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('translation', () => {
  it('translates with parameters', () => {
    expect(get(t)('due.due-on', { date: 'today' })).toBe('Due today');
    expect(translate('lens.samm')).toBe('SAMM');
    expect(hasMessage('lens.samm')).toBe(true);
  });

  it('shows a readable form of a missing key and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(get(t)('missing.some_key')).toBe('Some key');
    get(t)('missing.some_key');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(humanizeKey('')).toBe('?');
  });

  it('reports nothing missing before a catalogue is loaded', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    messagesStore.set({});
    expect(get(catalogueReady)).toBe(false);
    expect(get(t)('missing.before_load')).toBe('Before load');
    expect(warn).not.toHaveBeenCalled();
  });

  it('writes the count of a plural in the number format of the language the app shows', () => {
    messagesStore.set({ 'test.count': '{count, plural, one{# entry} other{# entries}}' });
    currentLocale.set('en');
    expect(get(t)('test.count', { count: 1234 })).toBe('1,234 entries');
    currentLocale.set('de');
    expect(get(t)('test.count', { count: 1234 })).toBe('1.234 entries');
    currentLocale.set('en');
  });

  it('knows its languages', () => {
    expect(isLocale('de')).toBe(true);
    expect(isLocale('fr')).toBe(false);
  });
});

describe('the cache', () => {
  it('keeps one catalogue per language and version, dropping other versions', async () => {
    vi.spyOn(apiClient, 'getMessages').mockRejectedValue(new Error('offline'));
    await initI18n('1.0');
    persistCatalogue('en', { a: 'old' });
    await initI18n('2.0');
    persistCatalogue('en', { a: 'new' });
    expect(localStorage.getItem(`${CATALOGUE_STORAGE_PREFIX}en@1.0`)).toBeNull();
    expect(loadCachedCatalogue('en')).toEqual({ a: 'new' });
  });

  it('ignores an unreadable cache entry', async () => {
    vi.spyOn(apiClient, 'getMessages').mockRejectedValue(new Error('offline'));
    await initI18n('3.0');
    localStorage.setItem(`${CATALOGUE_STORAGE_PREFIX}en@3.0`, '{broken');
    expect(loadCachedCatalogue('en')).toBeNull();
    localStorage.setItem(`${CATALOGUE_STORAGE_PREFIX}en@3.0`, '{"a": 1}');
    expect(loadCachedCatalogue('en')).toBeNull();
  });

  it('caches nothing without a version', async () => {
    vi.spyOn(apiClient, 'getMessages').mockResolvedValue({ a: 'b' });
    await initI18n(null);
    expect(loadCachedCatalogue('en')).toBeNull();
  });
});

describe('initI18n and setLocale', () => {
  it('shows the cached catalogue, then the server catalogue', async () => {
    vi.spyOn(apiClient, 'getMessages').mockResolvedValue({ 'lens.due': 'Server' });
    await initI18n('4.0');
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Server' });
    expect(loadCachedCatalogue('en')).toEqual({ 'lens.due': 'Server' });
  });

  it('keeps the cached catalogue when the server cannot be reached', async () => {
    const getMessages = vi.spyOn(apiClient, 'getMessages').mockResolvedValue({ x: 'cached' });
    await initI18n('5.0');
    getMessages.mockRejectedValue(new Error('offline'));
    messagesStore.set({});
    await initI18n('5.0');
    expect(get(messagesStore)).toEqual({ x: 'cached' });
  });

  it('switches the language, remembers it, and sets the document language', async () => {
    vi.spyOn(apiClient, 'getMessages').mockResolvedValue({ 'lens.due': 'Fällig' });
    expect(await setLocale('de')).toBe(true);
    expect(get(currentLocale)).toBe('de');
    expect(document.documentElement.lang).toBe('de');
    expect(storedLocale()).toBe('de');
    expect(detectInitialLocale()).toBe('de');
  });

  it('keeps the language when the texts cannot be loaded', async () => {
    vi.spyOn(apiClient, 'getMessages').mockRejectedValue(new Error('offline'));
    expect(await setLocale('de')).toBe(false);
    expect(get(currentLocale)).toBe('en');
  });

  it('shows and stores the language chosen last when the first answer arrives last (UA-077)', async () => {
    const answers = new Map<string, (messages: Record<string, string>) => void>();
    vi.spyOn(apiClient, 'getMessages').mockImplementation(
      (locale) =>
        new Promise((resolve) => {
          answers.set(locale, resolve);
        }),
    );

    const first = setLocale('de');
    const second = setLocale('en');
    answers.get('en')?.({ 'lens.due': 'Due' });
    expect(await second).toBe(true);
    answers.get('de')?.({ 'lens.due': 'Fällig' });
    expect(await first).toBe(false);

    expect(get(currentLocale)).toBe('en');
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Due' });
    expect(storedLocale()).toBe('en');
  });

  it('keeps the earlier switch standing when a later switch cannot load its texts', async () => {
    // No cached catalogue may stand in for the failed load.
    localStorage.clear();
    currentLocale.set('en');
    let answerGerman: (messages: Record<string, string>) => void = () => {};
    vi.spyOn(apiClient, 'getMessages').mockImplementation((locale) =>
      locale === 'de'
        ? new Promise((resolve) => {
            answerGerman = resolve;
          })
        : Promise.reject(new Error('offline')),
    );

    const first = setLocale('de');
    expect(await setLocale('en')).toBe(false);
    answerGerman({ 'lens.due': 'Fällig' });

    expect(await first).toBe(true);
    expect(get(currentLocale)).toBe('de');
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Fällig' });
    expect(storedLocale()).toBe('de');
    localStorage.removeItem(LOCALE_STORAGE_KEY);
    currentLocale.set('en');
  });

  it('starts in German for a German browser without a stored choice', () => {
    vi.stubGlobal('navigator', { language: 'de-DE' });
    expect(detectInitialLocale()).toBe('de');
    localStorage.setItem(LOCALE_STORAGE_KEY, 'xx');
    expect(storedLocale()).toBeNull();
  });
});

describe('a language chosen in another tab', () => {
  afterEach(() => {
    localStorage.removeItem(LOCALE_STORAGE_KEY);
  });

  it('is shown without being stored again, until the listener is removed', async () => {
    const getMessages = vi
      .spyOn(apiClient, 'getMessages')
      .mockResolvedValue({ 'lens.due': 'Fällig' });
    currentLocale.set('en');
    // A StorageEvent does not change the storage of jsdom: the other tab's write is the stored value.
    localStorage.setItem(LOCALE_STORAGE_KEY, 'de');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const stop = watchStoredLocale();

    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'de' }));
    await vi.waitFor(() => expect(get(currentLocale)).toBe('de'));
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Fällig' });
    expect(setItem).not.toHaveBeenCalledWith(LOCALE_STORAGE_KEY, expect.anything());

    stop();
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'en' }));
    expect(getMessages).toHaveBeenCalledTimes(1);
    expect(get(currentLocale)).toBe('de');
    setItem.mockRestore();
    currentLocale.set('en');
  });

  it('shows the language stored now when a delayed notification tells of an older one', async () => {
    const getMessages = vi
      .spyOn(apiClient, 'getMessages')
      .mockImplementation((locale) =>
        Promise.resolve(locale === 'de' ? { 'lens.due': 'Fällig' } : { 'lens.due': 'Due' }),
      );
    currentLocale.set('de');
    // Another tab wrote `de`, but this tab chose `en` afterwards and stored it; the notification of `de` is still queued.
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const stop = watchStoredLocale();

    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'de' }));
    await vi.waitFor(() => expect(get(currentLocale)).toBe('en'));
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Due' });
    expect(getMessages).toHaveBeenCalledTimes(1);
    expect(getMessages).toHaveBeenCalledWith('en');
    expect(getMessages).not.toHaveBeenCalledWith('de');

    stop();
    currentLocale.set('en');
  });

  it('does not overtake a switch made here while its texts are loading', async () => {
    localStorage.clear();
    const answers = new Map<string, (messages: Record<string, string>) => void>();
    vi.spyOn(apiClient, 'getMessages').mockImplementation(
      (locale) =>
        new Promise((resolve) => {
          answers.set(locale, resolve);
        }),
    );
    currentLocale.set('en');
    const stop = watchStoredLocale();

    // This tab chooses German; before its texts arrive, another tab stores English and tells this one.
    const local = setLocale('de');
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'en' }));
    answers.get('en')?.({ 'lens.due': 'Due' });
    await vi.waitFor(() => expect(get(messagesStore)).toEqual({ 'lens.due': 'Due' }));
    answers.get('de')?.({ 'lens.due': 'Fällig' });

    expect(await local).toBe(true);
    expect(get(currentLocale)).toBe('de');
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Fällig' });
    expect(storedLocale()).toBe('de');

    stop();
    currentLocale.set('en');
  });

  it('does not bring back the language of another tab over a switch here whose write was refused', async () => {
    localStorage.clear();
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    const answers = new Map<string, (messages: Record<string, string>) => void>();
    vi.spyOn(apiClient, 'getMessages').mockImplementation(
      (locale) =>
        new Promise((resolve) => {
          answers.set(locale, resolve);
        }),
    );
    currentLocale.set('en');
    const stop = watchStoredLocale();

    // This tab chooses German; then a notification of another tab's English starts, and its texts are slower.
    const local = setLocale('de');
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'en' }));
    // The storage refuses every write while German completes: the stored language stays the other tab's English.
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    answers.get('de')?.({ 'lens.due': 'Fällig' });
    expect(await local).toBe(true);
    setItem.mockRestore();
    expect(storedLocale()).toBe('en');

    answers.get('en')?.({ 'lens.due': 'Due' });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(get(currentLocale)).toBe('de');
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Fällig' });

    stop();
    currentLocale.set('en');
  });

  it('still shows a notification that starts after a switch here', async () => {
    localStorage.clear();
    vi.spyOn(apiClient, 'getMessages').mockImplementation((locale) =>
      Promise.resolve(locale === 'de' ? { 'lens.due': 'Fällig' } : { 'lens.due': 'Due' }),
    );
    currentLocale.set('en');
    const stop = watchStoredLocale();

    expect(await setLocale('de')).toBe(true);
    // Afterwards another tab stores English and tells this one.
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'en' }));
    await vi.waitFor(() => expect(get(currentLocale)).toBe('en'));
    expect(get(messagesStore)).toEqual({ 'lens.due': 'Due' });

    stop();
    currentLocale.set('en');
  });

  it('shows nothing when the stored choice is gone, as when another tab cleared it', () => {
    const getMessages = vi.spyOn(apiClient, 'getMessages').mockResolvedValue({});
    currentLocale.set('en');
    const stop = watchStoredLocale();
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: null }));
    expect(getMessages).not.toHaveBeenCalled();
    expect(get(currentLocale)).toBe('en');
    stop();
  });

  it('ignores another key and a stored value that names no language', () => {
    const getMessages = vi.spyOn(apiClient, 'getMessages').mockResolvedValue({});
    localStorage.setItem(LOCALE_STORAGE_KEY, 'xx');
    const stop = watchStoredLocale();
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'audit_notary_theme', newValue: 'dark' }),
    );
    window.dispatchEvent(new StorageEvent('storage', { key: LOCALE_STORAGE_KEY, newValue: 'xx' }));
    expect(getMessages).not.toHaveBeenCalled();
    stop();
  });
});
