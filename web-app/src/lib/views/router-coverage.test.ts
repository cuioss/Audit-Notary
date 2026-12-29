import { render, screen } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadMessages } from '../../test/catalogue-fixture';
import { railOf } from '../../test/rail-fixture';
import { ApiClient, apiClient } from '../api/client';
import { ROUTES, formatAddress } from '../routes';
import { clearRail, railRead } from '../stores/rail';
import AppRouter from './AppRouter.svelte';

/**
 * No route renders a placeholder: every canonical address of `canonical-addresses.json` reaches a real view,
 * and the one address that names no view (`/reports/{report}`, "no such report") reaches the not-found view.
 */

/** A value that every placeholder of the file admits, by name. */
const SAMPLE_PARAMS: Record<string, string> = {
  scope: 'payments',
  assessment: '2026-q4',
  practice: 'sm',
  service: 'payment-api',
  model: 'checkout-flow',
  year: '2026',
  incident: 'inc-0007',
  ismsdocument: '01JZB1C3E5G7J9M1P3R5T7W9Y2',
  entry: 'r-018',
  category: 'test-note',
  type: 'note',
  document: '01JZ8W1E3G5J7M9P1R3T5X7Z9B',
  catalog: 'team',
  id: 'alice',
  report: 'trends',
  section: 'appearance',
};

/**
 * The values of the placeholders of a route: a type is a document type of the category of the address, which for the
 * module ISMS is one of its four (another one is answered with the not-found view).
 */
function sampleParams(route: string): Record<string, string> {
  return route.startsWith('isms.') ? { ...SAMPLE_PARAMS, type: 'policy' } : SAMPLE_PARAMS;
}

/** The view each canonical route renders; the table must name every route of the file. */
const VIEW_OF: Record<string, string> = {
  due: 'due-view',
  welcome: 'welcome-view',
  samm: 'samm-view',
  'samm.new': 'samm-view',
  'samm.scope': 'samm-view',
  'samm.assessment.new': 'samm-view',
  'samm.assessment': 'samm-view',
  'samm.release': 'release-view',
  'samm.practice': 'samm-view',
  'threat-models': 'threat-models-view',
  'threat-models.service': 'threat-models-view',
  'threat-models.new': 'threat-models-view',
  'threat-models.model': 'threat-models-view',
  'threat-models.release': 'release-view',
  incidents: 'incidents-view',
  'incidents.year': 'incidents-view',
  'incidents.new': 'incidents-view',
  'incidents.incident': 'incidents-view',
  'incidents.release': 'release-view',
  isms: 'isms-view',
  'isms.risks': 'risks-view',
  'isms.risks.new': 'risks-view',
  'isms.risk': 'risks-view',
  'isms.risk.release': 'release-view',
  'isms.risk.compare': 'document-compare-view',
  'isms.documents': 'isms-view',
  'isms.documents.new': 'isms-view',
  'isms.documents.type': 'isms-view',
  'isms.documents.type.new': 'isms-view',
  'isms.document': 'isms-view',
  'isms.document.compare': 'document-compare-view',
  'isms.document.release': 'release-view',
  categories: 'documents-view',
  'categories.category': 'documents-view',
  'categories.choose': 'documents-view',
  'categories.new': 'documents-view',
  'categories.edit': 'definition-view',
  'categories.activate': 'activation-view',
  'categories.document': 'documents-view',
  'categories.release': 'release-view',
  catalogs: 'catalogs-view',
  'catalogs.catalog': 'catalogs-view',
  'catalogs.new': 'catalogs-view',
  'catalogs.entry': 'catalogs-view',
  'catalogs.import': 'import-view',
  'catalogs.persons': 'persons-view',
  reports: 'reports-view',
  'reports.samm-trend': 'samm-trend-view',
  'reports.samm-compare': 'samm-compare-view',
  'reports.threat-evaluation': 'threat-evaluation-view',
  'reports.risk-register': 'risk-register-view',
  // The generic address of the lens is no report: it means "no such report".
  'reports.report': 'not-found-view',
  settings: 'settings-view',
  'settings.profile': 'profile-view',
  'settings.configuration': 'configuration-view',
  'settings.section': 'settings-view',
};

