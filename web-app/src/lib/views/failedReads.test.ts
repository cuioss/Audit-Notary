import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Component } from 'svelte';

vi.mock('$app/navigation', () => ({
  beforeNavigate: () => {},
  afterNavigate: () => {},
  goto: vi.fn(),
}));

import { apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import { forgetDeclaredCatalogs } from '../catalogs/catalogs';
import { clearModels } from '../samm/store';
import { announcements, clearAnnouncements } from '../shell/announcer.svelte';
import CatalogsView from './catalogs/CatalogsView.svelte';
import DocumentsView from './documents/DocumentsView.svelte';
import { N1, resetKit, useProfile } from './documents/testkit';
import IncidentsView from './incidents/IncidentsView.svelte';
import IsmsView from './isms/IsmsView.svelte';
import RisksView from './isms/RisksView.svelte';
import SammView from './samm/SammView.svelte';
import ThreatModelsView from './threats/ThreatModelsView.svelte';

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
    props: { route: 'categories.document', params: { category: 'test-note', document: N1 } },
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
    props: { route: 'isms.document', params: { ismsdocument: POLICY } },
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
    props: { route: 'isms.risk', params: { entry: 'r-018' } },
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
    props: { route: 'samm.scope', params: { scope: 'payments' } },
    first: {
      read: 'getSammModels',
      en: 'The list of the SAMM model versions could not be read.',
      de: 'Die Liste der SAMM-Modellversionen konnte nicht gelesen werden.',
    },
    second: {
      read: 'getSammScope',
      en: 'The scope “payments” could not be read.',
      de: 'Der Bereich „payments“ konnte nicht gelesen werden.',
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
