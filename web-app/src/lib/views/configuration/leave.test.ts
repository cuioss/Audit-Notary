import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigation = vi.hoisted(() => ({
  callback: null as null | ((navigation: unknown) => void),
  goto: vi.fn(),
}));

vi.mock('$app/navigation', () => ({
  beforeNavigate: (callback: (navigation: unknown) => void) => {
    navigation.callback = callback;
  },
  afterNavigate: () => {},
  goto: navigation.goto,
}));

import { apiClient } from '../../api/client';
import { status } from '../../stores/app';
import { resetKit, useProfile } from '../documents/testkit';
import ConfigurationView from './ConfigurationView.svelte';

/**
 * Leaving the editor with what was typed (UC-OPS-6): the page asks before it is left while the edit is kept nowhere, and asks
 * nothing while the app leaves for the confirmation of the identity, because the edit is kept in the tab for the return.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
  navigation.callback = null;
  navigation.goto.mockClear();
});

afterEach(() => {
  cleanup();
  resetKit();
  window.sessionStorage.clear();
});

/** A navigation as SvelteKit hands it to `beforeNavigate`. */
function move(to: string, willUnload = false) {
  return {
    cancel: vi.fn(),
    willUnload,
    type: 'link',
    to: { url: new URL(to, 'http://localhost') },
  };
}

/** Opens the editor of a profile and types the one field most tests edit. */
async function openAndType(profile: string): Promise<void> {
  await useProfile(profile);
  status.set(await apiClient.getStatus());
  render(ConfigurationView, {});
  await screen.findByTestId('configuration-sheet');
  await fireEvent.input(screen.getByLabelText(/^How recent the confirmation must be/), {
    target: { value: 'PT10M' },
  });
}

describe('leaving the editor', () => {
  it('lets a page that was not changed go, and asks before a page with an edit that is kept nowhere', async () => {
    await useProfile('config-admin');
    render(ConfigurationView, {});
    await screen.findByTestId('configuration-sheet');
    const quiet = move('/due');
    navigation.callback!(quiet);
    expect(quiet.cancel).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByLabelText(/^How recent the confirmation must be/), {
      target: { value: 'PT10M' },
    });
    const asked = move('/due');
    navigation.callback!(asked);
    expect(asked.cancel).toHaveBeenCalled();
  });

  it('asks nothing while the app leaves for the confirmation of the identity, which keeps the edit for the return', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await openAndType('config-admin#configuration-step-up');
    await fireEvent.click(screen.getByTestId('configuration-save'));
    await waitFor(() => expect(stepUp).toHaveBeenCalled());
    const leaving = move('/api/v1/auth/login?step-up=mfa', true);
    navigation.callback!(leaving);
    expect(leaving.cancel).not.toHaveBeenCalled();
  });

  it('asks all the same when the tab refuses to keep the edit', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const refuse = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    await openAndType('config-admin#configuration-step-up');
    await fireEvent.click(screen.getByTestId('configuration-save'));
    await waitFor(() => expect(stepUp).toHaveBeenCalled());
    const leaving = move('/api/v1/auth/login?step-up=mfa', true);
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    refuse.mockRestore();
  });
});
