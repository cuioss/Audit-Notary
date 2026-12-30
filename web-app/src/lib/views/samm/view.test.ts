import { tick } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({
  beforeNavigate: () => {},
  afterNavigate: () => {},
  goto: vi.fn(),
}));

import { apiClient, type EventListener } from '../../api/client';
import { ApiError } from '../../api/errors';
import { clearModels } from '../../samm/store';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { session } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { findAlert, getAlert, queryAlert } from '../../test/notices';
import { scenarioFetch } from '../../test/scenarioFetch';
import SammView from './SammView.svelte';
import {
  PAYMENTS,
  PAYMENTS_2026_Q4,
  PAYMENTS_2026_Q4_DOCUMENT,
  IDENTITY,
  SHOP,
  MOBILE,
} from '../../test/sammIds';

/**
 * The SAMM lens against the `web-mock` profiles (AUN-TEST-1).
 */
let listeners: EventListener[] = [];

/**
 * Stubs fetch with a profile, signs its user in and captures the listener of the event stream.
 *
 * @param profile `name` or `name#state`
 */
async function useProfile(profile: string): Promise<void> {
  vi.stubGlobal('fetch', scenarioFetch(profile).fetch);
  session.set(await apiClient.getSession());
  vi.spyOn(apiClient, 'subscribeEvents').mockImplementation((listener) => {
    listeners.push(listener);
    return () => {};
  });
}

beforeEach(() => {
  clearModels();
  listeners = [];
});

afterEach(() => {
  session.set(null);
  vi.unstubAllGlobals();
});

/** A well-formed ULID that names no scope and no assessment of the scenarios. */
const UNKNOWN_ULID = '01JZF9Z9Z9Z9Z9Z9Z9Z9Z9Z9Z9';

