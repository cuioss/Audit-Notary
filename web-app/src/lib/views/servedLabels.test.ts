import { render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({
  beforeNavigate: () => {},
  afterNavigate: () => {},
  goto: vi.fn(),
}));

import { apiClient } from '../api/client';
import type { LabelsAnswer } from '../api/types';
import { status } from '../stores/app';
import { scenarioFetch } from '../test/scenarioFetch';
import { SERVED_MARK, markedLabels } from '../test/servedLabels';
import CatalogsView from './catalogs/CatalogsView.svelte';
import { resetKit, useProfile } from './documents/testkit';
import IncidentReleaseView from './incidents/IncidentReleaseView.svelte';
import IncidentsView from './incidents/IncidentsView.svelte';
import IsmsRiskReleaseView from './isms/IsmsRiskReleaseView.svelte';
import IsmsView from './isms/IsmsView.svelte';
import RiskCompareView from './isms/RiskCompareView.svelte';
import RisksView from './isms/RisksView.svelte';
import ThreatModelReleaseView from './threats/ThreatModelReleaseView.svelte';
import ThreatModelsView from './threats/ThreatModelsView.svelte';

/**
 * The generated form of every lens shows the label the server serves for a value of a kept `enum` (AUN-WEB-4, Choices by
 * Their Source), read from `GET /api/v1/labels/{element}` under the key of the field: the document type, the part of the
 * document where the form shows one, and the path. The mock serves the words of the catalogue, so each test serves them
 * marked: a form that reads the catalogue, or looks under another key, shows no mark.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/**
 * @param element the element whose labels are served marked
 * @returns the profile with the marked labels, and the answer
 */
async function serve(element: string, profile = 'workshop'): Promise<LabelsAnswer> {
  const answer = await markedLabels(element, profile);
  await useProfile(profile, 'en', { [`GET /api/v1/labels/${element}`]: answer });
  return answer;
}

/**
 * @param answer the marked labels
 * @param field the key of a field
 * @returns the marked English names of its values
 */
function names(answer: LabelsAnswer, field: string): string[] {
  const found = answer.labels[field].map((descriptor) => descriptor.name?.en ?? '');
  expect(found.length).toBeGreaterThan(0);
  for (const name of found) expect(name.endsWith(SERVED_MARK)).toBe(true);
  return found;
}

/**
 * @param form the test id of the form
 * @param label the start of the label of a select of the form
 * @returns the texts of its options, without the empty one
 */
function optionsOf(form: string, label: RegExp): string[] {
  const holder = screen.getByTestId(form);
  const select = [...holder.querySelectorAll('select')].find((candidate) =>
    label.test(candidate.labels?.[0]?.textContent ?? ''),
  );
  expect(select, `a select labelled ${label} in ${form}`).toBeDefined();
  return [...select!.options].filter((option) => option.value !== '').map((option) => option.text);
}

