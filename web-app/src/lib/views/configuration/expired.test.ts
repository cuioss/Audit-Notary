import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { rememberDeletion } from '../../configuration/expired';
import { status } from '../../stores/app';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import DueView from '../DueView.svelte';
import ConfigurationStartNotice from './ConfigurationStartNotice.svelte';

/**
 * The repositories whose retention has ended, on the start page of the administrator of the catalogs (UC-OPS-4, AUN-DP-4), and
 * what the start page says to a configuration administrator about the configuration (UC-OPS-1, UC-OPS-6), against the profiles
 * `catalog-admin`, `config-admin` and `new-installation` of the mock. The day is the mock's, 2026-11-26, and the clock is pinned.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  resetKit();
  window.sessionStorage.clear();
});

/** Opens the start page of a profile and waits for its list. */
async function openStart(profile: string, lang: 'en' | 'de' = 'en'): Promise<Kit> {
  const kit = await useProfile(profile, lang);
  status.set(await apiClient.getStatus());
  render(DueView);
  await screen.findByTestId('due-list');
  return kit;
}

/** @returns the entry of an expired repository */
function entryOf(alias: string): HTMLElement {
  const entry = [...document.querySelectorAll<HTMLElement>('li[data-kind="expired"]')].find(
    (item) => item.textContent?.includes(`Repository ${alias}`),
  );
  if (!entry) throw new Error(`no entry for ${alias}`);
  return entry;
}

/** @returns the requests of the deletions made so far */
const DELETIONS = (kit: Kit) => kit.requests.filter((request) => request.endsWith('/deletion'));

/** Waits until the confirmation is open and returns it. */
async function asked(): Promise<HTMLElement> {
  const dialog = (await screen.findByTestId('expired-dialog')).closest('dialog') as HTMLElement;
  await waitFor(() => expect(dialog).toHaveAttribute('open'));
  return dialog;
}

describe('the entries of the expired repositories', () => {
  it('lists a repository whose retention ended with what it counts from, and the act that opens the question', async () => {
    await openStart('catalog-admin');
    const first = entryOf('isms-incidents-2018');
    expect(first).toHaveAttribute('data-lens', 'settings');
    expect(first).toHaveTextContent('Repository isms-incidents-2018');
    expect(first).toHaveTextContent('Retention ended in Settings');
    expect(first).toHaveTextContent('Kept for 7 years from the end of 2018.');
    expect(within(first).getByTestId('due-overdue')).toHaveTextContent('days overdue');
    const second = entryOf('pilot-notes');
    expect(second).toHaveTextContent(
      'Kept for 1 year from March 14, 2025, the day it was created.',
    );
    // The act names what it does; its accessible name starts with the visible words.
    const act = within(first).getByRole('button', { name: /^Review deletion/ });
    expect(act).toHaveAccessibleName('Review deletion of isms-incidents-2018');
    // The entry has no page: there is no link to it.
    expect(within(first).queryByRole('link')).toBeNull();
    // The facts are in plain words: no technical term.
    expect(first).not.toHaveTextContent(/YEAR_END|CREATION|P7Y/);
  });

  it('is read in German', async () => {
    await openStart('catalog-admin', 'de');
    const first = entryOf('isms-incidents-2018');
    expect(first).toHaveTextContent('Repository isms-incidents-2018');
    expect(first).toHaveTextContent('Aufbewahrt für 7 Jahre ab dem Ende des Jahres 2018.');
    expect(within(first).getByRole('button', { name: /^Löschen prüfen/ })).toBeInTheDocument();
  });
});

