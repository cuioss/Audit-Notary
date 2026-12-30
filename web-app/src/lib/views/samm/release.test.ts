import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { DocumentDiff, Status } from '../../api/types';
import { clearModels } from '../../samm/store';
import { session, status } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { findAlert, findStatusNotice, queryAlert } from '../../test/notices';
import { bodyOf, scenarioFetch } from '../../test/scenarioFetch';
import SammReleaseView from './SammReleaseView.svelte';
import {
  PAYMENTS,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q2_DOCUMENT,
  PAYMENTS_2026_Q4,
  PAYMENTS_2026_Q4_DOCUMENT,
} from '../../test/sammIds';

/**
 * The release of a SAMM assessment (UC-SAMM-4) against the `release` profile of `web-mock`.
 */
const PARAMS = { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 };

/**
 * Stubs fetch with a scenario, reads its session and status into the stores, as the shell does.
 *
 * @param reference the scenario, `name#state`
 * @param override answers that replace the scenario's for a path
 * @returns the scenario's fetch
 */
async function prepare(
  reference: string,
  override: (path: string, method: string) => Response | null = () => null,
) {
  const scenario = scenarioFetch(reference);
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    return (
      override(url.pathname, (init?.method ?? 'GET').toUpperCase()) ?? scenario.fetch(input, init)
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  session.set(await apiClient.getSession());
  status.set(await apiClient.getStatus());
  return { ...scenario, fetchMock };
}

/** @returns the release act, once the view has loaded */
async function act(): Promise<HTMLElement> {
  return screen.findByTestId('release-act');
}

beforeEach(() => clearModels());

afterEach(() => {
  vi.unstubAllGlobals();
  session.set(null);
  status.set(null);
});

describe('SammReleaseView', () => {
  it('shows what is released: the seal, the change since the last release and the record', async () => {
    await prepare('release');
    render(SammReleaseView, { params: PARAMS });
    expect(await act()).toHaveTextContent(/^Release$/);
    expect(
      screen.getByText('The assessment is frozen and recorded as a version.'),
    ).toBeInTheDocument();
    // The head is read from the element itself: a role query decides for every element of the record whether it is
    // hidden, and that costs seconds. The element is still checked for what a role query checked: that it is shown and
    // that its accessible name is the words.
    const head = document.querySelector('h1');
    expect(head).toHaveAccessibleName('Release Payments 2026 Q4');
    expect(head).toBeVisible();
    expect(screen.getByTestId('release-seal')).toBeInTheDocument();
    expect(await screen.findByText('Since Payments 2026 Q2')).toBeInTheDocument();
    expect(screen.getByText(/The first release: all 90 answers/)).toBeInTheDocument();
    expect(screen.getByTestId('record-sm')).toHaveTextContent('Strategy and Metrics');
    expect(screen.getByText('90 of 90 questions answered')).toBeInTheDocument();
    expect(screen.getByText(/Submitted for review by Alex Example/)).toBeInTheDocument();
    expect(
      screen.getByText('You confirm your identity once more before the release.'),
    ).toBeInTheDocument();
    // The tag is the server's to assign: it shows once the release is done.
    expect(screen.queryByTestId('release-tag')).toBeNull();
    expect(get(breadcrumb).map((crumb) => crumb.label)).toEqual([
      'Payments',
      'Payments 2026 Q4',
      'Release',
    ]);
  });

  it('steps up with the identity provider first and releases when back', async () => {
    const scenario = await prepare('release');
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    await vi.waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(scenario.state()).toBe('stepped-up');
    expect(screen.queryByTestId('release-done')).toBeNull();
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v1');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Payments 2026 Q4 is released',
    );
    expect(screen.getByText('Released by Noor Haddad', { exact: false })).toBeInTheDocument();
    expect(screen.getByTestId('release-open')).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`,
    );
    expect(scenario.state()).toBe('released');
  });

  it('asks for the password of a local user and refuses an empty one', async () => {
    const scenario = await prepare('release#password');
    render(SammReleaseView, { params: PARAMS });
    const button = await act();
    expect(button).toHaveTextContent(/^Release$/);
    expect(
      screen.getByText('You confirm your identity once more before the release.'),
    ).toBeInTheDocument();
    await fireEvent.click(button);
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await vi.waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(within(dialog).getByText('Confirm your identity')).toBeInTheDocument();
    await fireEvent.click(within(dialog).getByTestId('release-confirm'));
    expect(within(dialog).getByText('Fill in this field.')).toBeInTheDocument();
    expect(scenario.state()).toBe('password');
    await fireEvent.input(within(dialog).getByTestId('release-password'), {
      target: { value: 'secret' },
    });
    await fireEvent.click(within(dialog).getByTestId('release-confirm'));
    expect(await screen.findByTestId('release-done')).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute('open');
    expect(scenario.state()).toBe('released');
  });

  it('says when the password is not right and releases nothing', async () => {
    await prepare('release#wrong-password');
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await vi.waitFor(() => expect(dialog).toHaveAttribute('open'));
    await fireEvent.input(within(dialog).getByTestId('release-password'), {
      target: { value: 'wrong' },
    });
    await fireEvent.click(within(dialog).getByTestId('release-confirm'));
    expect(
      await within(dialog).findByText('The password is not right. Nothing was changed.'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('says that many people are logging in when no step-up can start, and writes nothing', async () => {
    const scenario = await prepare('release#too-many-logins');
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    expect(await findStatusNotice()).toHaveTextContent(
      'Many people are signing in right now. Try again in a minute.',
    );
    expect(screen.queryByTestId('release-done')).toBeNull();
    expect(scenario.state()).toBe('too-many-logins');
    expect(screen.getByTestId('release-act')).not.toHaveAttribute('aria-disabled');
    expect(screen.getByTestId('release-seal')).toBeInTheDocument();
  });

  it('closes the password dialog on cancel', async () => {
    await prepare('release#password');
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await fireEvent.click(within(dialog).getAllByRole('button', { name: 'Cancel' }).at(-1)!);
    expect(dialog).not.toHaveAttribute('open');
  });

  it('reads the record again when someone saved since the review', async () => {
    const scenario = await prepare('release#changed');
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    expect(
      await screen.findByText(
        'Someone saved after you opened the release. Check the changes again.',
      ),
    ).toBeInTheDocument();
    expect(scenario.state()).toBe('stepped-up');
    await vi.waitFor(() =>
      expect(
        scenario.fetchMock.mock.calls.filter((call) => String(call[0]).includes('/diff')),
      ).toHaveLength(2),
    );
  });

  it('offers the release only with the approve right', async () => {
    await prepare('workshop');
    render(SammReleaseView, { params: PARAMS });
    const button = await act();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Releasing needs the approve right.')).toBeInTheDocument();
    // The margin promises no freeze that cannot happen.
    expect(screen.queryByText('The assessment is frozen and recorded as a version.')).toBeNull();
    const release = vi.spyOn(apiClient, 'release');
    await fireEvent.click(button);
    expect(release).not.toHaveBeenCalled();
  });

  it('refuses an assessment that is no longer in review', async () => {
    await prepare('release#released');
    render(SammReleaseView, { params: PARAMS });
    await act();
    expect(screen.getByText('Only an assessment in review can be released.')).toBeInTheDocument();
    expect(screen.queryByText('The assessment is frozen and recorded as a version.')).toBeNull();
  });

  it('refuses an incomplete assessment', async () => {
    const document = bodyOf({
      body_file: 'samm-assessment-payments-2026-q4-in-review.json',
    }) as { answers: Record<string, unknown> };
    delete document.answers.sm;
    await prepare('release', (path) =>
      path === `/api/v1/documents/samm-assessments/${PAYMENTS_2026_Q4_DOCUMENT}`
        ? new Response(JSON.stringify(document), { status: 200 })
        : null,
    );
    render(SammReleaseView, { params: PARAMS });
    await act();
    expect(
      screen.getByText('Every question must be answered before the release.'),
    ).toBeInTheDocument();
  });

  it('releases without step-up when it is off, and shows other refusals', async () => {
    await prepare('release#stepped-up');
    status.set({ ...(get(status) as Status), stepUp: 'off' });
    vi.spyOn(apiClient, 'release').mockRejectedValueOnce(new TypeError('boom'));
    render(SammReleaseView, { params: PARAMS });
    const button = await act();
    expect(button).toHaveTextContent(/^Release$/);
    expect(screen.queryByText(/You confirm your identity/)).toBeNull();
    await fireEvent.click(button);
    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument();
  });

  it('asks a local user for the password when a step-up names no address', async () => {
    await prepare('release#password', (path, method) =>
      method === 'POST' && path.startsWith('/api/v1/releases/')
        ? new Response(JSON.stringify({ outcome: 'STEP_UP_REQUIRED' }), { status: 403 })
        : null,
    );
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    const field = await screen.findByTestId('release-password');
    // The field stands in the page before the question is asked: wait for the open dialog before typing.
    await vi.waitFor(() => expect(field.closest('dialog')).toHaveAttribute('open'));
    await fireEvent.input(field, { target: { value: 'secret' } });
    await fireEvent.click(screen.getByTestId('release-confirm'));
  });

  it('asks a user of the identity provider for no password when a step-up names no address', async () => {
    await prepare('release', (path, method) =>
      method === 'POST' && path.startsWith('/api/v1/releases/')
        ? new Response(JSON.stringify({ outcome: 'STEP_UP_REQUIRED' }), { status: 403 })
        : null,
    );
    render(SammReleaseView, { params: PARAMS });
    await fireEvent.click(await act());
    expect(await findAlert()).toHaveTextContent('Something went wrong');
    expect(document.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('shows the changes since the last release with the earlier answer', async () => {
    const diff = bodyOf({ body_file: 'samm-diff-payments-2026-q4.json' }) as DocumentDiff;
    diff.from = `assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1`;
    diff.sections[0].changes[0].before = 0.25;
    diff.sections[0].changes[1].after = null;
    diff.sections[0].changes[2].pointer = '/answers/sm/unknown/answer';
    diff.sections[1].part = 'unknown-part';
    await prepare('release', (path) =>
      path.endsWith('/diff') ? new Response(JSON.stringify(diff), { status: 200 }) : null,
    );
    render(SammReleaseView, { params: PARAMS });
    await act();
    expect(
      screen.getByText(`Changes since version assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1.`),
    ).toBeInTheDocument();
    const record = screen.getByTestId('record-sm');
    expect(record.querySelectorAll('del')).toHaveLength(1);
    expect(within(record).getByText('Not answered')).toBeInTheDocument();
    expect(within(record).getByText('/answers/sm/unknown/answer')).toBeInTheDocument();
    expect(screen.getByTestId('record-unknown-part')).toHaveTextContent('unknown-part');
  });

  it('is the not-found view for an assessment the scope does not list, not a failure (UA-082)', async () => {
    await prepare('release');
    render(SammReleaseView, { params: { scope: PAYMENTS, assessment: 'nope' } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(queryAlert()).toBeNull();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('shows a failure to load with its retry, which reads the release again', async () => {
    await prepare('release');
    const read = vi.spyOn(apiClient, 'getSammScope').mockRejectedValueOnce(new TypeError('down'));
    render(SammReleaseView, { params: PARAMS });
    expect(await findAlert()).toHaveTextContent('Something went wrong. Try again.');
    await fireEvent.click(screen.getByTestId('release-read-retry'));
    expect(await act()).toHaveTextContent(/^Release$/);
    expect(read).toHaveBeenCalledTimes(2);
  });

  // Only the scope's own read says the address leads nowhere: a record the server does not find is a failure with its retry.
  it.each(['getSammModel', 'getSammAssessment', 'getDiff'] as const)(
    'shows a refusal NOT_FOUND of %s as a failure with its retry, not as an address that leads nowhere',
    async (method) => {
      await prepare('release');
      const read = vi
        .spyOn(apiClient, method)
        .mockRejectedValueOnce(new ApiError('NOT_FOUND', 404));
      render(SammReleaseView, { params: PARAMS });
      expect(await findAlert()).toHaveTextContent('Something went wrong. Try again.');
      expect(screen.queryByTestId('not-found-view')).toBeNull();
      await fireEvent.click(screen.getByTestId('release-read-retry'));
      expect(await act()).toHaveTextContent(/^Release$/);
      expect(read).toHaveBeenCalledTimes(2);
    },
  );

  it('drops the answer of an earlier address that comes after the answer of the current one (UA-082)', async () => {
    await prepare('release');
    const real = apiClient.getSammScope.bind(apiClient);
    let releaseEarlier: () => void = () => {};
    const earlier = new Promise<void>((resolve) => (releaseEarlier = resolve));
    const read = vi.spyOn(apiClient, 'getSammScope').mockImplementationOnce(async (id) => {
      await earlier;
      return real(id);
    });
    const view = render(SammReleaseView, { params: { scope: 'nowhere', assessment: '2026-q4' } });
    await view.rerender({ params: PARAMS });
    expect(await act()).toHaveTextContent(/^Release$/);
    expect(read).toHaveBeenCalledTimes(2);
    // The earlier address names a scope that does not exist: its late answer, drawn, would replace the release.
    releaseEarlier();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    expect(queryAlert()).toBeNull();
    expect(screen.getByTestId('release-act')).toBeInTheDocument();
  });

  it('draws no breadcrumb for an address that leads nowhere after one that was found', async () => {
    await prepare('release');
    const view = render(SammReleaseView, { params: PARAMS });
    await act();
    expect(get(breadcrumb)).toHaveLength(3);
    // The scope of the earlier address still lists an assessment of this id: its path must not stay over the not-found view.
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValueOnce(new ApiError('NOT_FOUND', 404));
    await view.rerender({ params: { scope: 'nowhere', assessment: PARAMS.assessment } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await vi.waitFor(() => expect(get(breadcrumb)).toEqual([]));
  });

  it('drops the comparison of the previous release while the next one is read', async () => {
    await prepare('release');
    const view = render(SammReleaseView, { params: PARAMS });
    await act();
    expect(await screen.findByText('Since Payments 2026 Q2')).toBeInTheDocument();
    // The next read hangs: until it answers, nothing of the earlier comparison stands under the labels of the next release.
    vi.spyOn(apiClient, 'getSammScope').mockImplementationOnce(() => new Promise(() => {}));
    await view.rerender({ params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q2 } });
    await vi.waitFor(() => expect(screen.queryByText('Since Payments 2026 Q2')).toBeNull());
  });

  it('draws nothing of the release of an earlier address while the next address is read', async () => {
    await prepare('release');
    const view = render(SammReleaseView, { params: PARAMS });
    await act();
    expect(screen.getByTestId('record-sm')).toBeInTheDocument();
    // The next read hangs: until it answers, no seal, record or act of the earlier assessment stands under the new address.
    vi.spyOn(apiClient, 'getSammScope').mockImplementationOnce(() => new Promise(() => {}));
    await view.rerender({ params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q2 } });
    await vi.waitFor(() => expect(screen.queryByTestId('release-act')).toBeNull());
    expect(screen.queryByTestId('record-sm')).toBeNull();
    expect(screen.queryByTestId('release-seal')).toBeNull();
    expect(document.querySelector('h1')).not.toHaveTextContent('Payments 2026 Q4');
  });

  it('keeps the failure and its busy retry, with the focus, while the retried read runs, then focuses the title', async () => {
    await prepare('release');
    const real = apiClient.getSammScope.bind(apiClient);
    let answer: () => void = () => {};
    vi.spyOn(apiClient, 'getSammScope')
      .mockRejectedValueOnce(new TypeError('down'))
      .mockImplementationOnce((id) => new Promise((resolve) => (answer = () => resolve(real(id)))));
    render(SammReleaseView, { params: PARAMS });
    expect(await findAlert()).toHaveTextContent('Something went wrong. Try again.');
    const retry = screen.getByTestId('release-read-retry');
    retry.focus();
    await fireEvent.click(retry);
    // The read runs: the notice and the pressed act stand, busy, and keep the focus (UA-007).
    await vi.waitFor(() => expect(retry).toHaveAttribute('data-busy', 'true'));
    expect(retry.isConnected).toBe(true);
    expect(document.activeElement).toBe(retry);
    answer();
    expect(await act()).toHaveTextContent(/^Release$/);
    // The notice is gone with its act: the title of the page takes the focus, never the page.
    await vi.waitFor(() => expect(document.activeElement).toBe(document.querySelector('h1')));
  });

  it('leaves the focus on the retry when the retried read fails again', async () => {
    await prepare('release');
    const read = vi
      .spyOn(apiClient, 'getSammScope')
      .mockRejectedValueOnce(new TypeError('down'))
      .mockRejectedValueOnce(new TypeError('down'));
    render(SammReleaseView, { params: PARAMS });
    await findAlert();
    const retry = screen.getByTestId('release-read-retry');
    retry.focus();
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(retry).not.toHaveAttribute('data-busy', 'true'));
    expect(screen.getByTestId('release-read-retry')).toBe(retry);
    expect(document.activeElement).toBe(retry);
    expect(screen.queryByTestId('release-act')).toBeNull();
  });

  it('does without a comparison it cannot read', async () => {
    await prepare('release', (path) =>
      path.endsWith('/compare') ? new Response('{}', { status: 500 }) : null,
    );
    render(SammReleaseView, { params: PARAMS });
    await act();
    expect(screen.queryByText('Since Payments 2026 Q2')).toBeNull();
  });
});