/** Every request of the client waits for ever: the test looks at the view's frame, not at its content. */
function holdEveryRequest(): void {
  const client = apiClient as unknown as Record<string, () => unknown>;
  for (const name of Object.getOwnPropertyNames(ApiClient.prototype)) {
    if (name === 'constructor') continue;
    vi.spyOn(client, name).mockReturnValue(new Promise(() => {}));
  }
  vi.spyOn(apiClient, 'subscribeEvents').mockReturnValue(() => {});
}

describe('no route renders the placeholder', () => {
  it('names a view for every canonical route, and for no other', () => {
    expect(Object.keys(VIEW_OF).sort()).toEqual([...ROUTES].sort());
  });

  it.each(ROUTES.map((route) => [route, VIEW_OF[route]]))(
    'renders %s as %s',
    async (route, testId) => {
      holdEveryRequest();
      const pathname = formatAddress({ route, params: sampleParams(route) });
      render(AppRouter, { pathname, search: '', onnavigate: () => {} });
      expect(await screen.findByTestId(testId)).toBeInTheDocument();
      expect(screen.queryByTestId('lens-view')).toBeNull();
      expect(screen.queryByTestId('lens-route')).toBeNull();
      if (testId !== 'not-found-view') expect(screen.queryByTestId('not-found-view')).toBeNull();
    },
  );

  it('answers an address that no route matches with the not-found view and a way back to the start', async () => {
    holdEveryRequest();
    render(AppRouter, { pathname: '/nowhere/at/all/here/x', search: '', onnavigate: () => {} });
    const view = await screen.findByTestId('not-found-view');
    expect(view).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Due' })).toHaveAttribute('href', '/');
  });

  it.each([
    '/incident-reports/year/abc',
    '/incident-reports/year/20261',
    '/incident-reports/year/0x7ea/new',
    '/incident-reports/year/2026.0/incident/inc-0007',
    '/incident-reports/year/26/incident/inc-0007/release',
  ])(
    'answers %s, whose year is none, with the not-found view and requests nothing of the incidents',
    async (pathname) => {
      holdEveryRequest();
      render(AppRouter, { pathname, search: '', onnavigate: () => {} });
      expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
      expect(screen.queryByTestId('incidents-view')).toBeNull();
      expect(apiClient.getIncidentYears).not.toHaveBeenCalled();
    },
  );

  it('waits with the view of a module while it is not known whether the module has an entry', async () => {
    holdEveryRequest();
    clearRail();
    render(AppRouter, { pathname: '/threat-models', search: '', onnavigate: () => {} });
    expect(await screen.findByTestId('module-pending')).toBeInTheDocument();
    expect(screen.queryByTestId('threat-models-view')).toBeNull();
    expect(apiClient.getThreatEvaluation).not.toHaveBeenCalled();
    railRead.set({ state: 'ready', list: await railOf('rail-module-off.json') });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(screen.queryByTestId('module-pending')).toBeNull();
    expect(apiClient.getThreatEvaluation).not.toHaveBeenCalled();
    railRead.set({ state: 'ready', list: await railOf() });
    expect(await screen.findByTestId('threat-models-view')).toBeInTheDocument();
  });

  it('has no placeholder component and no placeholder text in the catalogue any more', () => {
    expect(fs.existsSync(path.resolve(__dirname, 'LensPlaceholderView.svelte'))).toBe(false);
    for (const locale of ['en', 'de'] as const) {
      const keys = Object.keys(loadMessages(locale));
      expect(keys.filter((key) => key.startsWith('lens.placeholder'))).toEqual([]);
    }
  });
});
