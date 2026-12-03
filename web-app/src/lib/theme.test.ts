import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  applyTheme,
  isThemeChoice,
  readThemeChoice,
  resolveTheme,
  watchStoredTheme,
  watchSystemTheme,
  writeThemeChoice,
} from './theme';

function stubMedia(matches: boolean) {
  const listeners = new Set<() => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return listeners;
}

afterEach(() => vi.unstubAllGlobals());

describe('theme', () => {
  it('stores and reads the choice under audit_notary_theme (AUN-WEB-2)', () => {
    expect(THEME_STORAGE_KEY).toBe('audit_notary_theme');
    expect(readThemeChoice()).toBe('system');
    writeThemeChoice('dark');
    expect(readThemeChoice()).toBe('dark');
    localStorage.setItem(THEME_STORAGE_KEY, 'neon');
    expect(readThemeChoice()).toBe('system');
    expect(isThemeChoice('light')).toBe(true);
  });

  it('resolves system by the preference and applies the theme to the document', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('light', true)).toBe('light');
    stubMedia(true);
    expect(applyTheme('system')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('follows the system while subscribed', () => {
    const listeners = stubMedia(false);
    const onChange = vi.fn();
    const stop = watchSystemTheme(onChange);
    listeners.forEach((fn) => fn());
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    expect(listeners.size).toBe(0);
  });

  it('follows a theme chosen in another tab, and a cleared storage, while subscribed', () => {
    const onChange = vi.fn();
    const stop = watchStoredTheme(onChange);

    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'dark' }));
    expect(onChange).toHaveBeenLastCalledWith('dark');

    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(onChange).toHaveBeenLastCalledWith('system');
    expect(onChange).toHaveBeenCalledTimes(2);

    stop();
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'light' }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('ignores a change of another key in another tab', () => {
    const onChange = vi.fn();
    const stop = watchStoredTheme(onChange);
    window.dispatchEvent(new StorageEvent('storage', { key: 'audit_notary_locale', newValue: 'de' }));
    expect(onChange).not.toHaveBeenCalled();
    stop();
  });
});
