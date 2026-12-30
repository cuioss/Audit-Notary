import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Component } from 'svelte';
import { get } from 'svelte/store';

vi.mock('$app/navigation', () => ({
  beforeNavigate: () => {},
  afterNavigate: () => {},
  goto: vi.fn(),
}));

import { apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import { forgetDeclaredCatalogs } from '../catalogs/catalogs';
import { emptyTagFilter } from '../catalogs/tags';
import { clearModels } from '../samm/store';
import { announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { breadcrumb } from '../stores/breadcrumb';
import CatalogsView from './catalogs/CatalogsView.svelte';
import DocumentsView from './documents/DocumentsView.svelte';
import { N1, resetKit, useProfile } from './documents/testkit';
import IncidentsView from './incidents/IncidentsView.svelte';
import IsmsView from './isms/IsmsView.svelte';
import { IsmsLists } from '../isms/lists.svelte';
import RisksView from './isms/RisksView.svelte';
import SammView from './samm/SammView.svelte';
import ThreatModelsView from './threats/ThreatModelsView.svelte';
import { PAYMENTS, PAYMENTS_2026_Q2_DOCUMENT, PAYMENTS_2026_Q4 } from '../test/sammIds';

/**
 * What every lens with a chain of levels does when reads fail (AUN-WEB-3): each failed read is on the page with its own
 * sentence, one *Try again* repeats them, a retry that fails again is said again, and a read that succeeds takes its own
 * sentence away and no other. The seven lenses run through the same walk against the `workshop` profile of the mock.
 */
type Read = Extract<keyof typeof apiClient, string>;

/** One failed read: the request of the client that fails, and the sentence that names what it could not read. */
interface Failing {
  read: Read;
  en: string;
  de: string;
}

/** A lens at an address that needs two reads which fail. */
interface Lens {
  name: string;
  profile: string;
  view: Component<Record<string, unknown>>;
  props: Record<string, unknown>;
  first: Failing;
  second: Failing;
}

const POLICY = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
const CARD = '01JZ9T4M6Q8S0V2X4B6D8F0H2K';

/**
 * @param view a lens
 * @returns the lens as a component whose props the table of this file names
 */
function lens(view: unknown): Component<Record<string, unknown>> {
  return view as Component<Record<string, unknown>>;
}

const LENSES: Lens[] = [
  {
    name: 'Catalogs',
    profile: 'catalog-admin',
    view: lens(CatalogsView),
    props: { route: 'catalogs.entry', params: { catalog: 'service', id: 'payment-api' } },
    first: {
      read: 'getCatalogSchema',
      en: 'The form of the catalog “Services” could not be read.',
      de: 'Das Formular des Katalogs „Services“ konnte nicht gelesen werden.',
    },
    second: {
      read: 'getCatalogEntry',
      en: 'The entry “payment-api” could not be read.',
      de: 'Der Eintrag „payment-api“ konnte nicht gelesen werden.',
    },
  },
  {
    name: 'Documents',
    profile: 'workshop',
    view: lens(DocumentsView),
    props: {
      route: 'categories.document',
      params: { category: 'test-note', type: 'note', document: N1 },
    },
    first: {
      read: 'getCategorySchema',
      en: 'The form of the category “Test notes” could not be read.',
      de: 'Das Formular der Kategorie „Testnotizen“ konnte nicht gelesen werden.',
    },
    second: {
      read: 'getDocument',
      en: `The document “${N1}” could not be read.`,
      de: `Das Dokument „${N1}“ konnte nicht gelesen werden.`,
    },
  },
  {
    name: 'Incidents',
    profile: 'workshop',
    view: lens(IncidentsView),
    props: { route: 'incidents.incident', params: { year: '2026', incident: CARD } },
    first: {
      read: 'getIncidentYears',
      en: 'The list of the years could not be read.',
      de: 'Die Liste der Jahre konnte nicht gelesen werden.',
    },
    second: {
      read: 'getIncident',
      en: `The incident “${CARD}” could not be read.`,
      de: `Der Vorfall „${CARD}“ konnte nicht gelesen werden.`,
    },
  },
  {
    name: 'ISMS',
    profile: 'workshop',
    view: lens(IsmsView),
    props: {
      route: 'isms.document',
      params: { type: 'policy', ismsdocument: POLICY },
      query: { kind: 'policy' },
    },
    first: {
      read: 'getRiskList',
      en: 'The risk register could not be read.',
      de: 'Das Risikoregister konnte nicht gelesen werden.',
    },
    second: {
      read: 'getDocument',
      en: `The document “${POLICY}” could not be read.`,
      de: `Das Dokument „${POLICY}“ konnte nicht gelesen werden.`,
    },
  },
  {
    name: 'Risks',
    profile: 'workshop',
    view: lens(RisksView),
    props: { route: 'isms.risk', params: { entry: 'R-018' } },
    first: {
      read: 'getRiskList',
      en: 'The risk register could not be read.',
      de: 'Das Risikoregister konnte nicht gelesen werden.',
    },
    second: {
      read: 'getDocument',
      en: 'The risk “R-018” could not be read.',
      de: 'Das Risiko „R-018“ konnte nicht gelesen werden.',
    },
  },
  {
    name: 'SAMM',
    profile: 'workshop',
    view: lens(SammView),
    props: { route: 'samm.scope', params: { scope: PAYMENTS } },
    first: {
      read: 'getSammModels',
      en: 'The list of the SAMM model versions could not be read.',
      de: 'Die Liste der SAMM-Modellversionen konnte nicht gelesen werden.',
    },
    second: {
      read: 'getSammScope',
      en: `The scope “${PAYMENTS}” could not be read.`,
      de: `Der Bereich „${PAYMENTS}“ konnte nicht gelesen werden.`,
    },
  },
  {
    name: 'Threat models',
    profile: 'workshop',
    view: lens(ThreatModelsView),
    props: {
      route: 'threat-models.model',
      params: { service: 'payment-api', model: 'checkout-flow' },
    },
    first: {
      read: 'getThreatEvaluation',
      en: 'The evaluation of the threat models could not be read.',
      de: 'Die Auswertung der Bedrohungsmodelle konnte nicht gelesen werden.',
    },
    second: {
      read: 'getThreatModel',
      en: 'The threat model “checkout-flow” could not be read.',
      de: 'Das Bedrohungsmodell „checkout-flow“ konnte nicht gelesen werden.',
    },
  },
];

const GIT_DOWN = 'The Git server cannot be reached.';

/**
 * Lets requests of the client fail while they are in the returned set.
 *
 * @param reads the requests that fail from the start
 * @returns the requests that fail now
 */
function breakReads(...reads: Read[]): Set<Read> {
  const broken = new Set<Read>(reads);
  for (const read of reads) {
    const original = (apiClient[read] as (...args: unknown[]) => Promise<unknown>).bind(apiClient);
    vi.spyOn(
      apiClient as unknown as Record<string, (...args: unknown[]) => unknown>,
      read,
    ).mockImplementation((...args: unknown[]) =>
      broken.has(read) ? Promise.reject(new ApiError('GIT_UNAVAILABLE', 503)) : original(...args),
    );
  }
  return broken;
}

beforeEach(() => {
  forgetDeclaredCatalogs();
  clearModels();
  clearAnnouncements();
});
afterEach(() => {
  resetKit();
  forgetDeclaredCatalogs();
  clearModels();
  clearAnnouncements();
});

describe.each(LENSES)(
  'the failed reads of the lens $name',
  ({ profile, view, props, first, second }) => {
    it('stand on the page together, are said again when they fail again, and go one by one', async () => {
      await useProfile(profile, 'en');
      const broken = breakReads(first.read, second.read);
      render(view, { ...props, onnavigate: vi.fn() });
      await vi.waitFor(() => {
        const notice = screen.getByTestId('reads-failed');
        expect(notice).toHaveTextContent(first.en);
        expect(notice).toHaveTextContent(second.en);
        expect(notice).toHaveTextContent(GIT_DOWN);
      });
      const again = screen.getByTestId('reads-retry');
      expect(screen.getAllByRole('button', { name: 'Try again' })).toEqual([again]);
      await vi.waitFor(() => expect(announcements.assertive).not.toEqual([]));

      // Both fail again with the same words: both reach the live region again, and the act keeps the focus.
      clearAnnouncements();
      again.focus();
      await fireEvent.click(again);
      await vi.waitFor(() =>
        expect(announcements.assertive).toEqual(
          expect.arrayContaining([first.en, second.en, GIT_DOWN]),
        ),
      );
      expect(screen.getByTestId('reads-retry')).toBe(again);
      expect(again).toHaveFocus();

      // One succeeds: its sentence goes, the other stays, is said again and keeps the act and the focus.
      clearAnnouncements();
      broken.delete(first.read);
      await fireEvent.click(again);
      await vi.waitFor(() =>
        expect(screen.getByTestId('reads-failed')).not.toHaveTextContent(first.en),
      );
      expect(screen.getByTestId('reads-failed')).toHaveTextContent(second.en);
      await vi.waitFor(() => expect(announcements.assertive).toEqual([second.en, GIT_DOWN]));
      expect(screen.getByTestId('reads-retry')).toBe(again);
      expect(again).toHaveFocus();

      // The other one succeeds: the notice goes, and the focus goes to what the page shows, never to the page itself.
      broken.delete(second.read);
      await fireEvent.click(again);
      await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
      await vi.waitFor(() => expect(document.body).not.toHaveFocus());
    });

    it('are not told as still being read', async () => {
      await useProfile(profile, 'en');
      breakReads(first.read, second.read);
      render(view, { ...props, onnavigate: vi.fn() });
      await screen.findByTestId('reads-failed');
      await vi.waitFor(() => expect(screen.queryAllByText('Loading…')).toEqual([]));
    });

    it('are named in German', async () => {
      await useProfile(profile, 'de');
      breakReads(first.read, second.read);
      render(view, { ...props, onnavigate: vi.fn() });
      await vi.waitFor(() => {
        const notice = screen.getByTestId('reads-failed');
        expect(notice).toHaveTextContent(first.de);
        expect(notice).toHaveTextContent(second.de);
        expect(notice).toHaveTextContent('Der Git-Server ist nicht erreichbar.');
      });
      expect(screen.getByTestId('reads-retry')).toHaveTextContent('Erneut versuchen');
    });
  },
);

const NOTE = {
  route: 'categories.document',
  params: { category: 'test-note', type: 'note', document: N1 },
};
const PRACTICE_ASSESSMENT = {
  route: 'samm.assessment',
  params: { scope: PAYMENTS, assessment: PAYMENTS_2026_Q4 },
};
const ISMS_POLICY = {
  route: 'isms.document',
  params: { type: 'policy', ismsdocument: POLICY },
  query: { kind: 'policy' },
};
const RISK = { route: 'isms.risk', params: { entry: 'R-018' } };
const MODEL = {
  route: 'threat-models.model',
  params: { service: 'payment-api', model: 'checkout-flow' },
};

/** A SAMM gap a risk can be made from. */
const GAP = `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#sm`;

/**
 * Every read of every lens under its name there, at an address that needs it: its request and the sentence that names what
 * it could not read. That none is missing is tested against the lenses themselves.
 */
const EVERY_READ: [string, unknown, Record<string, unknown>, Read, string, string?][] = [
  [
    'Catalogs, catalogs',
    CatalogsView,
    { route: 'catalogs', params: {} },
    'listCatalogs',
    'The list of the catalogs could not be read.',
    'catalog-admin',
  ],
  [
    'Catalogs, entries',
    CatalogsView,
    { route: 'catalogs.catalog', params: { catalog: 'service' } },
    'getCatalog',
    'The entries of the catalog “Services” could not be read.',
    'catalog-admin',
  ],
  [
    'Catalogs, schema',
    CatalogsView,
    { route: 'catalogs.new', params: { catalog: 'service' } },
    'getCatalogSchema',
    'The form of the catalog “Services” could not be read.',
    'catalog-admin',
  ],
  [
    'Catalogs, entry',
    CatalogsView,
    { route: 'catalogs.entry', params: { catalog: 'service', id: 'payment-api' } },
    'getCatalogEntry',
    'The entry “payment-api” could not be read.',
    'catalog-admin',
  ],
  [
    'Documents, categories',
    DocumentsView,
    NOTE,
    'listCategories',
    'The list of the document categories could not be read.',
  ],
  [
    'Documents, documents',
    DocumentsView,
    { route: 'categories.category', params: { category: 'test-note' } },
    'listDocuments',
    'The documents of the category “Test notes” could not be read.',
  ],
  [
    'Documents, schema',
    DocumentsView,
    NOTE,
    'getCategorySchema',
    'The form of the category “Test notes” could not be read.',
  ],
  [
    'Documents, document',
    DocumentsView,
    NOTE,
    'getDocument',
    `The document “${N1}” could not be read.`,
  ],
  [
    'Incidents, years',
    IncidentsView,
    { route: 'incidents', params: {} },
    'getIncidentYears',
    'The list of the years could not be read.',
  ],
  [
    'Incidents, year',
    IncidentsView,
    { route: 'incidents.year', params: { year: '2026' } },
    'getIncidentYear',
    'The incidents of 2026 could not be read.',
  ],
  [
    'Incidents, incident',
    IncidentsView,
    { route: 'incidents.incident', params: { year: '2026', incident: CARD } },
    'getIncident',
    `The incident “${CARD}” could not be read.`,
  ],
  [
    'Incidents, schema',
    IncidentsView,
    { route: 'incidents.incident', params: { year: '2026', incident: CARD } },
    'getCategorySchema',
    'The form of an incident could not be read.',
  ],
  [
    'ISMS, documents',
    IsmsView,
    { route: 'isms.documents', params: {} },
    'listDocuments',
    'The list of the ISMS documents could not be read.',
  ],
  [
    'ISMS, register',
    IsmsView,
    { route: 'isms.documents', params: {} },
    'getRiskList',
    'The risk register could not be read.',
  ],
  [
    'ISMS, document',
    IsmsView,
    ISMS_POLICY,
    'getDocument',
    `The document “${POLICY}” could not be read.`,
  ],
  [
    'ISMS, schema',
    IsmsView,
    ISMS_POLICY,
    'getCategorySchema',
    'The form of the ISMS documents could not be read.',
  ],
  [
    'Risks, documents',
    RisksView,
    { route: 'isms.risks', params: {} },
    'listDocuments',
    'The list of the ISMS documents could not be read.',
  ],
  [
    'Risks, register',
    RisksView,
    { route: 'isms.risks', params: {} },
    'getRiskList',
    'The risk register could not be read.',
  ],
  ['Risks, document', RisksView, RISK, 'getDocument', 'The risk “R-018” could not be read.'],
  ['Risks, schema', RisksView, RISK, 'getCategorySchema', 'The form of a risk could not be read.'],
  [
    'Risks, draft',
    RisksView,
    { route: 'isms.risks.new', params: {}, query: { origin: GAP } },
    'getRiskDraft',
    `The template of the risk from “${GAP}” could not be read.`,
  ],
  [
    'SAMM, scopes',
    SammView,
    { params: {} },
    'getSammScopes',
    'The list of the scopes could not be read.',
  ],
  [
    'SAMM, models',
    SammView,
    { params: {} },
    'getSammModels',
    'The list of the SAMM model versions could not be read.',
  ],
  [
    'SAMM, scope',
    SammView,
    PRACTICE_ASSESSMENT,
    'getSammScope',
    `The scope “${PAYMENTS}” could not be read.`,
  ],
  [
    'SAMM, model',
    SammView,
    PRACTICE_ASSESSMENT,
    'getSammModel',
    'The SAMM model v2.2.0 could not be read.',
  ],
  [
    'SAMM, assessment',
    SammView,
    PRACTICE_ASSESSMENT,
    'getSammAssessment',
    'The assessment “Payments 2026 Q4” could not be read.',
  ],
  [
    'Threat models, evaluation',
    ThreatModelsView,
    { route: 'threat-models', params: {} },
    'getThreatEvaluation',
    'The evaluation of the threat models could not be read.',
  ],
  [
    'Threat models, service',
    ThreatModelsView,
    { route: 'threat-models.service', params: { service: 'payment-api' } },
    'getThreatModelService',
    'The service “payment-api” could not be read.',
  ],
  [
    'Threat models, model',
    ThreatModelsView,
    MODEL,
    'getThreatModel',
    'The threat model “checkout-flow” could not be read.',
  ],
  [
    'Threat models, schema',
    ThreatModelsView,
    MODEL,
    'getCategorySchema',
    'The form of a threat model could not be read.',
  ],
];

describe.each(EVERY_READ)('%s', (_name, view, props, read, sentence, profile = 'workshop') => {
  it('is named when it fails, leaves nothing at "Loading…", and is there after one retry', async () => {
    await useProfile(profile, 'en');
    const broken = breakReads(read);
    render(lens(view), { ...props, onnavigate: vi.fn() });
    await vi.waitFor(() =>
      expect(screen.getByTestId('reads-failed')).toHaveTextContent(`${sentence} ${GIT_DOWN}`),
    );
    await vi.waitFor(() => expect(screen.queryAllByText('Loading…')).toEqual([]));
    expect(get(breadcrumb).map(({ label }) => label)).not.toContain('Loading…');
    broken.clear();
    await fireEvent.click(screen.getByTestId('reads-retry'));
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    await vi.waitFor(() => expect(screen.queryAllByText('Loading…')).toEqual([]));
  });
});

/** A request that is answered when the test says so. */
interface Held {
  /** Lets it answer as the mock does. */
  answer: () => void;
  /** Lets it fail. */
  fail: () => void;
}

/**
 * Holds every request of one read of the client from now on.
 *
 * @param read the read
 * @returns the held requests in the order they were sent
 */
function hold(read: Read): Held[] {
  const held: Held[] = [];
  const target = apiClient as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
  const answered = target[read].bind(apiClient);
  vi.spyOn(target, read).mockImplementation(
    (...args: unknown[]) =>
      new Promise((resolve, reject) => {
        held.push({
          answer: () => resolve(answered(...args)),
          fail: () => reject(new ApiError('GIT_UNAVAILABLE', 503)),
        });
      }),
  );
  return held;
}

/** Waits longer than an answer of the mock and the pause of the announcer take. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

describe('a failure of an address that was left', () => {
  it.each<[string, unknown, Record<string, unknown>, Record<string, unknown>, Read, string?]>([
    [
      'the entries of another catalog',
      CatalogsView,
      { route: 'catalogs.catalog', params: { catalog: 'service' } },
      { route: 'catalogs.catalog', params: { catalog: 'team' } },
      'getCatalog',
      'catalog-admin',
    ],
    [
      'the documents of another category',
      DocumentsView,
      { route: 'categories.category', params: { category: 'test-note' } },
      { route: 'categories.category', params: { category: 'meeting-minutes' } },
      'listDocuments',
      'workshop#category-two',
    ],
    [
      'another year',
      IncidentsView,
      { route: 'incidents.year', params: { year: '2026' } },
      { route: 'incidents.year', params: { year: '2025' } },
      'getIncidentYear',
    ],
    [
      'another incident',
      IncidentsView,
      { route: 'incidents.incident', params: { year: '2026', incident: CARD } },
      { route: 'incidents.incident', params: { year: '2026', incident: 'other' } },
      'getIncident',
    ],
    [
      'another document',
      IsmsView,
      ISMS_POLICY,
      {
        route: 'isms.document',
        params: { type: 'policy', ismsdocument: 'other' },
        query: { kind: 'policy' },
      },
      'getDocument',
    ],
    [
      'another risk',
      RisksView,
      RISK,
      { route: 'isms.risk', params: { entry: 'R-004' } },
      'getDocument',
    ],
    [
      'another scope',
      SammView,
      { route: 'samm.scope', params: { scope: PAYMENTS } },
      { route: 'samm.scope', params: { scope: 'ledger' } },
      'getSammScope',
    ],
    [
      'another service',
      ThreatModelsView,
      { route: 'threat-models.service', params: { service: 'payment-api' } },
      { route: 'threat-models.service', params: { service: 'ledger' } },
      'getThreatModelService',
    ],
  ])(
    'goes while %s is read, which is told as being read',
    async (_name, view, from, to, read, profile = 'workshop') => {
      await useProfile(profile, 'en');
      breakReads(read);
      const { rerender } = render(lens(view), { ...from, onnavigate: vi.fn() });
      await screen.findByTestId('reads-failed');
      const held = hold(read);
      await rerender(to);
      await vi.waitFor(() => expect(held.length).toBeGreaterThan(0));
      await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
      expect(screen.queryAllByText('Loading…')).not.toEqual([]);
    },
  );

  it('goes with the category when the list of the categories is opened, also when it comes later', async () => {
    await useProfile('workshop#category-two', 'en');
    breakReads('listDocuments');
    const list = { route: 'categories.category', params: { category: 'test-note' } };
    const { rerender } = render(lens(DocumentsView), { ...list, onnavigate: vi.fn() });
    await screen.findByTestId('reads-failed');
    await rerender({ route: 'categories', params: {} });
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    const held = hold('listDocuments');
    await rerender(list);
    await vi.waitFor(() => expect(held.length).toBeGreaterThan(0));
    await rerender({ route: 'categories', params: {} });
    held.forEach(({ fail }) => fail());
    await settle();
    expect(screen.queryByTestId('reads-failed')).toBeNull();
  });

  it('of an assessment does not come to the page of its scope', async () => {
    await useProfile('workshop', 'en');
    const held = hold('getSammAssessment');
    const { rerender } = render(lens(SammView), { ...PRACTICE_ASSESSMENT, onnavigate: vi.fn() });
    await vi.waitFor(() => expect(held.length).toBeGreaterThan(0));
    await rerender({ route: 'samm.scope', params: { scope: PAYMENTS } });
    await screen.findByTestId('scope-sheet');
    held.forEach(({ fail }) => fail());
    await settle();
    expect(screen.queryByTestId('reads-failed')).toBeNull();
  });

  it('of a form goes when the form of the next address is held already', async () => {
    await useProfile('catalog-admin', 'en');
    const broken = breakReads('getCatalogSchema');
    broken.clear();
    const form = (catalog: string) => ({ route: 'catalogs.new', params: { catalog } });
    const { rerender } = render(lens(CatalogsView), { ...form('service'), onnavigate: vi.fn() });
    await screen.findByTestId('entry-sheet');
    broken.add('getCatalogSchema');
    await rerender(form('team'));
    await screen.findByTestId('reads-failed');
    await rerender(form('service'));
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
  });
});

describe('a retry that a newer read overtook', () => {
  it('is not said as a failure while the newer one is under way', async () => {
    await useProfile('workshop', 'en');
    let changed: (event: string, data: unknown) => void = () => undefined;
    vi.spyOn(apiClient, 'subscribeEvents').mockImplementation((listener) => {
      changed = listener;
      return () => undefined;
    });
    breakReads('getSammScopes');
    render(lens(SammView), { params: {} });
    const again = await screen.findByTestId('reads-retry');
    await vi.waitFor(() => expect(announcements.assertive).not.toEqual([]));
    clearAnnouncements();
    vi.restoreAllMocks();
    const held = hold('getSammScopes');
    await fireEvent.click(again);
    changed('document-created', { repository: 'samm-assessments', id: 'x' });
    await vi.waitFor(() => expect(held).toHaveLength(2));
    held[0].answer();
    await settle();
    expect(announcements.assertive).toEqual([]);
    held[1].answer();
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    // A browser that gives a clicked button no focus left it on the page: it still counts as on the act.
    await vi.waitFor(() => expect(document.body).not.toHaveFocus());
  });

  it('is said as a failure once the newer one failed as well', async () => {
    await useProfile('workshop', 'en');
    breakReads('getSammScopes');
    render(lens(SammView), { params: {} });
    const again = await screen.findByTestId('reads-retry');
    await vi.waitFor(() => expect(announcements.assertive).not.toEqual([]));
    clearAnnouncements();
    vi.restoreAllMocks();
    const held = hold('getSammScopes');
    await fireEvent.click(again);
    await fireEvent.click(again);
    await vi.waitFor(() => expect(held).toHaveLength(2));
    held[0].fail();
    await settle();
    expect(announcements.assertive).toEqual([]);
    held[1].fail();
    await vi.waitFor(() =>
      expect(announcements.assertive).toEqual([
        'The list of the scopes could not be read.',
        GIT_DOWN,
      ]),
    );
  });

  it.each<[string, unknown, Record<string, unknown>, Read]>([
    ['the model versions', SammView, { params: {} }, 'getSammModels'],
    ['the categories', DocumentsView, { route: 'categories', params: {} }, 'listCategories'],
  ])('does not bring the failure of %s back', async (_name, view, props, read) => {
    await useProfile('workshop#category-two', 'en');
    breakReads(read);
    render(lens(view), { ...props, onnavigate: vi.fn() });
    const again = await screen.findByTestId('reads-retry');
    vi.restoreAllMocks();
    const held = hold(read);
    await fireEvent.click(again);
    await fireEvent.click(again);
    await vi.waitFor(() => expect(held).toHaveLength(2));
    held[1].answer();
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    held[0].fail();
    await settle();
    expect(screen.queryByTestId('reads-failed')).toBeNull();
  });

  it('of the categories opens nothing once the person has left the lens', async () => {
    await useProfile('workshop', 'en');
    const held = hold('listCategories');
    const onnavigate = vi.fn();
    const view = render(lens(DocumentsView), { route: 'categories', params: {}, onnavigate });
    await vi.waitFor(() => expect(held).toHaveLength(1));
    view.unmount();
    held[0].answer();
    await settle();
    expect(onnavigate).not.toHaveBeenCalled();
  });
});

describe('a retry', () => {
  it('that is answered with an unknown object leaves the focus on the page that says so', async () => {
    await useProfile('workshop', 'en');
    breakReads('getIncident');
    render(lens(IncidentsView), {
      route: 'incidents.incident',
      params: { year: '2026', incident: CARD },
      onnavigate: vi.fn(),
    });
    const again = await screen.findByTestId('reads-retry');
    vi.spyOn(apiClient, 'getIncident').mockRejectedValue(new ApiError('NOT_FOUND', 404));
    again.focus();
    await fireEvent.click(again);
    await screen.findByTestId('not-found-view');
    await vi.waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Address not found' })).toHaveFocus(),
    );
  });

  it.each<[string, unknown, Record<string, unknown>]>([
    ['ISMS', IsmsView, { route: 'isms.documents', params: {} }],
    ['Risks', RisksView, { route: 'isms.risks', params: {} }],
  ])('of the documents of %s asks for their filter once', async (_name, view, props) => {
    await useProfile('workshop', 'en');
    const list = vi.spyOn(apiClient, 'listDocuments');
    list.mockResolvedValueOnce({
      repository: 'isms-core',
      documents: [],
      truncated: true,
    } as never);
    let changed: (event: string, data: unknown) => void = () => undefined;
    vi.spyOn(apiClient, 'subscribeEvents').mockImplementation((listener) => {
      changed = listener;
      return () => undefined;
    });
    const lists: IsmsLists[] = [];
    const watch = IsmsLists.prototype.watch;
    vi.spyOn(IsmsLists.prototype, 'watch').mockImplementation(function (this: IsmsLists) {
      lists.push(this);
      return watch.call(this);
    });
    render(lens(view), { ...props, onnavigate: vi.fn() });
    await vi.waitFor(() => expect(lists[0]?.documents?.truncated).toBe(true));
    list.mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    lists[0].documentsTagFilter = { ...emptyTagFilter(), all: ['catalogs/company/gip'] };
    changed('document-saved', { repository: 'isms-core', id: 'x' });
    await vi.waitFor(() => {
      expect(screen.getByTestId('read-failed-documents')).toBeInTheDocument();
      expect(screen.getByTestId('read-failed-filtered')).toBeInTheDocument();
    });
    list.mockReset();
    list.mockResolvedValue({ repository: 'isms-core', documents: [], truncated: true } as never);
    await fireEvent.click(screen.getByTestId('reads-retry'));
    await vi.waitFor(() => expect(screen.queryByTestId('reads-failed')).toBeNull());
    expect(list.mock.calls.map(([, filter]) => filter !== undefined)).toEqual([false, true]);
  });

  it('is not needed for a place that waits for another read than the one that failed', async () => {
    await useProfile('workshop', 'en');
    let changed: (event: string, data: unknown) => void = () => undefined;
    vi.spyOn(apiClient, 'subscribeEvents').mockImplementation((listener) => {
      changed = listener;
      return () => undefined;
    });
    const held = hold('getSammAssessment');
    render(lens(SammView), { ...PRACTICE_ASSESSMENT, onnavigate: vi.fn() });
    await vi.waitFor(() => expect(held.length).toBeGreaterThan(0));
    breakReads('getSammScope');
    changed('document-transitioned', { repository: 'samm-assessments', id: 'x' });
    await screen.findByTestId('reads-failed');
    // The scope is held and only its refresh failed; the assessment is still being read.
    expect(screen.queryAllByText('Loading…')).not.toEqual([]);
  });

  it.each<[string, unknown, Record<string, unknown>, Read, string]>([
    ['the ISMS documents', IsmsView, ISMS_POLICY, 'listDocuments', 'isms-forbidden'],
    ['the risk register', RisksView, RISK, 'getRiskList', 'register-forbidden'],
    ['the evaluation', ThreatModelsView, MODEL, 'getThreatEvaluation', 'threat-forbidden'],
  ])(
    'that is refused beside an open object puts the focus on the refusal of %s',
    async (_name, view, props, read, refusal) => {
      await useProfile('workshop', 'en');
      // Room for the list beside the open object: a narrow page draws the object alone.
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1600);
      breakReads(read);
      render(lens(view), { ...props, onnavigate: vi.fn() });
      const again = await screen.findByTestId('reads-retry');
      vi.spyOn(
        apiClient as unknown as Record<string, () => Promise<unknown>>,
        read,
      ).mockRejectedValue(new ApiError('FORBIDDEN', 403));
      again.focus();
      await fireEvent.click(again);
      const places = await screen.findAllByTestId(refusal);
      await vi.waitFor(() => expect(document.body).not.toHaveFocus());
      expect(places.some((place) => document.activeElement?.contains(place))).toBe(true);
    },
  );
});

describe('the documents of a category', () => {
  const LIST = { route: 'categories.category', params: { category: 'test-note' } };

  it('stay when a later read of their repository fails', async () => {
    await useProfile('workshop', 'en');
    vi.spyOn(apiClient, 'listCategories').mockResolvedValue({
      categories: [
        {
          id: 'test-note',
          generic: true,
          kinds: [
            { id: 'note', repository: 'test-notes' },
            { id: 'minutes', repository: 'meeting-minutes' },
          ],
        },
      ],
    } as never);
    const broken = new Set(['meeting-minutes']);
    const answered = apiClient.listDocuments.bind(apiClient);
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((repository, ...rest) =>
      broken.has(repository)
        ? Promise.reject(new ApiError('GIT_UNAVAILABLE', 503))
        : answered(repository, ...rest),
    );
    render(lens(DocumentsView), { ...LIST, onnavigate: vi.fn() });
    const again = await screen.findByTestId('reads-retry');
    const row = await screen.findByTestId(`document-${N1}`);
    broken.add('test-notes');
    await fireEvent.click(again);
    await settle();
    expect(row).toBeInTheDocument();
    expect(screen.getByTestId('reads-failed')).toBeInTheDocument();
  });

  it('are not told as none when they could not be read', async () => {
    await useProfile('workshop', 'en');
    breakReads('listDocuments');
    render(lens(DocumentsView), { ...LIST, onnavigate: vi.fn() });
    await screen.findByTestId('reads-failed');
    await settle();
    expect(screen.queryByText('No documents yet')).toBeNull();
  });
});

describe('the walk over every read', () => {
  /** The reads a test of their own fails and repeats: they need a cut list and a filter, not an address alone. */
  const ELSEWHERE = ['ISMS, filtered', 'Risks, filtered'];

  /** Every view that keeps failed reads, as the sources have them: the name of the lens and its source. */
  const views = fs
    .readdirSync(__dirname, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('View.svelte'))
    .map((file): [string, string] => [
      path.basename(file, 'View.svelte').toLowerCase(),
      fs.readFileSync(path.resolve(__dirname, file), 'utf8'),
    ])
    .filter(([, source]) => source.includes('new ReadFailures'));

  /**
   * @param read the name of a read in the walk
   * @returns the name of its lens, as the file of the view has it
   */
  const lensOfRead = (read: string) => read.split(',')[0].replace(' ', '').toLowerCase();

  it('knows no lens the sources do not have', () => {
    expect([...new Set(EVERY_READ.map(([read]) => lensOfRead(read)))].toSorted()).toEqual(
      views.map(([name]) => name).toSorted(),
    );
  });

  it.each(views)('covers every read the lens %s states', (name, source) => {
    const start = source.indexOf('new ReadFailures<Load>({');
    const block = source.slice(start, source.indexOf('\n  });', start));
    const stated = [...block.matchAll(/^ {4}(\w+): \{/gm)].map(([, load]) => load);
    expect(stated.length).toBeGreaterThan(3);
    const covered = [...EVERY_READ.map(([read]) => read), ...ELSEWHERE]
      .filter((read) => lensOfRead(read) === name)
      .map((read) => read.split(', ')[1]);
    expect(covered.toSorted()).toEqual(stated.toSorted());
  });
});
