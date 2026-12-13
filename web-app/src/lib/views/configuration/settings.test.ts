import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CHARACTER_KEYS_KEY,
  characterKeys,
  KEY_HINTS_KEY,
  keyHints,
  reloadCharacterKeys,
  reloadKeyHints,
  setKeyHints,
} from '../../components/shortcuts';
import { THEME_STORAGE_KEY } from '../../theme';
import { resetKit, useProfile } from '../documents/testkit';
import SettingsView from '../SettingsView.svelte';

/** The way to the configuration in the settings (UC-OPS-6), for the administrators of it and nobody else. */
afterEach(() => resetKit());

describe('the settings', () => {
  it('lead a configuration administrator to the configuration, in words', async () => {
    await useProfile('config-admin');
    render(SettingsView);
    const section = screen.getByTestId('settings-configuration-section');
    expect(section).toHaveTextContent('The repositories, the access of the groups');
    expect(screen.getByTestId('settings-configuration')).toHaveAttribute(
      'href',
      '/settings/configuration',
    );
    expect(screen.getByTestId('settings-configuration')).toHaveTextContent(
      'Open the configuration',
    );
  });

  it.each(['workshop', 'read-only', 'category-admin', 'catalog-admin'])(
    'offer nothing of it to the user of %s',
    async (profile) => {
      await useProfile(profile);
      render(SettingsView);
      expect(screen.getByTestId('settings-profile')).toBeInTheDocument();
      expect(screen.queryByTestId('settings-configuration-section')).toBeNull();
    },
  );

  it('are read in German', async () => {
    await useProfile('config-admin', 'de');
    render(SettingsView);
    expect(screen.getByTestId('settings-configuration')).toHaveTextContent('Konfiguration öffnen');
  });
});

describe('the keyboard settings', () => {
  it('turn the single-key shortcuts off and on, stored for this browser (WCAG 2.1 SC 2.1.4)', async () => {
    await useProfile('workshop');
    render(SettingsView);
    const toggle = screen.getByTestId('settings-character-keys');
    expect(toggle).toHaveAttribute('role', 'switch');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveAccessibleName('Single-key shortcuts');
    expect(toggle).toHaveAccessibleDescription(
      expect.stringContaining('Switch them off when they get in the way'),
    );
    await fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(get(characterKeys)).toBe(false);
    expect(localStorage.getItem(CHARACTER_KEYS_KEY)).toBe('off');
    await fireEvent.click(toggle);
    expect(get(characterKeys)).toBe(true);
    expect(localStorage.getItem(CHARACTER_KEYS_KEY)).toBe('on');
  });

  it('show the stored choice when the page opens', async () => {
    localStorage.setItem(CHARACTER_KEYS_KEY, 'off');
    localStorage.setItem(KEY_HINTS_KEY, 'off');
    reloadCharacterKeys();
    reloadKeyHints();
    await useProfile('workshop');
    render(SettingsView);
    expect(screen.getByTestId('settings-character-keys')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByTestId('settings-key-hints')).toHaveAttribute('aria-checked', 'false');
  });

  it('switch the key hints, the one setting the practice sheet writes as well', async () => {
    await useProfile('workshop');
    render(SettingsView);
    const toggle = screen.getByTestId('settings-key-hints');
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveAccessibleDescription(
      expect.stringContaining('The switch in the margin of the sheet is the same setting.'),
    );
    await fireEvent.click(toggle);
    expect(get(keyHints)).toBe(false);
    expect(localStorage.getItem(KEY_HINTS_KEY)).toBe('off');
    // The practice sheet's margin writes the same store: Settings follows it.
    setKeyHints(true);
    await tick();
    expect(toggle).toHaveAttribute('aria-checked', 'true');
  });

  it('are read in German', async () => {
    await useProfile('workshop', 'de');
    render(SettingsView);
    expect(screen.getByTestId('settings-keyboard-section')).toHaveTextContent('Tastatur');
    expect(screen.getByTestId('settings-character-keys')).toHaveAccessibleName(
      'Kürzel aus einzelnen Tasten',
    );
    expect(screen.getByTestId('settings-key-hints')).toHaveAccessibleName('Tastenhinweise zeigen');
  });
});

describe('the theme control of the settings', () => {
  afterEach(() => localStorage.removeItem(THEME_STORAGE_KEY));

  it('moves with a theme chosen in another tab', async () => {
    await useProfile('workshop');
    render(SettingsView);
    expect(screen.getByTestId('theme-system')).toBeChecked();

    // Another tab stores its choice; this tab hears of it only through the storage event.
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'dark' }));
    await tick();

    expect(screen.getByTestId('theme-dark')).toBeChecked();
    expect(screen.getByTestId('theme-system')).not.toBeChecked();
  });
});
