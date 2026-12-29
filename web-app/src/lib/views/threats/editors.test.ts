import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import type { ComponentProps } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CategorySchema,
  JsonSchema,
  LabelsAnswer,
  OtmMitigation,
  OtmThreat,
} from '../../api/types';
import { currentLocale, messagesStore } from '../../i18n';
import { bodyOf, mockMessages } from '../../test/scenarioFetch';
import { modelSchemaOf, threatStatusesOf } from '../../threats/model';
import CountermeasureEditor from './CountermeasureEditor.svelte';
import ThreatDiffValue from './ThreatDiffValue.svelte';
import ThreatTable from './ThreatTable.svelte';
import * as riskAddresses from '../../isms/risks';

/**
 * The most threats a model holds, as the table reads it: the real 200 (proven in `threats/model.test.ts`) unless a test
 * sets a smaller one, so that the refusal at the limit is drawn with a few rows and not with 200.
 */
const limit = vi.hoisted(() => ({ threats: undefined as number | undefined }));
vi.mock('../../threats/model', async (original) => {
  const actual = await original<typeof import('../../threats/model')>();
  return {
    ...actual,
    get MAX_THREATS() {
      return limit.threats ?? actual.MAX_THREATS;
    },
  };
});

/**
 * The tables of the threats and of the countermeasures on their own (AUN-TEST-1, the form kit's `DataTable` underneath):
 * what the dialogs refuse, what a refusal of the server says at a row, the limits, the order, and a list that was replaced
 * while a dialog was open.
 */
beforeEach(() => {
  currentLocale.set('en');
  messagesStore.set(mockMessages('en'));
});

afterEach(() => {
  document.body.innerHTML = '';
  limit.threats = undefined;
});

/** The schema of the file of the model, as the mock serves the document type `threat-model`. */
const MODEL_SCHEMA = modelSchemaOf(
  (bodyOf({ body_file: 'categories-threat-models-schema.json' }) as CategorySchema).kinds.find(
    (kind) => kind.id === 'threat-model',
  )?.schema as JsonSchema,
);

/** The labels of the module, as the mock serves them. */
const LABELS = bodyOf({ body_file: 'module-threat-models.json' }) as LabelsAnswer;

/** The statuses of a threat the served schema declares. */
const STATUSES = threatStatusesOf(MODEL_SCHEMA);

type Served = 'modelSchema' | 'labels';

/** Draws the table of the threats with the served schema and labels. */
const renderThreats = (props: Omit<ComponentProps<typeof ThreatTable>, Served>) =>
  render(ThreatTable, { modelSchema: MODEL_SCHEMA, labels: LABELS, ...props });

/** Draws the table of the countermeasures with the served schema and labels. */
const renderCountermeasures = (props: Omit<ComponentProps<typeof CountermeasureEditor>, Served>) =>
  render(CountermeasureEditor, { modelSchema: MODEL_SCHEMA, labels: LABELS, ...props });

/** Draws one side of a change in the diff with the served statuses and labels. */
const renderDiff = (props: Omit<ComponentProps<typeof ThreatDiffValue>, 'statuses' | 'labels'>) =>
  render(ThreatDiffValue, { statuses: STATUSES, labels: LABELS, ...props });

function threat(id: string, over: Partial<OtmThreat> = {}): OtmThreat {
  return {
    id,
    name: `Threat ${id}`,
    categories: ['Spoofing'],
    risk: { likelihood: 10, impact: 20 },
    attributes: { status: 'open' },
    ...over,
  };
}

function mitigation(id: string, about: string, over: Partial<OtmMitigation> = {}): OtmMitigation {
  return {
    id,
    name: `Countermeasure ${id}`,
    riskReduction: 50,
    attributes: { threat: about },
    ...over,
  };
}

const change = (testId: string, value: string) =>
  fireEvent.input(screen.getByTestId(testId), { target: { value } });

/** The save key as a PC sends it. */
const SAVE_KEY = { key: 's', ctrlKey: true };

/** @param testId the test id of a field of an editor @returns the editor's dialog, which holds the field */
function editorOf(testId: string): HTMLDialogElement {
  const dialog = screen.getByTestId(testId).closest('dialog');
  if (!dialog) throw new Error(`No dialog holds ${testId}.`);
  return dialog;
}

/**
 * @returns the act that adds a threat, looked for by its role and name where the table draws its act of adding (as the
 * end-to-end tests find it): a role query over a table of 200 rows names every button of every row and costs seconds
 */
function addAct(): HTMLElement {
  const acts = screen.getByTestId('threats-table').querySelector<HTMLElement>('.table__add');
  if (!acts) throw new Error('The table draws no act of adding.');
  return within(acts).getByRole('button', { name: 'Add a threat' });
}

