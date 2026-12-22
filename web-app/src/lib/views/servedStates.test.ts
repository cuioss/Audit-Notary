import { render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({
  beforeNavigate: () => {},
  afterNavigate: () => {},
  goto: vi.fn(),
}));

import { apiClient } from '../api/client';
import { status } from '../stores/app';
import { scenarioFetch } from '../test/scenarioFetch';
import { SERVED_MARK, markedStates } from '../test/servedLabels';
import { resetKit, useProfile } from './documents/testkit';
import IncidentsView from './incidents/IncidentsView.svelte';
import RisksView from './isms/RisksView.svelte';
import ThreatEvaluationView from './reports/ThreatEvaluationView.svelte';
import ThreatModelsView from './threats/ThreatModelsView.svelte';

/**
 * The lists and the sheets of the incidents, the threat models and the risks name a workflow state by the word the server
 * serves for it (`GET /api/v1/categories/{category}/states`), as the generic documents lens does. The mock serves the words
 * of the catalogue, so each test serves them marked: a view that reads the catalogue shows no mark.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/**
 * @param category the category whose states are served marked
 * @param answers further answers that replace the profile's own
 */
async function serve(category: string, answers: Record<string, unknown> = {}): Promise<void> {
  await useProfile('workshop', 'en', {
    [`GET /api/v1/categories/${category}/states`]: await markedStates(category),
    ...answers,
  });
}

/**
 * @param path the address of a read of the profile
 * @returns its answer, to change before it is served
 */
async function answerOf<T>(path: string): Promise<T> {
  return (await (await scenarioFetch('workshop').fetch(path)).json()) as T;
}

const INCIDENT = '01JZ9T4M6Q8S0V2X4B6D8F0H2K';

describe('the served state word in the lenses of the modules', () => {
  it('names the state of an incident in the row of its year', async () => {
    await serve('incident-reports');
    render(IncidentsView, {
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    const row = await screen.findByTestId(`incident-${INCIDENT}`);
    await vi.waitFor(() => expect(row).toHaveTextContent(`Draft${SERVED_MARK}`));
  });

  it('names the state of an incident in the head of its sheet', async () => {
    await serve('incident-reports');
    status.set(await apiClient.getStatus());
    render(IncidentsView, {
      route: 'incidents.incident',
      params: { year: '2026', incident: INCIDENT },
      query: {},
      onnavigate: vi.fn(),
    });
    const head = await screen.findByTestId('document-state');
    await vi.waitFor(() => expect(head).toHaveTextContent(`Draft${SERVED_MARK}`));
  });

  it('shows a state of an incident that nobody names as its id, never as a key', async () => {
    const year = await answerOf<{ incidents: { id: string; state: string }[] }>(
      '/api/v1/incidents/2026',
    );
    year.incidents.find((entry) => entry.id === INCIDENT)!.state = 'approved';
    await serve('incident-reports', { 'GET /api/v1/incidents/2026': year });
    render(IncidentsView, {
      route: 'incidents.year',
      params: { year: '2026' },
      query: {},
      onnavigate: vi.fn(),
    });
    const row = await screen.findByTestId(`incident-${INCIDENT}`);
    expect(row).toHaveTextContent('approved');
    expect(row).not.toHaveTextContent('workflow.');
  });

  it('names the state of a threat model in the row of its service', async () => {
    await serve('threat-models');
    render(ThreatModelsView, {
      route: 'threat-models.service',
      params: { service: 'notification-service' },
      query: {},
      onnavigate: vi.fn(),
    });
    const row = await screen.findByTestId('model-state-notification-flows');
    await vi.waitFor(() => expect(row).toHaveTextContent(`Draft${SERVED_MARK}`));
  });

  it('names the state of a threat model in the head of its sheet', async () => {
    await serve('threat-models');
    render(ThreatModelsView, {
      route: 'threat-models.model',
      params: { service: 'notification-service', model: 'notification-flows' },
      query: {},
      onnavigate: vi.fn(),
    });
    const head = await screen.findByTestId('document-state');
    await vi.waitFor(() => expect(head).toHaveTextContent(`Draft${SERVED_MARK}`));
  });

  it('names the state of a model that has no release in the evaluation of the threat models', async () => {
    await serve('threat-models');
    render(ThreatEvaluationView);
    const table = await screen.findByTestId('threat-evaluation');
    await vi.waitFor(() => expect(table).toHaveTextContent(`Draft${SERVED_MARK}`));
    expect(table).not.toHaveTextContent('workflow.');
  });

  it('names the state of a risk in its row of the register', async () => {
    await serve('isms');
    render(RisksView, { route: 'isms.risks', params: {}, query: {}, onnavigate: vi.fn() });
    const row = await screen.findByTestId('risk-state-r-018');
    await vi.waitFor(() =>
      expect(row).toHaveTextContent(
        `In review${SERVED_MARK}, version 2, changed Nov 25, 2026 by Jordan Weber`,
      ),
    );
  });

  it('shows a state of a risk that nobody names as its id, never as a key', async () => {
    const register = await answerOf<{ risks: { entry: string; state: string }[] }>(
      '/api/v1/isms/register',
    );
    register.risks.find((risk) => risk.entry === 'r-018')!.state = 'approved';
    await serve('isms', { 'GET /api/v1/isms/register': register });
    render(RisksView, { route: 'isms.risks', params: {}, query: {}, onnavigate: vi.fn() });
    const row = await screen.findByTestId('risk-state-r-018');
    expect(row).toHaveTextContent('approved, version 2');
    expect(row).not.toHaveTextContent('isms.risk.row');
  });
});
