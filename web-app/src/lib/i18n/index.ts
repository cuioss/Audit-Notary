/**
 * The texts of the web app (AUN-WEB-7).
 *
 * Every user-facing text comes from the server's message catalogue, `GET /api/v1/messages?lang=`; the
 * app embeds no catalogue. A catalogue is kept in `localStorage` per locale and application version, so
 * a reload shows the texts at once and a new application version never shows the texts of the old one.
 */
import { derived, get, writable } from 'svelte/store';
import { apiClient } from '../api/client';
import { formatString } from './format';

export { formatString } from './format';

/** The languages of the catalogue. */
export const LOCALES = ['en', 'de'] as const;

/** A language of the catalogue. */
export type Locale = (typeof LOCALES)[number];

/** The storage key of the language this browser chose. */
export const LOCALE_STORAGE_KEY = 'audit_notary_locale';

/** The storage key prefix of a cached catalogue: `<prefix><locale>@<version>`. */
export const CATALOGUE_STORAGE_PREFIX = 'audit_notary_messages_';

/** The language the app shows. */
export const currentLocale = writable<Locale>('en');

/** The catalogue of the language the app shows. */
export const messagesStore = writable<Record<string, string>>({});

/** Whether a catalogue is loaded; before that, no view shows text. */
export const catalogueReady = derived(
  messagesStore,
  ($messages) => Object.keys($messages).length > 0,
);

/** The application version the cached catalogues belong to; `null` until the status is read. */
let catalogueVersion: string | null = null;

/** The keys reported missing, so each is reported once. */
const warnedKeys = new Set<string>();

currentLocale.subscribe((locale) => {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
});

/**
 * @param value any value
 * @returns whether it names a language of the catalogue
 */
export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function cacheKey(locale: Locale, version: string): string {
  return `${CATALOGUE_STORAGE_PREFIX}${locale}@${version}`;
}

function isMessageMap(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.values(value).every((text) => typeof text === 'string');
}

/**
 * Reads the cached catalogue of a language for the current application version.
 *
 * @param locale the language
 * @returns the catalogue, or `null` when none is cached for this version
 */
