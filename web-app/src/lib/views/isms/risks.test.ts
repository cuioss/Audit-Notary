import { tick } from 'svelte';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { idOf, riskAddress } from '../../isms/risks';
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
import type { RegisterRisk } from '../../api/types';
import RiskListColumn from './RiskListColumn.svelte';
import RisksView from './RisksView.svelte';

/**
 * The risk register of the lens ISMS (UC-ISMS-2), its list, against the profiles of the mock (AUN-TEST-1): every entry in every
 * state, the row with what it says, the filters, the way into a new risk, and the persons who may read or do less. The day is
 * the mock's, 2026-11-26.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/** Opens the register. */
async function open(
  profile = 'workshop',
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang, answers);
  const onnavigate = vi.fn();
  render(RisksView, { route: 'isms.risks', params: {}, query: {}, onnavigate });
  return { ...kit, onnavigate };
}

describe('the register as a list', () => {
  it('lists every entry in every state, ordered by number, with the number, the rating and where it stands', async () => {
    await open();
    const list = await screen.findByTestId('risk-list');
    expect(
      within(list)
        .getAllByRole('link')
        .map((row) => row.getAttribute('data-testid')),
    ).toEqual([
      'risk-r-004',
      'risk-r-007',
      'risk-r-009',
      'risk-r-012',
      'risk-r-015',
      'risk-r-018',
      'risk-r-021',
      'risk-r-042',
    ]);
    const released = screen.getByTestId('risk-r-004');
    expect(released).toHaveAttribute('href', '/isms/risks/r-004');
    expect(released).toHaveTextContent('Build agents run unpatched images');
    expect(released).toHaveTextContent('R-004');
    expect(screen.getByTestId('risk-rating-r-004')).toHaveTextContent('High');
    expect(screen.getByTestId('risk-state-r-004')).toHaveTextContent(
      'Released as v3, Oct 21, 2026',
    );
    expect(released).toHaveTextContent('Treatment: Mitigate');
    expect(released).toHaveTextContent('Responsible: Security Office');
  });

  it('says a risk in review and a draft with the working version and who changed it last', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risk-state-r-018')).toHaveTextContent(
      'In review, version 2, changed Nov 25, 2026 by Jordan Weber',
    );
    expect(screen.getByTestId('risk-state-r-042')).toHaveTextContent(
      'Draft, version 1, changed Nov 24, 2026 by Jordan Weber',
    );
  });

  it('says what a draft has not been given yet: no treatment is chosen, and a rating that is none is not drawn', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risk-r-042')).toHaveTextContent('No treatment chosen yet');
  });

  it('tells the review date as a plain fact, in words only when it is near or past', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risk-review-r-004')).toHaveTextContent('Review due Apr 21, 2027');
    expect(screen.getByTestId('risk-review-r-007')).toHaveTextContent(
      'Review due Nov 18, 2026, 8 days overdue',
    );
    expect(screen.getByTestId('risk-review-r-012')).toHaveTextContent(
      'Review due Dec 15, 2026, in 19 days',
    );
    expect(screen.queryByTestId('risk-review-r-042')).toBeNull();
  });

  it('names where a risk was made from, which the register shows as a fact of the row', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risk-r-009')).toHaveTextContent(
      'Made from: Payment API, checkout flow: T-07',
    );
    expect(screen.getByTestId('risk-r-004')).not.toHaveTextContent('Made from');
  });

  it('counts the risks in the head of the column and in the first column, with those in review', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risks-column')).toHaveTextContent('8 risks');
    expect(screen.getByTestId('register-count')).toHaveTextContent('8 risks');
    expect(screen.getByTestId('register-link')).toHaveTextContent('1 in review');
    expect(screen.getByTestId('register-link')).toHaveAttribute('aria-current', 'page');
  });

  it('puts the register in the chain of the lens, so the way back is the first column', async () => {
    await open();
    await screen.findByTestId('risk-list');
    expect(get(breadcrumb)).toEqual([{ label: 'Risk register', href: '/isms/risks' }]);
  });

  it('marks the open risk in the list', async () => {
    await useProfile('workshop');
    const { risks } = (await (await fetch('/api/v1/isms/register')).json()) as {
      risks: RegisterRisk[];
    };
    render(RiskListColumn, { risks, selected: 'r-018', canCreate: true });
    expect(screen.getByTestId('risk-r-018')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('risk-r-004')).not.toHaveAttribute('aria-current');
  });

  it('offers a person with the edit right the act New risk, as a link to the form', async () => {
    await open();
    const act = await screen.findByTestId('new-risk');
    expect(act).toHaveAttribute('href', '/isms/risks/new');
    expect(act).toHaveTextContent('New risk');
  });

  it('keeps the act for a person who may only read, and says why it is not taken', async () => {
    await open('read-only');
    await screen.findByTestId('risk-list');
    expect(screen.queryByTestId('new-risk')).toBeNull();
    expect(screen.getByTestId('risk-new')).toHaveTextContent(
      'Recording a risk needs the edit right in the risk register.',
    );
  });

  it('follows New risk on the create key N, and names the key at the link', async () => {
    await open();
    const act = await screen.findByTestId('new-risk');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    act.addEventListener('click', clicks);
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(screen.getByTestId('new-risk-keys')).toHaveTextContent('N');
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('only moves the focus to New risk on N for a person who may only read', async () => {
    await open('read-only');
    await screen.findByTestId('risk-list');
    const act = within(screen.getByTestId('risk-new')).getByRole('button');
    expect(act).toHaveAttribute('aria-keyshortcuts', 'N');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true }),
    );
    await vi.waitFor(() => expect(act).toHaveFocus());
  });

  it('is written in German', async () => {
    await open('workshop', 'de');
    await screen.findByTestId('risk-list');
    expect(screen.getByTestId('risks-column')).toHaveTextContent('8 Risiken');
    expect(screen.getByTestId('new-risk')).toHaveTextContent('Neues Risiko');
    expect(screen.getByTestId('risk-state-r-018')).toHaveTextContent(
      'In Prüfung, Version 2, geändert am',
    );
    expect(screen.getByTestId('risk-r-004')).toHaveTextContent('Behandlung: Mindern');
    expect(screen.getByTestId('risk-review-r-007')).toHaveTextContent('überfällig');
  });
});

