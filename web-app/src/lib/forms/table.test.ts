import { fireEvent, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { field, last, open } from './formHarness';
import type { JsonObject } from './schema';
import { CLEAN_NOTE, useMessages } from './testkit';
import { LEA_BRANDT } from '../test/personIds';

/** The watchers of the row editor a test started; each stops after the test. */
const watchers: MutationObserver[] = [];

afterEach(() => {
  for (const watcher of watchers.splice(0)) watcher.disconnect();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Changes the fields of each row editor as soon as it is drawn, before the dialog moves the focus a tick later: no
 * schema of the fixtures draws a control disabled or a field hidden or inert, so the test makes real ones in the DOM.
 *
 * @param change what is done to the element of the row's fields
 */
function whenEditorDrawn(change: (fields: HTMLElement) => void): void {
  const changed = new WeakSet<Element>();
  const watcher = new MutationObserver(() => {
    for (const fields of document.querySelectorAll<HTMLElement>('.editor__fields')) {
      if (changed.has(fields)) continue;
      changed.add(fields);
      change(fields);
    }
  });
  watcher.observe(document.body, { childList: true, subtree: true });
  watchers.push(watcher);
}

/** @returns the field of a pointer of a row */
function fieldOf(fields: HTMLElement, pointer: string): HTMLElement {
  return fields.querySelector<HTMLElement>(`.field[data-pointer="${pointer}"]`)!;
}

/** @returns the rows of a table as the texts of their cells */
function cells(table: HTMLElement): string[][] {
  return [...table.querySelectorAll('tbody tr')].map((row) =>
    [...row.querySelectorAll('td:not(.table__actions)')].map(
      (cell) => cell.textContent?.trim() ?? '',
    ),
  );
}

/** @returns the table of a pointer */
function table(pointer: string): HTMLElement {
  return screen.getByTestId(`table-${pointer.replaceAll('/', '-')}`);
}

/**
 * Picks a person in a person field of a row editor the way a person does: types part of the name into the combobox and
 * chooses the option.
 *
 * @param dialog the row editor
 * @param label the label of the person field
 * @param typed what is typed
 * @param option the name of the option to choose
 */
async function pickPerson(
  dialog: HTMLElement,
  label: RegExp,
  typed: string,
  option: RegExp,
): Promise<void> {
  const input = within(dialog).getByRole('combobox', { name: label });
  await fireEvent.input(input, { target: { value: typed } });
  await fireEvent.click(await within(dialog).findByRole('option', { name: option }));
}

/** @returns the dialog of the row editor */
async function editor(name: RegExp | string): Promise<HTMLElement> {
  return screen.findByRole('dialog', { name });
}

describe('DataTable with a row editor (AUN-WEB-4, Choosing the Component, rule 13)', () => {
  it('shows the first four properties as columns, with the values as text', async () => {
    await open('test-note', { ...CLEAN_NOTE });
    const actions = table('/actions');
    expect(
      [...actions.querySelectorAll('thead th')].map((heading) => heading.textContent?.trim()),
    ).toEqual(['What', 'Who', 'Due on', 'Done', 'Actions for the row']);
    await waitFor(() =>
      expect(cells(actions)).toEqual([
        ['Write the rotation runbook', 'Jordan Weber', 'Dec 15, 2026', 'No'],
        ['Rotate the staging keys', 'Sam Okafor', 'Dec 1, 2026', 'Yes'],
      ]),
    );
  });

  it('names the add act by the words of its table, and by the pattern with its label where the table has none', async () => {
    // `test-note` has words of its own for its actions (`category.test-note.note.field.actions.add`).
    const note = await open('test-note', { ...CLEAN_NOTE });
    expect(within(table('/actions')).getByRole('button', { name: 'Add action' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Add row/ })).toBeNull();
    note.unmount();

    // `form-sections` has none: each table shows the pattern with its own label, so no two acts read the same.
    await open('form-sections');
    const names = ['/scope/reviewers', '/scope/tags', '/scope/levels'].map(
      (pointer) => within(table(pointer)).getByRole('button', { name: /^Add/ }).textContent,
    );
    expect(names.map((name) => name?.trim())).toEqual([
      'Add row: Reviewers',
      'Add row: Tags',
      'Add row: Levels',
    ]);
    expect(screen.queryByRole('button', { name: 'Add row' })).toBeNull();
  });

  it('lets a long add text take a second line, so the act never stands past a narrow record', async () => {
    // "Gruppe betroffener Personen hinzufügen" is wider than the record of a phone of 320 px (mobile.spec.js).
    const note = await open('test-note', { ...CLEAN_NOTE });
    const add = within(table('/actions')).getByRole('button', { name: 'Add action' });
    expect(add).toHaveClass('btn--wrap');
    note.unmount();
  });

  it('names the add act in German the same two ways', async () => {
    const note = await open('test-note', { ...CLEAN_NOTE });
    useMessages('de');
    expect(
      await within(table('/actions')).findByRole('button', { name: 'Maßnahme hinzufügen' }),
    ).toBeVisible();
    note.unmount();

    await open('form-sections');
    useMessages('de');
    expect(
      await within(table('/scope/reviewers')).findByRole('button', {
        name: 'Zeile hinzufügen: Prüfende',
      }),
    ).toBeVisible();
  });

  it('names the acts of a row by the row and its table, so two tables of a form offer no two acts of one name', async () => {
    await open('form-sections', {
      scope: { tags: ['a', 'b'], levels: [1, 2] },
    });
    for (const [pointer, label] of [
      ['/scope/tags', 'Tags'],
      ['/scope/levels', 'Levels'],
    ] as const) {
      const acts = within(table(pointer));
      expect(acts.getByRole('button', { name: `Edit row 2 of ${label}` })).toBeVisible();
      expect(acts.getByRole('button', { name: `Remove row 2 of ${label}` })).toBeVisible();
      expect(acts.getByRole('button', { name: `Move up, row 2 of ${label}` })).toBeVisible();
      expect(acts.getByRole('button', { name: `Move down, row 1 of ${label}` })).toBeVisible();
    }
    // Every act of the form has a name of its own.
    const all = screen
      .getAllByRole('button')
      .map((act) => act.getAttribute('aria-label') ?? act.textContent?.trim());
    const rowActs = all.filter((name) => /row \d+ of /.test(name ?? ''));
    expect(new Set(rowActs).size).toBe(rowActs.length);
    expect(rowActs.length).toBeGreaterThanOrEqual(8);
  });

  it('says that there are no rows, and adds the first one in the editor', async () => {
    const { onchange } = await open('test-note');
    const actions = table('/actions');
    expect(actions).toHaveTextContent('No rows yet.');
    await fireEvent.click(within(actions).getByRole('button', { name: 'Add action' }));
    const dialog = await editor('Actions: new row');
    await fireEvent.input(within(dialog).getByLabelText(/^What/), {
      target: { value: 'Write it' },
    });
    await fireEvent.input(within(dialog).getByLabelText(/^Due on/), {
      target: { value: '2026-12-15' },
    });
    await fireEvent.click(within(dialog).getByRole('switch', { name: 'Done' }));
    // Nothing is in the form until the row is added to the list.
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange)).toEqual({
      actions: [{ what: 'Write it', due: '2026-12-15', done: true }],
    });
    await waitFor(() =>
      expect(cells(actions)).toEqual([['Write it', '–No value', 'Dec 15, 2026', 'Yes']]),
    );
  });

  it('marks the mandatory property of a row, and picks a person in the editor', async () => {
    const { onchange } = await open('test-note', { actions: [] });
    await fireEvent.click(within(table('/actions')).getByRole('button', { name: 'Add action' }));
    const dialog = await editor('Actions: new row');
    expect(within(dialog).getByLabelText(/^What/).closest('.field')).toHaveTextContent('required');
    await pickPerson(dialog, /^Who/, 'Lea', /Lea Brandt/);
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange)).toEqual({ actions: [{ who: LEA_BRANDT }] });
  });

  it('edits a copy of the row and changes the form only when the changes are applied', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    const what = within(dialog).getByLabelText(/^What/) as HTMLInputElement;
    expect(what.value).toBe('Rotate the staging keys');
    await fireEvent.input(what, { target: { value: 'Rotate the production keys' } });
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    expect(last(onchange).actions).toEqual([
      (CLEAN_NOTE.actions as JsonObject[])[0],
      {
        ...((CLEAN_NOTE.actions as JsonObject[])[1] as object),
        what: 'Rotate the production keys',
      },
    ]);
  });

  it('puts the focus in the first field of the row when the editor opens', async () => {
    await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    await waitFor(() => expect(within(dialog).getByLabelText(/^What/)).toHaveFocus());
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await fireEvent.click(within(table('/actions')).getByRole('button', { name: 'Add action' }));
    const added = await editor('Actions: new row');
    await waitFor(() => expect(within(added).getByLabelText(/^What/)).toHaveFocus());
  });

  it('puts the focus on the first control of the row that can take it, past a disabled one', async () => {
    whenEditorDrawn((fields) => {
      const what = fieldOf(fields, '/what').querySelector('input')!;
      what.disabled = true;
    });
    await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    expect(within(dialog).getByLabelText(/^What/)).toBeDisabled();
    // The next field is the person field; its first control is the chip of the held person, before the input.
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Remove Sam Okafor' })).toHaveFocus(),
    );
  });

  it.each(['hidden', 'inert'])(
    'puts the focus past a control inside a %s ancestor',
    async (attribute) => {
      whenEditorDrawn((fields) => fieldOf(fields, '/what').setAttribute(attribute, ''));
      await open('test-note', { ...CLEAN_NOTE });
      await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
      const dialog = await editor('Actions: row 2');
      expect(fieldOf(dialog, '/what')).toHaveAttribute(attribute);
      // The next field is the person field; its first control is the chip of the held person, before the input.
      await waitFor(() =>
        expect(within(dialog).getByRole('button', { name: 'Remove Sam Okafor' })).toHaveFocus(),
      );
    },
  );

  it('gives no field of the row the focus when none can take it', async () => {
    whenEditorDrawn((fields) => {
      for (const control of fields.querySelectorAll<HTMLButtonElement>(
        'input, select, textarea, button',
      )) {
        control.disabled = true;
      }
    });
    await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    const fields = dialog.querySelector('.editor__fields') as HTMLElement;
    // The focus moves after the dialog is drawn: give it that time, then no field may hold it.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(fields.contains(document.activeElement)).toBe(false);
  });

  it('asks before a removal in the layout of a danger confirmation: the way out first, then the danger act', async () => {
    await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove row 1 of Actions' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remove row 1 of Actions?' });
    const acts = [...(dialog.querySelector('.confirm__acts')?.querySelectorAll('button') ?? [])];
    expect(acts.map((act) => act.textContent?.trim())).toEqual(['Cancel', 'Remove row']);
    expect(acts[0]).toHaveClass('btn--secondary');
    expect(acts[1]).toHaveClass('btn--danger');
  });

  it('leaves the row as it was when the editor is cancelled', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const dialog = await editor('Actions: row 1');
    await fireEvent.input(within(dialog).getByLabelText(/^What/), { target: { value: 'Changed' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    // A changed row asks before it is closed; discarding the changes closes it.
    await fireEvent.click(await screen.findByTestId('dialog-discard-confirm'));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const again = await editor('Actions: row 1');
    expect((within(again).getByLabelText(/^What/) as HTMLInputElement).value).toBe(
      'Write the rotation runbook',
    );
  });

  it('moves a row up or down, and offers no move beyond the ends', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    expect(screen.queryByRole('button', { name: 'Move up, row 1 of Actions' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Move down, row 2 of Actions' })).toBeNull();
    // The place of a move a row does not have stays empty, so the acts of every row stand in the same columns.
    const gaps = table('/actions').querySelectorAll('.table__move-gap');
    expect(gaps).toHaveLength(2);
    for (const gap of gaps) expect(gap).toHaveAttribute('aria-hidden', 'true');
    await fireEvent.click(screen.getByRole('button', { name: 'Move down, row 1 of Actions' }));
    expect((last(onchange).actions as { what: string }[]).map((row) => row.what)).toEqual([
      'Rotate the staging keys',
      'Write the rotation runbook',
    ]);
    // The focus followed the row to its place and stays on an act that exists there.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Move up, row 2 of Actions' })).toHaveFocus(),
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Move up, row 2 of Actions' }));
    expect((last(onchange).actions as { what: string }[]).map((row) => row.what)).toEqual([
      'Write the rotation runbook',
      'Rotate the staging keys',
    ]);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Move down, row 1 of Actions' })).toHaveFocus(),
    );
  });

  it('asks before it removes a row, and removes it when told', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove row 1 of Actions' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remove row 1 of Actions?' });
    expect(dialog).toHaveTextContent('Versions already saved stay as they are.');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole('button', { name: 'Remove row 1 of Actions' }));
    const again = await screen.findByRole('dialog', { name: 'Remove row 1 of Actions?' });
    await fireEvent.click(within(again).getByRole('button', { name: 'Remove row' }));
    expect(last(onchange).actions).toEqual([(CLEAN_NOTE.actions as JsonObject[])[1]]);
    // The row the focus came from is gone: it moves on to the row that took its place.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Edit row 1 of Actions' })).toHaveFocus(),
    );
  });

  it('writes nothing when the row it was opened on is no longer where it was', async () => {
    const rows = (CLEAN_NOTE.actions as JsonObject[]).concat({ what: 'Third' });
    const { onchange, rerender } = await open('test-note', { ...CLEAN_NOTE, actions: rows });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    await fireEvent.input(within(dialog).getByLabelText(/^What/), { target: { value: 'Edited' } });
    // Another change drops the first row while the editor is open: index 1 now holds the third row.
    await rerender({ value: { ...CLEAN_NOTE, actions: rows.slice(1) } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    expect(onchange).not.toHaveBeenCalled();
    expect(cells(table('/actions')).map((row) => row[0])).toEqual([
      'Rotate the staging keys',
      'Third',
    ]);
  });

  it('adds no row to a list that became full while the editor was open', async () => {
    const rows = ['p-1', 'p-2', 'p-3', 'p-4'];
    const { onchange, rerender } = await open('form-sections', { scope: { reviewers: rows } });
    await fireEvent.click(
      within(table('/scope/reviewers')).getByRole('button', { name: 'Add row: Reviewers' }),
    );
    const dialog = await editor('Reviewers: new row');
    await pickPerson(dialog, /^Reviewers/, 'Lea', /Lea Brandt/);
    await rerender({ value: { scope: { reviewers: [...rows, 'p-5'] } } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(onchange).not.toHaveBeenCalled();
  });

  it('removes no row when the row asked about is gone or the list would fall below its minimum', async () => {
    const { onchange, rerender } = await open('form-validation', {
      checks: [{ name: 'a' }, { name: 'b' }],
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove row 2 of Checks' }));
    const dialog = await screen.findByRole('dialog', { name: /Remove row 2/ });
    await rerender({ value: { checks: [{ name: 'b' }] } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Remove row' }));
    expect(onchange).not.toHaveBeenCalled();
    expect(cells(table('/checks'))).toEqual([['b', '–No value']]);
  });

  it('keeps a table of no rows as an empty list once the last row is removed', async () => {
    const { onchange } = await open('test-note', { actions: [{ what: 'one' }] });
    await fireEvent.click(screen.getByRole('button', { name: 'Remove row 1 of Actions' }));
    await fireEvent.click(
      within(await screen.findByRole('dialog', { name: /Remove row 1/ })).getByRole('button', {
        name: 'Remove row',
      }),
    );
    expect(last(onchange)).toEqual({ actions: [] });
  });

  it('stays in view and says why when the list is full, and keeps the rows it must keep', async () => {
    await open('form-sections', { scope: { reviewers: ['p-1', 'p-2', 'p-3', 'p-4', 'p-5'] } });
    const add = within(table('/scope/reviewers')).getByRole('button', {
      name: 'Add row: Reviewers',
    });
    expect(add).toHaveAttribute('aria-disabled', 'true');
    expect(add).toHaveAccessibleDescription('At most 5 rows.');
    await fireEvent.click(add);
    expect(screen.queryByRole('dialog', { name: /Reviewers/ })).toBeNull();
  });

  it('offers no removal below minItems and says why', async () => {
    const { onchange } = await open('form-validation', { checks: [{ name: 'ok' }] });
    expect(screen.queryByRole('button', { name: 'Remove row 1 of Checks' })).toBeNull();
    expect(table('/checks')).toHaveTextContent('At least one row must stay.');
    await fireEvent.click(
      within(table('/checks')).getByRole('button', { name: 'Add row: Checks' }),
    );
    const dialog = await editor('Checks: new row');
    await fireEvent.input(within(dialog).getByLabelText(/^Name/), { target: { value: 'second' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange).checks).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Remove row 1 of Checks' })).toBeInTheDocument();
  });

  it('edits a list of scalars as a table of one column', async () => {
    const { onchange } = await open('form-sections', { scope: { tags: ['alpha'] } });
    const tags = table('/scope/tags');
    expect(cells(tags)).toEqual([['alpha']]);
    await fireEvent.click(within(tags).getByRole('button', { name: 'Add row: Tags' }));
    const dialog = await editor('Tags: new row');
    await fireEvent.input(within(dialog).getByLabelText(/^Tags/), { target: { value: 'beta' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange)).toEqual({ scope: { tags: ['alpha', 'beta'] } });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Tags' }));
    const editing = await editor('Tags: row 1');
    await fireEvent.input(within(editing).getByLabelText(/^Tags/), { target: { value: 'gamma' } });
    await fireEvent.click(within(editing).getByRole('button', { name: 'Apply changes' }));
    expect(last(onchange)).toEqual({ scope: { tags: ['gamma', 'beta'] } });
  });

  it('keeps the row of a list of scalars that is emptied in the editor', async () => {
    const { onchange } = await open('form-sections', { scope: { tags: ['alpha', 'beta'] } });
    await fireEvent.click(screen.getAllByRole('button', { name: 'Edit row 2 of Tags' })[0]);
    const dialog = await editor('Tags: row 2');
    await fireEvent.input(within(dialog).getByLabelText(/^Tags/), { target: { value: '' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    expect(onchange).not.toHaveBeenCalled();
  });

  it('adds nothing when the row of a list of scalars is left empty', async () => {
    const { onchange } = await open('form-sections', { scope: { tags: ['alpha'] } });
    await fireEvent.click(
      within(table('/scope/tags')).getByRole('button', { name: 'Add row: Tags' }),
    );
    const dialog = await editor('Tags: new row');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(onchange).not.toHaveBeenCalled();
  });

  it('picks an entry of a closed list in the editor of a list of enum values', async () => {
    const { onchange } = await open('form-sections', {});
    await fireEvent.click(
      within(table('/scope/levels')).getByRole('button', { name: 'Add row: Levels' }),
    );
    const dialog = await editor('Levels: new row');
    await fireEvent.change(within(dialog).getByLabelText(/^Levels/), { target: { value: '2' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(last(onchange)).toEqual({ scope: { levels: ['high'] } });
    expect(cells(table('/scope/levels'))).toEqual([['High']]);
  });

  it('shows an array of scalars inside a row as a column and keeps it unchanged when another field is edited', async () => {
    const rows = [{ label: 'one', weight: 3, attachments: ['a.pdf', 'b.pdf'] }];
    const { onchange } = await open('form-sections', { rows });
    expect(cells(table('/rows'))).toEqual([['one', '3', 'a.pdf and b.pdf']]);
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Rows' }));
    const dialog = await editor('Rows: row 1');
    expect(within(table('/attachments')).getByText('a.pdf')).toBeInTheDocument();
    await fireEvent.input(within(dialog).getByLabelText(/^Label/), { target: { value: 'two' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    expect(last(onchange).rows).toEqual([
      { label: 'two', weight: 3, attachments: ['a.pdf', 'b.pdf'] },
    ]);
  });

  it('edits the array of scalars inside a row as a table of one column, one level deep', async () => {
    const rows = [{ label: 'one', attachments: ['a.pdf', 'b.pdf'] }];
    const { onchange } = await open('form-sections', { rows });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Rows' }));
    const dialog = await editor('Rows: row 1');
    const list = within(dialog).getByTestId('table--attachments');
    expect(cells(list)).toEqual([['a.pdf'], ['b.pdf']]);
    // A row of the list is added in a dialog of its own over a copy; nothing reaches the form before the row is applied.
    await fireEvent.click(within(list).getByRole('button', { name: 'Add row: Attachments' }));
    const inner = await editor('Attachments: new row');
    await fireEvent.input(within(inner).getByLabelText(/^Attachments/), {
      target: { value: 'c.pdf' },
    });
    await fireEvent.click(within(inner).getByRole('button', { name: 'Add to the list' }));
    expect(cells(list)).toEqual([['a.pdf'], ['b.pdf'], ['c.pdf']]);
    expect(onchange).not.toHaveBeenCalled();
    // A row of the list is removed after the question, and the row is applied with what is left.
    await fireEvent.click(
      within(list).getByRole('button', { name: 'Remove row 1 of Attachments' }),
    );
    const asked = await screen.findByRole('dialog', { name: /Remove row 1 of Attachments/ });
    await fireEvent.click(within(asked).getByRole('button', { name: 'Remove row' }));
    expect(cells(list)).toEqual([['b.pdf'], ['c.pdf']]);
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    expect(last(onchange).rows).toEqual([{ label: 'one', attachments: ['b.pdf', 'c.pdf'] }]);
  });

  it('shows the error of the browser in the row editor only once its field is left', async () => {
    await open('form-sections', { scope: { tags: ['a'] } });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Tags' }));
    const dialog = await editor('Tags: row 1');
    const tag = within(dialog).getByLabelText(/^Tags/);
    await fireEvent.input(tag, { target: { value: 'x'.repeat(31) } });
    expect(dialog).not.toHaveTextContent('This text is too long.');
    await fireEvent.focusOut(tag);
    expect(dialog).toHaveTextContent('This text is too long.');
    await fireEvent.input(tag, { target: { value: 'short' } });
    expect(dialog).not.toHaveTextContent('This text is too long.');
  });

  it('shows the error of the browser in the row editor, without a leave, once a transition is refused', async () => {
    const { rerender } = await open('form-sections', { scope: { tags: ['a'] } });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Tags' }));
    const dialog = await editor('Tags: row 1');
    await fireEvent.input(within(dialog).getByLabelText(/^Tags/), {
      target: { value: 'x'.repeat(31) },
    });
    expect(dialog).not.toHaveTextContent('This text is too long.');
    // The form refuses to go on while the row editor is open: every error shows, the row's too, and the editor stays.
    await rerender({ showMissing: true });
    await waitFor(() => expect(dialog).toHaveTextContent('This text is too long.'));
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/^Tags/)).toHaveValue('x'.repeat(31));
  });

  it('counts applying a row as leaving every field of it, so the row is flagged at the table', async () => {
    await open('form-sections', { scope: { tags: ['a', 'b'] } });
    const tags = table('/scope/tags');
    await fireEvent.click(within(tags).getAllByRole('button', { name: 'Edit row 1 of Tags' })[0]);
    const dialog = await editor('Tags: row 1');
    await fireEvent.input(within(dialog).getByLabelText(/^Tags/), {
      target: { value: 'x'.repeat(31) },
    });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Apply changes' }));
    await waitFor(() => expect(within(tags).getByTestId('row-error-0')).toBeInTheDocument());
    expect(within(tags).queryByTestId('row-error-1')).toBeNull();
  });

  it('applies a changed row on the save key, as its apply act does', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 2 of Actions' }));
    const dialog = await editor('Actions: row 2');
    const apply = within(dialog).getByRole('button', { name: 'Apply changes' });
    await waitFor(() => expect(apply).toHaveAttribute('aria-keyshortcuts', 'Meta+S Control+S'));
    const what = within(dialog).getByLabelText(/^What/);
    await fireEvent.input(what, { target: { value: 'Rotate the production keys' } });
    await fireEvent.keyDown(what, { key: 's', ctrlKey: true });
    expect(onchange).toHaveBeenCalledTimes(1);
    expect((last(onchange).actions as JsonObject[])[1]).toEqual({
      ...((CLEAN_NOTE.actions as JsonObject[])[1] as object),
      what: 'Rotate the production keys',
    });
    // The key saved without asking: the editor closed and no discard question was drawn.
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
  });

  it('asks before Escape closes a changed row, and keeps the draft when the person keeps editing', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const dialog = await editor('Actions: row 1');
    const what = within(dialog).getByLabelText(/^What/) as HTMLInputElement;
    await fireEvent.input(what, { target: { value: 'Changed' } });
    await fireEvent.keyDown(what, { key: 'Escape' });
    const keep = await within(dialog).findByTestId('dialog-discard-keep');
    await waitFor(() => expect(keep).toHaveFocus());
    await fireEvent.click(keep);
    await waitFor(() => expect(keep.closest('dialog')).not.toHaveAttribute('open'));
    expect(dialog).toHaveAttribute('open');
    expect(what.value).toBe('Changed');
    expect(onchange).not.toHaveBeenCalled();
  });

  it('closes an unchanged row at once, by its Cancel act and by its close button', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const dialog = await editor('Actions: row 1');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const again = await editor('Actions: row 1');
    await fireEvent.click(within(again).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(again).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('closes a row at once when a changed value was put back', async () => {
    const { onchange } = await open('test-note', { ...CLEAN_NOTE });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Actions' }));
    const dialog = await editor('Actions: row 1');
    const what = within(dialog).getByLabelText(/^What/) as HTMLInputElement;
    const original = what.value;
    await fireEvent.input(what, { target: { value: 'Changed' } });
    await fireEvent.input(what, { target: { value: original } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(screen.queryByTestId('dialog-discard-keep')).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('leaves the save key to the inner row editor when one stands inside another', async () => {
    const rows = [{ label: 'one', attachments: ['a.pdf'] }];
    const { onchange } = await open('form-sections', { rows });
    await fireEvent.click(screen.getByRole('button', { name: 'Edit row 1 of Rows' }));
    const outer = await editor('Rows: row 1');
    await fireEvent.input(within(outer).getByLabelText(/^Label/), { target: { value: 'two' } });
    const list = within(outer).getByTestId('table--attachments');
    await fireEvent.click(within(list).getByRole('button', { name: 'Add row: Attachments' }));
    const inner = await editor('Attachments: new row');
    const attachment = within(inner).getByLabelText(/^Attachments/);
    await fireEvent.input(attachment, { target: { value: 'b.pdf' } });
    await fireEvent.keyDown(attachment, { key: 's', metaKey: true });
    // The inner editor applied its row into the outer one's copy; the outer editor stays open, the form unchanged.
    expect(cells(list)).toEqual([['a.pdf'], ['b.pdf']]);
    expect(outer).toHaveAttribute('open');
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.keyDown(within(outer).getByLabelText(/^Label/), { key: 's', ctrlKey: true });
    expect(last(onchange).rows).toEqual([{ label: 'two', attachments: ['a.pdf', 'b.pdf'] }]);
  });

  it('shows what no component edits as plain data and never changes it', async () => {
    const { onchange } = await open('form-sections', {
      name: 'x',
      variant: 7,
      matrix: [
        [1, 2],
        [3, 4],
      ],
    });
    const variant = screen.getByText('Variant').closest('.field') as HTMLElement;
    expect(variant).toHaveTextContent('7');
    expect(variant).toHaveTextContent('Shown as it is stored. This form does not change it.');
    expect(screen.getByText('Matrix').closest('.field')).toHaveTextContent('[');
    await fireEvent.input(field('Name'), { target: { value: 'y' } });
    expect(last(onchange)).toEqual({
      name: 'y',
      variant: 7,
      matrix: [
        [1, 2],
        [3, 4],
      ],
    });
  });
});