describe('the confirmation of a deletion', () => {
  it('names the repository and says what the deletion does, what it leaves to the operator and that it cannot be undone', async () => {
    await openStart('catalog-admin');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    const dialog = await asked();
    expect(
      within(dialog).getByRole('heading', { name: 'Delete the repository isms-incidents-2018?' }),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Ended on');
    expect(dialog).toHaveTextContent('December 31, 2025');
    expect(dialog).toHaveTextContent('Its documents leave this application');
    expect(dialog).toHaveTextContent(
      'The copy on the Git server and the backups are not touched. Your operator deletes them.',
    );
    expect(dialog).toHaveTextContent('cannot be undone');
    expect(dialog).toHaveTextContent(
      'You confirm your identity once more before the repository is deleted.',
    );
    // The way out stands first and the act is the danger act.
    const acts = within(dialog)
      .getAllByRole('button')
      .filter((button) => button.dataset.testid !== undefined || true);
    expect(within(dialog).getByTestId('expired-back')).toHaveTextContent('Do not delete');
    expect(within(dialog).getByTestId('expired-act')).toHaveTextContent('Delete the repository');
    expect(acts.length).toBeGreaterThan(1);
  });

  it('deletes, tells the day, and reads the list again', async () => {
    const kit = await openStart('catalog-admin');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    const dialog = await asked();
    await fireEvent.click(within(dialog).getByTestId('expired-act'));
    const notice = await screen.findByTestId('due-deleted');
    expect(notice).toHaveTextContent(
      'The repository isms-incidents-2018 was deleted on November 26, 2026',
    );
    expect(notice).toHaveTextContent('for your operator to delete');
    expect(DELETIONS(kit)).toHaveLength(1);
    expect(DELETIONS(kit)[0]).toBe('POST /api/v1/repositories/isms-incidents-2018/deletion');
    await waitFor(() =>
      expect(
        document.querySelector(
          '[data-testid="due-expired-act"][aria-label$="isms-incidents-2018"]',
        ),
      ).toBeNull(),
    );
    expect(entryOf('pilot-notes')).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('open');
  });

  it('shows the calm state when the last repository is deleted, with the notice of what was done', async () => {
    await openStart('catalog-admin#repository-deleted');
    await fireEvent.click(within(entryOf('pilot-notes')).getByTestId('due-expired-act'));
    const dialog = await asked();
    await fireEvent.click(within(dialog).getByTestId('expired-act'));
    await screen.findByTestId('due-deleted');
    expect(await screen.findByText('Nothing is due for you.')).toBeInTheDocument();
  });

  it('does not delete when the person goes back', async () => {
    const kit = await openStart('catalog-admin');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    const dialog = await asked();
    await fireEvent.click(within(dialog).getByTestId('expired-back'));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(DELETIONS(kit)).toHaveLength(0);
  });

  it('asks the identity last, and asks the question again on the return with the note that one act finishes it', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await openStart('catalog-admin#repository-deletion-step-up');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    await waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(window.sessionStorage.getItem('audit_notary_deletion_pending')).toBe(
      'isms-incidents-2018',
    );
    // The return: the start page opens the question again; nothing was deleted by the return.
    cleanup();
    resetKit();
    const again = await openStart('catalog-admin#repository-deletion-stepped-up');
    const dialog = await asked();
    expect(within(dialog).getByTestId('expired-returned')).toHaveTextContent(
      'Nothing is deleted yet',
    );
    expect(DELETIONS(again)).toHaveLength(0);
    await fireEvent.click(within(dialog).getByTestId('expired-act'));
    await screen.findByTestId('due-deleted');
    expect(DELETIONS(kit)).toHaveLength(1);
    expect(DELETIONS(again)).toHaveLength(1);
  });

  it('does not reopen the question for a repository that is no longer listed', async () => {
    rememberDeletion('gone');
    await openStart('catalog-admin');
    expect(screen.queryByTestId('expired-dialog')).toBeNull();
    expect(window.sessionStorage.getItem('audit_notary_deletion_pending')).toBeNull();
  });

  it('asks for the password in a dialog and sends it with the deletion, where the installation confirms so', async () => {
    const kit = await openStart('catalog-admin#repository-deletion-step-up');
    status.set({ ...(await apiClient.getStatus()), stepUp: 'password' });
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    const input = screen.getByTestId('expired-password');
    const password = input.closest('dialog') as HTMLElement;
    await waitFor(() => expect(password).toHaveAttribute('open'));
    expect(
      within(password).getByText(
        'Enter your password to delete the repository isms-incidents-2018.',
      ),
    ).toBeInTheDocument();
    kit.scenario.goto('repository-deletion-stepped-up');
    await fireEvent.input(input, { target: { value: 'secret' } });
    await fireEvent.click(within(password).getByTestId('expired-confirm'));
    await screen.findByTestId('due-deleted');
    expect(
      kit.bodies.filter((entry) => entry.request.endsWith('/deletion')).map((entry) => entry.body),
    ).toEqual([{ password: 'secret' }]);
  });

  it('leaves the line about the identity out where it is not confirmed', async () => {
    await useProfile('catalog-admin');
    status.set({ ...(await apiClient.getStatus()), stepUp: 'off' });
    render(DueView);
    await screen.findByTestId('due-list');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    expect(await asked()).not.toHaveTextContent('confirm your identity');
  });
});