describe('the filters', () => {
  const rows = () =>
    within(screen.getByTestId('risk-list'))
      .getAllByRole('link')
      .map((row) => row.getAttribute('data-testid'));

  it('filters by rating, by treatment and by state, which together narrow the list', async () => {
    await open();
    await screen.findByTestId('risk-list');
    await fireEvent.change(screen.getByTestId('filter-rating'), {
      target: { value: 'high' },
    });
    expect(rows()).toEqual(['risk-r-004', 'risk-r-012', 'risk-r-018', 'risk-r-042']);
    expect(screen.getByTestId('risks-column')).toHaveTextContent('4 of 8 risks');
    await fireEvent.change(screen.getByTestId('filter-state'), {
      target: { value: 'released' },
    });
    expect(rows()).toEqual(['risk-r-004', 'risk-r-012']);
    await fireEvent.change(screen.getByTestId('filter-treatment'), {
      target: { value: 'accept' },
    });
    expect(screen.getByTestId('register-none-match')).toHaveTextContent('No risk matches');
  });

  it('shows every risk again with the act of the empty answer', async () => {
    await open();
    await screen.findByTestId('risk-list');
    await fireEvent.change(screen.getByTestId('filter-treatment'), {
      target: { value: 'avoid' },
    });
    await fireEvent.click(screen.getByTestId('filter-clear'));
    expect(rows()).toHaveLength(8);
    expect(screen.getByTestId('risks-column')).toHaveTextContent('8 risks');
  });

  describe('by tags (AUN-WEB-12)', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    it('keeps its rows while the tag catalogs cannot be read, says so once, and reads them again on request', async () => {
      await useProfile('workshop', 'en');
      const mend = failTagCatalogs();
      render(RisksView, { route: 'isms.risks', params: {}, query: {}, onnavigate: vi.fn() });
      await screen.findByTestId('risk-list');
      await walkTagsUnread(mend, {
        rows: () => rows().length,
        chip: {
          testId: 'risk-r-004-tag-topic:key-management',
          reference: 'topic:key-management',
          name: 'Key management',
        },
      });
    });

    /** Types into a field of the tag filter and chooses the tag of that name. */
    async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
      await fireEvent.input(await screen.findByTestId(`filter-tags-${field}`), {
        target: { value: typed },
      });
      await fireEvent.click(await screen.findByRole('option', { name: option }));
    }

    it('shows the tags of a risk as chips, and none on a risk without them', async () => {
      await open();
      expect(await screen.findByTestId('risk-r-004-tag-topic:key-management')).toHaveTextContent(
        'Key management',
      );
      expect(
        within(screen.getByTestId('risk-r-007')).queryByRole('list', { name: 'Tags' }),
      ).toBeNull();
    });

    it('filters by all of, any of and none of, says the count, and clears the tags with the other filters', async () => {
      await open();
      await screen.findByTestId('risk-list');
      expect(await screen.findByRole('group', { name: 'Filter by tags' })).toBeInTheDocument();
      await choose('all', 'key', /Key management/);
      expect(rows()).toEqual(['risk-r-004']);
      expect(screen.getByTestId('risks-column')).toHaveTextContent('1 of 8 risks');
      await vi.waitFor(() => expect(announcements.polite).toEqual(['One document matches.']), {
        timeout: 2000,
      });
      await fireEvent.click(screen.getByRole('button', { name: 'Remove Key management' }));
      await choose('none', 'key', /Key management/);
      expect(rows()).toHaveLength(7);
      expect(rows()).not.toContain('risk-r-004');
      await choose('any', 'supp', /Suppliers/);
      expect(screen.getByTestId('register-none-match')).toHaveTextContent('No risk matches');
      await fireEvent.click(screen.getByTestId('filter-clear'));
      expect(rows()).toHaveLength(8);
      expect(screen.queryByRole('button', { name: /^Remove / })).toBeNull();
    });

    it('says the count of the register again when the filters are cleared after a count of none', async () => {
      await open();
      await screen.findByTestId('risk-list');
      await choose('none', 'key', /Key management/);
      await choose('any', 'supp', /Suppliers/);
      await vi.waitFor(
        () =>
          expect(announcements.polite).toEqual([
            'No document matches. Change the filter to see more.',
          ]),
        { timeout: 2000 },
      );
      await fireEvent.click(screen.getByTestId('filter-clear'));
      expect(rows()).toHaveLength(8);
      await vi.waitFor(() => expect(announcements.polite).toEqual(['8 documents match.']), {
        timeout: 2000,
      });
    });
  });

  it('lets a choice that is no filter pass everything', async () => {
    await open();
    await screen.findByTestId('risk-list');
    await fireEvent.change(screen.getByTestId('filter-rating'), {
      target: { value: 'high' },
    });
    await fireEvent.change(screen.getByTestId('filter-rating'), {
      target: { value: '' },
    });
    expect(rows()).toHaveLength(8);
  });
});

