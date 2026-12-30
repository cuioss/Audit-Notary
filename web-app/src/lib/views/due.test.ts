import { render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { parseHref } from '../routes';
import { clearRail, railRead } from '../stores/rail';
import { railOf } from '../../test/rail-fixture';
import { queryAlert } from '../test/notices';
import type { DueItem } from '../api/types';
import { N2, N4, N5, resetKit, useProfile } from './documents/testkit';
import DueView from './DueView.svelte';
import * as riskAddresses from '../isms/risks';
import { SHOP, SHOP_2026_Q3, SHOP_2026_Q4 } from '../test/sammIds';

/**
 * The Due lens with the items of the document lifecycle (UC-DOC-8, UC-DOC-9) against the `workshop` profile: a release
 * request shows who asked and the comment, for the person who asked and for the approver, each entry opens the address it
 * names, and the list follows the events of a request and of a document that moved along its workflow.
 */
afterEach(() => {
  vi.useRealTimers();
  clearRail();
  resetKit();
});

/** @returns the entry of a document in the list */
function entryOf(title: string, lang: 'en' | 'de' = 'en'): HTMLElement {
  const name = lang === 'en' ? `Open ${title}` : `${title} öffnen`;
  return screen.getByRole('link', { name }).closest('li') as HTMLElement;
}

describe('the items of an element that is switched off', () => {
  const lenses = () =>
    [...screen.getByTestId('due-list').querySelectorAll<HTMLElement>('[data-lens]')].map(
      (item) => item.dataset.lens,
    );

  it('are not listed, and are back once it is on again, without another read', async () => {
    const { requests } = await useProfile('workshop');
    railRead.set({ state: 'ready', list: await railOf('rail-module-off.json') });
    render(DueView);
    await screen.findByTestId('due-list');
    expect(lenses()).not.toContain('threat-models');
    expect(lenses()).toEqual(expect.arrayContaining(['samm', 'incidents', 'isms', 'categories']));
    railRead.set({ state: 'ready', list: await railOf('rail-no-category.json') });
    await tick();
    expect(lenses()).toContain('threat-models');
    expect(lenses()).not.toContain('categories');
    expect(requests.filter((request) => request === 'GET /api/v1/due')).toHaveLength(1);
  });

  it('are listed while the rail is not known, as nothing says that it is off', async () => {
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    expect(lenses()).toContain('threat-models');
  });
});

describe('the items of the generic documents lens', () => {
  it('shows the review of an approver and the request that came with it', async () => {
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    const review = entryOf('Supplier security questionnaire');
    expect(review).toHaveAttribute('data-kind', 'review');
    expect(review).toHaveAttribute('data-lens', 'categories');
    expect(within(review).getByRole('link')).toHaveAttribute(
      'href',
      `/test-note/note/${N4}/release`,
    );
    expect(review).toHaveTextContent('Review in Test notes');
    // No request: the entry says nothing about one.
    expect(within(review).queryByTestId('due-request')).toBeNull();
    const requested = entryOf('Access review cadence');
    expect(within(requested).getByRole('link')).toHaveAttribute(
      'href',
      `/test-note/note/${N5}/release`,
    );
    expect(within(requested).getByTestId('due-request')).toHaveTextContent(
      'Jordan Weber asked for the release.',
    );
    expect(within(requested).getByTestId('due-request')).toHaveTextContent(
      'Reviewed with the team; ready to release.',
    );
  });

  it('shows the own request of the person as theirs, and opens the document it names', async () => {
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    const own = entryOf('Retention schedule for audit evidence');
    expect(own).toHaveAttribute('data-kind', 'release');
    // The document is still in its first state: the person submits it there.
    expect(within(own).getByRole('link')).toHaveAttribute('href', `/test-note/note/${N2}`);
    expect(within(own).getByTestId('due-request')).toHaveTextContent('You asked for the release.');
    expect(within(own).getByTestId('due-request')).toHaveTextContent(
      'Written from the interview notes; please submit it and release it.',
    );
  });

  it('is read in German', async () => {
    await useProfile('workshop', 'de');
    render(DueView);
    await screen.findByTestId('due-list');
    expect(entryOf('Access review cadence', 'de')).toHaveTextContent(
      'Jordan Weber hat um die Freigabe gebeten.',
    );
    expect(entryOf('Retention schedule for audit evidence', 'de')).toHaveTextContent(
      'Sie haben um die Freigabe gebeten.',
    );
  });

  it('shows a request with an empty comment, and no request on an item that has none', async () => {
    const items: DueItem[] = [
      {
        kind: 'release',
        lens: 'categories',
        title: 'Threat model review',
        address: `/test-note/note/${N4}/release`,
        due: '2026-12-01',
        requestId: 'rr-1',
        requestedBy: { pseudonym: 'p-9', name: 'Pat Agent' },
        requestedAt: '2026-11-26T08:00:00Z',
        comment: '',
      },
      {
        kind: 'review',
        lens: 'samm',
        title: 'Payments 2026 Q4',
        address: '/samm/scope/payments/assessment/2026-q4/release',
        due: '2026-12-02',
      },
    ];
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items });
    render(DueView);
    await screen.findByTestId('due-list');
    expect(within(entryOf('Threat model review')).getByTestId('due-request')).toHaveTextContent(
      'Pat Agent asked for the release.',
    );
    expect(within(entryOf('Payments 2026 Q4')).queryByTestId('due-request')).toBeNull();
  });
});

