import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { IncidentYearList, IncidentYears } from '../../api/types';
import { status } from '../../stores/app';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import { readData } from '../../test/scenarioFetch';
import IncidentsView from './IncidentsView.svelte';

/**
 * The form of a new incident (UC-IR-1) against the profiles of the mock (AUN-TEST-1): the title and the awareness, the
 * create that moves the page to the new incident, the refusals where the fields are, the confirmation a create may ask
 * for, and the states of a person without the right, of a year that takes no new incident and of an installation without a
 * repository for today.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

const yearsOfMock = readData<IncidentYears>('incidents-years.json');
const yearOfMock = readData<IncidentYearList>('incidents-year-2025.json');

const CREATE = 'POST /api/v1/documents/isms-incidents-2026';
const NEW_ID = '01JZA8F0H2K4M6P8R0T2W4Y6A8';

/**
 * @param profile `name` or `name#state`
 * @param year the year of the address
 * @param lang the language
 * @returns the kit and the navigation spy, with the form open
 */
async function open(
  profile = 'workshop',
  year = '2026',
  lang: 'en' | 'de' = 'en',
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang);
  status.set(await apiClient.getStatus());
  const onnavigate = vi.fn();
  render(IncidentsView, { route: 'incidents.new', params: { year }, onnavigate });
  return { ...kit, onnavigate };
}

/** The answers of an installation that also holds the incidents of 2024. */
const OLDER_YEAR = {
  'GET /api/v1/incidents': {
    ...yearsOfMock,
    years: [
      ...yearsOfMock.years,
      { ...yearsOfMock.years[1], year: 2024, address: '/incident-reports/year/2024' },
    ],
  },
  'GET /api/v1/incidents/2024': { ...yearOfMock, year: 2024 },
};

/** Types the title the way the person does. */
async function typeTitle(text: string) {
  await fireEvent.input(await screen.findByLabelText(/^Title/), { target: { value: text } });
}

describe('the form', () => {
  it('is a sheet beside the list of the year, with the title and the awareness asked for', async () => {
    await open();
    await screen.findByTestId('new-incident-sheet');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New incident');
    expect(screen.getByText(/An incident of 2026/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Became aware at/)).toBeInTheDocument();
    // The chain is years, the year, the new incident: the sheet is the last level.
    expect(screen.getByTestId('incidents-view')).toBeInTheDocument();
  });

  it('asks for the title first and says why the act waits, without a technical word', async () => {
    await open();
    const act = await screen.findByTestId('create-incident');
    expect(act).toHaveTextContent('Create incident');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Enter a title first.')).toBeInTheDocument();
    await typeTitle('Suspicious logins from the VPN gateway');
    expect(screen.getByTestId('create-incident')).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('save-state')).toHaveTextContent('Not saved yet.');
  });

  it('is not a change again when the awareness was typed and cleared', async () => {
    await open();
    const aware = await screen.findByLabelText(/Became aware at/);
    await fireEvent.input(aware, { target: { value: '2026-11-26T09:30' } });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Your text stays on this page');
    await fireEvent.input(aware, { target: { value: '' } });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Nothing is kept until');
  });

  it('is read in German', async () => {
    await open('workshop', '2026', 'de');
    expect(await screen.findByTestId('create-incident')).toHaveTextContent('Vorfall anlegen');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Neuer Vorfall');
    expect(screen.getByText('Geben Sie zuerst einen Titel ein.')).toBeInTheDocument();
  });
});

