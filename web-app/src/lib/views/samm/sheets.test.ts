import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { KEY_HINTS_KEY, keyHints, reloadKeyHints, setKeyHints } from '../../components/shortcuts';
import { ApiError } from '../../api/errors';
import type { SammAssessment, SammComparison, SammModel, SammScope, Status } from '../../api/types';
import { formatDate } from '../../format';
import { formatScore } from '../../samm/scores';
import { clearModels, loadModel } from '../../samm/store';
import { announcements, clearAnnouncements } from '../../shell/announcer.svelte';
import { session, status } from '../../stores/app';
import { getAlert } from '../../test/notices';
import { currentLocale, messagesStore } from '../../i18n';
import { mockMessages, scenarioFetch } from '../../test/scenarioFetch';
import { declarationsOf, rulesOf, styleOf } from '../../test/styles';
import AssessmentListColumn from './AssessmentListColumn.svelte';
import AssessmentSheet from './AssessmentSheet.svelte';
import EvidenceEditor from './EvidenceEditor.svelte';
import PracticeListColumn from './PracticeListColumn.svelte';
import PracticeSheet from './PracticeSheet.svelte';
import SammOverview from './SammOverview.svelte';
import ScopeListColumn from './ScopeListColumn.svelte';
import ScopeSheet from './ScopeSheet.svelte';
import SinceList from './SinceList.svelte';
import TargetsEditor from './TargetsEditor.svelte';
import {
  PAYMENTS,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q2_DOCUMENT,
  PAYMENTS_2026_Q4,
  PAYMENTS_2026_Q4_DOCUMENT,
  IDENTITY,
  IDENTITY_2026_Q4,
} from '../../test/sammIds';
import { JORDAN_WEBER } from '../../test/personIds';

/**
 * The SAMM sheets and columns against the data of the `web-mock` profiles (AUN-TEST-1).
 */
interface Fixture {
  scope: SammScope;
  assessment: SammAssessment;
  model: SammModel;
  state: () => string;
}

/**
 * Stubs fetch with a profile, signs its user in and reads one assessment with its scope and model.
 *
 * @param profile `name` or `name#state`
 * @param scopeId the scope
 * @param slug the assessment's address segment
 * @returns the data the sheets take
 */
async function fixture(
  profile: string,
  scopeId = PAYMENTS,
  slug = PAYMENTS_2026_Q4,
): Promise<Fixture> {
  const scenario = scenarioFetch(profile);
  vi.stubGlobal('fetch', scenario.fetch);
  session.set(await apiClient.getSession());
  const scope = await apiClient.getSammScope(scopeId);
  const listed = scope.assessments.find((entry) => entry.id === slug);
  if (!listed) throw new Error(`the scope ${scopeId} lists no assessment ${slug}`);
  const assessment = await apiClient.getSammAssessment(listed.document);
  const model = await loadModel(scope.modelVersion);
  return { scope, assessment, model, state: scenario.state };
}

/**
 * @param model the model
 * @param assessment the assessment
 * @returns the assessment with every question answered
 */
function answeredFully(model: SammModel, assessment: SammAssessment): SammAssessment {
  const answers: SammAssessment['answers'] = {};
  for (const practice of model.functions.flatMap((fn) => fn.practices)) {
    answers[practice.id] = {};
    for (const question of practice.streams.flatMap((stream) => stream.questions)) {
      answers[practice.id][question.id] = { answer: 1 };
    }
  }
  return { ...assessment, answers };
}

beforeEach(() => clearModels());

