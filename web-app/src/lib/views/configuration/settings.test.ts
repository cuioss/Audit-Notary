import { render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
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