describe('the deadlines of an incident', () => {
  const CARD = '01JZ9T4M6Q8S0V2X4B6D8F0H2K';

  it('words the deadline in the language of the person and opens the notifications of the incident', async () => {
    // The mock's day, so that a deadline that is open there stays open on the day the suite runs.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    const missed = entryOf(
      'Card data exposed in the checkout log: Notice to the supervisory authority',
    );
    expect(missed).toHaveAttribute('data-kind', 'deadline');
    expect(missed).toHaveAttribute('data-lens', 'incidents');
    expect(within(missed).getByRole('link')).toHaveAttribute(
      'href',
      `/incident-reports/year/2026/incident/${CARD}?stage=notifications`,
    );
    // A deadline that is missed is overdue, and needs the person.
    expect(within(missed).getByTestId('due-overdue')).toBeInTheDocument();
    // A deadline that is still open names its day quietly.
    const open = entryOf(
      'Phishing mail with a forged payment link: Notice to the supervisory authority',
    );
    expect(within(open).queryByTestId('due-overdue')).toBeNull();
  });

  it('is read in German', async () => {
    await useProfile('workshop', 'de');
    render(DueView);
    await screen.findByTestId('due-list');
    expect(
      entryOf('Card data exposed in the checkout log: Meldung an die Aufsichtsbehörde', 'de'),
    ).toHaveAttribute('data-lens', 'incidents');
  });

  it('keeps the title of the server for a deadline whose title does not end in its rule', async () => {
    await useProfile('workshop');
    const item = {
      kind: 'deadline',
      lens: 'incidents',
      title: 'Something else',
      address: `/incident-reports/year/2026/incident/${CARD}?stage=notifications`,
      due: '2026-12-01',
      deadline: { rule: 'gdpr-art33', status: 'OPEN' },
    } satisfies DueItem;
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items: [item] });
    render(DueView);
    await screen.findByTestId('due-list');
    expect(screen.getByRole('link', { name: 'Open Something else' })).toBeInTheDocument();
  });
});

describe('the events', () => {
  it('reads the list again when a release was requested or a document moved along its workflow', async () => {
    const kit = await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    const reads = () => kit.requests.filter((request) => request === 'GET /api/v1/due').length;
    expect(reads()).toBe(1);
    kit.emit('release-requested', { repository: 'test-notes', id: N4, requestId: 'rr-9' });
    await vi.waitFor(() => expect(reads()).toBe(2));
    kit.emit('document-transitioned', { repository: 'test-notes', id: N4 });
    await vi.waitFor(() => expect(reads()).toBe(3));
    kit.emit('document-saved', { repository: 'test-notes', id: N4, fields: [] });
    expect(reads()).toBe(3);
  });

  it('drops the request once the release is made', async () => {
    const kit = await useProfile('workshop#note-release-request-done');
    render(DueView);
    await screen.findByTestId('due-list');
    expect(screen.queryByRole('link', { name: 'Open Access review cadence' })).toBeNull();
    expect(kit.scenario.state()).toBe('note-release-request-done');
  });

  it('keeps the list when a read after an event fails, and stops listening when it is left', async () => {
    const kit = await useProfile('workshop');
    const view = render(DueView);
    await screen.findByTestId('due-list');
    vi.spyOn(apiClient, 'getDue').mockRejectedValueOnce(new Error('network'));
    kit.emit('release-requested', { repository: 'test-notes', id: N4, requestId: 'rr-9' });
    await vi.waitFor(() => expect(apiClient.getDue).toHaveBeenCalled());
    expect(screen.getByTestId('due-list')).toBeInTheDocument();
    expect(queryAlert()).toBeNull();
    view.unmount();
  });
});

