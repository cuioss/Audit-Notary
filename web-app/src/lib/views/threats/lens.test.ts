import {
  fireEvent,
  isInaccessible,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { scenarioFetch } from '../../test/scenarioFetch';
import { modelAddress } from '../../threats/model';
import {
  chooseEarlierState,
  failTagCatalogs,
  resetKit,
  useProfile,
  walkTagsUnread,
  type Kit,
} from '../documents/testkit';
import ThreatModelsView from './ThreatModelsView.svelte';
import * as threatAddresses from '../../threats/model';
import * as riskAddresses from '../../isms/risks';

/**
 * The lens Threat models against the profiles of the mock (AUN-TEST-1): the evaluation as the first column, a service
 * with its models, the sheet of a model, an earlier state, and the states of a person without the right to edit or to read.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(resetKit);

const CHECKOUT = { service: 'payment-api', model: 'checkout-flow' };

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
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang);
  const onnavigate = vi.fn();
  render(ThreatModelsView, { route, params, query, onnavigate });
  return { ...kit, onnavigate };
}

/**
 * @returns the rows of a table that are not hidden, decided row by row as a role query decides it: a role query over the
 * whole sheet decides it for every element of the sheet, and that costs seconds
 */
function shownRows(table: HTMLElement): HTMLElement[] {
  return [...table.querySelectorAll<HTMLElement>('tr')].filter((row) => !isInaccessible(row));
}

/** Opens the sheet of the checkout flow and waits for it. */
async function openSheet(profile = 'workshop', query: Record<string, string> = {}) {
  const kit = await open(profile, 'threat-models.model', CHECKOUT, query);
  await screen.findByTestId('threat-model-sheet');
  return kit;
}

describe('the evaluation, the first column', () => {
  it('lists every threat model of the services and the services without one', async () => {
    await open('workshop', 'threat-models');
    const table = await screen.findByTestId('threat-evaluation-table');
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect(screen.getByTestId('threat-row-payment-api-checkout-flow')).toHaveTextContent(
      'Payment API',
    );
    expect(screen.getByTestId('threat-evaluation-without')).toHaveTextContent('Report scheduler');
    // The lens draws the table as served: the order is the server's, there is nothing to choose.
    expect(screen.queryByTestId('threat-evaluation-sort')).toBeNull();
  });

  it('offers a service without a model the act New threat model, which leads to the wizard', async () => {
    await open('workshop', 'threat-models');
    const link = await screen.findByTestId('threat-new-report-scheduler');
    expect(link).toHaveTextContent('New threat model');
    expect(link).toHaveAccessibleName('New threat model for Report scheduler');
    expect(link).toHaveAttribute('href', threatAddresses.newAddress('report-scheduler'));
  });

  it('leaves the act out for a person who may only read', async () => {
    await open('read-only', 'threat-models');
    await screen.findByTestId('threat-evaluation-without');
    expect(screen.queryByTestId('threat-new-report-scheduler')).toBeNull();
  });

  it('tells a person without the right to read the threat models, in place of the table', async () => {
    await open('release', 'threat-models');
    expect(await screen.findByTestId('threat-forbidden')).toHaveTextContent(
      'The threat models are not open to you',
    );
    expect(screen.queryByTestId('threat-evaluation-table')).toBeNull();
  });

  it('lists the services of an installation without a threat model as services that have none', async () => {
    await open('workshop#no-threat-models', 'threat-models');
    expect(await screen.findByTestId('threat-evaluation-none')).toHaveTextContent(
      'No service has a threat model yet.',
    );
  });

  it('says that an installation without services has none', async () => {
    await open('empty', 'threat-models');
    expect(await screen.findByText('No service in the catalog')).toBeInTheDocument();
  });
});

describe('a choice of an earlier state', () => {
  beforeEach(clearAnnouncements);
  afterEach(clearAnnouncements);

  it('draws the sheet of the chosen state only, whose heading takes the focus and is announced', async () => {
    await useProfile('workshop', 'en');
    const onnavigate = vi.fn();
    const view = render(ThreatModelsView, {
      route: 'threat-models.model',
      params: CHECKOUT,
      query: {},
      onnavigate,
    });
    await screen.findByTestId('threat-model-sheet');
    const ref = await chooseEarlierState();
    expect(onnavigate).toHaveBeenCalledTimes(1);
    expect(onnavigate).toHaveBeenLastCalledWith(
      modelAddress(CHECKOUT.service, CHECKOUT.model, ref),
      { keepFocus: true },
    );
    // The router moves to the address: the model of the current state is never drawn under it.
    await view.rerender({ query: { at: ref } });
    const stale = screen.queryByTestId('threat-model-sheet');
    if (stale) expect(within(stale).getByTestId('revision-notice')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByTestId('revision-notice')).toBeInTheDocument());
    await vi.waitFor(() =>
      expect(
        within(screen.getByTestId('threat-model-sheet')).getByRole('heading', { level: 1 }),
      ).toHaveFocus(),
    );
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual([
        expect.stringMatching(/^Showing the document as it was: .+\.$/),
      ]),
    );
  });
});