describe('the create', () => {
  it('sends the title with the awareness, then lands on the new incident without a place in the history', async () => {
    const kit = await open();
    await typeTitle('  Suspicious logins from the VPN gateway ');
    await fireEvent.input(screen.getByLabelText(/Became aware at/), {
      target: { value: '2026-11-26T09:30' },
    });
    await fireEvent.click(screen.getByTestId('create-incident'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(
        `/incident-reports/year/2026/incident/${NEW_ID}`,
        { replace: true },
      ),
    );
    const sent = kit.bodies.find((entry) => entry.request === CREATE)?.body as {
      kind: string;
      year: number;
      parts: Record<string, { fields: Record<string, string> }>;
    };
    expect(sent.kind).toBe('incident');
    expect(sent.year).toBe(2026);
    expect(sent.parts.data.fields).toEqual({ '/title': 'Suspicious logins from the VPN gateway' });
    expect(sent.parts.triage.fields['/aware-at']).toMatch(/^2026-11-26T\d\d:\d\d:00Z$/);
    expect(kit.scenario.state()).toBe('incident-created');
  });

  it('sends the title alone when the awareness is not known yet', async () => {
    const kit = await open();
    await typeTitle('Laptop with customer extracts lost');
    await fireEvent.click(screen.getByTestId('create-incident'));
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalled());
    const sent = kit.bodies.find((entry) => entry.request === CREATE)?.body as {
      parts: Record<string, unknown>;
    };
    expect(Object.keys(sent.parts)).toEqual(['data']);
  });

  it('writes an incident of the year before in the repository of today, under the year it was started from', async () => {
    const kit = await open('workshop#incident-create-year-before', '2025');
    expect(await screen.findByText(/An incident of 2025/)).toBeInTheDocument();
    await typeTitle("Sign-ins with a revoked account on New Year's Eve");
    await fireEvent.click(screen.getByTestId('create-incident'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(
        '/incident-reports/year/2025/incident/01JZA9G1J3M5P7R9T1V3X5Z7B9',
        {
          replace: true,
        },
      ),
    );
    expect(kit.bodies.find((entry) => entry.request === CREATE)?.body).toMatchObject({
      kind: 'incident',
      year: 2025,
    });
    expect(kit.scenario.state()).toBe('incident-year-two-repositories');
  });

  it('reads the year and the years again, so that the new incident is in the list', async () => {
    const kit = await open();
    await screen.findByTestId('new-incident-sheet');
    await typeTitle('Suspicious logins from the VPN gateway');
    await fireEvent.click(screen.getByTestId('create-incident'));
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/incidents/2026'),
      ).toHaveLength(2),
    );
    await vi.waitFor(() =>
      expect(kit.requests.filter((request) => request === 'GET /api/v1/incidents')).toHaveLength(2),
    );
  });

  it('keeps what was typed and says where it is wrong when the server refuses the fields', async () => {
    const kit = await open('workshop#incident-create-invalid');
    await typeTitle('Suspicious logins from the VPN gateway');
    await fireEvent.click(screen.getByTestId('create-incident'));
    expect(await screen.findByText('Fill in this field.')).toBeInTheDocument();
    // The status and the field say it; no third sentence stands above the form.
    expect(screen.queryByText('Some entries are not valid. Correct the marked fields.')).toBeNull();
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Suspicious logins from the VPN gateway');
    expect(kit.onnavigate).not.toHaveBeenCalled();
    expect(screen.getByTestId('save-state')).toHaveTextContent('Some entries need a correction');
  });

  it('says at the field that the awareness is not in the year of the repository', async () => {
    const kit = await open();
    vi.spyOn(apiClient, 'createDocument').mockRejectedValueOnce(
      new ApiError('VALIDATION', 422, [
        { part: 'triage', pointer: '/aware-at', code: 'OUT_OF_YEAR' },
      ]),
    );
    await typeTitle('Card data exposed');
    await fireEvent.input(screen.getByLabelText(/Became aware at/), {
      target: { value: '2025-12-31T23:30' },
    });
    await fireEvent.click(screen.getByTestId('create-incident'));
    expect(
      await screen.findByText(
        'This time is not in the year of the incident. Choose a time within that year.',
      ),
    ).toBeInTheDocument();
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('tells a create the Git server cannot take, and keeps the text', async () => {
    await open();
    vi.spyOn(apiClient, 'createDocument').mockRejectedValueOnce(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    await typeTitle('Card data exposed');
    await fireEvent.click(screen.getByTestId('create-incident'));
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Card data exposed');
  });

  it.each([
    ['left', 0],
    ['open', 1],
  ])('confirms at the provider only while the form is open (%s)', async (form, leaves) => {
    await open();
    let refuse: (error: ApiError) => void = () => {};
    vi.spyOn(apiClient, 'createDocument').mockReturnValueOnce(
      new Promise((_, reject) => (refuse = reject)),
    );
    const leave = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await typeTitle('Card data exposed');
    await fireEvent.click(screen.getByTestId('create-incident'));
    if (form === 'left') cleanup();
    refuse(new ApiError('STEP_UP_REQUIRED', 403, [], { stepUp: '/api/v1/auth/login?step-up=mfa' }));
    await vi.advanceTimersByTimeAsync(50);
    expect(leave).toHaveBeenCalledTimes(leaves);
  });

  it('asks the local user for the password when the server asks, and sends the same create with it', async () => {
    const kit = await open();
    const create = vi
      .spyOn(apiClient, 'createDocument')
      .mockRejectedValueOnce(new ApiError('STEP_UP_REQUIRED', 403))
      .mockResolvedValueOnce({
        outcome: 'CREATED',
        id: NEW_ID,
        repository: 'isms-incidents-2026',
        address: `/incident-reports/year/2026/incident/${NEW_ID}`,
        state: 'draft',
        version: 1,
        at: '2026-11-26T09:41:00Z',
        parts: {},
      });
    status.update((held) => (held ? { ...held, stepUp: 'password' } : held));
    await typeTitle('Card data exposed');
    await fireEvent.input(screen.getByLabelText(/Became aware at/), {
      target: { value: '2026-11-26T09:30' },
    });
    await fireEvent.click(screen.getByTestId('create-incident'));
    const password = await screen.findByTestId('create-password');
    // The field stands in the page before the question is asked: wait for the open dialog before typing.
    await vi.waitFor(() => expect(password.closest('dialog')).toHaveAttribute('open'));
    await fireEvent.input(password, { target: { value: 'secret' } });
    await fireEvent.click(screen.getByTestId('create-confirm'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(
        `/incident-reports/year/2026/incident/${NEW_ID}`,
        { replace: true },
      ),
    );
    // Two requests with the same data: the password is the only thing the second adds.
    expect(create).toHaveBeenCalledTimes(2);
    const [first, second] = create.mock.calls;
    expect(first?.[0]).toBe('isms-incidents-2026');
    expect(first?.[1]).toMatchObject({
      kind: 'incident',
      parts: {
        data: { fields: { '/title': 'Card data exposed' } },
        triage: { fields: { '/aware-at': '2026-11-26T08:30:00Z' } },
      },
    });
    expect(first?.[2]).toBeUndefined();
    expect(second?.[0]).toBe(first?.[0]);
    expect(second?.[1]).toEqual(first?.[1]);
    expect(second?.[2]).toBe('secret');
  });

  it('does not move the person to the incident of an earlier year once they opened the form of another', async () => {
    await useProfile('workshop');
    status.set(await apiClient.getStatus());
    const onnavigate = vi.fn();
    const view = render(IncidentsView, {
      route: 'incidents.new',
      params: { year: '2026' },
      onnavigate,
    });
    let answer: (value: Awaited<ReturnType<typeof apiClient.createDocument>>) => void = () => {};
    vi.spyOn(apiClient, 'createDocument').mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    await typeTitle('Card data exposed');
    await fireEvent.click(screen.getByTestId('create-incident'));
    await view.rerender({ route: 'incidents.new', params: { year: '2025' }, onnavigate });
    expect(await screen.findByText(/An incident of 2025/)).toBeInTheDocument();
    answer({
      outcome: 'CREATED',
      id: NEW_ID,
      repository: 'isms-incidents-2026',
      address: `/incident-reports/year/2026/incident/${NEW_ID}`,
      state: 'draft',
      version: 1,
      at: '2026-11-26T09:41:00Z',
      parts: {},
    });
    // The answer is taken by the handler; give it the time to act on it.
    await vi.advanceTimersByTimeAsync(100);
    expect(onnavigate).not.toHaveBeenCalled();
  });
});

describe('when a new incident cannot be made', () => {
  it('tells a person who may only read, and offers the way back to the year', async () => {
    const kit = await open('read-only');
    expect(await screen.findByTestId('new-incident-blocked')).toHaveTextContent(
      'Creating an incident needs the right to edit the incident reports of the current year',
    );
    expect(screen.getByTestId('new-incident-back')).toHaveAttribute(
      'href',
      '/incident-reports/year/2026',
    );
    expect(screen.queryByTestId('create-incident')).toBeNull();
    expect(kit.requests.filter((request) => request.startsWith('POST'))).toHaveLength(0);
  });

  it('tells which years take a new incident, for an older one', async () => {
    await useProfile('workshop', 'en', OLDER_YEAR);
    status.set(await apiClient.getStatus());
    render(IncidentsView, {
      route: 'incidents.new',
      params: { year: '2024' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('new-incident-blocked')).toHaveTextContent(
      'A new incident is made in the current year or in the year before it',
    );
  });

  it('tells that the repository of the current year is not set up, for the year before', async () => {
    await open('workshop#incident-year-missing', '2025');
    expect(await screen.findByTestId('new-incident-blocked')).toHaveTextContent(
      'A new incident needs the repository of the current year, and it is not set up',
    );
    expect(screen.getByTestId('new-incident-back')).toHaveAttribute(
      'href',
      '/incident-reports/year/2025',
    );
  });

  it('tells a refusal that is known although the schema could not be read, and does not wait for it', async () => {
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    await open('read-only');
    expect(await screen.findByTestId('new-incident-blocked')).toBeInTheDocument();
    expect(screen.queryByTestId('new-incident-loading')).toBeNull();
  });

  it('is the not-found view for a year that has no repository', async () => {
    await open('workshop#incident-year-missing');
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is the not-found view for a person with no right on the year', async () => {
    await open('release');
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });
});