describe('SammView', () => {
  it('waits for the name of a practice while its model is read, whatever the read of the assessment did', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    const original = apiClient.getSammModel.bind(apiClient);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(apiClient, 'getSammModel').mockImplementation(async (version) => {
      await gate;
      return original(version);
    });
    vi.spyOn(apiClient, 'getSammAssessment').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    const view = render(SammView, { params: { scope: PAYMENTS } });
    await vi.waitFor(() =>
      expect(get(breadcrumb)).toEqual([{ label: 'Payments', href: `/samm/scope/${PAYMENTS}` }]),
    );
    await view.rerender({
      params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'sm' },
    });
    // The read of the assessment failed, which the notice says; the practice has no name yet and is not named by its id.
    await vi.waitFor(() => expect(announcements.assertive).toHaveLength(2));
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(announcements.polite).toEqual([]);
    release();
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual(['Practice Strategy and Metrics opened']),
    );
    clearAnnouncements();
  });

  it('says the id of a scope whose read failed, once, and the id of the next one', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(SammView, { params: {} });
    await screen.findByTestId('scope-list');
    await view.rerender({ params: { scope: PAYMENTS } });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Scope ${PAYMENTS} opened`]));
    await view.rerender({ params: { scope: 'ledger' } });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Scope ledger opened']));
    clearAnnouncements();
  });

  it('says the failed read of each scope the person chooses, also when the one before failed the same way', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(SammView, { params: { scope: PAYMENTS } });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The scope “${PAYMENTS}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
    await view.rerender({ params: { scope: 'ledger' } });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        'The scope “ledger” could not be read.',
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
  });

  it.each([
    ['an assessment the scope does not list', { scope: PAYMENTS, assessment: '1999-q1' }],
    ['an assessment by the readable name of its title', { scope: PAYMENTS, assessment: '2026-q4' }],
    [
      'an assessment whose ULID the scope does not list',
      { scope: PAYMENTS, assessment: UNKNOWN_ULID },
    ],
    [
      'a practice of an assessment the scope does not list',
      { scope: PAYMENTS, assessment: '1999-q1', practice: 'sm' },
    ],
    [
      'a practice the model does not have',
      { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'no-such-practice' },
    ],
  ])('announces %s as not found, with no crumb left at the loading text', async (_case, params) => {
    clearAnnouncements();
    await useProfile('workshop');
    const view = render(SammView, { params: { scope: PAYMENTS } });
    await screen.findByTestId('scope-sheet');
    clearAnnouncements();
    await view.rerender({ params });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Address not found']));
    expect(get(breadcrumb)).toEqual([]);
    // The way back to an address that exists draws the lens again.
    await view.rerender({ params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    clearAnnouncements();
  });

  it('waits for the scope read after a creation before it says that the new assessment does not exist', async () => {
    await useProfile('workshop');
    const original = apiClient.getSammScope.bind(apiClient);
    const view = render(SammView, {
      route: 'samm.assessment.new',
      params: { scope: SHOP },
      onnavigate: vi.fn(),
    });
    await fireEvent.input(await screen.findByTestId('new-assessment-title'), {
      target: { value: 'Created' },
    });
    const create = screen.getByTestId('create-assessment');
    // The scope as it was read before the creation does not list the assessment; the read that does is under way.
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(apiClient, 'getSammScope').mockImplementation(async (id) => {
      await gate;
      const scope = await original(id);
      const [first] = scope.assessments;
      return { ...scope, assessments: [{ ...first, id: 'created', title: 'Created' }] };
    });
    await fireEvent.click(create);
    await vi.waitFor(() => expect(apiClient.getSammScope).toHaveBeenCalled());
    await view.rerender({
      route: 'samm.assessment',
      params: { scope: SHOP, assessment: 'created' },
    });
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    release();
    await vi.waitFor(() => expect(get(breadcrumb).at(-1)?.label).toBe('Created'));
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('names a created assessment by its id when the scope cannot be read after the creation', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    const view = render(SammView, { route: 'samm.assessment.new', params: { scope: SHOP } });
    await screen.findByTestId('new-assessment-sheet');
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    await view.rerender({ route: 'samm', params: { scope: SHOP, assessment: 'created' } });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Assessment created opened']));
    expect(getAlert()).toBeInTheDocument();
    expect(get(breadcrumb).at(-1)?.label).toBe('created');
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    clearAnnouncements();
  });

  it('opens an assessment of another scope without leaving the lens', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    const view = render(SammView, { params: { scope: SHOP } });
    await screen.findByTestId('scope-sheet');
    const lens = screen.getByTestId('samm-view');
    await view.rerender({ params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual(['Assessment Payments 2026 Q4 opened']),
    );
    expect(screen.getByTestId('samm-view')).toBe(lens);
    clearAnnouncements();
  });

  it('reads the scope again for an assessment that was created elsewhere since it was read', async () => {
    await useProfile('workshop');
    const original = apiClient.getSammScope.bind(apiClient);
    const view = render(SammView, { params: { scope: PAYMENTS } });
    await screen.findByTestId('scope-sheet');
    vi.spyOn(apiClient, 'getSammScope').mockImplementation(async (id) => {
      const scope = await original(id);
      const [first] = scope.assessments;
      return { ...scope, assessments: [{ ...first, id: 'newer', title: 'Newer' }] };
    });
    await view.rerender({ params: { scope: PAYMENTS, assessment: 'newer' } });
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    await vi.waitFor(() => expect(get(breadcrumb).at(-1)?.label).toBe('Newer'));
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('reads the scope again when an address that led nowhere is opened once more', async () => {
    await useProfile('workshop');
    const original = apiClient.getSammScope.bind(apiClient);
    const view = render(SammView, { params: { scope: PAYMENTS, assessment: 'later' } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await view.rerender({ params: { scope: PAYMENTS } });
    await screen.findByTestId('scope-sheet');
    // The assessment is created meanwhile, and the scope shown does not know it.
    vi.spyOn(apiClient, 'getSammScope').mockImplementation(async (id) => {
      const scope = await original(id);
      const [first] = scope.assessments;
      return { ...scope, assessments: [{ ...first, id: 'later', title: 'Later' }] };
    });
    await view.rerender({ params: { scope: PAYMENTS, assessment: 'later' } });
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    await vi.waitFor(() => expect(get(breadcrumb).at(-1)?.label).toBe('Later'));
  });

  it('says that the scope could not be read again beside a practice its model does not have', async () => {
    await useProfile('workshop');
    const view = render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    await screen.findByTestId('assessment-sheet');
    // The refresh of the scope for an assessment it does not list fails, and the person goes on to a practice.
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    await view.rerender({ params: { scope: PAYMENTS, assessment: 'later' } });
    await findAlert();
    await view.rerender({
      params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'zz' },
    });
    await tick();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    expect(await findAlert()).toBeInTheDocument();
  });

  it('shows the scopes and their overview at /samm', async () => {
    await useProfile('workshop');
    render(SammView, { params: {} });
    expect(await screen.findByTestId('scope-list')).toBeInTheDocument();
    expect(screen.getByTestId('samm-overview')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('draws the overview as a table of the kit: a row head per scope and every other cell named (UA-047)', async () => {
    await useProfile('workshop');
    render(SammView, { params: {} });
    const overview = await screen.findByTestId('samm-overview');
    const table = await vi.waitFor(() => {
      const found = overview.querySelector('table');
      if (!found) throw new Error('The overview has no table yet.');
      return found;
    });
    expect(table).toHaveAttribute('data-testid', 'samm-register');
    const rows = [...table.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.querySelectorAll('th[scope="row"]')).toHaveLength(1);
      const cells = [...row.querySelectorAll('td')];
      expect(cells).toHaveLength(3);
      for (const cell of cells) expect(cell.getAttribute('data-label')).toBeTruthy();
    }
  });

  it('shows a scope beside the scopes and names it in the breadcrumb', async () => {
    await useProfile('workshop');
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([{ label: 'Payments', href: `/samm/scope/${PAYMENTS}` }]);
  });

  it('shows an assessment as its sheet', async () => {
    await useProfile('workshop');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    expect(await screen.findByTestId('assessment-sheet')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(get(breadcrumb).map((entry) => entry.label)).toEqual(['Payments', 'Payments 2026 Q4']),
    );
  });

  it('shows a practice and reads the assessment again when it was saved', async () => {
    await useProfile('workshop');
    const read = vi.spyOn(apiClient, 'getSammAssessment');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'sm' } });
    expect(await screen.findByTestId('practice-sheet')).toBeInTheDocument();
    expect(get(breadcrumb).at(-1)).toEqual({
      label: 'Strategy and Metrics',
      href: `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    });
    expect(read).toHaveBeenCalledTimes(1);

    vi.stubGlobal('fetch', scenarioFetch('workshop#saved-by-other').fetch);
    for (const listener of listeners) {
      listener('document-saved', { repository: 'samm-assessments', id: 'other' });
      listener('document-saved', { repository: 'samm-assessments', id: PAYMENTS_2026_Q4_DOCUMENT });
    }
    await vi.waitFor(() =>
      expect(screen.getAllByText('Jordan Weber just saved this practice.').length).toBeGreaterThan(
        0,
      ),
    );
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('moves along the chain when the address changes', async () => {
    await useProfile('workshop');
    const { rerender } = render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    await rerender({ params: { scope: IDENTITY } });
    await vi.waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Identity'),
    );
    await rerender({ params: {} });
    expect(await screen.findByTestId('samm-overview')).toBeInTheDocument();
  });

  it('says when the scopes cannot be read', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammScopes').mockRejectedValue(new Error('down'));
    render(SammView, { params: {} });
    expect(await findAlert()).toHaveTextContent('The list of the scopes could not be read.');
  });

  it.each([
    ['a ULID no scope has', UNKNOWN_ULID],
    ['the readable name of a scope, which is its title and not its id', 'payments'],
  ])('shows %s as a scope that does not exist', async (_case, scope) => {
    await useProfile('workshop');
    render(SammView, { params: { scope } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(queryAlert()).toBeNull();
  });

  it('shows a scope that was not found once a later read gives it', async () => {
    await useProfile('workshop');
    const found = await apiClient.getSammScope(PAYMENTS);
    const read = vi
      .spyOn(apiClient, 'getSammScope')
      .mockRejectedValueOnce(new ApiError('NOT_FOUND', 404))
      .mockResolvedValue(found);
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    for (const listener of listeners) {
      listener('document-created', { repository: 'samm-assessments', id: PAYMENTS, kind: 'scope' });
    }
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('takes back the notice of a failed read when the next read says that the scope does not exist', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammScope')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('NOT_FOUND', 404));
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await findAlert()).toBeInTheDocument();
    for (const listener of listeners) {
      listener('document-created', { repository: 'samm-assessments', id: PAYMENTS, kind: 'scope' });
    }
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await vi.waitFor(() => expect(queryAlert()).toBeNull());
  });

  it('says when a scope cannot be read', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await findAlert()).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('says when the model or the assessment cannot be read', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammModel').mockRejectedValue(new Error('down'));
    vi.spyOn(apiClient, 'getSammAssessment').mockRejectedValue(new Error('down'));
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    await screen.findByTestId('read-failed-model');
    expect(await findAlert()).toHaveTextContent('The assessment “');
  });

  it('shows the whole chain as columns on a wide screen and reads again after a save', async () => {
    await useProfile('workshop');
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2400);
    const read = vi.spyOn(apiClient, 'getSammAssessment');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'sm' } });
    expect(await screen.findByTestId('assessment-list')).toBeInTheDocument();
    expect(await screen.findByTestId('practice-list')).toBeInTheDocument();
    await fireEvent.click(await screen.findByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });

  it('empties the breadcrumb when it closes', async () => {
    await useProfile('workshop');
    const { unmount } = render(SammView, { params: { scope: PAYMENTS } });
    await screen.findByTestId('scope-sheet');
    unmount();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('keeps the failure of the model while the assessment loads', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammModel').mockRejectedValue(new ApiError('NETWORK', 0));
    const read = vi.spyOn(apiClient, 'getSammAssessment');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    expect(await findAlert()).toHaveTextContent('There is no connection to Audit Notary.');
    // The assessment's own read succeeds after the model failed; the model's failure stays said.
    await vi.waitFor(() => expect(read).toHaveBeenCalled());
    await read.mock.results[0].value;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getAlert()).toHaveTextContent('There is no connection to Audit Notary.');
  });

  it('reads a save that arrives during the first read, and drops an older answer', async () => {
    await useProfile('workshop');
    const original = apiClient.getSammAssessment.bind(apiClient);
    let releaseFirst: () => void = () => {};
    const reads: string[] = [];
    vi.spyOn(apiClient, 'getSammAssessment').mockImplementation(async (id) => {
      reads.push(id);
      if (reads.length === 1) {
        await new Promise<void>((resolve) => (releaseFirst = resolve));
        return { ...(await original(id)), title: 'Stale' };
      }
      return original(id);
    });
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    await vi.waitFor(() => expect(reads).toHaveLength(1));
    for (const listener of listeners) {
      listener('document-saved', {
        repository: 'samm-assessments',
        id: PAYMENTS_2026_Q4_DOCUMENT,
        fields: [],
      });
    }
    await vi.waitFor(() => expect(reads).toHaveLength(2));
    expect(await screen.findByTestId('assessment-sheet')).toBeInTheDocument();
    releaseFirst();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Payments 2026 Q4');
  });

  it('drops the answer of the first read of a scope when a refresh was read meanwhile', async () => {
    await useProfile('workshop');
    const original = apiClient.getSammScope.bind(apiClient);
    let releaseFirst: () => void = () => {};
    const reads: string[] = [];
    vi.spyOn(apiClient, 'getSammScope').mockImplementation(async (id) => {
      reads.push(id);
      if (reads.length === 1) {
        await new Promise<void>((resolve) => (releaseFirst = resolve));
        return { ...(await original(id)), title: 'Stale' };
      }
      return original(id);
    });
    render(SammView, { params: { scope: PAYMENTS } });
    await vi.waitFor(() => expect(reads).toHaveLength(1));
    for (const listener of listeners) {
      listener('document-transitioned', {
        repository: 'samm-assessments',
        id: PAYMENTS_2026_Q4_DOCUMENT,
        state: 'released',
      });
    }
    await vi.waitFor(() => expect(reads).toHaveLength(2));
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    releaseFirst();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Payments');
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveTextContent('Stale');
  });

  it('opens the form of a new scope at /samm/scope/new and names it in the breadcrumb', async () => {
    await useProfile('workshop');
    const onnavigate = vi.fn();
    render(SammView, { route: 'samm.new', params: {}, onnavigate });
    expect(await screen.findByTestId('new-scope-sheet')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([{ label: 'New scope', href: '/samm/scope/new' }]);
  });

  it('creates the scope, reads the scopes again and moves to its address', async () => {
    await useProfile('workshop');
    const onnavigate = vi.fn();
    const scopes = vi.spyOn(apiClient, 'getSammScopes');
    render(SammView, { route: 'samm.new', params: {}, onnavigate });
    await screen.findByTestId('new-scope-sheet');
    await fireEvent.input(screen.getByTestId('new-scope-title'), { target: { value: 'Mobile' } });
    await fireEvent.click(screen.getByTestId('new-scope-kind-organisation'));
    await fireEvent.click(screen.getByTestId('create-scope'));
    await vi.waitFor(() =>
      expect(onnavigate).toHaveBeenCalledWith(`/samm/scope/${MOBILE}`, { replace: true }),
    );
    expect(scopes).toHaveBeenCalledTimes(2);
  });

  it('opens the form of a new assessment at /samm/scope/{scope}/assessment/new', async () => {
    await useProfile('workshop');
    render(SammView, { route: 'samm.assessment.new', params: { scope: SHOP } });
    expect(await screen.findByTestId('new-assessment-sheet')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(get(breadcrumb).map((entry) => entry.label)).toEqual(['Web shop', 'New assessment']),
    );
  });

  it('offers no form to a reader and says why on the overview', async () => {
    await useProfile('read-only');
    render(SammView, { route: 'samm.new', params: {} });
    expect(await screen.findByTestId('new-scope-no-right')).toBeInTheDocument();
    expect(screen.queryByTestId('new-scope-link')).not.toBeInTheDocument();
  });

  it('follows one New scope on the create key N, though the column and the overview both offer it', async () => {
    await useProfile('workshop');
    render(SammView, { params: {} });
    const column = await screen.findByTestId('new-scope-link');
    const overview = await screen.findByTestId('new-scope');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    for (const act of [column, overview]) {
      expect(act).toHaveAttribute('href', '/samm/scope/new');
      expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
      act.addEventListener('click', clicks);
    }
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('only moves the focus to New scope on N for a reader, whose reason stands beside it', async () => {
    await useProfile('read-only');
    render(SammView, { params: {} });
    await screen.findByTestId('samm-overview');
    const act = await screen.findByTestId('new-scope');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(act).toHaveFocus());
  });

  it('reads the scopes again when one was created elsewhere, and the open scope with them', async () => {
    await useProfile('workshop');
    const scopes = vi.spyOn(apiClient, 'getSammScopes');
    const scope = vi.spyOn(apiClient, 'getSammScope');
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    for (const listener of listeners) {
      listener('document-created', { repository: 'samm-assessments', id: MOBILE, kind: 'scope' });
      listener('document-created', { repository: 'other', id: 'x', kind: 'scope' });
    }
    await vi.waitFor(() => expect(scopes).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(scope).toHaveBeenCalledTimes(2));
  });

  it('reads the scope again when its targets were saved elsewhere', async () => {
    await useProfile('workshop');
    const scope = vi.spyOn(apiClient, 'getSammScope');
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    for (const listener of listeners) {
      listener('document-saved', {
        repository: 'samm-assessments',
        id: PAYMENTS,
        part: 'targets',
        fields: ['/ta'],
      });
    }
    await vi.waitFor(() => expect(scope).toHaveBeenCalledTimes(2));
  });

  it('reads the assessment, its scope and the lists again when another person released it', async () => {
    await useProfile('workshop');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 } });
    expect(await screen.findByTestId('assessment-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('start-new-assessment')).not.toBeInTheDocument();
    const scopes = vi.spyOn(apiClient, 'getSammScopes');
    const scope = vi.spyOn(apiClient, 'getSammScope');
    const assessment = vi.spyOn(apiClient, 'getSammAssessment');
    // Noor Haddad releases it while this sheet is open: the event is all this page hears of it.
    vi.stubGlobal('fetch', scenarioFetch('workshop#assessment-released-meanwhile').fetch);
    for (const listener of listeners) {
      listener('document-transitioned', {
        repository: 'samm-assessments',
        id: PAYMENTS_2026_Q4_DOCUMENT,
        state: 'released',
        version: 1,
      });
      listener('document-transitioned', { repository: 'other', id: 'x', state: 'released' });
    }
    expect(await screen.findByTestId('start-new-assessment')).toBeInTheDocument();
    expect(scopes).toHaveBeenCalledTimes(1);
    expect(scope).toHaveBeenCalledTimes(1);
    expect(assessment).toHaveBeenCalledTimes(1);
  });

  it('reads the scope again with the assessment when a save found it released meanwhile', async () => {
    const { goto } = await (async () => {
      await useProfile('workshop');
      return {
        goto: (state: string) => vi.stubGlobal('fetch', scenarioFetch(`workshop#${state}`).fetch),
      };
    })();
    const scope = vi.spyOn(apiClient, 'getSammScope');
    render(SammView, { params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4, practice: 'sm' } });
    expect(await screen.findByTestId('practice-sheet')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    // Another person released the assessment: the save is refused, and the scope's open assessment is gone with it.
    goto('assessment-released-meanwhile');
    const reads = scope.mock.calls.length;
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(scope.mock.calls.length).toBeGreaterThan(reads));
    expect(await screen.findByTestId('start-new-assessment')).toBeInTheDocument();
  });

  it('says when the pinned models cannot be read', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getSammModels').mockRejectedValue(new ApiError('NETWORK', 0));
    render(SammView, { params: {} });
    expect(await findAlert()).toHaveTextContent('There is no connection to Audit Notary.');
  });

  it('keeps the scope when a read after a save fails', async () => {
    await useProfile('workshop');
    render(SammView, { params: { scope: PAYMENTS } });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    vi.spyOn(apiClient, 'getSammScope').mockRejectedValue(new ApiError('NETWORK', 0));
    for (const listener of listeners) {
      listener('document-saved', { repository: 'samm-assessments', id: PAYMENTS });
    }
    expect(await findAlert()).toBeInTheDocument();
    expect(screen.getByTestId('scope-sheet')).toBeInTheDocument();
  });
});