afterEach(() => {
  session.set(null);
  status.set(null);
  clearAnnouncements();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ScopeListColumn', () => {
  it('waits for the scopes', () => {
    render(ScopeListColumn, { scopes: null, selected: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('lists every scope and marks the selected one', async () => {
    vi.stubGlobal('fetch', scenarioFetch('workshop').fetch);
    const scopes = await apiClient.getSammScopes();
    render(ScopeListColumn, { scopes, selected: PAYMENTS });
    const list = screen.getByTestId('scope-list');
    expect(list.querySelectorAll('li')).toHaveLength(scopes.scopes.length);
    expect(screen.getByTestId(`scope-${PAYMENTS}`)).toHaveAttribute('aria-current', 'page');
  });
});

describe('SammOverview', () => {
  it('waits for the scopes', () => {
    render(SammOverview, { scopes: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('lists the scopes as a register with their latest release and open assessment', async () => {
    vi.stubGlobal('fetch', scenarioFetch('workshop').fetch);
    const scopes = await apiClient.getSammScopes();
    render(SammOverview, { scopes });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('SAMM overview');
    expect(screen.getByRole('table').querySelectorAll('tbody tr')).toHaveLength(
      scopes.scopes.length,
    );
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}`,
    );
  });

  it('names a scope without a release and without an open assessment', () => {
    render(SammOverview, {
      scopes: {
        scopes: [
          {
            id: 'new',
            title: 'New team',
            subject: { kind: 'team', name: 'New team' },
            latest: null,
            open: null,
            assessments: 0,
          },
        ],
      },
    });
    expect(screen.getByText('No released assessment yet')).toBeInTheDocument();
    expect(screen.getByText('None open')).toBeInTheDocument();
  });
});

describe('AssessmentListColumn', () => {
  it('waits for the scope', () => {
    render(AssessmentListColumn, { scope: null, selected: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('lists the assessments, the draft with its answered count', async () => {
    const { scope } = await fixture('workshop');
    render(AssessmentListColumn, { scope, selected: PAYMENTS_2026_Q4 });
    expect(screen.getByTestId('assessment-list').querySelectorAll('li')).toHaveLength(
      scope.assessments.length,
    );
    expect(screen.getByTestId(`assessment-${PAYMENTS_2026_Q4}`)).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await screen.findByTestId(`assessment-answered-${PAYMENTS_2026_Q4}`)).toHaveTextContent(
      '63',
    );
  });

  it('counts the questions of the model the draft names, not a number of its own (UA-090)', async () => {
    const { scope, model } = await fixture('workshop');
    // A model of another size: only its first business function.
    const smaller: SammModel = { ...model, functions: model.functions.slice(0, 1) };
    const total = smaller.functions
      .flatMap((fn) => fn.practices)
      .flatMap((practice) => practice.streams)
      .reduce((sum, stream) => sum + stream.questions.length, 0);
    clearModels();
    const read = vi.spyOn(apiClient, 'getSammModel').mockResolvedValue(smaller);
    try {
      render(AssessmentListColumn, { scope, selected: null });
      const answered = await screen.findByTestId(`assessment-answered-${PAYMENTS_2026_Q4}`);
      expect(answered).toHaveTextContent(new RegExp(`63\\D+${total}\\b`));
      expect(answered).not.toHaveTextContent('90');
      expect(read).toHaveBeenCalledTimes(1);
    } finally {
      read.mockRestore();
    }
  });

  it('keeps the list semantics of its styled list (UA-105)', async () => {
    const { scope } = await fixture('workshop');
    render(AssessmentListColumn, { scope, selected: null });
    expect(screen.getByTestId('assessment-list')).toHaveAttribute('role', 'list');
  });
});

describe('PracticeListColumn', () => {
  it('waits for its data', () => {
    render(PracticeListColumn, { scope: null, assessment: null, model: null, selected: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('lists the practices by business function with their progress', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeListColumn, { scope, assessment, model, selected: 'sm' });
    const list = screen.getByTestId('practice-list');
    expect(list.querySelectorAll('section')).toHaveLength(model.functions.length);
    expect(screen.getByTestId('practice-sm')).toHaveAttribute('aria-current', 'page');
    expect(list).toHaveTextContent('All answered');
  });

  it('shows practices without a target', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeListColumn, {
      scope: { ...scope, targets: {} },
      assessment: answeredFully(model, assessment),
      model,
      selected: null,
    });
    expect(screen.getByTestId('practice-sm')).not.toHaveTextContent('target');
  });
});

describe('ScopeSheet', () => {
  it('waits for the scope', () => {
    render(ScopeSheet, { scope: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('shows the trend of the releases, the assessments and the targets', async () => {
    const { scope } = await fixture('workshop');
    render(ScopeSheet, { scope });
    expect(screen.getByTestId('scope-sheet')).toBeInTheDocument();
    expect(await screen.findByText('Overall score over time')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Targets' })).toBeInTheDocument();
    expect(screen.getByTestId('targets').querySelectorAll('tbody tr')).toHaveLength(15);
  });

  it('draws the targets of each business function as a table of the kit, every cell named for the narrow stack (UA-048)', async () => {
    const { scope, model } = await fixture('workshop');
    render(ScopeSheet, { scope });
    await screen.findByRole('heading', { name: 'Targets' });
    const tables = screen.getByTestId('targets').querySelectorAll('table');
    expect(tables).toHaveLength(model.functions.length);
    const rows = screen.getByTestId('targets').querySelectorAll('tbody tr');
    expect(rows).toHaveLength(15);
    for (const row of rows) {
      expect(row.querySelectorAll('th[scope="row"]')).toHaveLength(1);
      const cells = [...row.querySelectorAll('td')];
      expect(cells).toHaveLength(2);
      expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual(['Target', 'Due by']);
    }
    // Each table has its own column heads in the accessibility tree, and each cell's label is the head of its column: a
    // screen reader names the cells by the heads, the eye by the labels of the stacked row.
    for (const table of tables) {
      const heads = [...table.querySelectorAll('thead th[scope="col"]')];
      expect(heads.map((head) => head.textContent?.trim()).slice(1)).toEqual(['Target', 'Due by']);
      for (const head of heads) expect(head.closest('[aria-hidden="true"], [hidden]')).toBeNull();
      expect(table.querySelector('caption')).toHaveTextContent(/\S/);
    }
  });

  it('reads a practice without a target or without a day in words, never as a bare dash (UA-068)', async () => {
    const { scope, model } = await fixture('workshop');
    const [first, second] = model.functions[0].practices;
    const targets = { ...scope.targets, [second.id]: { target: 2 } };
    delete targets[first.id];
    render(TargetsEditor, { model, targets, readonly: true });
    const rowOf = (id: string) =>
      screen.getByTestId('targets').querySelector<HTMLElement>(`tr[data-practice="${id}"]`)!;
    const cellsOf = (id: string) => [...rowOf(id).querySelectorAll('td')];
    expect(cellsOf(first.id)[0]).toHaveTextContent('No target');
    expect(cellsOf(first.id)[1]).toHaveTextContent('No due date');
    expect(cellsOf(second.id)[1]).toHaveTextContent('No due date');
    const dashes = [...screen.getByTestId('targets').querySelectorAll('td')].filter((cell) =>
      /^[–—-]$/.test(cell.textContent!.trim()),
    );
    expect(dashes).toHaveLength(0);
  });

  it('tells the owner again whether a due day is half typed when the roadmap is replaced, and nothing once gone', async () => {
    const { scope, model } = await fixture('workshop');
    const onincomplete = vi.fn();
    const due = scope.targets.ta.due as string;
    const view = render(TargetsEditor, { model, targets: scope.targets, onincomplete });
    // A new editor starts with nothing half typed, and says so.
    expect(onincomplete).toHaveBeenLastCalledWith(false);
    const field = screen.getByTestId('targets-ta-due') as HTMLInputElement;
    Object.defineProperty(field, 'validity', { value: { badInput: true }, configurable: true });
    await fireEvent.input(field, { target: { value: '' } });
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    // Another practice changes: the typing in this field stands, and so does the flag.
    await view.rerender({
      model,
      targets: { ...scope.targets, sm: { target: 3 } },
      onincomplete,
    });
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    // The roadmap brings another day for the practice: what was typed is gone, and so is the flag.
    await view.rerender({
      model,
      targets: { ...scope.targets, ta: { ...scope.targets.ta, due: `${due.slice(0, 4)}-12-31` } },
      onincomplete,
    });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
    // The field was drawn again with that day: half a day typed into the new one is flagged again.
    await typeHalf('ta');
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    // Read only, nothing is waited for.
    await view.rerender({ model, targets: scope.targets, readonly: true, onincomplete });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
    await view.rerender({ model, targets: scope.targets, readonly: false, onincomplete });
    view.unmount();
    expect(onincomplete).toHaveBeenLastCalledWith(false);
  });

  /** Types half a day into the due field of a practice: the browser reads it as empty and flags the input as bad. */
  async function typeHalf(practice: string): Promise<HTMLInputElement> {
    const field = screen.getByTestId(`targets-${practice}-due`) as HTMLInputElement;
    Object.defineProperty(field, 'validity', { value: { badInput: true }, configurable: true });
    await fireEvent.input(field, { target: { value: '' } });
    return field;
  }

  it('forgets a half-typed due day once the roadmap is read only, so editable again nothing is waited for', async () => {
    const { scope, model } = await fixture('workshop');
    const onincomplete = vi.fn();
    const view = render(TargetsEditor, { model, targets: scope.targets, onincomplete });
    await typeHalf('ta');
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    await view.rerender({ model, targets: scope.targets, readonly: true, onincomplete });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
    // The date fields were gone meanwhile: nothing typed is left in the new ones.
    await view.rerender({ model, targets: scope.targets, readonly: false, onincomplete });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
  });

  it('forgets a half-typed due day of a target the roadmap removed, also when the target had no day', async () => {
    const { scope, model } = await fixture('workshop');
    const onincomplete = vi.fn();
    const targets = { ...scope.targets, sm: { target: 2 } };
    const view = render(TargetsEditor, { model, targets, onincomplete });
    await typeHalf('sm');
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    const without: SammScope['targets'] = { ...targets };
    delete without.sm;
    await view.rerender({ model, targets: without, onincomplete });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
    // The target chosen again has a new, empty field: nothing is half typed in it.
    await view.rerender({ model, targets, onincomplete });
    expect(onincomplete).toHaveBeenLastCalledWith(false);
  });

  it('draws the due field afresh when the roadmap removes the day typed over, and keeps it for another change', async () => {
    const { scope, model } = await fixture('workshop');
    const onincomplete = vi.fn();
    const view = render(TargetsEditor, { model, targets: scope.targets, onincomplete });
    const field = await typeHalf('ta');
    // Another practice changes: the field, and what was typed in it, stand.
    const other = { ...scope.targets, sm: { target: 3 } };
    await view.rerender({ model, targets: other, onincomplete });
    expect(screen.getByTestId('targets-ta-due')).toBe(field);
    expect(onincomplete).toHaveBeenLastCalledWith(true);
    // The roadmap removes the day: the field is drawn again without what was typed, as the guards are released.
    await view.rerender({
      model,
      targets: { ...other, ta: { target: scope.targets.ta.target } },
      onincomplete,
    });
    expect(screen.getByTestId('targets-ta-due')).not.toBe(field);
    expect(field.isConnected).toBe(false);
    expect(onincomplete).toHaveBeenLastCalledWith(false);
  });

  it('keeps the focus in the due field the person is in when the roadmap draws it again, so it does not fall to the page', async () => {
    const { scope, model } = await fixture('workshop');
    const due = scope.targets.ta.due as string;
    const view = render(TargetsEditor, { model, targets: scope.targets, onincomplete: vi.fn() });
    const field = await typeHalf('ta');
    field.focus();
    expect(document.activeElement).toBe(field);
    // A newer roadmap brings another day for the practice: the field is drawn again, and the focus goes on to it.
    await view.rerender({
      model,
      targets: { ...scope.targets, ta: { ...scope.targets.ta, due: `${due.slice(0, 4)}-12-31` } },
    });
    const redrawn = screen.getByTestId('targets-ta-due');
    expect(redrawn).not.toBe(field);
    await vi.waitFor(() => expect(document.activeElement).toBe(redrawn));
  });

  it('moves no focus when the roadmap draws again a due field the person is not in', async () => {
    const { scope, model } = await fixture('workshop');
    const due = scope.targets.ta.due as string;
    const view = render(TargetsEditor, { model, targets: scope.targets, onincomplete: vi.fn() });
    await typeHalf('ta');
    const elsewhere = screen.getByTestId('targets-sm-target');
    elsewhere.focus();
    await view.rerender({
      model,
      targets: { ...scope.targets, ta: { ...scope.targets.ta, due: `${due.slice(0, 4)}-12-31` } },
    });
    await tick();
    expect(document.activeElement).toBe(elsewhere);
  });

  it('keeps the list semantics of the styled list of assessments (UA-105)', async () => {
    const { scope } = await fixture('workshop');
    render(ScopeSheet, { scope });
    expect(await screen.findByTestId('scope-sheet')).toBeInTheDocument();
    const list = screen.getByTestId('scope-sheet').querySelector('ol.entries');
    expect(list).not.toBeNull();
    expect(list).toHaveAttribute('role', 'list');
  });

  it('has no trend with a single release', async () => {
    const { scope } = await fixture('workshop', IDENTITY, IDENTITY_2026_Q4);
    render(ScopeSheet, { scope });
    expect(await screen.findByRole('heading', { name: 'Targets' })).toBeInTheDocument();
    expect(screen.queryByText('Overall score over time')).not.toBeInTheDocument();
    expect(screen.queryByTestId('assessments-none')).not.toBeInTheDocument();
  });

  it('says that the trend cannot be read where the trend stands, and reads it again on retry (UA-084)', async () => {
    const { scope } = await fixture('workshop');
    const trend = vi
      .spyOn(apiClient, 'getSammTrend')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503));
    render(ScopeSheet, { scope });
    const failure = await screen.findByTestId('trend-failure');
    expect(failure).toHaveTextContent('The overall score over time could not be read.');
    await fireEvent.click(within(failure).getByTestId('trend-retry'));
    await vi.waitFor(() => expect(screen.queryByTestId('trend-failure')).toBeNull());
    expect(await screen.findByText('Overall score over time')).toBeInTheDocument();
    expect(trend).toHaveBeenCalledTimes(2);
  });

  it('keeps the failure notice and its busy retry when the scope is read again after a release meanwhile', async () => {
    const { scope } = await fixture('workshop');
    vi.spyOn(apiClient, 'getSammTrend')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockImplementationOnce(() => new Promise(() => {}));
    const view = render(ScopeSheet, { scope });
    const retry = within(await screen.findByTestId('trend-failure')).getByTestId('trend-retry');
    retry.focus();
    await fireEvent.click(retry);
    expect(retry).toHaveAttribute('data-busy', 'true');
    // The open assessment is released meanwhile: the trend is read again, and the notice with the pressed act stands.
    await view.rerender({
      scope: {
        ...scope,
        assessments: scope.assessments.map((entry) => ({ ...entry, state: 'released' as const })),
      },
    });
    await tick();
    expect(retry.isConnected).toBe(true);
    expect(screen.getByTestId('trend-failure')).toContainElement(retry);
    expect(document.activeElement).toBe(retry);
  });

  it('keeps the failure notice standing while the trend of the same scope is read again for a release', async () => {
    const { scope } = await fixture('workshop');
    vi.spyOn(apiClient, 'getSammTrend')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}));
    const view = render(ScopeSheet, { scope });
    const notice = await screen.findByTestId('trend-failure');
    await view.rerender({
      scope: {
        ...scope,
        assessments: scope.assessments.map((entry) => ({ ...entry, state: 'released' as const })),
      },
    });
    await tick();
    expect(notice.isConnected).toBe(true);
    expect(within(notice).getByTestId('trend-retry')).toBeInTheDocument();
  });

  it('moves no focus for a retry of the trend when the trend of another scope arrives', async () => {
    const { scope } = await fixture('workshop');
    const other = await apiClient.getSammScope(IDENTITY);
    const trend = vi
      .spyOn(apiClient, 'getSammTrend')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}));
    const view = render(ScopeSheet, { scope });
    const retry = within(await screen.findByTestId('trend-failure')).getByTestId('trend-retry');
    retry.focus();
    await fireEvent.click(retry);
    // Another scope opens while the retry is under way: its notice is gone, and its read is no retry of the person.
    await view.rerender({ scope: other });
    await vi.waitFor(() => expect(trend).toHaveBeenCalledTimes(3));
    expect(screen.queryByTestId('trend-failure')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Targets' })).toBeInTheDocument();
    await tick();
    await tick();
    expect(document.activeElement?.tagName).not.toBe('H2');
  });

  it('moves no focus for a retry of the model when the model of another version arrives', async () => {
    const { scope, model } = await fixture('workshop');
    clearModels();
    const read = vi
      .spyOn(apiClient, 'getSammModel')
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503))
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockResolvedValueOnce({ ...model, version: 'v2.1.0' });
    const view = render(ScopeSheet, { scope });
    const retry = await screen.findByTestId('model-retry');
    retry.focus();
    await fireEvent.click(retry);
    await view.rerender({ scope: { ...scope, modelVersion: 'v2.1.0' } });
    expect(await screen.findByRole('heading', { name: 'Targets' })).toBeInTheDocument();
    expect(read).toHaveBeenCalledTimes(3);
    await tick();
    await tick();
    expect(document.activeElement).not.toBe(screen.getByRole('heading', { name: 'Targets' }));
  });

  it('moves the focus to the targets once a retried read of the model succeeds', async () => {
    const { scope } = await fixture('workshop');
    clearModels();
    vi.spyOn(apiClient, 'getSammModel').mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503));
    render(ScopeSheet, { scope });
    const retry = await screen.findByTestId('model-retry');
    retry.focus();
    await fireEvent.click(retry);
    const heading = await screen.findByRole('heading', { name: 'Targets' });
    await vi.waitFor(() => expect(document.activeElement).toBe(heading));
  });

  it('reads the model again when every model was forgotten, and keeps the target typed meanwhile', async () => {
    const { scope } = await fixture('workshop');
    const read = vi.spyOn(apiClient, 'getSammModel');
    render(ScopeSheet, { scope });
    const target = (await screen.findByTestId('targets-sm-target')) as HTMLSelectElement;
    const other = [...target.options].find((option) => option.value !== target.value)!.value;
    await fireEvent.change(target, { target: { value: other } });
    expect(read).not.toHaveBeenCalled();

    clearModels();
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    await tick();
    await tick();

    // The sheet was never left out: the same field stands there with the edit in it.
    expect(screen.getByTestId('targets-sm-target')).toBe(target);
    expect((screen.getByTestId('targets-sm-target') as HTMLSelectElement).value).toBe(other);
    expect(screen.queryByTestId('model-retry')).not.toBeInTheDocument();
  });

  it('keeps the model shown when its read again fails, with no notice', async () => {
    const { scope } = await fixture('workshop');
    render(ScopeSheet, { scope });
    const target = await screen.findByTestId('targets-sm-target');
    vi.spyOn(apiClient, 'getSammModel').mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503));
    clearModels();
    await vi.waitFor(() => expect(apiClient.getSammModel).toHaveBeenCalledTimes(1));
    await tick();
    await tick();
    expect(screen.getByTestId('targets-sm-target')).toBe(target);
    expect(screen.queryByTestId('model-retry')).not.toBeInTheDocument();
  });

  it('saves the changed roadmap for everyone on the save key, and only moves the focus to its act without a change', async () => {
    const { scope } = await fixture('workshop');
    const save = vi.spyOn(apiClient, 'saveDocument');
    render(ScopeSheet, { scope });
    const act = await screen.findByTestId('save-targets');
    expect(act).toHaveAttribute('aria-keyshortcuts', 'Meta+S Control+S');
    await fireEvent.keyDown(document.body, { key: 's', ctrlKey: true });
    await vi.waitFor(() => expect(act).toHaveFocus());
    expect(save).not.toHaveBeenCalled();
    const target = (await screen.findByTestId('targets-sm-target')) as HTMLSelectElement;
    const other = [...target.options].find((option) => option.value !== target.value)!.value;
    await fireEvent.change(target, { target: { value: other } });
    await fireEvent.keyDown(target, { key: 's', ctrlKey: true });
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  });

  it('says so under its heading when no assessment was started yet', async () => {
    const { scope } = await fixture('workshop');
    render(ScopeSheet, { scope: { ...scope, assessments: [] } });
    expect(await screen.findByTestId('assessments-none')).toHaveTextContent(
      'No assessment has been started for this scope yet.',
    );
  });
});

describe('AssessmentSheet', () => {
  it('waits for its data', () => {
    render(AssessmentSheet, { scope: null, assessment: null, model: null });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('refuses to submit a draft with open questions and says why', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(AssessmentSheet, { scope, assessment, model });
    const submit = screen.getByTestId('assessment-submit');
    expect(submit).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(/questions are still open/)).toBeInTheDocument();
    expect(screen.queryByTestId('since-list')).not.toBeInTheDocument();
    expect(screen.queryByTestId('gap-list')).not.toBeInTheDocument();
  });

  it('names the missing right to a reader', async () => {
    const { scope, assessment, model } = await fixture('read-only');
    render(AssessmentSheet, { scope, assessment, model });
    expect(screen.getByText('Submitting needs the edit right.')).toBeInTheDocument();
  });

  it('submits a complete draft and names the practices the server misses', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const onchanged = vi.fn();
    render(AssessmentSheet, {
      scope,
      assessment: answeredFully(model, assessment),
      model,
      onchanged,
    });
    await fireEvent.click(screen.getByTestId('assessment-submit'));
    expect(await screen.findByText('Some mandatory fields are empty.')).toBeInTheDocument();
    expect(getAlert()).toHaveTextContent('Architecture Assessment, Requirements-driven Testing');
    expect(onchanged).not.toHaveBeenCalled();
  });

  it('reports a successful submit', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'transition').mockResolvedValue({
      outcome: 'TRANSITIONED',
      state: 'in-review',
    });
    const onchanged = vi.fn();
    render(AssessmentSheet, {
      scope,
      assessment: answeredFully(model, assessment),
      model,
      onchanged,
    });
    await fireEvent.click(screen.getByTestId('assessment-submit'));
    await vi.waitFor(() => expect(onchanged).toHaveBeenCalled());
  });

  it.each([
    [
      'en',
      'Some mandatory fields are empty. Architecture Assessment, Requirements-driven Testing, Security Testing, Incident Management, Environment Management, and Operational Management',
    ],
    [
      'de',
      'Einige Pflichtfelder sind leer. Architecture Assessment, Requirements-driven Testing, Security Testing, Incident Management, Environment Management und Operational Management',
    ],
  ] as const)(
    'names the practices a refused submit misses as a list of the language, in %s',
    async (lang, text) => {
      const { scope, assessment, model } = await fixture('workshop');
      currentLocale.set(lang);
      messagesStore.set(mockMessages(lang));
      try {
        render(AssessmentSheet, { scope, assessment: answeredFully(model, assessment), model });
        await fireEvent.click(screen.getByTestId('assessment-submit'));
        const notice = await vi.waitFor(() => getAlert());
        expect(notice).toHaveTextContent(text);
      } finally {
        currentLocale.set('en');
        messagesStore.set(mockMessages('en'));
      }
    },
  );

  it('switches between the seal and the table', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(AssessmentSheet, { scope, assessment, model });
    expect(screen.getByTestId('maturity-seal')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('maturity-view-table'));
    expect(screen.getByTestId('maturity-table')).toBeInTheDocument();
    expect(screen.queryByTestId('maturity-seal')).not.toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('maturity-view-seal'));
    expect(screen.getByTestId('maturity-seal')).toBeInTheDocument();
  });

  it('states in the tooltip of every lobe of the seal the figures of its row in the table', async () => {
    const { scope, assessment, model } = await fixture('release');
    const { container } = render(AssessmentSheet, { scope, assessment, model });
    await screen.findByTestId('since-list');
    const practices = model.functions.flatMap((fn) => fn.practices);
    const tips = new Map<string, string>();
    for (const practice of practices) {
      const lobe = container.querySelector(`.seal__practice[data-practice="${practice.id}"]`)!;
      const tip = document.getElementById(lobe.getAttribute('aria-describedby')!)!;
      expect(lobe).toHaveAccessibleDescription(tip.textContent!);
      tips.set(practice.id, tip.textContent!);
    }

    await fireEvent.click(screen.getByTestId('maturity-view-table'));
    const table = screen.getByTestId('maturity-table');
    for (const practice of practices) {
      const row = table.querySelector(`tr[data-practice="${practice.id}"]`)!;
      const [a, b, score, target, change] = [...row.querySelectorAll('td')].map((cell) =>
        cell.textContent!.trim(),
      );
      const tip = tips.get(practice.id)!;
      expect(tip).toContain(`Stream A ${a} of 3, stream B ${b} of 3.`);
      expect(tip).toContain(`Practice score ${score} of 3`);
      expect(tip).toContain(target === 'No target' ? 'No target set.' : `Target ${target}`);
      expect(tip).toContain(`Change since the earlier assessment: ${change}.`);
    }
  });

  it('says in words that a practice has no target, never with a bare dash (UA-068)', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const practice = model.functions[0].practices[0];
    const targets = { ...scope.targets };
    delete targets[practice.id];
    render(AssessmentSheet, { scope: { ...scope, targets }, assessment, model });
    await fireEvent.click(screen.getByTestId('maturity-view-table'));
    const table = screen.getByTestId('maturity-table');
    const row = within(table).getByRole('link', { name: practice.name }).closest('tr')!;
    const cells = [...row.querySelectorAll('td')];
    expect(cells[3]).toHaveTextContent('No target');
    const dashes = [...table.querySelectorAll('td')].filter((cell) =>
      /^[–—-]$/.test(cell.textContent!.trim()),
    );
    expect(dashes).toHaveLength(0);
  });

  it.each([
    ['en', 'No target', 'due by'],
    ['de', 'Kein Ziel', 'fällig bis'],
  ] as const)(
    'shows the due date beside a dated target in the table and the target alone for an undated one, in %s',
    async (lang, none, byWord) => {
      const { scope, assessment, model } = await fixture('workshop');
      const [dated, undated, missing] = model.functions[0].practices;
      const targets = {
        ...scope.targets,
        [dated.id]: { target: 2, due: '2026-12-31' },
        [undated.id]: { target: 1 },
      };
      delete targets[missing.id];
      currentLocale.set(lang);
      messagesStore.set(mockMessages(lang));
      try {
        render(AssessmentSheet, { scope: { ...scope, targets }, assessment, model });
        await fireEvent.click(screen.getByTestId('maturity-view-table'));
        const table = screen.getByTestId('maturity-table');
        const targetOf = (name: string) =>
          [...within(table).getByRole('link', { name }).closest('tr')!.querySelectorAll('td')][3];
        const date = formatDate('2026-12-31', lang);
        expect(targetOf(dated.name).textContent!.trim()).toBe(
          `${formatScore(2, lang)}, ${byWord} ${date}`,
        );
        // An undated target stays as it was: the figure alone, with no date word.
        expect(targetOf(undated.name).textContent!.trim()).toBe(formatScore(1, lang));
        expect(targetOf(missing.name).textContent!.trim()).toBe(none);
      } finally {
        currentLocale.set('en');
        messagesStore.set(mockMessages('en'));
      }
    },
  );

  it('offers the review of an assessment in review and compares it with the last release', async () => {
    const { scope, assessment, model } = await fixture('release');
    render(AssessmentSheet, { scope, assessment, model });
    expect(screen.getByTestId('assessment-review')).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`,
    );
    expect(await screen.findByTestId('since-list')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('maturity-view-table'));
    expect(screen.getByRole('columnheader', { name: 'Change' })).toBeInTheDocument();
  });

  it('shows the release, its tag and the gaps of a released assessment', async () => {
    const { scope, assessment, model } = await fixture('workshop', PAYMENTS, PAYMENTS_2026_Q2);
    render(AssessmentSheet, { scope, assessment, model });
    expect(screen.getByTestId('assessment-state')).toHaveTextContent('v1');
    expect(screen.getByTestId('release-tag')).toHaveTextContent(
      `assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1`,
    );
    expect(screen.getByTestId('gap-list').querySelectorAll('li').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('assessment-submit')).not.toBeInTheDocument();
  });

  it('lays out its record by the width of the sheet it stands in, not of the window (UA-037)', () => {
    // jsdom applies no container query: the rule is read as written, against the container the record of a sheet is.
    expect(declarationsOf('components/Sheet.svelte', '.sheet__record')?.container).toBe(
      'sheet / inline-size',
    );
    const record = rulesOf(styleOf('views/samm/AssessmentSheet.svelte'));
    expect(record.some((rule) => rule.within?.startsWith('@container sheet'))).toBe(true);
    expect(record.filter((rule) => rule.within?.startsWith('@media'))).toEqual([]);
  });

  it('keeps the list semantics of its styled lists of gaps and of people (UA-105)', async () => {
    const { scope, assessment, model } = await fixture('workshop', PAYMENTS, PAYMENTS_2026_Q2);
    const { container } = render(AssessmentSheet, { scope, assessment, model });
    expect(screen.getByTestId('gap-list')).toHaveAttribute('role', 'list');
    const people = container.querySelectorAll('ul.people');
    expect(people.length).toBeGreaterThan(0);
    for (const list of people) expect(list).toHaveAttribute('role', 'list');
  });

  it('names the two assessments of the comparison in the legend of its dumbbell (UA-046)', async () => {
    const { scope, assessment, model } = await fixture('release');
    render(AssessmentSheet, { scope, assessment, model });
    const since = await screen.findByTestId('since-list');
    expect(since).toHaveTextContent(assessment.title);
    expect(since.querySelectorAll('[data-testid^="dumbbell-"]').length).toBeGreaterThan(0);
  });

  it('leaves out the comparison the server cannot give', async () => {
    const { scope, assessment, model } = await fixture('workshop', PAYMENTS, PAYMENTS_2026_Q2);
    vi.spyOn(apiClient, 'compareSamm').mockRejectedValue(new Error('gone'));
    render(AssessmentSheet, { scope, assessment, model });
    await vi.waitFor(() => expect(apiClient.compareSamm).toHaveBeenCalled());
    expect(screen.queryByTestId('since-list')).not.toBeInTheDocument();
  });
});

describe('PracticeSheet', () => {
  it('waits for its data', () => {
    render(PracticeSheet, { scope: null, assessment: null, model: null, practiceId: 'sm' });
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('shows the practice with its answers, a clean save state and the pager', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(screen.getByTestId('practice-sheet')).toBeInTheDocument();
    expect(screen.getByTestId('save-state')).toHaveTextContent('Everything is saved for everyone.');
    expect(screen.getByTestId('save-everyone')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Nothing changed since the last save.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Next:/ })).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/pc`,
    );
    expect(screen.queryByRole('link', { name: /^Previous:/ })).not.toBeInTheDocument();
  });

  it('links to the previous practice from the middle of the model', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'pc' });
    expect(screen.getByRole('link', { name: /^Previous:/ })).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    );
  });

  it('keeps a change as a draft within seconds', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const draft = vi.spyOn(apiClient, 'saveDraft');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    expect(screen.getByTestId('save-state')).toHaveTextContent('Changed. Keeping it for you…');
    await vi.waitFor(
      () => expect(screen.getByTestId('save-state')).toHaveTextContent(/Saved for you at/),
      { timeout: 4000 },
    );
    expect(draft).toHaveBeenCalledWith('samm-assessments', PAYMENTS_2026_Q4_DOCUMENT, {
      parts: { sm: { blob: '003db47', fields: { 'sm-a-1/answer': 1 } } },
    });
  });

  it('saves for everyone', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const onsaved = vi.fn();
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm', onsaved });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(/Saved for everyone at/),
    );
    expect(onsaved).toHaveBeenCalled();
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();
  });

  it('keeps a comment', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.input(screen.getByTestId('comment-sm-a-1'), { target: { value: 'Agreed.' } });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Changed. Keeping it for you…');
    expect(screen.getByTestId('save-everyone')).not.toHaveAttribute('aria-disabled');
  });

  it('shows a conflict per question and lets the person decide', async () => {
    const { scope, assessment, model } = await fixture('workshop#conflict');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-2-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const first = await screen.findByTestId('conflict-sm-a-2');
    expect(screen.getByTestId('conflict-sm-b-1')).toBeInTheDocument();
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      '2 answers were changed by someone else.',
    );
    expect(screen.getByText('Decide the 2 open answers first.')).toBeInTheDocument();

    await fireEvent.click(within(first).getByRole('button', { name: 'Keep mine' }));
    expect(screen.queryByTestId('conflict-sm-a-2')).not.toBeInTheDocument();
    await fireEvent.click(
      within(screen.getByTestId('conflict-sm-b-1')).getByRole('button', {
        name: 'Take the answer of Jordan Weber',
      }),
    );
    expect(screen.queryByTestId('conflict-sm-b-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('answer-sm-b-1-2')).toBeChecked();
  });

  it('takes the other comment into the comment, not into the answer', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValueOnce(
      new ApiError('CONFLICT', 409, [], {
        outcome: 'CONFLICT',
        conflicts: [
          {
            part: 'sm',
            blob: 'b2',
            fields: [
              {
                pointer: '/answers/sm/sm-a-1/comment',
                own: 'Mine.',
                other: 'Theirs.',
                by: { pseudonym: JORDAN_WEBER, name: 'Jordan Weber' },
              },
            ],
          },
        ],
      }),
    );
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.input(screen.getByTestId('comment-sm-a-1'), { target: { value: 'Mine.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const conflict = await screen.findByTestId('conflict-sm-a-1-comment');
    expect(conflict).toHaveTextContent(
      'Jordan Weber saved the comment "Theirs.". Yours is "Mine.".',
    );
    await fireEvent.click(
      within(conflict).getByRole('button', { name: 'Take the comment of Jordan Weber' }),
    );
    expect(screen.getByTestId('comment-sm-a-1')).toHaveValue('Theirs.');
    // The answer is untouched: the loaded 0.5, the third answer.
    expect(screen.getByTestId('answer-sm-a-1-2')).toBeChecked();
  });

  it('marks the texts of a German model with lang="de" in an English interface, and no text of the interface', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    currentLocale.set('en');
    const german: SammModel = { ...model, language: 'de' };
    const { container } = render(PracticeSheet, {
      scope,
      assessment,
      model: german,
      practiceId: 'sm',
    });
    const head = container.querySelector('.sheet-head__title')!;
    expect(head).toHaveAttribute('lang', 'de');
    const modelTexts = [
      ...container.querySelectorAll('.question__text, .question__activity-name, .scale__text'),
    ];
    expect(modelTexts.length).toBeGreaterThan(0);
    for (const text of modelTexts) expect(text).toHaveAttribute('lang', 'de');
    // The texts of the interface keep the language of the page: no element around them carries another one.
    const marked = '[lang]:not(html)';
    expect(screen.getByTestId('save-everyone').closest(marked)).toBeNull();
    expect(screen.getByTestId('comment-sm-a-1').closest(marked)).toBeNull();
    expect(container.querySelector('.sheet-head__kind')?.closest(marked) ?? null).toBeNull();
    for (const activity of container.querySelectorAll('.question__activity')) {
      expect(activity).not.toHaveAttribute('lang');
    }
    for (const group of screen.getAllByRole('radiogroup'))
      expect(group).not.toHaveAttribute('lang');
  });

  it('marks no text when the model is in the language of the interface', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    currentLocale.set('en');
    const { container } = render(PracticeSheet, {
      scope,
      assessment,
      model: { ...model, language: 'en' },
      practiceId: 'sm',
    });
    expect(container.querySelector('.question__text')).not.toBeNull();
    expect(container.querySelector('[lang]')).toBeNull();
  });

  it('keeps a change made while a save for everyone runs', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    let finish: (value: {
      outcome: 'SAVED';
      at: string;
      parts: Record<string, never>;
    }) => void = () => {};
    const save = vi
      .spyOn(apiClient, 'saveDocument')
      .mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await fireEvent.click(screen.getByTestId('answer-sm-a-2-0'));
    // The save still runs: its act stays busy, so no second save can start beside it.
    expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'saving');
    expect(screen.getByTestId('save-everyone')).toHaveAttribute('data-busy', 'true');
    finish({ outcome: 'SAVED', at: '2026-11-25T10:00:00Z', parts: {} });
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'changed'),
    );
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();
    expect(screen.getByTestId('answer-sm-a-2-0')).toBeChecked();
    expect(save.mock.calls[0][2].parts.sm.fields).toEqual({ 'sm-a-1/answer': 1 });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(save.mock.calls[1][2].parts.sm.fields).toEqual({ 'sm-a-2/answer': 0 });
  });

  it('keeps an answer saved before when only the comment is saved after', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockResolvedValue({
      outcome: 'SAVED',
      at: '2026-11-25T10:00:00Z',
      parts: {},
    });
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'saved'),
    );
    await fireEvent.input(screen.getByTestId('comment-sm-a-1'), { target: { value: 'Why.' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'saved'),
    );
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();
  });

  it('keeps the changes of one assessment as its draft when another opens', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const draft = vi
      .spyOn(apiClient, 'saveDraft')
      .mockResolvedValue({ outcome: 'DRAFT_SAVED', at: '' });
    const { rerender } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await rerender({
      assessment: { ...assessment, id: PAYMENTS_2026_Q2_DOCUMENT, slug: PAYMENTS_2026_Q2 },
    });
    expect(draft).toHaveBeenCalledWith(
      'samm-assessments',
      PAYMENTS_2026_Q4_DOCUMENT,
      expect.objectContaining({
        parts: { sm: expect.objectContaining({ fields: { 'sm-a-1/answer': 1 } }) },
      }),
    );
    expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'clean');
  });

  it('keeps unsaved changes as a draft when the sheet closes after a failed save', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(new ApiError('GIT_UNAVAILABLE', 503));
    const draft = vi
      .spyOn(apiClient, 'saveDraft')
      .mockResolvedValue({ outcome: 'DRAFT_SAVED', at: '' });
    const { unmount } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'failed'),
    );
    unmount();
    expect(draft).toHaveBeenCalledWith(
      'samm-assessments',
      PAYMENTS_2026_Q4_DOCUMENT,
      expect.anything(),
    );
  });

  it('says when a draft or a save fails and keeps the work', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(new Error('down'));
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(
        'Not saved for everyone. Your work is kept for you.',
      ),
    );
    expect(getAlert()).toHaveTextContent('Something went wrong. Try again.');
  });

  it('asks the view to read the assessment again when a save finds it released', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(
      new ApiError('DOCUMENT_RELEASED', 409, [], { tag: 'samm/payments/2026-q4' }),
    );
    const onrefresh = vi.fn();
    const onsaved = vi.fn();
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm', onrefresh, onsaved });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(onrefresh).toHaveBeenCalledOnce());
    expect(onsaved).not.toHaveBeenCalled();
  });

  it('shows the errors of a refused save at the answer and the comment they name', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(
      new ApiError(
        'VALIDATION',
        422,
        [
          { pointer: '/answers/sm/sm-a-1/answer', code: 'ENUM', part: 'sm' },
          { pointer: '/answers/sm/sm-a-2/comment', code: 'MAX_LENGTH', part: 'sm' },
        ],
        {},
      ),
    );
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('answer-sm-a-1')).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(screen.getByTestId('answer-sm-a-2')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByTestId('comment-sm-a-2')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByTestId('comment-sm-a-1')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Choose one of the offered values.')).toBeInTheDocument();
    expect(screen.getByText('This text is too long.')).toBeInTheDocument();
  });

  it('disables the decisions of a conflict while the sheet cannot be edited', async () => {
    const { scope, assessment, model } = await fixture('workshop#conflict');
    const { rerender } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-2-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const conflict = await screen.findByTestId('conflict-sm-a-2');
    const keep = within(conflict).getByRole('button', { name: 'Keep mine' });
    expect(keep).not.toHaveAttribute('aria-disabled');
    await rerender({
      scope,
      assessment: { ...assessment, state: 'released' },
      model,
      practiceId: 'sm',
    });
    const frozen = within(screen.getByTestId('conflict-sm-a-2'));
    expect(frozen.getByRole('button', { name: 'Keep mine' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(frozen.getAllByText(/can no longer be edited/)).toHaveLength(2);
  });

  it('moves the focus to the next conflict once one is decided, and to the save act after the last (UA-004)', async () => {
    const { scope, assessment, model } = await fixture('workshop#conflict');
    const { container } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-2-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const conflict = await screen.findByTestId('conflict-sm-a-2');
    within(conflict).getByRole('button', { name: 'Keep mine' }).focus();
    const conflicts = () => container.querySelectorAll('.conflict').length;
    const first = conflicts();
    // Each decision leaves the focus on the first act of the conflict now in its place, never on the page.
    for (let left = first; left > 0; left -= 1) {
      const pressed = document.activeElement as HTMLElement;
      expect(pressed).toHaveTextContent('Keep mine');
      await fireEvent.click(pressed);
      await vi.waitFor(() => expect(conflicts()).toBe(left - 1));
      if (left > 1) {
        await vi.waitFor(() => expect(document.activeElement).toHaveTextContent('Keep mine'));
      }
    }
    expect(first).toBeGreaterThan(0);
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('save-everyone')),
    );
  });

  it('moves the focus on from a conflict decided by taking the other side, to the evidence and then the save act (UA-004)', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const theirs = [{ question: null, title: 'Runbook of Jordan', url: 'https://example.org/jw' }];
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValueOnce(
      new ApiError('CONFLICT', 409, [], {
        outcome: 'CONFLICT',
        conflicts: [
          {
            part: 'sm',
            blob: 'b2',
            fields: [
              {
                pointer: '/answers/sm/sm-a-1/answer',
                own: 1,
                other: 0,
                by: { pseudonym: JORDAN_WEBER, name: 'Jordan Weber' },
              },
              {
                pointer: '/evidence/sm',
                own: [],
                other: theirs,
                by: { pseudonym: JORDAN_WEBER, name: 'Jordan Weber' },
              },
            ],
          },
        ],
      }),
    );
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const answer = await screen.findByTestId('conflict-sm-a-1');
    const evidence = screen.getByTestId('conflict-evidence');
    const take = within(answer).getByRole('button', { name: 'Take the answer of Jordan Weber' });
    take.focus();
    await fireEvent.click(take);
    // The answer's conflict is gone with the pressed button: the focus moves to the first act of the evidence conflict.
    await vi.waitFor(() => expect(screen.queryByTestId('conflict-sm-a-1')).toBeNull());
    expect(screen.getByTestId('answer-sm-a-1-0')).toBeChecked();
    const evidenceActs = within(evidence).getAllByRole('button');
    await vi.waitFor(() => expect(document.activeElement).toBe(evidenceActs[0]));
    // The evidence is decided by taking the other list: the last conflict is gone, the save act takes the focus.
    evidenceActs[1].focus();
    await fireEvent.click(evidenceActs[1]);
    await vi.waitFor(() => expect(screen.queryByTestId('conflict-evidence')).toBeNull());
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('save-everyone')),
    );
    expect(screen.getByTestId('evidence')).toHaveTextContent('Runbook of Jordan');
  });

  it('scrolls to the next question at once when the person asks for reduced motion (UA-106)', async () => {
    const scroll = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scroll;
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
      })),
    );
    try {
      const { scope, assessment, model } = await fixture('workshop');
      render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
      await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: 'j' });
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest', behavior: 'auto' });
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it('says when the draft cannot be kept', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'saveDraft').mockRejectedValue(new Error('down'));
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await vi.advanceTimersByTimeAsync(1500);
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(
        'Not saved for everyone. Your work is kept for you.',
      ),
    );
  });

  it('keeps the pending draft when it closes', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const draft = vi.spyOn(apiClient, 'saveDraft');
    const { unmount } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    unmount();
    expect(draft).toHaveBeenCalledTimes(1);
  });

  it('answers with the number keys and moves with J and K', async () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    const radio = screen.getByTestId('answer-sm-a-1-0');

    await fireEvent.keyDown(radio, { key: '4' });
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();

    await fireEvent.keyDown(radio, { key: 'j' });
    expect(document.querySelector('[data-question="sm-a-2"]')).toHaveClass('question--active');
    await fireEvent.keyDown(radio, { key: '1' });
    expect(screen.getByTestId('answer-sm-a-2-0')).toBeChecked();
    await fireEvent.keyDown(radio, { key: 'k' });
    expect(document.querySelector('[data-question="sm-a-1"]')).toHaveClass('question--active');
    expect(scroll).toHaveBeenCalledTimes(2);
  });

  it('ignores keys outside the sheet, in a comment and with a modifier', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.keyDown(document.body, { key: '4' });
    await fireEvent.keyDown(screen.getByTestId('comment-sm-a-1'), { key: '4' });
    await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: '4', ctrlKey: true });
    await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: 'x' });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Everything is saved for everyone.');
  });

  it('switches the key hints off in the general setting and remembers it', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const { container } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(container.querySelector('kbd')).not.toBeNull();
    await fireEvent.click(screen.getByTestId('key-hints'));
    expect(localStorage.getItem(KEY_HINTS_KEY)).toBe('off');
    expect(get(keyHints)).toBe(false);
    expect(container.querySelector('kbd')).toBeNull();
  });

  it('starts without key hints when they were switched off', async () => {
    localStorage.setItem(KEY_HINTS_KEY, 'off');
    reloadKeyHints();
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(screen.getByTestId('key-hints')).toHaveAttribute('aria-checked', 'false');
  });

  it('follows the key-hints switch of Settings while it is open, as one setting', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const { container } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    setKeyHints(false);
    await tick();
    expect(screen.getByTestId('key-hints')).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelector('kbd')).toBeNull();
    setKeyHints(true);
    await tick();
    expect(screen.getByTestId('key-hints')).toHaveAttribute('aria-checked', 'true');
    expect(container.querySelector('kbd')).not.toBeNull();
  });

  it('saves for everyone on the save key while it holds changes', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const save = vi.spyOn(apiClient, 'saveDocument');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(screen.getByTestId('save-everyone')).toHaveAttribute(
      'aria-keyshortcuts',
      'Meta+S Control+S',
    );
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    expect(
      await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-3'), { key: 's', ctrlKey: true }),
    ).toBe(false);
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(/Saved for everyone at/),
    );
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('only moves the focus to the save act on the save key while nothing changed', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const save = vi.spyOn(apiClient, 'saveDocument');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: 's', metaKey: true });
    await vi.waitFor(() => expect(screen.getByTestId('save-everyone')).toHaveFocus());
    expect(save).not.toHaveBeenCalled();
  });

  /** @returns the pager's link, its clicks counted and kept from the navigation jsdom does not have */
  function pagerLink(testId: string): { link: HTMLElement; clicks: ReturnType<typeof vi.fn> } {
    const link = screen.getByTestId(testId);
    const clicks = vi.fn((event: Event) => event.preventDefault());
    link.addEventListener('click', clicks);
    return { link, clicks };
  }

  it('follows the next practice on Shift+J and names the keys at the link', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    const { link, clicks } = pagerLink('practice-next');
    expect(link).toHaveAttribute('aria-keyshortcuts', 'Shift+J');
    expect(screen.getByTestId('practice-next-keys')).toHaveTextContent('Shift+J');
    expect(
      await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: 'J', shiftKey: true }),
    ).toBe(false);
    expect(clicks).toHaveBeenCalledTimes(1);
    // J alone still moves to the next question, not to the next practice.
    await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: 'j' });
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('follows the previous practice on Shift+K from the middle of the model', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'pc' });
    const { link, clicks } = pagerLink('practice-previous');
    expect(link).toHaveAttribute('aria-keyshortcuts', 'Shift+K');
    const answer = screen.getAllByRole('radio')[0];
    await fireEvent.keyDown(answer, { key: 'K', shiftKey: true });
    expect(clicks).toHaveBeenCalledTimes(1);
  });

  it('follows no practice on Shift+J outside the sheet or in a comment', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    const { clicks } = pagerLink('practice-next');
    await fireEvent.keyDown(document.body, { key: 'J', shiftKey: true });
    await fireEvent.keyDown(screen.getByTestId('comment-sm-a-1'), { key: 'J', shiftKey: true });
    expect(clicks).not.toHaveBeenCalled();
  });

  it('is read only without the edit right', async () => {
    const { scope, assessment, model } = await fixture('read-only');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'You can read this assessment. Editing needs the edit right.',
    );
    expect(screen.queryByTestId('save-everyone')).not.toBeInTheDocument();
    await fireEvent.keyDown(screen.getByTestId('answer-sm-a-1-0'), { key: '4' });
    expect(screen.getByTestId('answer-sm-a-1-3')).not.toBeChecked();
  });

  it('is frozen once released', async () => {
    const { scope, assessment, model } = await fixture('workshop', PAYMENTS, PAYMENTS_2026_Q2);
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    expect(screen.getByTestId('save-state')).toHaveTextContent(
      'Released assessments are frozen. Nothing here can change.',
    );
  });

  it('says who saved the practice meanwhile and marks the questions', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const { rerender } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    const other = await apiClient.getSammAssessment(PAYMENTS_2026_Q4_DOCUMENT);
    vi.stubGlobal('fetch', scenarioFetch('workshop#saved-by-other').fetch);
    const saved = await apiClient.getSammAssessment(PAYMENTS_2026_Q4_DOCUMENT);
    expect(other.parts.sm.blob).not.toBe(saved.parts.sm.blob);
    await rerender({ assessment: saved });
    // Said in the polite region of the shell: the sheet draws no region of its own (UA-031).
    await vi.waitFor(() =>
      expect(announcements.polite.join(' ')).toMatch(/^Jordan Weber saved Strategy and Metrics\./),
    );
    expect(screen.getAllByText('Jordan Weber just saved this practice.').length).toBeGreaterThan(0);
  });

  it('starts afresh for another practice', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    const { rerender } = render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await rerender({ practiceId: 'pc' });
    expect(screen.getByTestId('save-state')).toHaveTextContent('Everything is saved for everyone.');
  });
});

describe('SinceList', () => {
  /** @returns a comparison of every business function of the model and one the model does not know, which lost */
  function comparisonOf(model: SammModel): SammComparison {
    const practices: SammComparison['functions'][number]['practices'] = [];
    return {
      from: PAYMENTS_2026_Q2,
      to: PAYMENTS_2026_Q4,
      modelVersion: 'v2.2.0',
      overall: { from: 1, to: 1.5, delta: 0.5 },
      functions: [
        ...model.functions.map((fn) => ({ id: fn.id, from: 1, to: 1.5, delta: 0.5, practices })),
        { id: 'unknown', from: 2, to: 1, delta: -1, practices },
      ],
    };
  }

  it('names every business function, an unknown one by its id, with both scores and the change in words', async () => {
    const { model } = await fixture('workshop');
    render(SinceList, { model, comparison: comparisonOf(model), fromLabel: 'Q2', toLabel: 'Q4' });
    expect(screen.getByTestId('since-list').querySelectorAll('li')).toHaveLength(
      model.functions.length + 1,
    );
    expect(screen.getByText('unknown')).toBeInTheDocument();
    expect(screen.getByTestId('dumbbell-unknown')).toHaveTextContent('unknown');
  });

  it('draws the change as the reports do, a dumbbell coloured by the series slot of the business function (UA-046)', async () => {
    const { model } = await fixture('workshop');
    render(SinceList, { model, comparison: comparisonOf(model), fromLabel: 'Q2', toLabel: 'Q4' });
    const rows = model.functions.map((fn) => screen.getByTestId(`dumbbell-${fn.id}`));
    expect(rows).toHaveLength(5);
    rows.forEach((row, index) => expect(row).toHaveClass(`series--${index + 1}`));
    // A loss is drawn like a gain: no colour of a direction, and the legend names the two assessments.
    expect(screen.getByTestId('dumbbell-unknown')).toHaveClass('series--0');
    expect(screen.getByTestId('since-list')).toHaveTextContent('Q2');
    expect(screen.getByTestId('since-list')).toHaveTextContent('Q4');
  });

  it('keeps the colour of each business function when the comparison leaves one out and lists them in another order', async () => {
    const { model } = await fixture('workshop');
    const full = comparisonOf(model);
    const comparison = { ...full, functions: full.functions.slice(1, -1).reverse() };
    render(SinceList, { model, comparison, fromLabel: 'Q2', toLabel: 'Q4' });
    model.functions.slice(1).forEach((fn) => {
      const index = model.functions.indexOf(fn);
      expect(screen.getByTestId(`dumbbell-${fn.id}`)).toHaveClass(`series--${index + 1}`);
    });
  });
});

describe('EvidenceEditor', () => {
  const RUNBOOK = { question: null, title: 'Runbook', url: 'https://example.org/runbook' };
  const POLICY = { question: null, title: 'Policy', url: 'https://example.org/policy' };

  it('names in the prompt the link it was asked about, after a newer list reordered the rows (UA-097)', async () => {
    const onchange = vi.fn();
    const { rerender } = render(EvidenceEditor, {
      links: [RUNBOOK, POLICY],
      questions: [],
      onchange,
    });
    await fireEvent.click(screen.getAllByRole('button', { name: /^Remove/ })[0]);
    const prompt = () => screen.getByTestId('evidence-remove-confirm').closest('dialog');
    expect(prompt()).toHaveTextContent('Runbook');
    await rerender({ links: [POLICY, RUNBOOK], questions: [], onchange });
    expect(prompt()).toHaveTextContent('Runbook');
    expect(prompt()).not.toHaveTextContent('Policy');
    await fireEvent.click(screen.getByTestId('evidence-remove-confirm'));
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange).toHaveBeenLastCalledWith([POLICY]);
  });

  it('asks for the address in a field of the type url (UA-104)', async () => {
    render(EvidenceEditor, { links: [], questions: [], onchange: vi.fn() });
    await fireEvent.click(screen.getByRole('button', { name: /^Add/ }));
    expect(screen.getByTestId('evidence-field-url')).toHaveAttribute('type', 'url');
  });

  it('applies a changed link on the save key, as its apply act does, with the https check', async () => {
    const onchange = vi.fn();
    render(EvidenceEditor, { links: [RUNBOOK], questions: [], onchange });
    await fireEvent.click(screen.getAllByRole('button', { name: /^Edit/ })[0]);
    const url = screen.getByTestId('evidence-field-url');
    const dialog = url.closest('dialog') as HTMLDialogElement;
    await vi.waitFor(() =>
      expect(screen.getByTestId('evidence-apply')).toHaveAttribute(
        'aria-keyshortcuts',
        'Meta+S Control+S',
      ),
    );
    // An address that is not https: the key runs the act, and the act refuses it as a click does.
    await fireEvent.input(url, { target: { value: 'http://example.org/runbook' } });
    await fireEvent.keyDown(url, { key: 's', ctrlKey: true });
    expect(url).toHaveAttribute('aria-invalid', 'true');
    expect(onchange).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute('open');

    await fireEvent.input(url, { target: { value: 'https://example.org/runbook-v2' } });
    await fireEvent.keyDown(url, { key: 's', metaKey: true });
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange).toHaveBeenLastCalledWith([
      { ...RUNBOOK, url: 'https://example.org/runbook-v2' },
    ]);
    // The key saved without asking: the editor closed and no discard question was drawn.
    await vi.waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
  });

  it('asks before Escape closes a changed link, while an unchanged one closes at once', async () => {
    const onchange = vi.fn();
    render(EvidenceEditor, { links: [RUNBOOK], questions: [], onchange });
    await fireEvent.click(screen.getAllByRole('button', { name: /^Edit/ })[0]);
    const unchanged = screen.getByTestId('evidence-field-title').closest('dialog');
    // Unchanged: Escape stays the browser's own close request, and Cancel closes without asking.
    expect(
      await fireEvent.keyDown(screen.getByTestId('evidence-field-title'), { key: 'Escape' }),
    ).toBe(true);
    await fireEvent.click(screen.getByTestId('evidence-cancel'));
    await vi.waitFor(() => expect(unchanged).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();

    await fireEvent.click(screen.getAllByRole('button', { name: /^Edit/ })[0]);
    const title = screen.getByTestId('evidence-field-title');
    const dialog = title.closest('dialog') as HTMLDialogElement;
    await fireEvent.input(title, { target: { value: 'Runbook, second edition' } });
    expect(await fireEvent.keyDown(title, { key: 'Escape' })).toBe(false);
    const keep = await within(dialog).findByTestId('dialog-discard-keep');
    await vi.waitFor(() => expect(keep).toHaveFocus());
    await fireEvent.click(keep);
    await vi.waitFor(() => expect(keep.closest('dialog')).not.toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('open');
    expect(title).toHaveValue('Runbook, second edition');
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('the sheets and the step-up handler (UC-ACC-3)', () => {
  const PASSWORD: Status = {
    version: '1',
    degraded: false,
    repositories: [],
    stepUp: 'password',
  };

  it('asks a local user for the password before it submits, and sends it with the transition', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD });
    // The submit is sent first; the server's demand for the confirmation opens the question.
    const transition = vi
      .spyOn(apiClient, 'transition')
      .mockRejectedValueOnce(new ApiError('STEP_UP_REQUIRED', 403))
      .mockResolvedValue({ outcome: 'TRANSITIONED', state: 'in-review' });
    const onchanged = vi.fn();
    render(AssessmentSheet, {
      scope,
      assessment: answeredFully(model, assessment),
      model,
      onchanged,
    });
    await fireEvent.click(screen.getByTestId('assessment-submit'));
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await vi.waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(within(dialog).getByText('Confirm your identity')).toBeInTheDocument();
    expect(within(dialog).getByTestId('assessment-confirm')).toHaveTextContent(
      /^Submit for review$/,
    );
    await fireEvent.input(within(dialog).getByTestId('assessment-password'), {
      target: { value: 'secret' },
    });
    await fireEvent.click(within(dialog).getByTestId('assessment-confirm'));
    await vi.waitFor(() => expect(onchanged).toHaveBeenCalled());
    expect(transition).toHaveBeenCalledWith(
      'samm-assessments',
      assessment.id,
      'samm.submit',
      'secret',
    );
  });

  it('submits for a local user without a question when the server asks for none', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD });
    const transition = vi
      .spyOn(apiClient, 'transition')
      .mockResolvedValue({ outcome: 'TRANSITIONED', state: 'in-review' });
    const onchanged = vi.fn();
    render(AssessmentSheet, {
      scope,
      assessment: answeredFully(model, assessment),
      model,
      onchanged,
    });
    await fireEvent.click(screen.getByTestId('assessment-submit'));
    await vi.waitFor(() => expect(onchanged).toHaveBeenCalled());
    expect(transition).toHaveBeenCalledWith(
      'samm-assessments',
      assessment.id,
      'samm.submit',
      undefined,
    );
    expect(document.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('says that many people are signing in when a submit cannot start its step-up', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    vi.spyOn(apiClient, 'transition').mockRejectedValue(new ApiError('TOO_MANY_LOGINS', 503));
    const onchanged = vi.fn();
    render(AssessmentSheet, {
      scope,
      assessment: answeredFully(model, assessment),
      model,
      onchanged,
    });
    await fireEvent.click(screen.getByTestId('assessment-submit'));
    expect(await screen.findByText(/Many people are signing in right now/)).toBeInTheDocument();
    expect(onchanged).not.toHaveBeenCalled();
  });

  it('asks for the password before it saves for everyone, and the number keys do not answer meanwhile', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD });
    const save = vi
      .spyOn(apiClient, 'saveDocument')
      .mockRejectedValueOnce(new ApiError('STEP_UP_REQUIRED', 403));
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await vi.waitFor(() => expect(dialog).toHaveAttribute('open'));
    const field = within(dialog).getByTestId('practice-password');
    await fireEvent.input(field, { target: { value: '2' } });
    await fireEvent.keyDown(field, { key: '2' });
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();
    await fireEvent.click(within(dialog).getByTestId('practice-confirm'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(/Saved for everyone at/),
    );
    expect(save.mock.calls[0][3]).toBeUndefined();
    expect(save.mock.calls[1][3]).toBe('2');
  });

  it('saves for a local user without a question when the server asks for none', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD });
    const save = vi.spyOn(apiClient, 'saveDocument');
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveTextContent(/Saved for everyone at/),
    );
    expect(save.mock.calls[0][3]).toBeUndefined();
    expect(document.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('keeps the changes as the own when the password is not given', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD });
    const save = vi
      .spyOn(apiClient, 'saveDocument')
      .mockRejectedValueOnce(new ApiError('STEP_UP_REQUIRED', 403));
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    await vi.waitFor(() => expect(dialog).toHaveAttribute('open'));
    await fireEvent.click(within(dialog).getAllByRole('button', { name: 'Cancel' }).at(-1)!);
    await vi.waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(save).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'changed');
    expect(screen.getByTestId('answer-sm-a-1-3')).toBeChecked();
  });

  it('keeps the changes as the draft before the app leaves for the identity provider', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD, stepUp: 'mfa' });
    const order: string[] = [];
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(
      new ApiError('STEP_UP_REQUIRED', 403, [], { stepUp: '/api/v1/auth/login?step-up=mfa' }),
    );
    vi.spyOn(apiClient, 'saveDraft').mockImplementation(() => {
      order.push('draft');
      return Promise.resolve({ outcome: 'DRAFT_SAVED' as const, at: '2026-11-26T10:00:00Z' });
    });
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {
      order.push('leave');
    });
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(order).toEqual(['draft', 'leave']));
  });

  it('stays on the page, with the failure shown, when the draft cannot be kept before the departure', async () => {
    const { scope, assessment, model } = await fixture('workshop');
    status.set({ ...PASSWORD, stepUp: 'mfa' });
    vi.spyOn(apiClient, 'saveDocument').mockRejectedValue(
      new ApiError('STEP_UP_REQUIRED', 403, [], { stepUp: '/api/v1/auth/login?step-up=mfa' }),
    );
    const draft = vi.spyOn(apiClient, 'saveDraft').mockRejectedValue(new ApiError('NETWORK', 0));
    const leave = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    render(PracticeSheet, { scope, assessment, model, practiceId: 'sm' });
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-3'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(draft).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(screen.getByTestId('save-state')).toHaveAttribute('data-state', 'failed'),
    );
    expect(leave).not.toHaveBeenCalled();
    // The sheet takes edits again.
    await fireEvent.click(screen.getByTestId('answer-sm-a-1-2'));
    expect(screen.getByTestId('answer-sm-a-1-2')).toBeChecked();
  });
});
