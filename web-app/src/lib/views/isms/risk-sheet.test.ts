import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import RisksView from './RisksView.svelte';
import * as threatAddresses from '../../threats/model';
import * as riskAddresses from '../../isms/risks';

/**
 * The sheet of a risk (UC-ISMS-2) against the `risk-*` states of the `workshop` profile and against `read-only` (AUN-TEST-1):
 * the form of its type, the review date as a fact, the origin as a reading, the steps of the workflow, an earlier release, and
 * the refusals the sheet shares with every document. The day is the mock's, 2026-11-26.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/**
 * @param profile `name` or `name#state`
 * @param entry the address segment of the risk
 * @param at an earlier release
 * @param lang the language
 * @returns the kit
 */
async function open(
  profile: string,
  entry: string,
  at?: string,
  lang: 'en' | 'de' = 'en',
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang);
  const onnavigate = vi.fn();
  render(RisksView, {
    route: 'isms.risk',
    params: { entry },
    query: at ? { at } : {},
    onnavigate,
  });
  await screen.findByTestId('document-sheet');
  return { ...kit, onnavigate };
}

const description = () => screen.getByLabelText(/^Description/);

/** @returns the words of the option a select shows chosen (the options are numbered, not named by their value) */
const chosen = (select: HTMLElement) =>
  within(select).getByRole('option', { selected: true }).textContent;

/** Chooses the option of a select by its words. */
async function choose(select: HTMLElement, words: string) {
  const option = within(select).getByRole('option', { name: words });
  await fireEvent.change(select, { target: { value: option.getAttribute('value') } });
}

const count = (kit: Kit, request: string) =>
  kit.requests.filter((entry) => entry === request).length;

describe('reading a risk', () => {
  it('shows the record of a risk in review: its type, state, version, last save and review date', async () => {
    const kit = await open('workshop', 'R-018');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'No tested restore of the customer database',
    );
    expect(screen.getByTestId('document-state')).toHaveTextContent('In review');
    const sheet = screen.getByTestId('document-sheet');
    expect(sheet).toHaveTextContent('Risk');
    expect(sheet).toHaveTextContent(/Version\s*2\s*Last saved/);
    expect(sheet).toHaveTextContent('Jordan Weber');
    expect(sheet).toHaveTextContent(/Review due\s*May 5, 2027/);
    // The number is a fact of the sheet, not only of the list and the address.
    expect(sheet).toHaveTextContent(/Number\s*R-018/);
    expect(kit.requests).toContain('GET /api/v1/documents/isms-register/R-018');
    expect(kit.requests).toContain('GET /api/v1/categories/isms/schema');
  });

  it('draws the form of the risk with the words of the lens, the references by their names', async () => {
    await open('workshop', 'R-018');
    expect(screen.getByLabelText(/^Title/)).toHaveValue(
      'No tested restore of the customer database',
    );
    await vi.waitFor(() => expect(chosen(screen.getByLabelText(/^Rating/))).toBe('High'));
    expect(chosen(screen.getByLabelText(/^Treatment/))).toBe('Mitigate');
    expect(
      screen.getByText('The ids of the issues that carry out the measures', { exact: false }),
    ).toBeInTheDocument();
    // A reference of a catalogue is a combobox: it holds the entry as a chip, which says its name.
    await vi.waitFor(() =>
      expect(
        [...document.querySelectorAll('.combobox__chip-text')].map((chip) =>
          chip.textContent?.trim(),
        ),
      ).toContain('Identity Platform'),
    );
    expect(screen.getByTestId('document-sheet')).not.toHaveTextContent('Check this row');
  });

  it('reads the origin of a risk made from a threat, as a link and never as a field to change', async () => {
    await open('workshop', 'R-009');
    const origin = await screen.findByRole('link', { name: 'Payment API, checkout flow: T-07' });
    expect(origin).toHaveAttribute(
      'href',
      threatAddresses.modelAddress('payment-api', 'checkout-flow'),
    );
    expect(screen.queryByLabelText(/^Made from/)).toBeNull();
  });

  it('reads a risk typeset and without an act for a person without the right edit, and says why', async () => {
    await open('read-only', 'R-018');
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'You can read this document. Editing needs the edit right.',
    );
    expect(screen.queryByLabelText(/^Title/)).toBeNull();
  });

  it('says why a person who may not read the risk sees no sheet', async () => {
    await useProfile('workshop', 'en', {
      'GET /api/v1/documents/isms-register/R-018': new Response(
        JSON.stringify({ outcome: 'FORBIDDEN' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    });
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-018' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('risks-forbidden')).toHaveTextContent(
      'You may not read the risk register',
    );
    expect(screen.queryByTestId('document-sheet')).toBeNull();
  });

  it('offers to read a risk again when its read failed, and shows the sheet once it is read', async () => {
    await useProfile('workshop');
    const read = apiClient.getDocument.bind(apiClient);
    vi.spyOn(apiClient, 'getDocument')
      .mockImplementation(read)
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-018' },
      query: {},
      onnavigate: vi.fn(),
    });
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    expect(await screen.findByTestId('document-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('reads-retry')).toBeNull();
  });

  it('is the not-found view for a risk that does not exist, and for a release that does not', async () => {
    await useProfile('workshop');
    const first = render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-999' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findAllByText('Address not found')).not.toHaveLength(0);
    first.unmount();
    document.body.innerHTML = '';
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-004' },
      query: { at: 'v9' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findAllByText('Address not found')).not.toHaveLength(0);
  });

  it('is the not-found view for the number of a risk in lower case, which is another address', async () => {
    await useProfile('workshop');
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'r-004' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findAllByText('Address not found')).not.toHaveLength(0);
    expect(screen.queryByTestId('document-sheet')).toBeNull();
  });

  it('is worded in German', async () => {
    await open('workshop', 'R-018', undefined, 'de');
    expect(screen.getByTestId('document-sheet')).toHaveTextContent(
      /Nächste Überprüfung\s*05\.05\.2027/,
    );
    await vi.waitFor(() => expect(chosen(screen.getByLabelText(/^Einstufung/))).toBe('Hoch'));
    expect(screen.getByTestId('document-state')).toHaveTextContent('In Prüfung');
  });
});

