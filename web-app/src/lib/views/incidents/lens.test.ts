import { tick } from 'svelte';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { IncidentYearList, IncidentYears } from '../../api/types';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { breadcrumb } from '../../stores/breadcrumb';
import {
  chooseEarlierState,
  failTagCatalogs,
  resetKit,
  useProfile,
  walkTagsUnread,
  type Kit,
} from '../documents/testkit';
import { readData } from '../../test/scenarioFetch';
import IncidentsView from './IncidentsView.svelte';

/**
 * The lens Incidents against the profiles of the mock (AUN-TEST-1): the years as the first column, the incidents of a
 * year, the sheet of an incident, an earlier state, and the states of a person without the right to read or to edit.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

const yearsOfMock = readData<IncidentYears>('incidents-years.json');
const yearOfMock = readData<IncidentYearList>('incidents-year-2025.json');

const CARD = '01JZ9T4M6Q8S0V2X4B6D8F0H2K';
const STUFFING = '01JZ9V7P9S1T3W5Y7A9C1E3G5J';
const PHISHING = '01JZA2B4D6F8H0K2N4Q6S8V0X2';
const OUTAGE = '01JZ8M3N5P7R9T1V3X5Z7B9D1F';
const SUSPICIOUS = '01JZA6D8F0H2K4M6P8R0T2W4Y6';
const LAPTOP = '01JZ2A4C6E8G0J2M4P6R8T0W2Y';
/** The incident of 2025 that lies in the repository of 2026 (`incident-year-two-repositories`). */
const REVOKED = '01JZA9G1J3M5P7R9T1V3X5Z7B9';

/**
 * @param profile `name` or `name#state`
 * @param route the route id
 * @param params the values of the address
 * @param query the admitted query
 * @param lang the language
 * @returns the kit and the navigation spy
 */
async function open(
  profile: string,
  route: string,
  params: Record<string, string> = {},
  query: Record<string, string> = {},
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  const onnavigate = vi.fn();
  render(IncidentsView, { route, params, query, onnavigate });
  return { ...kit, onnavigate };
}

/** The answers of an installation that also holds the incidents of 2024: the two of 2025, listed one year earlier. */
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