describe('what the register may not show', () => {
  it('tells a person who may not read it so, in place of the list', async () => {
    await useProfile('workshop');
    const kit = await open('workshop', 'en', {
      'GET /api/v1/isms/register': new Response(JSON.stringify({ outcome: 'FORBIDDEN' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }),
    });
    expect(await screen.findByTestId('register-forbidden')).toHaveTextContent(
      'You may not read the risk register',
    );
    expect(screen.queryByTestId('risk-list')).toBeNull();
    expect(kit.requests).toContain('GET /api/v1/isms/register');
  });

  it('tells an installation without a risk what to do, and a reader what is so', async () => {
    await open('empty');
    expect(await screen.findByTestId('register-empty')).toHaveTextContent('No risk recorded yet');
    expect(screen.getByTestId('register-empty')).toHaveTextContent('Record the first risk');
  });

  it('says that the list is not complete when the server holds more entries than it', async () => {
    await useProfile('workshop');
    const whole = (await (await fetch('/api/v1/isms/register')).json()) as {
      risks: unknown[];
    };
    resetKit();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
    await open('workshop', 'en', {
      'GET /api/v1/isms/register': { ...whole, truncated: true },
    });
    expect(await screen.findByTestId('register-truncated')).toHaveTextContent(
      'The register holds more risks than the 8 listed here',
    );
    expect(screen.getByTestId('risks-column')).toHaveTextContent('At least 8 risks');
  });

  it('keeps the list read before when a refresh fails, and shows the failure above it with its retry', async () => {
    await useProfile('workshop');
    const { risks } = (await (await fetch('/api/v1/isms/register')).json()) as {
      risks: RegisterRisk[];
    };
    const onretry = vi.fn();
    render(RiskListColumn, {
      risks,
      selected: null,
      canCreate: true,
      failure: 'error.read.unexpected',
      onretry,
    });
    expect(screen.getByTestId('register-failure')).toHaveTextContent('could not be read');
    expect(within(screen.getByTestId('risk-list')).getAllByRole('link')).toHaveLength(8);
    await fireEvent.click(screen.getByTestId('register-retry'));
    expect(onretry).toHaveBeenCalledTimes(1);
  });

  it('says when the options of the filters could not be read and offers them again after a retry', async () => {
    await useProfile('workshop');
    const { risks } = (await (await fetch('/api/v1/isms/register')).json()) as {
      risks: RegisterRisk[];
    };
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValueOnce(new Error('network'));
    render(RiskListColumn, { risks, selected: null, canCreate: true });
    expect(
      await screen.findByText('The choices of the filters could not be read.'),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('filter-treatment').querySelector('option[value="avoid"]'),
    ).toBeNull();
    await fireEvent.click(screen.getByTestId('filter-options-retry'));
    await vi.waitFor(() =>
      expect(
        screen.getByTestId('filter-treatment').querySelector('option[value="avoid"]'),
      ).not.toBeNull(),
    );
    expect(screen.queryByText('The choices of the filters could not be read.')).toBeNull();
  });

  it('shows the failure of a refresh above the empty answer when the register read before was empty', async () => {
    await useProfile('workshop');
    const onretry = vi.fn();
    render(RiskListColumn, {
      risks: [],
      selected: null,
      canCreate: true,
      failure: 'error.read.unexpected',
      onretry,
    });
    expect(screen.getByTestId('register-failure')).toHaveTextContent('could not be read');
    expect(screen.getByTestId('register-empty')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('register-retry'));
    expect(onretry).toHaveBeenCalledTimes(1);
  });

  it('says that no loaded risk matches, and that the list is cut off, when a filter finds nothing in a cut-off list', async () => {
    await useProfile('workshop');
    const { risks } = (await (await fetch('/api/v1/isms/register')).json()) as {
      risks: RegisterRisk[];
    };
    render(RiskListColumn, {
      risks: risks.filter((risk) => risk.treatment !== 'avoid'),
      truncated: true,
      selected: null,
      canCreate: true,
    });
    // The treatments are the options of the served schema of a risk, offered once it was read.
    await vi.waitFor(() =>
      expect(
        screen.getByTestId('filter-treatment').querySelector('option[value="avoid"]'),
      ).not.toBeNull(),
    );
    await fireEvent.change(screen.getByTestId('filter-treatment'), {
      target: { value: 'avoid' },
    });
    expect(screen.getByTestId('register-none-match')).toHaveTextContent(
      'None of the 8 risks listed here matches',
    );
    expect(screen.getByTestId('register-truncated')).toBeInTheDocument();
  });

  it('shows the failure of the read in the column, in words of a read, and reads again when asked', async () => {
    const kit = await open('workshop', 'en', {
      'GET /api/v1/isms/register': new Response('{}', { status: 503 }),
    });
    const failure = await screen.findByTestId('register-failure');
    expect(failure).toHaveTextContent('could not be read');
    expect(failure).not.toHaveTextContent('save again');
    expect(screen.getByTestId('risks-column')).not.toHaveTextContent('Loading');
    const reads = () => kit.requests.filter((r) => r === 'GET /api/v1/isms/register').length;
    const before = reads();
    await fireEvent.click(screen.getByTestId('register-retry'));
    await vi.waitFor(() => expect(reads()).toBeGreaterThan(before));
  });
});

describe('a risk that is refused to the person who chose it', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('says the id of a risk whose read failed, once, and the id of the next one', async () => {
    clearAnnouncements();
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(RisksView, {
      route: 'isms.risks',
      params: {},
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('risk-list');
    await view.rerender({ route: 'isms.risk', params: { entry: 'r-004' } });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Risk R-004 opened']));
    await view.rerender({ route: 'isms.risk', params: { entry: 'r-007' } });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Risk R-007 opened']));
    clearAnnouncements();
  });

  it('says the failed read of each risk the person chooses, also when the one before failed the same way', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'r-004' },
      query: {},
      onnavigate: vi.fn(),
    });
    await vi.waitFor(() => expect(announcements.assertive).toHaveLength(1));
    const said = [...announcements.assertive];
    clearAnnouncements();
    await view.rerender({ params: { entry: 'r-007' } });
    await vi.waitFor(() => expect(announcements.assertive).toEqual(said));
  });

  it('moves the focus from the retry of a failed read to the refusal that answers it', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockRejectedValue(new ApiError('FORBIDDEN', 403));
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'r-004' },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('document-retry');
    retry.focus();
    await fireEvent.click(retry);
    const refusal = await screen.findByTestId('risks-forbidden');
    // The failure of the read before is gone with its button, and the focus stands on what took its place.
    await vi.waitFor(() => {
      expect(document.body).not.toHaveFocus();
      expect(document.activeElement).toContainElement(refusal);
    });
    expect(screen.queryByTestId('document-retry')).toBeNull();
  });

  it('leaves the focus on the retry of another load when a read is refused meanwhile', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getCategorySchema').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503),
    );
    let refuse: (error: Error) => void = () => undefined;
    vi.spyOn(apiClient, 'getDocument').mockReturnValue(
      new Promise((_resolve, reject) => {
        refuse = reject;
      }),
    );
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'r-004' },
      query: {},
      onnavigate: vi.fn(),
    });
    const retry = await screen.findByTestId('schema-retry');
    retry.focus();
    refuse(new ApiError('FORBIDDEN', 403));
    await screen.findByTestId('risks-forbidden');
    await tick();
    expect(retry).toHaveFocus();
  });

  it('names a refused risk by its id, in the crumb and when it is announced', async () => {
    await useProfile('workshop');
    vi.spyOn(apiClient, 'getDocument').mockRejectedValue(new ApiError('FORBIDDEN', 403));
    const view = render(RisksView, {
      route: 'isms.risks',
      params: {},
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('risk-list');
    await view.rerender({ route: 'isms.risk', params: { entry: 'r-004' } });
    expect(await screen.findByTestId('risks-forbidden')).toBeInTheDocument();
    // The announcement waits while the level is `pending`: that the id is said shows that it is not.
    await vi.waitFor(() => {
      expect(announcements.polite).toHaveLength(3);
      expect(announcements.polite).toEqual(
        expect.arrayContaining([
          'Risk R-004 opened',
          'You may not read the risk register',
          'Reading it needs the right to read in the repository of the risk register. Ask the person who grants rights.',
        ]),
      );
    });
    expect(get(breadcrumb).at(-1)?.label).toBe('R-004');
  });
});

describe('a choice of an earlier release of a risk', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('draws the sheet of the chosen release only, whose heading takes the focus and is announced', async () => {
    await useProfile('workshop');
    const onnavigate = vi.fn();
    const view = render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'r-004' },
      query: {},
      onnavigate,
    });
    await screen.findByTestId('document-sheet');
    const ref = await chooseEarlierState();
    expect(onnavigate).toHaveBeenCalledTimes(1);
    expect(onnavigate).toHaveBeenLastCalledWith(riskAddress(idOf('r-004'), ref), {
      keepFocus: true,
    });
    // The router moves to the address: the risk of the current state is never drawn under it.
    await view.rerender({ query: { at: ref } });
    const stale = screen.queryByTestId('document-sheet');
    if (stale) expect(within(stale).getByTestId('revision-notice')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByTestId('revision-notice')).toBeInTheDocument());
    await vi.waitFor(() =>
      expect(
        within(screen.getByTestId('document-sheet')).getByRole('heading', { level: 1 }),
      ).toHaveFocus(),
    );
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual([
        expect.stringMatching(/^Showing the document as it was: .+\.$/),
      ]),
    );
  });
});