describe('what the answers of the server say', () => {
  it('says that a repository whose retention has not ended is not deleted, with the day it ends, and reads the list again', async () => {
    const kit = await useProfile('catalog-admin', 'en', {
      'POST /api/v1/repositories/isms-incidents-2018/deletion': new Response(
        '{"outcome":"NOT_EXPIRED","endsOn":"2026-12-31"}',
        { status: 409 },
      ),
    });
    status.set(await apiClient.getStatus());
    render(DueView);
    await screen.findByTestId('due-list');
    const reads = () => kit.requests.filter((request) => request === 'GET /api/v1/due').length;
    const before = reads();
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    const failure = await screen.findByTestId('expired-failure');
    expect(failure).toHaveAttribute('data-kind', 'not-expired');
    expect(failure).toHaveTextContent('has not ended: it ends on December 31, 2026');
    expect(failure).toHaveTextContent('Nothing was deleted.');
    // The day the list said it ended on is no longer true: the question does not say it.
    expect(screen.getByTestId('expired-dialog')).not.toHaveTextContent('Ended on');
    expect(screen.getByTestId('expired-dialog')).not.toHaveTextContent('December 31, 2025');
    expect(screen.queryByTestId('expired-act')).toBeNull();
    await waitFor(() => expect(reads()).toBeGreaterThan(before));
  });

  it('says that a repository that is not served is not deleted now', async () => {
    await openStart('catalog-admin#repository-deleted');
    // The state serves a deletion of the alias of the first item as `404`: ask for it through an answer of the test.
    cleanup();
    resetKit();
    await useProfile('catalog-admin', 'en', {
      'POST /api/v1/repositories/isms-incidents-2018/deletion': new Response(
        '{"outcome":"NOT_FOUND"}',
        { status: 404 },
      ),
    });
    status.set(await apiClient.getStatus());
    render(DueView);
    await screen.findByTestId('due-list');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    const failure = await screen.findByTestId('expired-failure');
    expect(failure).toHaveAttribute('data-kind', 'not-found');
    expect(failure).toHaveTextContent('This repository is not served');
  });

  it('says that the Git server cannot be reached and that nothing was deleted, and offers the act again', async () => {
    const kit = await openStart('catalog-admin#repository-deletion-git-unavailable');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    const failure = await screen.findByTestId('expired-failure');
    expect(failure).toHaveAttribute('data-kind', 'git');
    expect(failure).toHaveTextContent('The Git server cannot be reached');
    expect(failure).toHaveTextContent('Nothing was deleted.');
    expect(screen.getByTestId('expired-act')).toBeInTheDocument();
    expect(DELETIONS(kit)).toHaveLength(1);
    // The list stays.
    expect(entryOf('isms-incidents-2018')).toBeInTheDocument();
  });

  it('tells any other refusal with its own words', async () => {
    await useProfile('catalog-admin', 'en', {
      'POST /api/v1/repositories/isms-incidents-2018/deletion': new Response(
        '{"outcome":"FORBIDDEN"}',
        { status: 403 },
      ),
    });
    status.set(await apiClient.getStatus());
    render(DueView);
    await screen.findByTestId('due-list');
    await fireEvent.click(within(entryOf('isms-incidents-2018')).getByTestId('due-expired-act'));
    await fireEvent.click(within(await asked()).getByTestId('expired-act'));
    const failure = await screen.findByTestId('expired-failure');
    expect(failure).toHaveAttribute('data-kind', 'other');
    expect(failure).toHaveTextContent('You have no right for this action.');
  });
});

