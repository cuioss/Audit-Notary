import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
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