describe('the years, the first column', () => {
  it('lists the years the person may read with their counts, their missed deadlines and their retention', async () => {
    await open('workshop', 'incidents');
    const list = await screen.findByTestId('year-list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    const current = screen.getByTestId('year-2026');
    expect(current).toHaveAttribute('href', '/incident-reports/year/2026');
    expect(current).toHaveTextContent('Current year');
    expect(current).toHaveTextContent('7 incidents, 6 not released');
    expect(current).toHaveTextContent('One incident with a missed deadline');
    expect(current).toHaveTextContent('Kept until Dec 31, 2031');
    const older = screen.getByTestId('year-2025');
    expect(older).toHaveTextContent('2 incidents, 0 not released');
    expect(older).not.toHaveTextContent('Current year');
  });

  it('draws a missed deadline as a box where an incident is still open, and as a fact where every one is released', async () => {
    await open('workshop', 'incidents');
    const current = await screen.findByTestId('year-2026');
    expect(current.querySelector('.reason')).not.toBeNull();
    expect(screen.getByTestId('year-2025').querySelector('.reason')).toBeNull();
    expect(screen.getByTestId('year-2025')).toHaveTextContent(
      'One incident with a missed deadline',
    );
  });

  it('gives a year whose incidents are all released no mark for its missed deadline, only a line of text (UA-055)', async () => {
    await open('workshop', 'incidents');
    const older = await screen.findByTestId('year-2025');
    // A dot or a box carries `data-tone`: a fact of the record that needs nobody is neither.
    expect(older.querySelectorAll('[data-tone]')).toHaveLength(0);
    expect(screen.getByTestId('year-missed-2025')).toHaveTextContent(
      'One incident with a missed deadline',
    );
  });

  it('says in the second column that a year is selected', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    expect(screen.getByTestId('year-2026')).toHaveAttribute('aria-current', 'page');
  });

  it('tells a person with no incident repository to ask for one', async () => {
    await open('release', 'incidents');
    expect(await screen.findByTestId('years-none')).toHaveTextContent(
      'No incident reports are open to you',
    );
    expect(screen.queryByTestId('year-list')).toBeNull();
  });

  it('tells an installation without an incident repository the same', async () => {
    await open('empty', 'incidents');
    expect(await screen.findByTestId('years-none')).toBeInTheDocument();
  });

  it('tells that the repository of the current year is not set up, and the older years stay readable', async () => {
    await open('workshop#incident-year-missing', 'incidents');
    expect(await screen.findByTestId('year-missing')).toHaveTextContent(
      'The repository of 2026 is not set up',
    );
    expect(screen.getByTestId('year-2025')).toBeInTheDocument();
  });

  it.each([
    ['en', 'No repository is set for this year', 'Kept without an end date', 'Kept until'],
    [
      'de',
      'Für dieses Jahr ist kein Repository festgelegt',
      'Unbefristet aufbewahrt',
      'Aufbewahrt bis',
    ],
  ] as const)(
    'tells a year without a repository, an unlimited retention and a date apart (%s)',
    async (lang, none, unlimited, until) => {
      await open('workshop#incident-year-no-entry', 'incidents', {}, {}, lang);
      const bare = await screen.findByTestId('year-2025');
      expect(bare).toHaveTextContent(none);
      expect(bare).not.toHaveTextContent(unlimited);
      expect(bare).not.toHaveTextContent(until);
      // The row leads to the year, whose incidents are still read; it is the only way it offers.
      expect(bare).toHaveAttribute('href', '/incident-reports/year/2025');
      expect(screen.getByTestId('year-2026')).toHaveTextContent(until);
      resetKit();
      cleanup();
      await open('workshop#incident-retention-unlimited', 'incidents', {}, {}, lang);
      const kept = await screen.findByTestId('year-2026');
      expect(kept).toHaveTextContent(unlimited);
      expect(kept).not.toHaveTextContent(none);
      expect(kept).not.toHaveTextContent(until);
      expect(screen.getByTestId('year-2025')).toHaveTextContent(until);
    },
  );

  it('is written in German', async () => {
    await open('workshop', 'incidents', {}, {}, 'de');
    const current = await screen.findByTestId('year-2026');
    expect(current).toHaveTextContent('Laufendes Jahr');
    expect(current).toHaveTextContent('7 Vorfälle, 6 nicht freigegeben');
    expect(current).toHaveTextContent('Ein Vorfall mit versäumter Frist');
    expect(current).toHaveTextContent('Aufbewahrt bis 31.12.2031');
  });
});