describe('ThreatTable', () => {
  it('says that there is no threat and offers the first one', () => {
    renderThreats({ threats: [], mitigations: [] });
    expect(screen.getByText('No threat yet. Add the first one.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a threat' })).toBeInTheDocument();
  });

  it('shows the threats as read when it is read only: the words of the status, no act', () => {
    renderThreats({
      threats: [threat('T-01', { attributes: { status: 'mitigated' } })],
      mitigations: [mitigation('M-01', 'T-01')],
      readonly: true,
    });
    expect(screen.getByTestId('threat-status-T-01')).toHaveTextContent('Mitigated');
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('One countermeasure')).toBeInTheDocument();
  });

  it('names a transferred threat and shows no link for a reference the app does not know', () => {
    renderThreats({
      threats: [
        threat('T-01', {
          attributes: { status: 'accepted', transferred: 'isms-register:risk/R-9' },
        }),
        threat('T-02', { attributes: { status: 'accepted', transferred: 'somewhere:else' } }),
      ],
      mitigations: [],
      readonly: true,
    });
    expect(within(screen.getByTestId('threat-transferred-T-01')).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-9'),
    );
    expect(screen.getByTestId('threat-transferred-T-02')).toHaveTextContent('Transferred to risk');
    expect(within(screen.getByTestId('threat-transferred-T-02')).queryByRole('link')).toBeNull();
    // Transferred, treated by nothing and not open: nothing needs the person.
    expect(screen.queryByTestId('threat-untreated-T-01')).toBeNull();
  });

  it('keeps the status it was given and ignores an empty choice', async () => {
    const onchange = vi.fn();
    renderThreats({ threats: [threat('T-01')], mitigations: [], onchange });
    await fireEvent.change(screen.getByTestId('threat-status-T-01'), { target: { value: '' } });
    await fireEvent.change(screen.getByTestId('threat-status-T-01'), { target: { value: 'open' } });
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.change(screen.getByTestId('threat-status-T-01'), {
      target: { value: 'accepted' },
    });
    expect(onchange).toHaveBeenCalledWith(
      [expect.objectContaining({ attributes: { status: 'accepted' } })],
      [],
    );
  });

  it('refuses a name and a number that the schema would refuse, and says which', async () => {
    const onchange = vi.fn();
    renderThreats({ threats: [], mitigations: [], onchange });
    await fireEvent.click(screen.getByRole('button', { name: 'Add a threat' }));
    await change('threats-field-name', 'x'.repeat(201));
    await change('threats-field-description', 'y'.repeat(2001));
    await change('threats-field-likelihood', '-1');
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(screen.getAllByText('This text is too long.')).toHaveLength(2);
    expect(screen.getAllByText('Enter a whole number from 0 to 100.')).toHaveLength(1);
    expect(onchange).not.toHaveBeenCalled();
  });

  it('removes the description that was emptied and keeps the kinds in the order of the six', async () => {
    const onchange = vi.fn();
    renderThreats({
      threats: [threat('T-01', { description: 'Old', categories: ['Tampering', 'Spoofing'] })],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    await change('threats-field-description', '   ');
    await fireEvent.click(screen.getByTestId('threats-category-repudiation'));
    await fireEvent.click(screen.getByTestId('threats-category-tampering'));
    await fireEvent.click(screen.getByTestId('threats-apply'));
    const [threats] = onchange.mock.calls[0];
    expect(threats[0]).not.toHaveProperty('description');
    expect(threats[0].categories).toEqual(['Spoofing', 'Repudiation']);
  });

  it('offers the six kinds of STRIDE as checkboxes of one group, not as switches (UA-053)', async () => {
    renderThreats({
      threats: [threat('T-01', { categories: ['Spoofing'] })],
      mitigations: [],
      onchange: vi.fn(),
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    const kinds = [...document.querySelectorAll<HTMLElement>('[data-testid^="threats-category-"]')];
    expect(kinds).toHaveLength(6);
    for (const kind of kinds) {
      expect(kind).toHaveAttribute('type', 'checkbox');
      expect(kind).not.toHaveAttribute('role', 'switch');
    }
    expect(screen.getByTestId('threats-category-spoofing')).toBeChecked();
    expect(screen.getByTestId('threats-category-tampering')).not.toBeChecked();
    expect(screen.getByTestId('threats-category-spoofing').closest('fieldset')).toContainElement(
      screen.getByTestId('threats-category-tampering'),
    );
  });

  it('checks no box for a stored kind that is not one of the six as written, keeps it on a write and never writes the canonical one for it', async () => {
    const onchange = vi.fn();
    renderThreats({
      threats: [threat('T-01', { categories: ['spoofing', 'custom kind'] })],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    expect(screen.getByTestId('threats-category-spoofing')).not.toBeChecked();
    await fireEvent.click(screen.getByTestId('threats-category-tampering'));
    await fireEvent.click(screen.getByTestId('threats-apply'));
    const [threats] = onchange.mock.calls[0];
    // A kind the six do not offer has no box to take it away: the write keeps it as it was stored.
    expect(threats[0].categories).toEqual(['spoofing', 'custom kind', 'Tampering']);
    expect(threats[0].categories).not.toContain('Spoofing');
  });

  it('keeps a stored kind the six do not offer when a box is unchecked and checked again', async () => {
    const onchange = vi.fn();
    renderThreats({
      threats: [threat('T-01', { categories: ['Spoofing', 'custom kind'] })],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    expect(screen.getByTestId('threats-category-spoofing')).toBeChecked();
    await fireEvent.click(screen.getByTestId('threats-category-spoofing'));
    await fireEvent.click(screen.getByTestId('threats-category-tampering'));
    await fireEvent.click(screen.getByTestId('threats-apply'));
    const [threats] = onchange.mock.calls[0];
    expect(threats[0].categories).toEqual(['custom kind', 'Tampering']);
  });

  it('says so, and applies nothing, when the threat was removed by someone else while the dialog was open', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-02' }));
    await rerender({ threats: [threat('T-01')], mitigations: [], onchange });
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(screen.getByTestId('threats-dialog-note')).toHaveTextContent(
      'Someone else removed this threat',
    );
    expect(onchange).not.toHaveBeenCalled();
  });

  it('follows a threat that moved while the dialog was open, by its id', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-02' }));
    await rerender({ threats: [threat('T-02'), threat('T-01')], mitigations: [], onchange });
    await change('threats-field-name', 'Renamed');
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(onchange.mock.calls[0][0].map((entry: OtmThreat) => entry.name)).toEqual([
      'Renamed',
      'Threat T-01',
    ]);
  });

  // The table reads its limit from the model (200, proven in threats/model.test.ts); drawn at a limit of three, the refusal
  // costs three rows instead of 200. The last row comes as the newer list that fills the model up while the dialog is open.
  it('refuses a new threat when the model holds the most it may, also one the list filled up for while the dialog was open', async () => {
    limit.threats = 3;
    const onchange = vi.fn();
    const full = Array.from({ length: 3 }, (_, index) => threat(`T-${index + 1}`));
    const { rerender } = renderThreats({ threats: full.slice(1), mitigations: [], onchange });
    expect(addAct()).not.toHaveAttribute('aria-disabled', 'true');
    await fireEvent.click(addAct());
    await change('threats-field-name', 'One too many');
    await rerender({ threats: full, mitigations: [], onchange });
    expect(screen.getByText('At most 3 rows.')).toBeInTheDocument();
    expect(addAct()).toHaveAttribute('aria-disabled', 'true');
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(screen.getByTestId('threats-dialog-note')).toHaveTextContent('At most 3 rows.');
    expect(onchange).not.toHaveBeenCalled();
  });

  it('moves a threat up and down, and a move drops the row numbers of an old refusal', async () => {
    const onchange = vi.fn();
    renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [],
      errors: { 0: { name: 'REQUIRED' } },
      onchange,
    });
    expect(screen.getByTestId('threats-errors')).toHaveTextContent('Row 1: Fill in this field.');
    await fireEvent.click(screen.getByRole('button', { name: 'Move down, T-01' }));
    expect(onchange.mock.calls[0][0].map((entry: OtmThreat) => entry.id)).toEqual(['T-02', 'T-01']);
    expect(screen.queryByTestId('threats-errors')).toBeNull();
  });

  it('shows the refusal of the list itself under the table', () => {
    renderThreats({
      threats: [threat('T-01')],
      mitigations: [],
      errors: { [-1]: { list: 'MAX_ITEMS' } },
    });
    expect(screen.getByText('There are too many entries.')).toBeInTheDocument();
  });

  it('ignores the removal of a threat that is already gone', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove T-01' }));
    await rerender({ threats: [], mitigations: [], onchange });
    expect(screen.getByTestId('threats-remove-gone')).toHaveTextContent(
      'Someone else removed this threat',
    );
    expect(screen.queryByTestId('threats-remove-confirm')).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('keeps the prompt on the threat it asked about when a newer list reorders the rows', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [mitigation('M-02', 'T-02')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove T-01' }));
    await rerender({
      threats: [threat('T-02'), threat('T-01')],
      mitigations: [mitigation('M-02', 'T-02')],
      onchange,
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('T-01, Threat T-01');
    expect(dialog).not.toHaveTextContent('countermeasure goes with it');
    await fireEvent.click(screen.getByTestId('threats-remove-confirm'));
    expect(onchange.mock.calls[0][0].map((entry: OtmThreat) => entry.id)).toEqual(['T-02']);
  });

  it('counts the countermeasures that go with the threat the prompt asked about', async () => {
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [mitigation('M-01', 'T-01')],
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove T-02' }));
    expect(screen.queryByTestId('threats-remove-treatments')).toBeNull();
    await rerender({
      threats: [threat('T-02'), threat('T-01')],
      mitigations: [mitigation('M-01', 'T-01')],
    });
    expect(screen.getByRole('dialog')).toHaveTextContent('T-02, Threat T-02');
    expect(screen.queryByTestId('threats-remove-treatments')).toBeNull();
  });

  it('does not remove a different threat that got the id of the one the prompt asked about', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove T-02' }));
    await rerender({ threats: [threat('T-01')], mitigations: [], onchange });
    await rerender({
      threats: [threat('T-01'), threat('T-02', { name: 'Another threat' })],
      mitigations: [],
      onchange,
    });
    expect(screen.getByTestId('threats-remove-gone')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Another threat');
    expect(screen.queryByTestId('threats-remove-confirm')).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('does not apply a dialog to a different threat that got the id of the one it opened on', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01'), threat('T-02')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-02' }));
    await change('threats-field-name', 'Mine');
    await rerender({ threats: [threat('T-01')], mitigations: [], onchange });
    await rerender({
      threats: [threat('T-01'), threat('T-02', { name: 'Another threat' })],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(screen.getByTestId('threats-dialog-note')).toHaveTextContent(
      'Someone else removed this threat',
    );
    expect(onchange).not.toHaveBeenCalled();
  });

  it('keeps what someone else changed meanwhile in a field the person did not touch', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    await change('threats-field-name', 'Renamed');
    await rerender({
      threats: [
        threat('T-01', {
          risk: { likelihood: 10, impact: 90 },
          description: 'Added by someone else',
          attributes: { status: 'accepted' },
        }),
      ],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('threats-apply'));
    const [threats] = onchange.mock.calls[0];
    expect(threats[0]).toMatchObject({
      name: 'Renamed',
      description: 'Added by someone else',
      risk: { likelihood: 10, impact: 90 },
      attributes: { status: 'accepted' },
    });
  });

  it('writes a field the person left alone exactly as a newer list holds it', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    await change('threats-field-impact', '40');
    await rerender({
      threats: [
        threat('T-01', {
          name: ' Padded name ',
          description: '    first line\n    second line\n',
          categories: ['Tampering', 'Spoofing'],
        }),
      ],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('threats-apply'));
    expect(onchange.mock.calls[0][0][0]).toMatchObject({
      name: ' Padded name ',
      description: '    first line\n    second line\n',
      categories: ['Tampering', 'Spoofing'],
      risk: { impact: 40 },
    });
  });

  it('tells a field that both changed to different values, and applies nothing', async () => {
    const onchange = vi.fn();
    const { rerender } = renderThreats({
      threats: [threat('T-01')],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    await change('threats-field-name', 'Mine');
    await change('threats-field-impact', '70');
    await rerender({
      threats: [threat('T-01', { name: 'Theirs', risk: { likelihood: 10, impact: 70 } })],
      mitigations: [],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('threats-apply'));
    const note = screen.getByTestId('threats-dialog-note');
    expect(note).toHaveTextContent('Someone else changed Name while you edited it');
    expect(note).not.toHaveTextContent('Impact');
    expect(onchange).not.toHaveBeenCalled();
  });

  it('applies a changed threat on the save key, as its apply act does, with the checks of the fields', async () => {
    const onchange = vi.fn();
    renderThreats({ threats: [threat('T-01')], mitigations: [], onchange });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    const dialog = editorOf('threats-field-name');
    await waitFor(() =>
      expect(screen.getByTestId('threats-apply')).toHaveAttribute(
        'aria-keyshortcuts',
        'Meta+S Control+S',
      ),
    );
    // A name the schema refuses: the key runs the act, and the act refuses it as a click does.
    await change('threats-field-name', 'x'.repeat(201));
    await fireEvent.keyDown(screen.getByTestId('threats-field-name'), SAVE_KEY);
    expect(screen.getByText('This text is too long.')).toBeInTheDocument();
    expect(onchange).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute('open');

    await change('threats-field-name', 'Renamed');
    await fireEvent.keyDown(screen.getByTestId('threats-field-name'), SAVE_KEY);
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange.mock.calls[0][0][0]).toMatchObject({ id: 'T-01', name: 'Renamed' });
    // The key saved without asking: the editor closed and no discard question was drawn.
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
  });

  it('asks before Escape closes a changed threat, while an unchanged one closes at once', async () => {
    const onchange = vi.fn();
    renderThreats({ threats: [threat('T-01')], mitigations: [], onchange });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    const unchanged = editorOf('threats-field-name');
    // Unchanged: Escape stays the browser's own close request, and Cancel closes without asking.
    expect(
      await fireEvent.keyDown(screen.getByTestId('threats-field-name'), { key: 'Escape' }),
    ).toBe(true);
    await fireEvent.click(screen.getByTestId('threats-cancel'));
    await waitFor(() => expect(unchanged).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
    const dialog = editorOf('threats-field-name');
    await fireEvent.click(screen.getByTestId('threats-category-tampering'));
    await change('threats-field-name', 'Changed');
    expect(
      await fireEvent.keyDown(screen.getByTestId('threats-field-name'), { key: 'Escape' }),
    ).toBe(false);
    const keep = await within(dialog).findByTestId('dialog-discard-keep');
    await waitFor(() => expect(keep).toHaveFocus());
    await fireEvent.click(keep);
    await waitFor(() => expect(keep.closest('dialog')).not.toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByTestId('threats-field-name')).toHaveValue('Changed');
    expect(screen.getByTestId('threats-category-tampering')).toBeChecked();
    expect(onchange).not.toHaveBeenCalled();
  });

  it.each([
    ['en', 'Someone else changed Name and Impact while you edited it'],
    ['de', 'Jemand anderes hat Name und Auswirkung geändert, während Sie daran gearbeitet haben'],
  ] as const)(
    'names the fields both changed as a list of the language, in %s',
    async (locale, text) => {
      const onchange = vi.fn();
      const { rerender } = renderThreats({
        threats: [threat('T-01')],
        mitigations: [],
        onchange,
      });
      await fireEvent.click(screen.getByRole('button', { name: 'Edit T-01' }));
      await change('threats-field-name', 'Mine');
      await change('threats-field-impact', '70');
      await rerender({
        threats: [threat('T-01', { name: 'Theirs', risk: { likelihood: 10, impact: 90 } })],
        mitigations: [],
        onchange,
      });
      // The note is written in the language the app shows when the dialog is applied.
      currentLocale.set(locale);
      messagesStore.set(mockMessages(locale));
      await fireEvent.click(screen.getByTestId('threats-apply'));
      expect(screen.getByTestId('threats-dialog-note')).toHaveTextContent(text);
      expect(onchange).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['en', 'Spoofing, Tampering, and Information disclosure'],
    ['de', 'Identitätsvortäuschung, Manipulation und Informationspreisgabe'],
  ] as const)('names the kinds of a threat as a list of the language, in %s', (locale, text) => {
    currentLocale.set(locale);
    messagesStore.set(mockMessages(locale));
    renderThreats({
      threats: [
        threat('T-01', { categories: ['Spoofing', 'Tampering', 'Information Disclosure'] }),
      ],
      mitigations: [],
      readonly: true,
    });
    expect(screen.getByTestId('threats-table')).toHaveTextContent(text);
  });
});

describe('CountermeasureEditor', () => {
  it('says that there is no countermeasure, and that a threat comes first when there is none', () => {
    renderCountermeasures({ mitigations: [], threats: [] });
    expect(screen.getByText(/No countermeasure yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a countermeasure' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(
      screen.getByText('Add a threat first: a countermeasure belongs to one threat.'),
    ).toBeInTheDocument();
  });

  it('marks a countermeasure whose threat is not in the model', () => {
    renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-99')],
      threats: [threat('T-01')],
      readonly: true,
    });
    expect(screen.getByTestId('mitigation-unknown-M-01')).toHaveTextContent('Unknown threat');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows what a countermeasure says: planned or not stated, the reduction, no issue named', () => {
    renderCountermeasures({
      mitigations: [
        mitigation('M-01', 'T-01'),
        mitigation('M-02', 'T-01', {
          description: 'Done in the filter.',
          attributes: { threat: 'T-01', status: 'implemented', issues: ['A-1'] },
        }),
      ],
      threats: [threat('T-01')],
      readonly: true,
    });
    const first = screen.getByTestId('mitigation-M-01').closest('tr') as HTMLElement;
    expect(first).toHaveTextContent('Not stated');
    expect(first).toHaveTextContent('No issue named');
    expect(first).toHaveTextContent('Risk reduction 50');
    const second = screen.getByTestId('mitigation-M-02').closest('tr') as HTMLElement;
    expect(second).toHaveTextContent('Implemented');
    expect(second).toHaveTextContent('Done in the filter.');
    expect(second).toHaveTextContent('A-1');
  });

  it('refuses what the schema would refuse, and says which field', async () => {
    const onchange = vi.fn();
    renderCountermeasures({ mitigations: [], threats: [threat('T-01')], onchange });
    await fireEvent.click(screen.getByRole('button', { name: 'Add a countermeasure' }));
    await change('mitigations-field-name', 'x'.repeat(201));
    await change('mitigations-field-description', 'y'.repeat(2001));
    await change('mitigations-field-reduction', 'many');
    await change(
      'mitigations-field-issues',
      Array.from({ length: 21 }, (_, index) => `I-${index}`).join(' '),
    );
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(screen.getAllByText('This text is too long.')).toHaveLength(2);
    expect(screen.getAllByText('Fill in this field.').length).toBeGreaterThan(0);
    expect(screen.getByText('At most 20 issues.')).toBeInTheDocument();
    expect(onchange).not.toHaveBeenCalled();
    await change('mitigations-field-issues', 'x'.repeat(65));
    expect(screen.getAllByText('This text is too long.').length).toBeGreaterThan(2);
  });

  it('keeps the unknown members of a countermeasure and drops the status and the issues that were emptied', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [
        mitigation('M-01', 'T-01', {
          description: 'Old',
          attributes: { threat: 'T-01', status: 'planned', issues: ['A-1'] },
        }),
      ],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await fireEvent.change(screen.getByTestId('mitigations-field-status'), {
      target: { value: '' },
    });
    await change('mitigations-field-issues', '');
    await change('mitigations-field-description', '');
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    const [list] = onchange.mock.calls[0];
    expect(list[0]).toEqual({
      id: 'M-01',
      name: 'Countermeasure M-01',
      riskReduction: 50,
      attributes: { threat: 'T-01' },
    });
  });

  it('says so when the countermeasure or its threat was removed while the dialog was open', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await rerender({ mitigations: [], threats: [threat('T-01')], onchange });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(screen.getByTestId('mitigations-dialog-note')).toHaveTextContent(
      'Someone else removed this countermeasure',
    );
    await fireEvent.click(screen.getByTestId('mitigations-cancel'));

    await fireEvent.click(screen.getByRole('button', { name: 'Add a countermeasure' }));
    await change('mitigations-field-name', 'New');
    await fireEvent.change(screen.getByTestId('mitigations-field-threat'), {
      target: { value: 'T-01' },
    });
    await rerender({ mitigations: [], threats: [threat('T-02')], onchange });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(screen.getByTestId('mitigations-dialog-note')).toHaveTextContent(
      'Someone else removed the threat you chose',
    );
    expect(onchange).not.toHaveBeenCalled();
  });

  it('keeps what someone else changed meanwhile in a field the person did not touch', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await change('mitigations-field-name', 'Renamed');
    await rerender({
      mitigations: [
        mitigation('M-01', 'T-01', { description: 'Added by someone else', riskReduction: 80 }),
      ],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(onchange.mock.calls[0][0][0]).toMatchObject({
      name: 'Renamed',
      description: 'Added by someone else',
      riskReduction: 80,
    });
  });

  it('writes a field the person left alone exactly as a newer list holds it', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await change('mitigations-field-name', 'Renamed');
    await rerender({
      mitigations: [mitigation('M-01', 'T-01', { description: '\n  New details\n' })],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(onchange.mock.calls[0][0][0]).toMatchObject({
      name: 'Renamed',
      description: '\n  New details\n',
    });
  });

  it('tells a field that both changed to different values, and applies nothing', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await change('mitigations-field-name', 'Mine');
    await rerender({
      mitigations: [mitigation('M-01', 'T-01', { name: 'Theirs' })],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(screen.getByTestId('mitigations-dialog-note')).toHaveTextContent(
      'Someone else changed Name while you edited it',
    );
    expect(onchange).not.toHaveBeenCalled();
  });

  it('applies a changed countermeasure on the save key, as its apply act does, with the checks of the fields', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    const dialog = editorOf('mitigations-field-name');
    await waitFor(() =>
      expect(screen.getByTestId('mitigations-apply')).toHaveAttribute(
        'aria-keyshortcuts',
        'Meta+S Control+S',
      ),
    );
    // A name the schema refuses: the key runs the act, and the act refuses it as a click does.
    await change('mitigations-field-name', 'x'.repeat(201));
    await fireEvent.keyDown(screen.getByTestId('mitigations-field-name'), SAVE_KEY);
    expect(screen.getByText('This text is too long.')).toBeInTheDocument();
    expect(onchange).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute('open');

    await change('mitigations-field-name', 'Renamed');
    await fireEvent.keyDown(screen.getByTestId('mitigations-field-name'), {
      key: 's',
      metaKey: true,
    });
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange.mock.calls[0][0][0]).toMatchObject({ id: 'M-01', name: 'Renamed' });
    // The key saved without asking: the editor closed and no discard question was drawn.
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
  });

  it('asks before Escape closes a changed countermeasure, while an unchanged one closes at once', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    const unchanged = editorOf('mitigations-field-name');
    // Unchanged: Escape stays the browser's own close request, and Cancel closes without asking.
    expect(
      await fireEvent.keyDown(screen.getByTestId('mitigations-field-name'), { key: 'Escape' }),
    ).toBe(true);
    await fireEvent.click(screen.getByTestId('mitigations-cancel'));
    await waitFor(() => expect(unchanged).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();

    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    const dialog = editorOf('mitigations-field-name');
    await change('mitigations-field-issues', 'OPS-7');
    expect(
      await fireEvent.keyDown(screen.getByTestId('mitigations-field-issues'), { key: 'Escape' }),
    ).toBe(false);
    const keep = await within(dialog).findByTestId('dialog-discard-keep');
    await waitFor(() => expect(keep).toHaveFocus());
    await fireEvent.click(keep);
    await waitFor(() => expect(keep.closest('dialog')).not.toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByTestId('mitigations-field-issues')).toHaveValue('OPS-7');
    expect(onchange).not.toHaveBeenCalled();
  });

  it.each([
    ['en', 'Someone else changed Name and Description while you edited it'],
    ['de', 'Jemand anderes hat Name und Beschreibung geändert, während Sie daran gearbeitet haben'],
  ] as const)(
    'names the fields both changed as a list of the language, in %s',
    async (locale, text) => {
      const onchange = vi.fn();
      const { rerender } = renderCountermeasures({
        mitigations: [mitigation('M-01', 'T-01')],
        threats: [threat('T-01')],
        onchange,
      });
      await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
      await change('mitigations-field-name', 'Mine');
      await change('mitigations-field-description', 'My details');
      await rerender({
        mitigations: [mitigation('M-01', 'T-01', { name: 'Theirs', description: 'Their details' })],
        threats: [threat('T-01')],
        onchange,
      });
      // The note is written in the language the app shows when the dialog is applied.
      currentLocale.set(locale);
      messagesStore.set(mockMessages(locale));
      await fireEvent.click(screen.getByTestId('mitigations-apply'));
      expect(screen.getByTestId('mitigations-dialog-note')).toHaveTextContent(text);
      expect(onchange).not.toHaveBeenCalled();
    },
  );

  it('does not apply a dialog to, or remove, a different countermeasure that got the id', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await change('mitigations-field-name', 'Mine');
    await rerender({ mitigations: [], threats: [threat('T-01')], onchange });
    await rerender({
      mitigations: [mitigation('M-01', 'T-01', { name: 'Another one' })],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(screen.getByTestId('mitigations-dialog-note')).toHaveTextContent(
      'Someone else removed this countermeasure',
    );
    await fireEvent.click(screen.getByTestId('mitigations-cancel'));
    // The name was changed: the editor asks before the change is given up.
    await fireEvent.click(await screen.findByTestId('dialog-discard-confirm'));

    await fireEvent.click(screen.getByRole('button', { name: 'Remove M-01' }));
    await rerender({ mitigations: [], threats: [threat('T-01')], onchange });
    expect(screen.getByTestId('mitigations-remove-gone')).toBeInTheDocument();
    expect(screen.queryByTestId('mitigations-remove-confirm')).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('keeps the prompt on the countermeasure it asked about when a newer list reorders the rows', async () => {
    const onchange = vi.fn();
    const { rerender } = renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01'), mitigation('M-02', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove M-01' }));
    await rerender({
      mitigations: [mitigation('M-02', 'T-01'), mitigation('M-01', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    expect(screen.getByRole('dialog')).toHaveTextContent('M-01, Countermeasure M-01');
    await fireEvent.click(screen.getByTestId('mitigations-remove-confirm'));
    expect(onchange.mock.calls[0][0].map((entry: OtmMitigation) => entry.id)).toEqual(['M-02']);
  });

  it('draws an issue a countermeasure names twice once: a chip is keyed by its issue', () => {
    renderCountermeasures({
      mitigations: [
        mitigation('M-01', 'T-01', {
          attributes: { threat: 'T-01', issues: ['OPS-7', 'OPS-8', 'OPS-7'] },
        }),
      ],
      threats: [threat('T-01')],
      readonly: true,
    });
    const row = screen.getByTestId('mitigation-M-01').closest('tr') as HTMLElement;
    expect(within(row).getAllByText('OPS-7')).toHaveLength(1);
    expect(within(row).getAllByText('OPS-8')).toHaveLength(1);
  });

  it('keeps an issue id that holds a separator when the person left the issue field alone', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [
        mitigation('M-01', 'T-01', {
          attributes: { threat: 'T-01', issues: ['OPS 123', 'SEC,42'] },
        }),
      ],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit M-01' }));
    await change('mitigations-field-name', 'Renamed');
    await fireEvent.click(screen.getByTestId('mitigations-apply'));
    expect(onchange.mock.calls[0][0][0].attributes.issues).toEqual(['OPS 123', 'SEC,42']);
  });

  it('moves, removes after asking, and shows the refusal at the row', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01'), mitigation('M-02', 'T-01')],
      threats: [threat('T-01')],
      errors: { 1: { attributes: 'REFERENCE_NOT_FOUND' } },
      onchange,
    });
    expect(screen.getByTestId('mitigations-errors')).toHaveTextContent(
      'Row 2: This reference leads nowhere.',
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Remove M-02' }));
    expect(screen.getByText(/M-02, Countermeasure M-02, leaves this model/)).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('mitigations-remove-cancel'));
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove M-02' }));
    await fireEvent.click(screen.getByTestId('mitigations-remove-confirm'));
    expect(onchange.mock.calls[0][0].map((entry: OtmMitigation) => entry.id)).toEqual(['M-01']);
  });

  it('moves a countermeasure down', async () => {
    const onchange = vi.fn();
    renderCountermeasures({
      mitigations: [mitigation('M-01', 'T-01'), mitigation('M-02', 'T-01')],
      threats: [threat('T-01')],
      onchange,
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Move down, M-01' }));
    expect(onchange.mock.calls[0][0].map((entry: OtmMitigation) => entry.id)).toEqual([
      'M-02',
      'M-01',
    ]);
  });
});

describe('ThreatDiffValue', () => {
  it('reads a threat as the approver wants it: the name, the status, the numbers, the kinds and the risk', () => {
    renderDiff({
      list: 'threats',
      entry: threat('T-07', {
        categories: ['Spoofing', 'Information Disclosure'],
        attributes: { status: 'accepted', transferred: 'isms-register:risk/R-009' },
      }),
    });
    const entry = screen.getByTestId('diff-entry');
    expect(entry).toHaveTextContent('Threat T-07');
    expect(entry).toHaveTextContent('Accepted');
    expect(entry).toHaveTextContent('Likelihood: 10, Impact: 20');
    expect(entry).toHaveTextContent('Spoofing and Information disclosure');
    expect(entry).toHaveTextContent('Transferred to risk R-009');
  });

  it('reads the kinds of a threat as a list of German', () => {
    currentLocale.set('de');
    messagesStore.set(mockMessages('de'));
    renderDiff({
      list: 'threats',
      entry: threat('T-07', { categories: ['Spoofing', 'Information Disclosure'] }),
    });
    expect(screen.getByTestId('diff-entry')).toHaveTextContent(
      'Identitätsvortäuschung und Informationspreisgabe',
    );
  });

  it('reads a countermeasure with its threat, its status and its issues', () => {
    renderDiff({
      list: 'mitigations',
      entry: mitigation('M-01', 'T-03', {
        attributes: { threat: 'T-03', status: 'planned', issues: ['A-1', 'A-2'] },
      }),
    });
    const entry = screen.getByTestId('diff-entry');
    expect(entry).toHaveTextContent('Treats T-03');
    expect(entry).toHaveTextContent('Planned');
    expect(entry).toHaveTextContent('Issues: A-1, A-2');
  });

  it('reads the description of a threat and of a countermeasure and the risk reduction of a countermeasure', () => {
    const { unmount } = renderDiff({
      list: 'threats',
      entry: threat('T-01', { description: 'Only this changed' }),
    });
    expect(screen.getByTestId('diff-entry')).toHaveTextContent('Description: Only this changed');
    unmount();
    renderDiff({
      list: 'mitigations',
      entry: mitigation('M-01', 'T-03', { riskReduction: 90, description: 'Seen in release' }),
    });
    const entry = screen.getByTestId('diff-entry');
    expect(entry).toHaveTextContent('Risk reduction: 90');
    expect(entry).toHaveTextContent('Description: Seen in release');
  });

  it('shows no description line for an entry that has none', () => {
    renderDiff({ list: 'threats', entry: threat('T-01') });
    expect(screen.getByTestId('diff-entry')).not.toHaveTextContent('Description');
  });

  it('reads a countermeasure without a status, and an entry that is gone', () => {
    const { unmount } = renderDiff({
      list: 'mitigations',
      entry: mitigation('M-01', 'T-03'),
    });
    expect(screen.getByTestId('diff-entry')).toHaveTextContent('Not stated');
    unmount();
    renderDiff({ list: 'threats', entry: null });
    expect(screen.getByTestId('diff-entry')).toHaveTextContent('Removed in this version');
  });
});

describe('the table of the form kit, named by its page', () => {
  it('names the acts of a row by its id and the act that adds one by its words', async () => {
    const { default: DataTable } = await import('../../forms/DataTable.svelte');
    const { createRawSnippet } = await import('svelte');
    render(DataTable, {
      caption: 'Things',
      columns: [{ key: 'a', label: 'A' }],
      rowCount: 2,
      empty: 'None',
      addLabel: 'Add a thing',
      rowName: (row: number) => `Thing ${row + 1}`,
      cell: createRawSnippet(() => ({ render: () => '<span>x</span>' })),
    });
    for (const name of [
      'Add a thing',
      'Edit Thing 1',
      'Remove Thing 2',
      'Move down, Thing 1',
      'Move up, Thing 2',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });
});