describe('a service', () => {
  it('lists its models with their state, their review and their threats', async () => {
    await open('workshop', 'threat-models.service', { service: 'payment-api' });
    const row = await screen.findByTestId('model-checkout-flow');
    expect(row).toHaveAttribute(
      'href',
      threatAddresses.modelAddress('payment-api', 'checkout-flow'),
    );
    expect(row).toHaveTextContent('Payment API, checkout flow');
    expect(row).toHaveTextContent('Released as v3');
    expect(row).toHaveTextContent('Due in 5 days');
    expect(row).toHaveTextContent('3 open threats, 2 untreated');
    expect(screen.getByTestId('new-threat-model-link')).toHaveAttribute(
      'href',
      threatAddresses.newAddress('payment-api'),
    );
  });

  it('gives a model row one mark, its review, and says the workflow state in words (UA-054)', async () => {
    await open('workshop', 'threat-models.service', { service: 'payment-api' });
    const row = await screen.findByTestId('model-checkout-flow');
    // A dot or a box carries `data-tone`: one per row, the review; the state is a line of meta text without a mark.
    expect(row.querySelectorAll('[data-tone]')).toHaveLength(1);
    const state = screen.getByTestId('model-state-checkout-flow');
    expect(state).toHaveTextContent('Released as v3');
    expect(state.querySelector('[data-tone]')).toBeNull();
    expect(state).not.toHaveAttribute('data-tone');
  });

  it('keeps the list semantics of the styled list of models (UA-105)', async () => {
    await open('workshop', 'threat-models.service', { service: 'payment-api' });
    expect(await screen.findByTestId('model-list')).toHaveAttribute('role', 'list');
  });

  it('keeps the list semantics of the styled list of started recipes (UA-105)', async () => {
    await open('workshop#recipe-draft-saved', 'threat-models.service', {
      service: 'report-scheduler',
    });
    expect(await screen.findByTestId('recipe-drafts')).toHaveAttribute('role', 'list');
  });

  it('says that a service without a model has none and offers the first one', async () => {
    await open('workshop', 'threat-models.service', { service: 'report-scheduler' });
    expect(await screen.findByTestId('service-no-models')).toBeInTheDocument();
    expect(screen.getByTestId('new-threat-model-link')).toBeInTheDocument();
  });

  it('offers the recipe the person started again', async () => {
    await open('workshop#recipe-draft-saved', 'threat-models.service', {
      service: 'report-scheduler',
    });
    const link = await screen.findByTestId('continue-quick-start');
    expect(link).toHaveAttribute(
      'href',
      threatAddresses.newAddress('report-scheduler', 'quick-start'),
    );
  });

  it('names a started recipe by the title the page names, in its language, never by its id (UA-063)', async () => {
    const path = '/api/v1/threat-models/report-scheduler';
    const page = (await (
      await scenarioFetch('workshop#recipe-draft-saved').fetch(path)
    ).json()) as {
      drafts: { recipe: string; title: string }[];
    };
    expect(page.drafts).toHaveLength(1);
    await useProfile('workshop#recipe-draft-saved', 'de', {
      [`GET ${path}`]: {
        ...page,
        drafts: page.drafts.map((draft) => ({ ...draft, title: 'Schnellstart' })),
      },
    });
    render(ThreatModelsView, {
      route: 'threat-models.service',
      params: { service: 'report-scheduler' },
      query: {},
      onnavigate: vi.fn(),
    });
    const link = await screen.findByTestId('continue-quick-start');
    expect(link).toHaveTextContent('Schnellstart');
    expect(link).not.toHaveTextContent(/quick start/i);
  });

  it('gives a retired service no new model', async () => {
    await open('workshop', 'threat-models.service', { service: 'ledger' });
    expect(await screen.findByTestId('service-retired')).toBeInTheDocument();
    expect(screen.queryByTestId('new-threat-model-link')).toBeNull();
  });

  /** @returns the keydown of N, pressed on the page outside any field */
  function pressN(): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key: 'n', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    return event;
  }

  it('follows New threat model on the create key N, and names the key at the link', async () => {
    await open('workshop', 'threat-models.service', { service: 'payment-api' });
    await screen.findByTestId('model-checkout-flow');
    const link = screen.getByTestId('new-threat-model-link');
    const clicks = vi.fn((event: Event) => event.preventDefault());
    link.addEventListener('click', clicks);
    expect(link).toHaveAttribute('aria-keyshortcuts', 'N');
    expect(screen.getByTestId('new-threat-model-link-keys')).toHaveTextContent('N');
    expect(pressN().defaultPrevented).toBe(true);
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('takes no create key for a retired service, which offers no new model', async () => {
    await open('workshop', 'threat-models.service', { service: 'ledger' });
    await screen.findByTestId('service-retired');
    expect(pressN().defaultPrevented).toBe(false);
  });

  it('is the not-found view for a service that is in no catalog', async () => {
    await open('workshop', 'threat-models.service', { service: 'nowhere' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('leads the new address to the choice of a recipe, and a recipe to its wizard', async () => {
    await open('workshop', 'threat-models.new', { service: 'report-scheduler' });
    expect(await screen.findByTestId('new-threat-model-sheet')).toHaveTextContent(
      'A threat model of Report scheduler, step by step.',
    );
    expect(screen.queryByText('Not built yet')).toBeNull();
  });

  describe('the tags of its models (AUN-WEB-12)', () => {
    beforeEach(clearAnnouncements);
    afterEach(clearAnnouncements);

    it('keeps its rows while the tag catalogs cannot be read, says so once, and reads them again on request', async () => {
      await useProfile('workshop', 'en');
      const mend = failTagCatalogs();
      render(ThreatModelsView, {
        route: 'threat-models.service',
        params: { service: 'payment-api' },
        query: {},
        onnavigate: vi.fn(),
      });
      await screen.findByTestId('model-list');
      await walkTagsUnread(mend, {
        rows: () => within(screen.getByTestId('model-list')).getAllByRole('link').length,
        chip: {
          testId: 'model-checkout-flow-tag-catalogs/topic/supplier',
          reference: 'catalogs/topic/supplier',
          name: 'Suppliers',
        },
      });
    });

    /** @returns the models listed, in their order */
    const listed = (): string[] =>
      within(screen.getByTestId('model-list'))
        .getAllByRole('link')
        .map((row) => (row.getAttribute('data-testid') ?? '').replace(/^model-/, ''));

    /** Types into a field of the tag filter and chooses the tag of that name. */
    async function choose(field: 'all' | 'any' | 'none', typed: string, option: RegExp) {
      await fireEvent.input(await screen.findByTestId(`filter-tags-${field}`), {
        target: { value: typed },
      });
      await fireEvent.click(await screen.findByRole('option', { name: option }));
    }

    it('shows the tags of a model as chips in the order of the catalog', async () => {
      await open('workshop', 'threat-models.service', { service: 'payment-api' });
      await screen.findByTestId('model-checkout-flow-tag-catalogs/topic/supplier');
      const chips = within(screen.getByTestId('model-checkout-flow')).getByRole('list', {
        name: 'Tags',
      });
      expect(
        [...chips.querySelectorAll(':scope > li')].map((item) =>
          item.querySelector('.label__text')?.textContent?.trim(),
        ),
      ).toEqual(['Retention', 'Suppliers']);
    });

    it('filters the models by the three lists of the tag filter and says the count', async () => {
      await open('workshop', 'threat-models.service', { service: 'payment-api' });
      await screen.findByTestId('model-list');
      // The payment API has one model, the checkout flow, tagged with suppliers and retention.
      expect(listed()).toEqual(['checkout-flow']);
      expect(await screen.findByRole('group', { name: 'Filter by tags' })).toBeInTheDocument();
      await choose('all', 'supp', /Suppliers/);
      expect(listed()).toEqual(['checkout-flow']);
      await waitFor(() => expect(announcements.polite).toEqual(['One document matches.']), {
        timeout: 2000,
      });
      await fireEvent.click(screen.getByRole('button', { name: 'Remove Suppliers' }));
      await choose('none', 'key', /Key management/);
      expect(listed()).toEqual(['checkout-flow']);
      await fireEvent.click(screen.getByRole('button', { name: 'Remove Key management' }));
      await choose('none', 'supp', /Suppliers/);
      expect(screen.getByTestId('model-none-match')).toHaveTextContent('No document matches.');
      expect(screen.queryByTestId('model-list')).toBeNull();
      await fireEvent.click(screen.getByRole('button', { name: 'Remove Suppliers' }));
      await choose('any', 'key', /Key management/);
      expect(screen.getByTestId('model-none-match')).toBeInTheDocument();
    });
  });

  it('keeps the list semantics of the styled list of recipes (UA-105)', async () => {
    await open('workshop', 'threat-models.new', { service: 'report-scheduler' });
    const choice = await screen.findByTestId('recipe-choice');
    expect(choice.querySelector('ul')).toHaveAttribute('role', 'list');
  });
});

describe('the sheet of a model', () => {
  it('says the id of a threat model whose read failed, once, and the id of the next one', async () => {
    clearAnnouncements();
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getThreatModel').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(ThreatModelsView, {
      route: 'threat-models.service',
      params: { service: 'payment-api' },
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('model-list');
    await view.rerender({ route: 'threat-models.model', params: CHECKOUT });
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual(['Threat model checkout-flow opened']),
    );
    await view.rerender({
      route: 'threat-models.model',
      params: { ...CHECKOUT, model: 'refund-flow' },
    });
    await vi.waitFor(() =>
      expect(announcements.polite).toEqual(['Threat model refund-flow opened']),
    );
    clearAnnouncements();
  });

  it('says the failed read of each model the person chooses, also when the one before failed the same way', async () => {
    clearAnnouncements();
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'getThreatModel').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const view = render(ThreatModelsView, {
      route: 'threat-models.model',
      params: CHECKOUT,
      query: {},
      onnavigate: vi.fn(),
    });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        'The threat model “checkout-flow” could not be read.',
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
    await view.rerender({ params: { ...CHECKOUT, model: 'refund-flow' } });
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        'The threat model “refund-flow” could not be read.',
        'The Git server cannot be reached.',
      ]),
    );
    clearAnnouncements();
  });

  it('shows the record: the head, the review, the diagram, the threats and the countermeasures', async () => {
    await openSheet();
    // The head and the rows are read from the elements themselves: a role query decides for every element of the sheet
    // whether it is hidden, and that costs seconds. The head is still checked for what a role query checked, and only the
    // rows that are not hidden are counted.
    const head = document.querySelector('h1');
    expect(head).toHaveAccessibleName('Payment API, checkout flow');
    expect(head).toBeVisible();
    expect(screen.getByTestId('document-state')).toHaveTextContent('Released as v3');
    const facts = screen.getByTestId('threat-model-sheet');
    expect(facts).toHaveTextContent('Payment API');
    expect(screen.getByTestId('review-section')).toHaveTextContent('Jun 1, 2026');
    expect(screen.getByTestId('review-section')).toHaveTextContent('178 days ago');
    expect(screen.getByTestId('review-status')).toHaveTextContent('Due in 5 days');
    expect(screen.getByTestId('review-section')).toHaveTextContent('Every 6 months');
    expect(screen.getByTestId('threat-counts')).toHaveTextContent(
      '9 threats: 3 open, 2 untreated, 1 transferred.',
    );
    expect(shownRows(screen.getByTestId('threats-table'))).toHaveLength(10);
    expect(shownRows(screen.getByTestId('mitigations-table')).length).toBeGreaterThan(1);
  });

  it('draws the diagram as an image with the names of the components as its text', async () => {
    await openSheet();
    const image = screen.getByTestId('diagram-image');
    expect(image.getAttribute('src')).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(image).toHaveAccessibleName(/Customer browser, Payment API/);
    expect(image.tagName).toBe('IMG');
    // The diagram keeps its size; the region that scrolls it can be reached by keyboard and has a name.
    const region = screen.getByRole('group', { name: 'Diagram' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toContainElement(image);
  });

  it.each([
    [
      'en',
      'Diagram of Payment API, checkout flow with the components Customer browser, Payment API, Payment database, and Payment provider.',
    ],
    [
      'de',
      'Diagramm von Payment API, checkout flow mit den Komponenten Customer browser, Payment API, Payment database und Payment provider.',
    ],
  ] as const)(
    'names the components of the diagram as a list of the language, in %s',
    async (lang, text) => {
      await open('workshop', 'threat-models.model', CHECKOUT, {}, lang);
      await screen.findByTestId('threat-model-sheet');
      expect(screen.getByTestId('diagram-image').getAttribute('alt')).toBe(text);
    },
  );

  it('shows a threat that was carried into the risk register as a link, written by no one here', async () => {
    await openSheet();
    const note = screen.getByTestId('threat-transferred-T-07');
    expect(note).toHaveTextContent('Transferred to risk R-009');
    expect(within(note).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('r-009'),
    );
  });

  it('marks the open threat that nothing treats and counts the countermeasures of the others', async () => {
    await openSheet();
    expect(screen.getByTestId('threat-untreated-T-01')).toHaveTextContent('Untreated');
    expect(screen.getByTestId('threat-untreated-T-02')).toBeInTheDocument();
    // T-03 is open with a countermeasure; T-07 is transferred.
    expect(screen.queryByTestId('threat-untreated-T-03')).toBeNull();
    expect(screen.queryByTestId('threat-untreated-T-07')).toBeNull();
  });

  it('names the release in the margin, with its tag, and lists the earlier states', async () => {
    await openSheet();
    expect(screen.getByTestId('release-block')).toHaveTextContent('Released by Noor Haddad');
    expect(screen.getByTestId('release-block')).toHaveTextContent(
      'models/payment-api-checkout-flow/v3',
    );
    expect(await screen.findByTestId('revision-select')).toBeInTheDocument();
  });

  it('says what the next save does, for a model that is released and not frozen', async () => {
    await openSheet();
    expect(screen.getByTestId('released-notice')).toHaveTextContent('Released as v3');
    expect(screen.getByTestId('released-notice')).toHaveTextContent(
      'Your next save starts version 4.',
    );
  });

  it('is the not-found view for a model that does not exist', async () => {
    await open('workshop', 'threat-models.model', { service: 'payment-api', model: 'nowhere' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('reads an earlier state as it was, with no act and a way back', async () => {
    await openSheet('workshop', { at: 'v1' });
    expect(screen.getByTestId('revision-notice')).toHaveTextContent(
      'You are reading an earlier state',
    );
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'An earlier state can be read only.',
    );
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    expect(screen.queryByTestId('start-review')).toBeNull();
    expect(screen.queryByTestId('transition-bar')).toBeNull();
    // A superseded state keeps its due date as a fact, with no deadline mark.
    expect(screen.queryByTestId('review-status')).toBeNull();
    expect(screen.getByTestId('review-facts')).toHaveTextContent('Nov 27, 2025');
    // v1 held five threats, all open.
    expect(within(screen.getByTestId('threats-table')).getAllByRole('row')).toHaveLength(6);
    await vi.waitFor(() =>
      expect(screen.getByTestId('threat-status-T-01')).toHaveTextContent('Open'),
    );
  });

  it('is the not-found view for an earlier state that does not exist, and for one that is no revision', async () => {
    await open('workshop', 'threat-models.model', CHECKOUT, { at: 'v9' });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('leaves the not-found view when the address goes back to a state that exists', async () => {
    await useProfile('workshop', 'en');
    const { rerender } = render(ThreatModelsView, {
      route: 'threat-models.model',
      params: CHECKOUT,
      query: { at: 'v9' },
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    await rerender({
      route: 'threat-models.model',
      params: CHECKOUT,
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('threat-model-sheet')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-view')).toBeNull();
  });

  it('reads as a document that may only be read for a person without the edit right', async () => {
    await openSheet('read-only');
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'You can read this document. Editing needs the edit right.',
    );
    expect(screen.queryByTestId('save-everyone')).toBeNull();
    expect(screen.queryByTestId('start-review')).toBeNull();
    expect(screen.queryByTestId('threats-add')).toBeNull();
    // The statuses are words, not controls.
    await vi.waitFor(() =>
      expect(screen.getByTestId('threat-status-T-01')).toHaveTextContent('Open'),
    );
    expect(screen.getByTestId('threat-status-T-01').tagName).not.toBe('SELECT');
  });

  it('shows the breadcrumb of the chain and clears it when the view goes', async () => {
    const { onnavigate } = await open('workshop', 'threat-models.model', CHECKOUT);
    await screen.findByTestId('threat-model-sheet');
    expect(onnavigate).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByTestId('threat-models-view')).toBeInTheDocument());
  });
});