describe('the incidents of a year, the second column', () => {
  it('lists the incidents newest awareness first with the state, the stages and the deadlines of each', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    const list = await screen.findByTestId('incident-list');
    const rows = within(list)
      .getAllByRole('link')
      .map((row) => row.getAttribute('data-testid'));
    expect(rows).toEqual([
      `incident-${SUSPICIOUS}`,
      `incident-${PHISHING}`,
      `incident-${CARD}`,
      `incident-${STUFFING}`,
      `incident-${OUTAGE}`,
      'incident-01JZ8K1M3P5R7T9V1X3Z5B7D9F',
      'incident-01JZ6Q8S0V2X4B6D8F0H2K4M6P',
    ]);
    const card = screen.getByTestId(`incident-${CARD}`);
    expect(card).toHaveAttribute('href', `/incident-reports/year/2026/incident/${CARD}`);
    expect(card).toHaveTextContent('Card data exposed in the checkout log');
    expect(card).toHaveTextContent('Draft');
    // The name of the severity is read from its catalog after the row is drawn.
    await vi.waitFor(() => expect(card).toHaveTextContent('Severity: High'));
    expect(card).toHaveTextContent('2 deadlines missed');
    expect(card).toHaveTextContent('1 open, 1 met');
    expect(card).toHaveTextContent('Next: NIS2 final report, Dec 22, 2026');
    expect(card).toHaveTextContent('Aware since Nov 19, 2026');
  });

  it('tells the status of every stage in words, for a screen reader as well', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    const card = await screen.findByTestId(`incident-${CARD}`);
    const stages = within(card).getByRole('list', { name: 'Stages' });
    const items = within(stages).getAllByRole('listitem');
    expect(items.map((item) => item.getAttribute('data-status'))).toEqual([
      'completed',
      'open',
      'open',
      'open',
      'open',
    ]);
    expect(items[0]).toHaveTextContent('Triage');
    expect(items[0]).toHaveTextContent('Completed');
    const suspicious = screen.getByTestId(`incident-${SUSPICIOUS}`);
    expect(
      within(suspicious)
        .getAllByRole('listitem')
        .filter((item) => item.getAttribute('data-status') === 'not-applicable'),
    ).toHaveLength(2);
    expect(suspicious).toHaveTextContent('No deadline applies');
    expect(suspicious).not.toHaveTextContent('Severity');
  });

  it('draws the missed deadlines of a released incident as a fact, and of one that is open as a box', async () => {
    await open('workshop', 'incidents.year', { year: '2025' });
    const newsletter = await screen.findByTestId('incident-01JZ3B5D7F9H1K3N5Q7S9V1X3Z');
    expect(newsletter).toHaveTextContent('One deadline missed');
    expect(newsletter.querySelector('.reason')).toBeNull();
    resetKit();
    document.body.innerHTML = '';
    await open('workshop', 'incidents.year', { year: '2026' });
    expect((await screen.findByTestId(`incident-${CARD}`)).querySelector('.reason')).not.toBeNull();
  });

  it('gives the row of a released incident one mark, its state, and its missed deadline as text (UA-055)', async () => {
    await open('workshop', 'incidents.year', { year: '2025' });
    const id = '01JZ3B5D7F9H1K3N5Q7S9V1X3Z';
    const newsletter = await screen.findByTestId(`incident-${id}`);
    expect(newsletter.querySelectorAll('[data-tone]')).toHaveLength(1);
    expect(screen.getByTestId(`incident-missed-${id}`)).toHaveTextContent('One deadline missed');
  });

  it('shows a released incident as released, with no deadline open', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    const outage = await screen.findByTestId(`incident-${OUTAGE}`);
    expect(outage).toHaveTextContent('Released as v1');
    expect(outage).toHaveTextContent('0 open, 4 met');
  });

  it('offers New incident to a person who may edit the current year', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    const link = await screen.findByTestId('new-incident-link');
    expect(link).toHaveTextContent('New incident');
    expect(link).toHaveAttribute('href', '/incident-reports/year/2026/new');
  });

  it('offers it in the year before to a person who may edit the repository of today, whatever the right on the older one', async () => {
    // Alex holds no `edit` on the repository of 2025: the report is written in the one of the entry in force today.
    await open('workshop', 'incidents.year', { year: '2025' });
    expect(await screen.findByTestId('new-incident-link')).toHaveAttribute(
      'href',
      '/incident-reports/year/2025/new',
    );
  });

  it('offers it in the year before also when no entry was in force on the last day of that year', async () => {
    await open('workshop#incident-year-no-entry', 'incidents.year', { year: '2025' });
    expect(await screen.findByTestId('new-incident-link')).toBeInTheDocument();
  });

  it('offers it to nobody for an older year', async () => {
    await open('workshop', 'incidents.year', { year: '2024' }, {}, 'en', OLDER_YEAR);
    await screen.findByTestId('incident-list');
    await screen.findByTestId('year-2024');
    expect(screen.queryByTestId('new-incident-link')).toBeNull();
  });

  it('offers it to nobody while no repository is set up for today', async () => {
    await open('workshop#incident-year-missing', 'incidents.year', { year: '2025' });
    await screen.findByTestId('incident-list');
    await screen.findByTestId('year-missing');
    expect(screen.queryByTestId('new-incident-link')).toBeNull();
  });

  it('leaves the act out for a person who may only read', async () => {
    await open('read-only', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    await screen.findByTestId('year-2026');
    expect(screen.queryByTestId('new-incident-link')).toBeNull();
  });

  it('follows New incident on the create key N, and names the key at the link', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    const link = await screen.findByTestId('new-incident-link');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    link.addEventListener('click', clicks);
    expect(link).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(screen.getByTestId('new-incident-link-keys')).toHaveTextContent('N');
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('takes no create key for an older year, which offers no New incident', async () => {
    await open('workshop', 'incidents.year', { year: '2024' }, {}, 'en', OLDER_YEAR);
    await screen.findByTestId('incident-list');
    await screen.findByTestId('year-2024');
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('says that the list is cut where the register answers more incidents than it lists, ', async () => {
    const read = apiClient.getIncidentYear.bind(apiClient);
    vi.spyOn(apiClient, 'getIncidentYear').mockImplementation(async (year) => ({
      ...(await read(year)),
      truncated: true,
    }));
    await open('workshop', 'incidents.year', { year: '2026' });
    expect(await screen.findByTestId('incident-list-truncated')).toHaveTextContent(
      'Only the newest 7 incidents are listed.',
    );
  });

  it('says nothing of a cut where the whole year is listed', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    expect(screen.queryByTestId('incident-list-truncated')).toBeNull();
  });

  it('is the not-found view for a year that has no repository', async () => {
    await open('workshop', 'incidents.year', { year: '2024' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is the not-found view for a year the person has no right on: the register answers 404', async () => {
    await open('release', 'incidents.year', { year: '2026' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('tells a person whose right was withdrawn meanwhile, in place of the list', async () => {
    await open('workshop', 'incidents.year', { year: '2026' }, {}, 'en', {
      'GET /api/v1/incidents/2026': Response.json({ outcome: 'FORBIDDEN' }, { status: 403 }),
    });
    expect(await screen.findByTestId('incidents-forbidden')).toHaveTextContent(
      'This year is not open to you',
    );
    expect(screen.queryByTestId('incident-list')).toBeNull();
  });

  it('shows the incidents the person has made since the list was read, when the stream names one', async () => {
    const kit = await open('workshop', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    const before = kit.requests.filter(
      (request) => request === 'GET /api/v1/incidents/2026',
    ).length;
    kit.emit('document-created', { repository: 'isms-incidents-2026', id: 'X', kind: 'incident' });
    await vi.waitFor(() =>
      expect(
        kit.requests.filter((request) => request === 'GET /api/v1/incidents/2026'),
      ).toHaveLength(before + 1),
    );
    expect(kit.requests.filter((request) => request === 'GET /api/v1/incidents')).toHaveLength(2);
  });

  it('ignores the stream of another repository', async () => {
    const kit = await open('workshop', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    const before = kit.requests.length;
    kit.emit('document-saved', { repository: 'threat-models', id: 'X', fields: [] });
    kit.emit('catalog-changed', {});
    expect(kit.requests).toHaveLength(before);
  });

  it('follows the stream of a repository only a row of the year names, whatever it is called', async () => {
    const row = { ...yearOfMock.incidents[0], repository: 'breach-reports' };
    const kit = await open('workshop', 'incidents.year', { year: '2025' }, {}, 'en', {
      'GET /api/v1/incidents/2025': { ...yearOfMock, incidents: [row] },
    });
    await screen.findByTestId('incident-list');
    await screen.findByTestId('year-list');
    const reads = () =>
      kit.requests.filter((request) => request === 'GET /api/v1/incidents/2025').length;
    expect(reads()).toBe(1);
    kit.emit('document-saved', { repository: 'breach-reports', id: row.id, fields: [] });
    await vi.waitFor(() => expect(reads()).toBe(2));
    kit.emit('document-saved', { repository: 'isms-incidents-2018', id: 'X', fields: [] });
    expect(reads()).toBe(2);
  });

  it('follows the repository of a year that names none, and an incident created in a repository no list names', async () => {
    const reads = (kit: { requests: string[] }) =>
      kit.requests.filter((request) => request === 'GET /api/v1/incidents').length;
    const bare = await open('workshop#incident-year-no-entry', 'incidents');
    await screen.findByTestId('year-2025');
    // The incidents of 2025 lie in a repository that the years do not name.
    bare.emit('document-saved', { repository: 'isms-incidents-2025', id: LAPTOP, fields: [] });
    expect(reads(bare)).toBe(2);
    resetKit();
    cleanup();
    const kit = await open('workshop', 'incidents');
    await screen.findByTestId('year-2025');
    kit.emit('document-created', { repository: 'breach-reports', id: 'X', kind: 'risk' });
    expect(reads(kit)).toBe(1);
    kit.emit('document-created', { repository: 'breach-reports', id: 'X', kind: 'incident' });
    expect(reads(kit)).toBe(2);
  });

  it('reads the years again for an event that arrives before the lists can say whether it is theirs', async () => {
    const kit = await open('workshop', 'incidents');
    kit.emit('document-created', { repository: 'breach-reports', id: 'X', kind: 'incident' });
    expect(kit.requests.filter((request) => request === 'GET /api/v1/incidents')).toHaveLength(2);
  });

  it('follows the clock: the deadline missed in a later state is counted', async () => {
    await open('workshop#incident-clock-advanced', 'incidents', {});
    expect(await screen.findByTestId('year-2026')).toHaveTextContent(
      '2 incidents with a missed deadline',
    );
  });
});

describe('the tags of the incidents of a year (AUN-WEB-12)', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('keeps its rows while the tag catalogs cannot be read, says so once, and reads them again on request', async () => {
    await useProfile('workshop', 'en');
    const mend = failTagCatalogs();
    render(IncidentsView, {
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('incident-list');
    await walkTagsUnread(mend, {
      rows: () => within(screen.getByTestId('incident-list')).getAllByRole('link').length,
      chip: {
        testId: `incident-${STUFFING}-tag-catalogs/topic/key-management`,
        reference: 'catalogs/topic/key-management',
        name: 'Key management',
      },
    });
  });

  /** @returns the ids of the incidents listed, in their order */
  const listed = (): string[] =>
    within(screen.getByTestId('incident-list'))
      .getAllByRole('link')
      .map((row) => (row.getAttribute('data-testid') ?? '').replace(/^incident-/, ''));

  /** Types into a field of the tag filter and chooses the tag of that name. */
  async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
    await fireEvent.input(await screen.findByTestId(`filter-tags-${field}`), {
      target: { value: typed },
    });
    await fireEvent.click(await screen.findByRole('option', { name: option }));
  }

  it('shows the tags of an incident as chips, and none on an incident without them', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    expect(
      await screen.findByTestId(`incident-${STUFFING}-tag-catalogs/topic/key-management`),
    ).toHaveTextContent('Key management');
    expect(
      screen.getByTestId(`incident-${PHISHING}-tag-catalogs/topic/supplier`),
    ).toHaveTextContent('Suppliers');
    expect(
      within(screen.getByTestId(`incident-${CARD}`)).queryByRole('list', { name: 'Tags' }),
    ).toBeNull();
  });

  it('filters the incidents by the three lists of the tag filter and says the count', async () => {
    await open('workshop', 'incidents.year', { year: '2026' });
    await screen.findByTestId('incident-list');
    expect(await screen.findByRole('group', { name: 'Filter by tags' })).toBeInTheDocument();
    await choose('all', 'key', /Key management/);
    expect(listed()).toEqual([STUFFING]);
    await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']), {
      timeout: 2000,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove Key management' }));
    await choose('any', 'key', /Key management/);
    await choose('any', 'supp', /Suppliers/);
    expect(listed()).toEqual([PHISHING, STUFFING]);
    for (const chip of screen.getAllByRole('button', { name: /^Remove / })) {
      await fireEvent.click(chip);
    }
    await choose('none', 'key', /Key management/);
    expect(listed()).toHaveLength(6);
    expect(listed()).not.toContain(STUFFING);
    await choose('all', 'reten', /Retention/);
    expect(screen.getByTestId('incident-none-match')).toHaveTextContent('No document matches.');
    expect(screen.queryByTestId('incident-list')).toBeNull();
  });
});

describe('the address of an incident', () => {
  it('says the id of an incident whose read failed, once, and the id of the next one', async () => {
    clearAnnouncements();
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getIncident').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(IncidentsView, {
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('incident-list');
    await view.rerender({ route: 'incidents.incident', params: { year: '2026', incident: CARD } });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Incident ${CARD} opened`]));
    await view.rerender({
      route: 'incidents.incident',
      params: { year: '2026', incident: STUFFING },
    });
    await vi.waitFor(() => expect(announcements.polite).toEqual([`Incident ${STUFFING} opened`]));
    clearAnnouncements();
  });

  it('says the failed read of each incident the person chooses, also when the one before failed the same way', async () => {
    clearAnnouncements();
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getIncident').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The incident “${CARD}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
    await view.rerender({ params: { year: '2026', incident: STUFFING } });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        `The incident “${STUFFING}” could not be read.`,
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
  });

  it('is the not-found view for an incident that does not exist', async () => {
    await open('workshop', 'incidents.incident', { year: '2026', incident: 'nope' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is the not-found view for an earlier state that does not exist, and for one that is no revision', async () => {
    await open('workshop', 'incidents.incident', { year: '2026', incident: OUTAGE }, { at: 'v9' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('offers a retry when the schema cannot be read, and the retry reads it again (UA-080)', async () => {
    await useProfile('workshop', 'en');
    const schema = vi
      .spyOn(apiClient, 'getCategorySchema')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503));
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    expect(await screen.findByTestId('incident-sheet')).toBeInTheDocument();
    expect(schema).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('reads-retry')).toBeNull();
  });

  it('is the not-found view for an incident the person has no right on', async () => {
    await open('release', 'incidents.incident', { year: '2026', incident: CARD });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('tells a person whose right was withdrawn meanwhile, in place of the sheet', async () => {
    await open('workshop', 'incidents.incident', { year: '2026', incident: CARD }, {}, 'en', {
      [`GET /api/v1/incidents/2026/${CARD}`]: Response.json(
        { outcome: 'FORBIDDEN' },
        { status: 403 },
      ),
    });
    expect(await screen.findByTestId('incidents-forbidden')).toBeInTheDocument();
    expect(screen.queryByTestId('incident-sheet')).toBeNull();
  });

  it.each([
    ['an incident', 'getIncident', 'reads-retry', 'incidents.incident', CARD],
    ['a year', 'getIncidentYear', 'reads-retry', 'incidents.year', undefined],
  ] as const)(
    'moves the focus from the retry of a failed read of %s to the refusal that answers it',
    async (_case, request, button, route, incident) => {
      await useProfile('workshop', 'en');
      vi.spyOn(apiClient, request)
        .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
        .mockRejectedValue(new ApiError('FORBIDDEN', 403));
      render(IncidentsView, {
        route,
        params: incident ? { year: '2026', incident } : { year: '2026' },
        query: {},
        onnavigate: vi.fn(),
      });
      const retry = await screen.findByTestId(button);
      retry.focus();
      await fireEvent.click(retry);
      const refusal = await screen.findByTestId('incidents-forbidden');
      // The failure of the read before is gone with its button, and the focus stands on what took its place.
      await vi.waitFor(() => {
        expect(document.body).not.toHaveFocus();
        expect(document.activeElement).toContainElement(refusal);
      });
      expect(screen.queryByTestId(button)).toBeNull();
    },
  );

  it('leaves the focus on the retry of another load when a read of the incident is refused meanwhile', async () => {
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    let refuse: (error: Error) => void = () => undefined;
    vi.spyOn(apiClient, 'getIncident').mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    refuse(new ApiError('FORBIDDEN', 403));
    await screen.findByTestId('incidents-forbidden');
    await tick();
    expect(retry).toHaveFocus();
  });

  it('leaves the focus on the retry of another load when a read of the year is refused meanwhile', async () => {
    await useProfile('workshop', 'en');
    // Wide enough for the column of the year beside the incident.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2400);
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    let refuse: (error: Error) => void = () => undefined;
    vi.spyOn(apiClient, 'getIncidentYear').mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    refuse(new ApiError('FORBIDDEN', 403));
    await screen.findByTestId('incidents-forbidden');
    await tick();
    expect(retry).toHaveFocus();
  });

  it('moves the focus to the refusal of the year when the incident is refused as well', async () => {
    await useProfile('workshop', 'en');
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2400);
    vi.spyOn(apiClient, 'getIncident').mockRejectedValue(new ApiError('FORBIDDEN', 403));
    vi.spyOn(apiClient, 'getIncidentYear')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('FORBIDDEN', 403));
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    await screen.findByTestId('incidents-forbidden');
    retry.focus();
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(screen.getAllByTestId('incidents-forbidden')).toHaveLength(2));
    // The column of the year stands before the one of the incident.
    const [ofYear, ofIncident] = screen.getAllByTestId('incidents-forbidden');
    await vi.waitFor(() => {
      expect(document.body).not.toHaveFocus();
      expect(document.activeElement).toContainElement(ofYear);
    });
    expect(document.activeElement).not.toContainElement(ofIncident);
  });

  it('moves the focus to the open incident when the column of the refused year is not shown', async () => {
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getIncidentYear')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('FORBIDDEN', 403));
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    const sheet = await screen.findByTestId('incident-sheet');
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(screen.queryByTestId('reads-retry')).toBeNull());
    await vi.waitFor(() => expect(within(sheet).getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('keeps the focus in the column of the incident while that is still read and the year is refused', async () => {
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getIncident').mockReturnValue(new Promise(() => undefined));
    vi.spyOn(apiClient, 'getIncidentYear')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('FORBIDDEN', 403));
    const { container } = render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('reads-retry');
    retry.focus();
    await fireEvent.click(retry);
    await vi.waitFor(() => expect(screen.queryByTestId('reads-retry')).toBeNull());
    await vi.waitFor(() => expect(container.querySelector('[data-object-column]')).toHaveFocus());
  });

  it('names a refused incident by its id, in the crumb and when it is announced', async () => {
    clearAnnouncements();
    await useProfile('workshop', 'en', {
      [`GET /api/v1/incidents/2026/${CARD}`]: Response.json(
        { outcome: 'FORBIDDEN' },
        { status: 403 },
      ),
    });
    const view = render(IncidentsView, {
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('incident-list');
    await view.rerender({ route: 'incidents.incident', params: { year: '2026', incident: CARD } });
    expect(await screen.findByTestId('incidents-forbidden')).toBeInTheDocument();
    // The announcement waits while the level is `pending`: that the id is said shows that it is not.
    await vi.waitFor(() => {
      expect(announcements.polite).toHaveLength(3);
      expect(announcements.polite).toEqual(
        expect.arrayContaining([
          `Incident ${CARD} opened`,
          'This year is not open to you',
          'You have no right to read the incident reports of this year. Ask an administrator for access.',
        ]),
      );
    });
    expect(get(breadcrumb).at(-1)?.label).toBe(CARD);
    clearAnnouncements();
  });

  it('leaves the not-found view when the address goes back to a state that exists', async () => {
    await useProfile('workshop', 'en');
    const params = { year: '2026', incident: OUTAGE };
    const { rerender } = render(IncidentsView, {
      route: 'incidents.incident',
      params,
      query: { at: 'v9' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await rerender({ route: 'incidents.incident', params, query: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('incident-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('leaves the not-found view of an incident when the address goes back to the year, which did not change', async () => {
    await useProfile('workshop', 'en');
    const { rerender } = render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: 'nope' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await rerender({
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('incident-list')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  describe('a choice of an earlier state', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    it('draws the sheet of the chosen state only, whose heading takes the focus and is announced', async () => {
      await useProfile('workshop', 'en');
      const onnavigate = vi.fn();
      const params = { year: '2026', incident: OUTAGE };
      const view = render(IncidentsView, {
        route: 'incidents.incident',
        params,
        query: {},
        onnavigate,
      });
      await screen.findByTestId('incident-sheet');
      const ref = await chooseEarlierState();
      expect(onnavigate).toHaveBeenCalledTimes(1);
      const [href, options] = onnavigate.mock.calls[0];
      expect(options).toEqual({ keepFocus: true });
      const address = new URL(href, 'http://localhost');
      expect(address.pathname).toBe(`/incident-reports/year/2026/incident/${OUTAGE}`);
      expect(address.searchParams.get('at')).toBe(ref);
      // The router moves to the address: the incident of the current state is never drawn under it.
      await view.rerender({ query: Object.fromEntries(address.searchParams) });
      const stale = screen.queryByTestId('incident-sheet');
      if (stale) expect(within(stale).getByTestId('revision-notice')).toBeInTheDocument();
      await vi.waitFor(() => expect(screen.getByTestId('revision-notice')).toBeInTheDocument());
      await vi.waitFor(() =>
        expect(
          within(screen.getByTestId('incident-sheet')).getByRole('heading', { level: 1 }),
        ).toHaveFocus(),
      );
      await vi.waitFor(() =>
        expect(announcements.polite).toEqual([
          expect.stringMatching(/^Showing the document as it was: .+\.$/),
        ]),
      );
    });
  });

  it('opens the sheet of an earlier year, which is read only for a person with the read right', async () => {
    await open('workshop', 'incidents.incident', { year: '2025', incident: LAPTOP });
    expect(await screen.findByTestId('incident-sheet')).toHaveTextContent(
      'Laptop with customer extracts lost',
    );
    expect(screen.getByTestId('document-state')).toHaveTextContent('Released as v1');
    expect(screen.queryByTestId('save-everyone')).toBeNull();
  });

  it('reads and saves an incident of a year in the repository that holds it, the one of the next year', async () => {
    const kit = await open('workshop#incident-year-two-repositories', 'incidents.incident', {
      year: '2025',
      incident: REVOKED,
    });
    expect(await screen.findByTestId('incident-sheet')).toHaveTextContent(
      "Sign-ins with a revoked account on New Year's Eve",
    );
    const document = `/api/v1/documents/isms-incidents-2026/${REVOKED}`;
    await vi.waitFor(() => expect(kit.requests).toContain(`GET ${document}/revisions`));
    await fireEvent.input(within(screen.getByTestId('title-form')).getByRole('textbox'), {
      target: { value: 'Sign-ins with a revoked account' },
    });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(kit.requests).toContain(`POST ${document}/save`));
    expect(kit.requests.filter((request) => request.includes('isms-incidents-2025'))).toEqual([]);
  });
});