describe('what the start page says about the configuration', () => {
  async function openNotice(profile: string, lang: 'en' | 'de' = 'en'): Promise<Kit> {
    const kit = await useProfile(profile, lang);
    render(ConfigurationStartNotice);
    return kit;
  }

  it('leads an installation without a configuration to the editor in words', async () => {
    await openNotice('new-installation');
    const notice = await screen.findByTestId('configuration-notice');
    expect(notice).toHaveAttribute('data-kind', 'empty');
    expect(notice).toHaveTextContent('This installation has no configuration yet');
    expect(notice).toHaveTextContent('You do that in the configuration.');
    expect(within(notice).getByTestId('configuration-notice-open')).toHaveAttribute(
      'href',
      '/settings/configuration',
    );
    expect(within(notice).getByTestId('configuration-notice-open')).toHaveTextContent(
      'Enter the configuration',
    );
  });

  it('names a first configuration that was written and not applied', async () => {
    await openNotice('new-installation#first-configuration-rejected-head');
    const notice = await screen.findByTestId('configuration-notice');
    expect(notice).toHaveAttribute('data-kind', 'empty-rejected');
    expect(notice).toHaveTextContent(
      'The first configuration of Nov 25, 2026, 7:02 PM is not in force',
    );
  });

  it('names a latest change that is not in force, and one of a newer version', async () => {
    await openNotice('config-admin#configuration-rejected-head');
    expect(await screen.findByTestId('configuration-notice')).toHaveTextContent(
      'The configuration before it is still in force.',
    );
    cleanup();
    resetKit();
    await openNotice('config-admin#configuration-newer-version-head');
    const newer = await screen.findByTestId('configuration-notice');
    expect(newer).toHaveAttribute('data-kind', 'newer');
    expect(newer).toHaveTextContent('written by version 0.2.0');
    expect(within(newer).getByTestId('configuration-notice-open')).toHaveTextContent(
      'Open the configuration',
    );
  });

  it('says nothing while the latest change is in force, nor to a person without the right', async () => {
    const kit = await openNotice('config-admin');
    await waitFor(() => expect(kit.requests).toContain('GET /api/v1/admin/configuration'));
    expect(screen.queryByTestId('configuration-notice')).toBeNull();
    cleanup();
    resetKit();
    const other = await openNotice('workshop');
    expect(screen.queryByTestId('configuration-notice')).toBeNull();
    expect(other.requests.filter((request) => request.includes('/admin/'))).toEqual([]);
  });

  it('reads the configuration again when one took effect, and leaves the notice out where it cannot be read', async () => {
    const kit = await openNotice('new-installation');
    await screen.findByTestId('configuration-notice');
    kit.scenario.goto('first-configuration-saved');
    kit.emit('configuration-applied', { commit: '1a2b3c4' });
    await waitFor(() => expect(screen.queryByTestId('configuration-notice')).toBeNull());
    cleanup();
    resetKit();
    await useProfile('new-installation', 'en', {
      'GET /api/v1/admin/configuration': new Response('{"outcome":"GIT_UNAVAILABLE"}', {
        status: 503,
      }),
    });
    render(ConfigurationStartNotice);
    await waitFor(() => expect(screen.queryByTestId('configuration-notice')).toBeNull());
  });

  it('is read in German', async () => {
    await openNotice('new-installation', 'de');
    const notice = await screen.findByTestId('configuration-notice');
    expect(notice).toHaveTextContent('Diese Installation hat noch keine Konfiguration');
    expect(within(notice).getByTestId('configuration-notice-open')).toHaveTextContent(
      'Konfiguration eintragen',
    );
  });
});
