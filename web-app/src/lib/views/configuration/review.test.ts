import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { rememberDeletion } from '../../configuration/expired';
import { session, status } from '../../stores/app';
import { hold, resetKit, useProfile } from '../documents/testkit';
import DueView from '../DueView.svelte';
import ConfigurationHistory from './ConfigurationHistory.svelte';
import ConfigurationStartNotice from './ConfigurationStartNotice.svelte';
import ConfigurationView from './ConfigurationView.svelte';

/**
 * What a page does while a read is on its way, or fails, or while the person's rights or the repository they ask about change
 * (the review of the configuration editor): the answer of an older read never replaces a newer one, a failed read does not
 * leave what was true before on the page as if it still were, and a deletion answers to the repository it was started for.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  cleanup();
  resetKit();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

/** @returns the entry button of an expired repository, `null` where the list has none */
const reviewOf = (alias: string) =>
  screen.queryByRole('button', { name: `Review deletion of ${alias}` });

describe('the notice on the start page', () => {
  it('follows the right of the person while the page stays open', async () => {
    await useProfile('new-installation');
    const held = get(session)!;
    session.set({ ...held, rights: [] });
    render(ConfigurationStartNotice);
    await Promise.resolve();
    expect(screen.queryByTestId('configuration-notice')).toBeNull();
    // The right is gained: the notice reads and shows.
    session.set(held);
    expect(await screen.findByTestId('configuration-notice')).toBeInTheDocument();
    // The right is revoked: the notice goes.
    session.set({ ...held, rights: [] });
    await waitFor(() => expect(screen.queryByTestId('configuration-notice')).toBeNull());
  });

  it('drops the answer of a read that was started before the right was revoked', async () => {
    await useProfile('new-installation');
    const held = get(session)!;
    const release = hold('GET', '/api/v1/admin/configuration');
    const read = vi.spyOn(apiClient, 'getConfiguration');
    render(ConfigurationStartNotice);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    session.set({ ...held, rights: [] });
    release();
    await new Promise((done) => setTimeout(done, 50));
    expect(screen.queryByTestId('configuration-notice')).toBeNull();
  });
});

describe('the history of the configuration', () => {
  it('says that it could not be read again, after it was read once', async () => {
    await useProfile('config-admin');
    const view = render(ConfigurationHistory, { reading: 'a', messages: {} });
    await screen.findByTestId('history-table');
    expect(screen.queryByTestId('history-failure')).toBeNull();
    vi.spyOn(apiClient, 'getConfigurationHistory').mockRejectedValue(new TypeError('offline'));
    await view.rerender({ reading: 'b', messages: {} });
    expect(await screen.findByTestId('history-failure')).toBeInTheDocument();
  });
});

describe('the editor', () => {
  it('leaves out the categories at a glance where they cannot be read again', async () => {
    const kit = await useProfile('config-admin');
    status.set(await apiClient.getStatus());
    render(ConfigurationView, {});
    await screen.findByTestId('category-overview');
    vi.spyOn(apiClient, 'listDefinitions').mockRejectedValue(new TypeError('offline'));
    kit.emit('category-activated', {});
    await waitFor(() => expect(screen.queryByTestId('category-overview')).toBeNull());
  });
});

describe('the start page and the deletion of an expired repository', () => {
  it('asks the question again from the read of an event where the first read was overtaken', async () => {
    rememberDeletion('isms-incidents-2018');
    const kit = await useProfile('catalog-admin');
    status.set(await apiClient.getStatus());
    const real = apiClient.getDue.bind(apiClient);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const spy = vi.spyOn(apiClient, 'getDue').mockImplementationOnce(async () => {
      const list = await real();
      await gate;
      return list;
    });
    render(DueView);
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    // An event starts a newer read while the first is still on its way.
    kit.emit('document-transitioned', {});
    const dialog = (await screen.findByTestId('expired-dialog')).closest('dialog') as HTMLElement;
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(dialog).toHaveTextContent('isms-incidents-2018');
    expect(within(dialog).getByTestId('expired-returned')).toBeInTheDocument();
    // The first read comes back late: it neither applies nor asks a second time.
    release();
    await new Promise((done) => setTimeout(done, 50));
    expect(window.sessionStorage.getItem('audit_notary_deletion_pending')).toBeNull();
  });

  it('takes the deleted repository off the list although the read after the deletion fails', async () => {
    await useProfile('catalog-admin');
    status.set(await apiClient.getStatus());
    const real = apiClient.getDue.bind(apiClient);
    vi.spyOn(apiClient, 'getDue')
      .mockImplementationOnce(() => real())
      .mockRejectedValue(new TypeError('offline'));
    render(DueView);
    await screen.findByTestId('due-list');
    await fireEvent.click(reviewOf('isms-incidents-2018')!);
    const dialog = (await screen.findByTestId('expired-dialog')).closest('dialog') as HTMLElement;
    await fireEvent.click(within(dialog).getByTestId('expired-act'));
    await screen.findByTestId('due-deleted');
    expect(reviewOf('isms-incidents-2018')).toBeNull();
    // The other repository stays on the list: it was true when it was read.
    expect(reviewOf('pilot-notes')).not.toBeNull();
  });

  it('answers for the repository of the request that runs, whatever the page asks about meanwhile', async () => {
    await useProfile('catalog-admin');
    status.set(await apiClient.getStatus());
    render(DueView);
    await screen.findByTestId('due-list');
    const release = hold('POST', '/api/v1/repositories/isms-incidents-2018/deletion');
    await fireEvent.click(reviewOf('isms-incidents-2018')!);
    const dialog = (await screen.findByTestId('expired-dialog')).closest('dialog') as HTMLElement;
    await fireEvent.click(within(dialog).getByTestId('expired-act'));
    // The person goes back and asks about the other repository while the first request is still running.
    await fireEvent.click(within(dialog).getByTestId('expired-back'));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    await fireEvent.click(reviewOf('pilot-notes')!);
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    // The dialog names the repository of the running request and no other.
    expect(dialog).toHaveTextContent('isms-incidents-2018');
    expect(dialog).not.toHaveTextContent('pilot-notes');
    release();
    await screen.findByTestId('due-deleted');
    // The answer of the first did not close the question about the second, which the dialog shows now.
    await waitFor(() => expect(dialog).toHaveTextContent('pilot-notes'));
    expect(dialog).toHaveAttribute('open');
    expect(dialog).not.toHaveTextContent('isms-incidents-2018');
  });
});
