import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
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
import LeaveGuard from '../../documents/LeaveGuard.svelte';
import { status } from '../../stores/app';
import { openDialogsNamed } from '../../test/dialogs';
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

/**
 * Types into "How recent the confirmation must be", found by its label inside the holder of its property (`data-pointer`, as
 * the end-to-end tests find it): a label query over the whole form costs seconds in jsdom, one over the holder milliseconds.
 */
async function typeAge(): Promise<void> {
  const holder = screen
    .getByTestId('configuration-form')
    .querySelector<HTMLElement>('[data-pointer="/step-up/max-age"]');
  if (!holder) throw new Error('The form draws no field at /step-up/max-age.');
  await fireEvent.input(within(holder).getByLabelText(/^How recent the confirmation must be/), {
    target: { value: 'PT10M' },
  });
}

/** Opens the editor of a profile and types the one field most tests edit. */
async function openAndType(profile: string): Promise<void> {
  await useProfile(profile);
  status.set(await apiClient.getStatus());
  render(ConfigurationView, {});
  await screen.findByTestId('configuration-sheet');
  await typeAge();
}

describe('leaving the editor', () => {
  it('lets a page that was not changed go, and asks before a page with an edit that is kept nowhere', async () => {
    await useProfile('config-admin');
    render(ConfigurationView, {});
    await screen.findByTestId('configuration-sheet');
    const quiet = move('/due');
    navigation.callback!(quiet);
    expect(quiet.cancel).not.toHaveBeenCalled();
    await typeAge();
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

  it('asks while a row editor holds changes that are not applied, and not once they are applied or given up', async () => {
    await useProfile('config-admin');
    render(ConfigurationView, {});
    await screen.findByTestId('configuration-sheet');
    // The act and the dialog are looked for in their own places: a role query over the whole page decides for every
    // element of the form whether it is hidden, and costs seconds with each try.
    const rowEditors = () => openDialogsNamed(/^Repositories: row 1/);
    const open = async () => {
      const first = screen
        .getByTestId('table--repositories')
        .querySelector<HTMLElement>('tr[data-row="0"]') as HTMLElement;
      await fireEvent.click(
        within(first).getByRole('button', { name: 'Edit row 1 of Repositories' }),
      );
      const dialog = await waitFor(() => {
        expect(rowEditors()).toHaveLength(1);
        return rowEditors()[0];
      });
      expect(dialog).toHaveAccessibleName(/^Repositories: row 1/);
      return dialog;
    };
    let dialog = await open();
    // Opened and not changed: nothing to lose.
    const quiet = move('/due');
    navigation.callback!(quiet);
    expect(quiet.cancel).not.toHaveBeenCalled();
    await fireEvent.input(within(dialog).getByLabelText(/^Address on the Git server/), {
      target: { value: 'https://git.example.org/typed.git' },
    });
    const asked = move('/due');
    navigation.callback!(asked);
    expect(asked.cancel).toHaveBeenCalled();
    // Given up: the typed address is gone and nothing is asked.
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await fireEvent.click(await within(dialog).findByTestId('dialog-discard-confirm'));
    await waitFor(() => {
      const after = move('/due');
      navigation.callback!(after);
      expect(after.cancel).not.toHaveBeenCalled();
    });
    // Applied: it is part of the form, which asks as it does for any edit of it.
    dialog = await open();
    await fireEvent.input(within(dialog).getByLabelText(/^Address on the Git server/), {
      target: { value: 'https://git.example.org/typed.git' },
    });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    await waitFor(() => expect(rowEditors()).toHaveLength(0));
    const edited = move('/due');
    navigation.callback!(edited);
    expect(edited.cancel).toHaveBeenCalled();
  });
});

describe('the question of LeaveGuard', () => {
  /** Mounts the guard over content that would be lost and tries to leave, which opens its question. */
  async function ask(): Promise<HTMLElement> {
    const { container } = render(LeaveGuard, { dirty: () => true });
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    await leave(dialog);
    return dialog;
  }

  /** Tries to leave for `/due` and waits until the guard's dialog asks. */
  async function leave(dialog: HTMLElement): Promise<void> {
    const leaving = move('/due');
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
  }

  it('asks in the layout of a danger confirmation: the way out first, then the danger act', async () => {
    const dialog = await ask();
    const acts = [...(dialog.querySelector('.leave__acts')?.querySelectorAll('button') ?? [])];
    expect(acts.map((act) => act.dataset.testid)).toEqual(['leave-stay', 'leave-confirm']);
    expect(acts[0]).toHaveClass('btn--secondary');
    expect(acts[1]).toHaveClass('btn--danger');
  });

  it('stays without moving, and leaves once when told', async () => {
    const dialog = await ask();
    await fireEvent.click(within(dialog).getByTestId('leave-stay'));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(navigation.goto).not.toHaveBeenCalled();
    await leave(dialog);
    await fireEvent.click(within(dialog).getByTestId('leave-confirm'));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(navigation.goto).toHaveBeenCalledTimes(1);
    expect(navigation.goto).toHaveBeenCalledWith('/due');
  });
});