describe('the review date', () => {
  it('says that a review is overdue, in days and in words', async () => {
    await open('workshop', 'R-007');
    expect(screen.getByTestId('document-sheet')).toHaveTextContent(
      /Review due\s*Nov 18, 2026, 8 days overdue/,
    );
  });

  it('says that a review is due soon', async () => {
    await open('workshop', 'R-012');
    expect(screen.getByTestId('document-sheet')).toHaveTextContent(
      /Review due\s*Dec 15, 2026, in 19 days/,
    );
  });

  it('shows no review fact for a risk without a date', async () => {
    await open('workshop', 'R-042');
    expect(document.querySelector('.sheet-head__facts')).not.toHaveTextContent('Review due');
  });
});

describe('the releases to compare', () => {
  it('offers the latest pair of releases to compare on the address of the risk', async () => {
    await open('workshop', 'R-004');
    const link = await screen.findByTestId('compare-link');
    expect(link).toHaveAttribute('href', riskAddresses.riskCompareAddress('R-004', 'v2', 'v3'));
    expect(link).toHaveTextContent('Compare v2 and v3');
  });

  it('says that a risk with one release cannot be compared yet', async () => {
    await open('workshop', 'R-018');
    expect(await screen.findByTestId('compare-none')).toBeInTheDocument();
    expect(screen.queryByTestId('compare-link')).toBeNull();
  });
});

describe('the earlier releases', () => {
  it('opens a release on the address of the risk, with ?at=', async () => {
    const kit = await open('workshop', 'R-004');
    const picker = await screen.findByTestId('revision-select');
    await vi.waitFor(() => expect(within(picker).getAllByRole('option').length).toBeGreaterThan(2));
    await fireEvent.change(picker, { target: { value: 'v2' } });
    expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-004', 'v2'), {
      keepFocus: true,
    });
  });

  it('reads a release typeset and read-only, with the date it held and no standing against today', async () => {
    await open('workshop', 'R-004', 'v1');
    expect(screen.getByTestId('revision-notice')).toHaveTextContent(
      'You are reading an earlier state',
    );
    expect(screen.getByTestId('revision-notice')).toHaveTextContent('Released as v1');
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    expect(screen.queryByTestId('transition-bar')).toBeNull();
    expect(within(screen.getByTestId('revision-notice')).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-004'),
    );
    expect(screen.getByTestId('document-sheet')).not.toHaveTextContent('overdue');
  });
});