describe('the served labels in the forms of the lenses', () => {
  it('names the rating and the treatment of a risk in its sheet', async () => {
    const answer = await serve('isms');
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-018' },
      query: {},
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('document-form');
    await vi.waitFor(() =>
      expect(optionsOf('document-form', /^Rating/)).toEqual(names(answer, 'risk.rating')),
    );
    expect(optionsOf('document-form', /^Treatment/)).toEqual(names(answer, 'risk.treatment'));
  });

  it('names them in the form of a new risk, before anything is stored', async () => {
    const answer = await serve('isms');
    render(RisksView, { route: 'isms.risks.new', params: {}, query: {}, onnavigate: vi.fn() });
    await screen.findByTestId('new-document-form');
    await vi.waitFor(() =>
      expect(optionsOf('new-document-form', /^Rating/)).toEqual(names(answer, 'risk.rating')),
    );
  });

  it('names the severity of a finding in the table of an audit report', async () => {
    const answer = await serve('isms');
    render(IsmsView, {
      route: 'isms.document',
      params: { type: 'audit-report', ismsdocument: '01JZB6H8K0N2Q4S6V8X0Z2C4E7' },
      query: { kind: 'audit-report' },
      onnavigate: vi.fn(),
    });
    const form = await screen.findByTestId('document-form');
    const severities = names(answer, 'audit-report.findings.severity');
    await vi.waitFor(() =>
      expect(severities.some((name) => form.textContent?.includes(name))).toBe(true),
    );
  });

  it('names the categories of an incident in its triage and the risk in its privacy assessment', async () => {
    const answer = await serve('incident-reports');
    status.set(await apiClient.getStatus());
    const props = {
      route: 'incidents.incident',
      params: { year: '2026', incident: '01JZ9T4M6Q8S0V2X4B6D8F0H2K' },
      onnavigate: vi.fn(),
    };
    const view = render(IncidentsView, { ...props, query: { stage: 'triage' } });
    const triage = await screen.findByTestId('stage-form');
    const categories = names(answer, 'incident.triage.categories');
    await vi.waitFor(() =>
      expect(categories.some((name) => triage.textContent?.includes(name))).toBe(true),
    );
    await view.rerender({ ...props, query: { stage: 'privacy-assessment' } });
    const risks = names(answer, 'incident.privacy-assessment.risk');
    await vi.waitFor(() =>
      expect(
        risks.some((name) => screen.getByTestId('stage-form').textContent?.includes(name)),
      ).toBe(true),
    );
  });

  it('names the kind of a component in the model of a threat model', async () => {
    const answer = await serve('threat-models');
    render(ThreatModelsView, {
      route: 'threat-models.model',
      params: { service: 'payment-api', model: 'checkout-flow' },
      query: {},
      onnavigate: vi.fn(),
    });
    const form = await screen.findByTestId('model-form');
    const kinds = names(answer, 'threat-model.model.components.type');
    await vi.waitFor(() =>
      expect(kinds.some((name) => form.textContent?.includes(name))).toBe(true),
    );
  });

  it('names the lifecycle of a service in the sheet of its catalog entry', async () => {
    const answer = await serve('directory', 'catalog-admin');
    render(CatalogsView, {
      route: 'catalogs.entry',
      params: { catalog: 'service', id: 'payment-api' },
      onnavigate: vi.fn(),
    });
    await screen.findByTestId('entry-form');
    await vi.waitFor(() =>
      expect(optionsOf('entry-form', /^Lifecycle/)).toEqual(names(answer, 'service.lifecycle')),
    );
  });

  /**
   * @param holder the test id of what holds the changes
   * @param marked the marked names of a field
   * @returns when a change shows one of them
   */
  async function showsOne(holder: string, marked: string[]): Promise<void> {
    await vi.waitFor(() => {
      const text = screen.getByTestId(holder).textContent ?? '';
      expect(marked.filter((name) => text.includes(name))).not.toEqual([]);
    });
  }

  it('names a changed rating in the release view of a risk, as its sheet names it', async () => {
    const answer = await serve('isms');
    status.set(await apiClient.getStatus());
    render(IsmsRiskReleaseView, { params: { entry: 'R-042' } });
    await screen.findByTestId('release-record');
    await showsOne('release-record', names(answer, 'risk.rating'));
  });

  it('names a changed rating in the comparison of two releases of a risk', async () => {
    const answer = await serve('isms');
    render(RiskCompareView, { params: { entry: 'R-004' }, query: { from: 'v1', to: 'v2' } });
    await screen.findByTestId('compare-result');
    await showsOne('compare-result', names(answer, 'risk.rating'));
  });

  it('names the changed categories in the release view of an incident', async () => {
    const answer = await serve('incident-reports');
    status.set(await apiClient.getStatus());
    render(IncidentReleaseView, {
      params: { year: '2026', incident: '01JZ9V7P9S1T3W5Y7A9C1E3G5J' },
    });
    await screen.findByTestId('release-record');
    await showsOne('release-record', names(answer, 'incident.triage.categories'));
  });

  it('names the kind of a changed component in the release view of a threat model', async () => {
    const profile = 'workshop#threat-model-in-review';
    const address = '/api/v1/documents/threat-models/payment-api-checkout-flow/diff';
    const answer = await markedLabels('threat-models');
    const [before, after] = answer.labels['threat-model.model.components.type'];
    const diff = (await (await scenarioFetch(profile).fetch(address)).json()) as {
      sections: { part: string; changes: { pointer: string; before: unknown; after: unknown }[] }[];
    };
    diff.sections
      .find((section) => section.part === 'model')!
      .changes.push({ pointer: '/components/0/type', before: before.id, after: after.id });
    await useProfile(profile, 'en', {
      'GET /api/v1/labels/threat-models': answer,
      [`GET ${address}`]: diff,
    });
    status.set(await apiClient.getStatus());
    render(ThreatModelReleaseView, { params: { service: 'payment-api', model: 'checkout-flow' } });
    const record = await screen.findByTestId('release-record');
    await vi.waitFor(() => expect(record).toHaveTextContent(after.name?.en ?? SERVED_MARK));
    expect(record).toHaveTextContent(before.name?.en ?? SERVED_MARK);
    expect(after.name?.en?.endsWith(SERVED_MARK)).toBe(true);
  });

  it('names the kind of a component in the step of a recipe that asks for the components', async () => {
    const profile = 'workshop#recipe-draft-saved';
    const address = '/api/v1/threat-models/report-scheduler/drafts/quick-start';
    const answer = await markedLabels('threat-models');
    const kind = answer.labels['threat-model.model.components.type'][0];
    const saved = (await (await scenarioFetch(profile).fetch(address)).json()) as {
      draft: { parts: { model: { fields: Record<string, unknown> } } };
    };
    saved.draft.parts.model.fields['/components'] = [
      { id: 'scheduler', name: 'Scheduler', type: kind.id },
    ];
    await useProfile(profile, 'en', {
      'GET /api/v1/labels/threat-models': answer,
      [`GET ${address}`]: saved,
    });
    render(ThreatModelsView, {
      route: 'threat-models.new',
      params: { service: 'report-scheduler' },
      query: { recipe: 'quick-start' },
      onnavigate: vi.fn(),
    });
    const step = await screen.findByTestId('recipe-step');
    await vi.waitFor(() => expect(step).toHaveTextContent(kind.name?.en ?? SERVED_MARK));
    expect(kind.name?.en?.endsWith(SERVED_MARK)).toBe(true);
  });
});