export function loadCachedCatalogue(locale: Locale): Record<string, string> | null {
  const store = storage();
  if (!store || catalogueVersion === null) return null;
  try {
    const raw = store.getItem(cacheKey(locale, catalogueVersion));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isMessageMap(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Keeps a catalogue for the next visit and drops the ones of other application versions.
 *
 * @param locale the language
 * @param messages the catalogue
 */
export function persistCatalogue(locale: Locale, messages: Record<string, string>): void {
  const store = storage();
  if (!store || catalogueVersion === null) return;
  const key = cacheKey(locale, catalogueVersion);
  try {
    store.setItem(key, JSON.stringify(messages));
  } catch {
    return;
  }
  const prefix = `${CATALOGUE_STORAGE_PREFIX}${locale}@`;
  const stale: string[] = [];
  for (let index = 0; index < store.length; index += 1) {
    const candidate = store.key(index);
    if (candidate?.startsWith(prefix) && candidate !== key) {
      stale.push(candidate);
    }
  }
  for (const candidate of stale) {
    store.removeItem(candidate);
  }
}

/**
 * @returns the language this browser chose, or `null` when it chose none
 */
export function storedLocale(): Locale | null {
  try {
    const saved = storage()?.getItem(LOCALE_STORAGE_KEY);
    return isLocale(saved) ? saved : null;
  } catch {
    return null;
  }
}

/**
 * @returns the stored choice, else German for a German browser, else English
 */
export function detectInitialLocale(): Locale {
  const saved = storedLocale();
  if (saved) return saved;
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de')
    ? 'de'
    : 'en';
}

async function catalogueFor(locale: Locale): Promise<Record<string, string> | null> {
  const cached = loadCachedCatalogue(locale);
  try {
    const messages = await apiClient.getMessages(locale);
    persistCatalogue(locale, messages);
    return messages;
  } catch {
    return cached;
  }
}

/**
 * Loads the texts at start.
 *
 * A cached catalogue of this version is shown at once; the server's catalogue replaces it when it
 * arrives. A failed request keeps the cached one.
 *
 * @param version the application version from `GET /api/v1/status`, or `null` when unknown
 */
export async function initI18n(version: string | null): Promise<void> {
  catalogueVersion = version && version.trim() !== '' ? version.trim() : null;
  const locale = detectInitialLocale();
  currentLocale.set(locale);
  const cached = loadCachedCatalogue(locale);
  if (cached) {
    messagesStore.set(cached);
  }
  const loaded = await catalogueFor(locale);
  if (loaded && get(currentLocale) === locale) {
    messagesStore.set(loaded);
  }
}

/** The number given to the latest language request, of either kind. */
let latestLocaleRequest = 0;

/** The number of the latest local request that showed its language. */
let shownLocaleRequest = 0;

/** The number of the latest notification of another tab's choice. */
let latestNotification = 0;

/**
 * Loads and shows a language, unless a later request overtook this one while its texts were loading.
 *
 * Two requests can overlap, and their answers can arrive in either order. A request is overtaken only by a later local
 * request that showed its language: a request whose texts did not load overtakes nothing, so an earlier one still
 * shows. A notification of another tab's choice never overtakes a local request, which shows, stores and reports its
 * language whenever its texts arrive; it is overtaken by a later notification and by a local request that shows its
 * language meanwhile (also when that request could not store its choice), and it shows its language only while that is
 * still the stored one. A notification that starts after a local request showed is a new choice and shows.
 *
 * @param locale the language
 * @param notification whether the request comes from another tab's choice: shown, never stored again
 * @returns whether the texts of that language were loaded and shown
 */
async function showLocale(locale: Locale, notification: boolean): Promise<boolean> {
  latestLocaleRequest += 1;
  const request = latestLocaleRequest;
  if (notification) latestNotification = request;
  const loaded = await catalogueFor(locale);
  if (!loaded || request < shownLocaleRequest) return false;
  if (notification) {
    if (request !== latestNotification || storedLocale() !== locale) return false;
  } else {
    shownLocaleRequest = request;
    // A notification still pending tells of a choice made before this one: it no longer shows, also when the write below
    // is refused and the stored language stays the other tab's. A notification that starts later numbers itself anew.
    latestNotification = 0;
    try {
      storage()?.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Storage refused: the choice holds for this visit.
    }
  }
  currentLocale.set(locale);
  messagesStore.set(loaded);
  return true;
}

/**
 * Switches the language and remembers the choice in this browser.
 *
 * Of two quick switches the last one chosen is shown and stored, whichever answer arrives first; a later switch whose
 * texts do not load leaves the earlier one standing, and a choice made in another tab meanwhile does not overtake it,
 * also when this browser refuses to store the switch.
 *
 * @param locale the chosen language
 * @returns whether the texts of that language were loaded and shown; `false` also when a later switch overtook
 * this one
 */
export function setLocale(locale: Locale): Promise<boolean> {
  return showLocale(locale, false);
}

/**
 * Subscribes to a language chosen in another tab of this browser, so every open tab shows the same language without
 * a reload.
 *
 * The language is shown but not stored again: the other tab already stored it, and a write here would report back
 * to that tab, so two tabs would echo each other.
 *
 * A notification keeps the value of the write it tells of, and it can arrive after a later choice: this tab may have
 * stored `en` while the notification of an earlier `de` still waits. The listener therefore shows the language stored
 * at the moment it runs, not the one the notification carries, so a delayed notification never brings back a language
 * that was chosen over.
 *
 * @returns the unsubscribe function
 */
export function watchStoredLocale(): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const listener = (event: StorageEvent): void => {
    if (event.key !== LOCALE_STORAGE_KEY) return;
    const stored = storedLocale();
    if (stored) void showLocale(stored, true);
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

/**
 * The fallback for a key the catalogue lacks: the last segment in words, so a missing text is visible
 * but never breaks a view. The catalogue test keeps it from reaching a build.
 *
 * @param key the message key
 * @returns a readable form of the key
 */
export function humanizeKey(key: string): string {
  const leaf = key.split('.').findLast((segment) => segment.length > 0) ?? '';
  const words = leaf.replace(/[_-]+/g, ' ').trim();
  if (!words) return '?';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function resolve(messages: Record<string, string>, key: string): string {
  if (Object.hasOwn(messages, key)) {
    return messages[key];
  }
  // Before the catalogue is loaded every key is missing; only a key the loaded catalogue lacks is reported.
  if (Object.keys(messages).length > 0 && !warnedKeys.has(key)) {
    warnedKeys.add(key);
    console.warn('[i18n] missing text for key', key);
  }
  return humanizeKey(key);
}

/**
 * @param key the message key
 * @returns whether the current catalogue holds the key
 */
export function hasMessage(key: string): boolean {
  return Object.hasOwn(get(messagesStore), key);
}

/**
 * The translation function as a store: `$t('due.title')`, `$t('due.due-on', { date })`. The count of a plural is written
 * in the number format of the language the app shows.
 */
export const t = derived(
  [messagesStore, currentLocale],
  ([$messages, $locale]) =>
    (key: string, params?: Record<string, string | number>): string =>
      formatString(resolve($messages, key), params, $locale),
);

/**
 * Translates outside a component.
 *
 * @param key the message key
 * @param params the parameters
 * @returns the text
 */
export function translate(key: string, params?: Record<string, string | number>): string {
  return get(t)(key, params);
}