describe('the steps of the workflow', () => {
  it('offers the release of a risk in review as a link to the release page of the register', async () => {
    await open('workshop', 'R-018');
    const release = screen.getByTestId('transition-isms.release');
    expect(release).toHaveAttribute('href', riskAddresses.riskReleaseAddress('R-018'));
    expect(release).toHaveTextContent(/^Release$/);
    expect(screen.getByTestId('step-up-note')).toHaveTextContent(
      'You confirm your identity once more before the release.',
    );
  });

  it('says why the release is not offered to a person without the right approve', async () => {
    await open('read-only', 'R-018');
    const release = screen.getByTestId('transition-isms.release');
    expect(release).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(/approve/)).toBeInTheDocument();
  });

  it('lists the empty mandatory field of a refused submit, as a way to the field', async () => {
    await open('workshop', 'R-042');
    expect(screen.getByTestId('transition-isms.submit')).toHaveTextContent('Submit for review');
    await fireEvent.click(screen.getByTestId('transition-isms.submit'));
    const list = await screen.findByTestId('missing-fields');
    expect(list).toHaveTextContent('Go to Treatment');
    await fireEvent.click(within(list).getByRole('button', { name: 'Go to Treatment' }));
    expect(screen.getByLabelText(/^Treatment/)).toHaveFocus();
  });

  it('saves the treatment of a draft for everyone, as the one field that changed', async () => {
    const kit = await open('workshop', 'R-042');
    await choose(screen.getByLabelText(/^Treatment/), 'Mitigate');
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(count(kit, 'POST /api/v1/documents/isms-register/R-042/save')).toBe(1),
    );
    expect(kit.bodies.find((body) => body.request.endsWith('/R-042/save'))?.body).toMatchObject({
      parts: { data: { fields: { '/treatment': 'mitigate' } } },
    });
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'saved'),
    );
  });
});

describe('a risk that is completed and submitted', () => {
  it('offers the submit once the treatment is saved, and the release once it is submitted', async () => {
    await open('workshop#risk-completed', 'R-042');
    expect(chosen(screen.getByLabelText(/^Treatment/))).toBe('Mitigate');
    await fireEvent.click(screen.getByTestId('transition-isms.submit'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('document-state')).toHaveTextContent('In review'),
    );
  });

  it('shows the risk in review with the release, after the submit', async () => {
    await open('workshop#risk-submitted', 'R-042');
    expect(screen.getByTestId('document-state')).toHaveTextContent('In review');
    expect(screen.getByTestId('transition-isms.release')).toHaveAttribute(
      'href',
      riskAddresses.riskReleaseAddress('R-042'),
    );
  });
});

describe('the refusals', () => {
  it('starts the next version when a released risk is saved, and says so', async () => {
    await open('workshop', 'R-012');
    await fireEvent.input(description(), {
      target: { value: 'Supplier access to production, again.' },
    });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByTestId('reopened-notice')).toHaveTextContent('Version 3 has begun');
  });

  it('shows a conflict of the description with both versions, and lets the person decide', async () => {
    await open('workshop#risk-saved-by-other', 'R-018');
    await fireEvent.input(description(), { target: { value: 'My own description.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const conflict = await screen.findByTestId('conflict-/description');
    expect(conflict).toHaveTextContent('Description');
    expect(conflict).toHaveTextContent('My own description.');
    expect(conflict).toHaveTextContent('Version of Jordan Weber');
    await fireEvent.click(screen.getByTestId('take-other-/description'));
    expect(screen.queryByTestId('conflict-/description')).toBeNull();
  });

  it('marks the fields the server refused and keeps the text on the page', async () => {
    await open('workshop#risk-invalid', 'R-018');
    await fireEvent.input(description(), { target: { value: 'My own description.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByTestId('failure-notice')).toHaveTextContent(
      'Some entries are not valid. Correct the marked fields.',
    );
    expect(description()).toHaveValue('My own description.');
  });

  it('keeps what the person typed when the server refuses a change of the origin, which the form never sends', async () => {
    await open('workshop#risk-origin-read-only', 'R-015');
    await fireEvent.input(description(), { target: { value: 'My own description.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByTestId('failure-notice')).toHaveTextContent(
      'Some entries are not valid',
    );
    expect(description()).toHaveValue('My own description.');
  });

  it('says that the Git server cannot be reached, and keeps the work', async () => {
    const kit = await open('workshop#isms-git-unavailable', 'R-018');
    await fireEvent.input(description(), { target: { value: 'My own description.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByTestId('failure-notice')).toHaveTextContent(
      'The Git server cannot be reached. Your work is kept; save again later.',
    );
    expect(description()).toHaveValue('My own description.');
    expect(count(kit, 'POST /api/v1/documents/isms-register/R-018/save')).toBe(1);
  });
});