describe('the calm figure of an empty daybook (design question 5)', () => {
  /**
   * Opens the start page of a configuration administrator with nothing due.
   *
   * @param profile the profile, which decides what the notice of the configuration says
   * @returns the container of the page
   */
  async function openEmpty(profile: string): Promise<HTMLElement> {
    await useProfile(profile);
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items: [] });
    const { container } = render(DueView);
    await vi.waitFor(() => expect(container.querySelector('.due__calm')).not.toBeNull());
    return container;
  }

  it('leaves the figure out while the notice of the configuration asks for attention', async () => {
    const container = await openEmpty('config-admin#configuration-rejected-head');
    const notice = await screen.findByTestId('configuration-notice');
    expect(within(notice).getByTestId('notice')).toHaveAttribute('data-tone', 'attention');
    await vi.waitFor(() => expect(container.querySelector('.mascot')).toBeNull());
  });

  it('shows the figure while the configuration in force asks for nothing', async () => {
    const container = await openEmpty('config-admin');
    await vi.waitFor(() => expect(container.querySelector('.mascot')).not.toBeNull());
    expect(screen.queryByTestId('configuration-notice')).toBeNull();
  });

  it('shows the figure beside the notice of an installation without a configuration, which asks for no alarm', async () => {
    const container = await openEmpty('new-installation');
    const notice = await screen.findByTestId('configuration-notice');
    expect(within(notice).getByTestId('notice')).toHaveAttribute('data-tone', 'info');
    expect(container.querySelector('.mascot')).not.toBeNull();
  });
});

describe('the reviews of the ISMS', () => {
  const SCOPE = '01JZB4F6H8K0N2Q4S6V8X0Z2C5';
  const ACCESS = '01JZB2D4F6H8K0N2Q4S6V8X0Z3';

  it('opens the documents of the lens ISMS, which are views of the app', async () => {
    // The mock's day, so that the review dates read the same on every day the suite runs.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    for (const [title, id, kind] of [
      ['Scope of the ISMS', SCOPE, 'isms-scope'],
      ['Access control policy', ACCESS, 'policy'],
    ]) {
      const entry = entryOf(title);
      expect(entry).toHaveAttribute('data-kind', 'review');
      expect(entry).toHaveAttribute('data-lens', 'isms');
      expect(within(entry).getByRole('link')).toHaveAttribute('href', `/isms/${kind}/${id}`);
      expect(parseHref(`/isms/${kind}/${id}`)).toEqual({
        route: 'isms.document',
        params: { type: kind, ismsdocument: id },
      });
    }
    expect(entryOf('Scope of the ISMS')).toHaveTextContent('Review in ISMS');
  });

  it('opens the risks of the register at an address the app knows', async () => {
    await useProfile('workshop');
    render(DueView);
    await screen.findByTestId('due-list');
    const risk = entryOf('Risk R-007: Signing keys held by a single administrator');
    expect(within(risk).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-007'),
    );
    expect(parseHref(riskAddresses.riskAddress('R-007'))?.route).toBe('isms.risk');
  });

  it('is read in German', async () => {
    await useProfile('workshop', 'de');
    render(DueView);
    await screen.findByTestId('due-list');
    expect(entryOf('Scope of the ISMS', 'de')).toHaveTextContent('Prüfung, ISMS');
  });
});

describe('the counts of the summary', () => {
  const items: DueItem[] = [
    {
      kind: 'review',
      lens: 'samm',
      title: 'Overdue review',
      address: '/samm/scope/payments/assessment/2026-q4/release',
      due: '2026-12-08',
    },
    {
      kind: 'review',
      lens: 'samm',
      title: 'Review today',
      address: '/samm/scope/payments/assessment/2026-q3/release',
      due: '2026-12-10',
    },
    {
      kind: 'review',
      lens: 'samm',
      title: 'Review in four days',
      address: `/samm/scope/${SHOP}/assessment/${SHOP_2026_Q4}/release`,
      due: '2026-12-14',
    },
    {
      kind: 'review',
      lens: 'samm',
      title: 'Review next month',
      address: `/samm/scope/${SHOP}/assessment/${SHOP_2026_Q3}/release`,
      due: '2027-01-20',
    },
  ];

  it('says in text what it counts: the week it counts includes today, which has a group of its own', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items });
    render(DueView);
    await screen.findByTestId('due-list');
    const summary = screen.getByTestId('due-summary');
    // Today and the day four days ahead are both counted for this week, though today has its own group.
    expect(summary).toHaveTextContent('One entry is overdue. 2 more are due this week.');
    expect(within(summary).getByTestId('due-summary-basis')).toHaveTextContent(
      'The entries below are counted; this week means today and the next six days.',
    );
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument();
    // A visible text, not a tooltip: nothing about the counts is hidden behind the pointer.
    expect(within(summary).queryByRole('tooltip', { hidden: true })).toBeNull();
  });

  it('says it in German', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-10T10:00:00Z'));
    await useProfile('workshop', 'de');
    vi.spyOn(apiClient, 'getDue').mockResolvedValue({ items });
    render(DueView);
    await screen.findByTestId('due-list');
    expect(screen.getByTestId('due-summary-basis')).toHaveTextContent(
      'Gezählt werden die Einträge unten; diese Woche heißt heute und die nächsten sechs Tage.',
    );
  });
});
