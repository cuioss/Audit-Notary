import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// SvelteKit reads the options of a link here when it is clicked; the package exports no such entry, so the test reads the
// file of the installed version itself.
// @ts-expect-error -- the file is plain JavaScript that SvelteKit ships without a declaration of its own
import { get_router_options } from '../../../../node_modules/@sveltejs/kit/src/runtime/client/utils.js';
import { loadMessages } from '../../../test/catalogue-fixture';
import { apiClient } from '../../api/client';
import type { ConfigurationSaved, DefinitionRow, JsonObject } from '../../api/types';
import { PENDING_KEY } from '../../configuration/pending';
import { status } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { openDialogsNamed } from '../../test/dialogs';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import CategoryOverview from './CategoryOverview.svelte';
import ConfigurationView from './ConfigurationView.svelte';
import { NOOR_HADDAD } from '../../test/personIds';

/** The person of the profiles of this file (`user.pseudonym` of the scenarios). */
const ME = NOOR_HADDAD;

/**
 * The configuration editor (UC-OPS-1, UC-OPS-2, UC-OPS-6) against the profiles of the mock (AUN-TEST-1): the form over the
 * schema of the read, the states of the head, the repositories, the categories at a glance, the history with its record of
 * changes, and every outcome of the save. The day is the mock's, 2026-11-26, and the clock is pinned.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  resetKit();
  window.sessionStorage.clear();
});

/** Opens the editor of a profile and waits until the configuration is read. */
async function open(
  profile = 'config-admin',
  query?: Record<string, string>,
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<Kit> {
  const kit = await useProfile(profile, lang, answers);
  status.set(await apiClient.getStatus());
  render(ConfigurationView, { query });
  await screen.findByTestId('configuration-sheet');
  return kit;
}

/** @returns the PUTs of the save */
const SAVES = (kit: Kit) =>
  kit.bodies.filter((entry) => entry.request === 'PUT /api/v1/admin/configuration');

/** A field of the form: the words of its label and the JSON Pointer of the property whose holder draws it. */
interface Setting {
  label: RegExp;
  pointer: string;
}

/** How recent the confirmation must be: the one field most tests edit. */
const AGE: Setting = { label: /^How recent the confirmation must be/, pointer: '/step-up/max-age' };
/** How long a draft is kept. */
const DRAFTS: Setting = { label: /^How long a draft is kept/, pointer: '/drafts/expiry' };
/** Sign out after being idle for. */
const IDLE: Setting = {
  label: /^Sign out after being idle for/,
  pointer: '/web/session/idle-timeout',
};

/**
 * @returns the field of a label, found by its label inside the holder of its property (`data-pointer`, as the end-to-end
 * tests find it): a label query over the whole form costs seconds in jsdom, one over the holder milliseconds, and the field
 * is still the one the person reads the label of
 */
function field({ label, pointer }: Setting): HTMLInputElement {
  const holder = screen
    .getByTestId('configuration-form')
    .querySelector<HTMLElement>(`[data-pointer="${pointer}"]`);
  if (!holder) throw new Error(`The form draws no field at ${pointer}.`);
  return within(holder).getByLabelText(label) as HTMLInputElement;
}

/** Changes the confirmation age, the one field most tests edit. */
async function editAge(value = 'PT10M'): Promise<void> {
  await fireEvent.input(field(AGE), { target: { value } });
}

/**
 * @returns the open dialog of a name, looked for among the open dialogs: a role query over the whole page decides for every
 * element of the form whether it is hidden, and costs seconds with each try of `findByRole`
 */
async function dialogNamed(name: string): Promise<HTMLElement> {
  const dialog = await waitFor(() => {
    const named = openDialogsNamed(name);
    expect(named, `one open dialog named ${name}`).toHaveLength(1);
    return named[0];
  });
  expect(dialog).toHaveAccessibleName(name);
  return dialog;
}

/**
 * @param table the table
 * @param name the words of its act of adding, which name what the table holds
 * @returns the act that adds a row to a table of the form, looked for in the table's place for it
 */
function addRowAct(table: HTMLElement, name: string): HTMLElement {
  const place = table.querySelector<HTMLElement>('.table__add');
  if (!place) throw new Error('The table draws no act of adding.');
  return within(place).getByRole('button', { name });
}

/**
 * @returns the field of a label in the row editor of a dialog, found by its label inside the holder of its property
 * (`data-pointer`, a pointer into the row), as {@link field} finds it in the form. Measured here, the query over the holder
 * took less time than the one over the whole row dialog (`doc/development/README.adoc`, _The rights test and the
 * threat-sheet test_)
 */
function rowField(dialog: HTMLElement, pointer: string, label: RegExp): HTMLElement {
  const holder = [...dialog.querySelectorAll<HTMLElement>(`[data-pointer="${pointer}"]`)].find(
    (candidate) => candidate.closest('dialog') === dialog,
  );
  if (!holder) throw new Error(`The row editor draws no field at "${pointer}".`);
  return within(holder).getByLabelText(label);
}

/**
 * @returns the act of the row editor of a dialog that adds the row to the list, looked for among the editor's own acts
 * (not those of a dialog opened inside it), and checked for what the role query over the dialog checked: that it is shown
 * and that its accessible name is the words
 */
function addToListAct(dialog: HTMLElement): HTMLElement {
  const acts = [...dialog.querySelectorAll<HTMLElement>('.editor__acts')].find(
    (candidate) => candidate.closest('dialog') === dialog,
  );
  if (!acts) throw new Error('The row editor draws no acts.');
  const act = within(acts).getByRole('button', { name: 'Add to the list' });
  expect(act).toHaveAccessibleName('Add to the list');
  expect(act).toBeVisible();
  return act;
}

/** Presses the act that saves. */
async function save(): Promise<void> {
  await fireEvent.click(screen.getByTestId('configuration-save'));
}

/** The nine sections of the page that fold, by their titles in English and the pointer of each. */
const FOLDED_SECTIONS: Array<[string, string]> = [
  ['Navigation', '/rail'],
  ['Confirming identity again', '/step-up'],
  ['Saving', '/save'],
  ['Drafts', '/drafts'],
  ['Updates from the Git server', '/fetch'],
  ['Proof of the history', '/anchor'],
  ['Access for agents', '/mcp'],
  ['Web app', '/web'],
  ['Directory', '/directory'],
];

/**
 * @param title the title of a section of the page
 * @returns the toggle of its fold, found among the toggles of the form (a role query over the form costs seconds in jsdom)
 */
function foldOf(title: string): HTMLElement {
  const toggle = [
    ...screen
      .getByTestId('configuration-form')
      .querySelectorAll<HTMLElement>('.disclosure__toggle'),
  ].find((candidate) => candidate.textContent?.trim() === title);
  if (!toggle) throw new Error(`The form folds no section titled ${title}.`);
  return toggle;
}

describe('the folded sections of the form', () => {
  it('folds the nine settings sections behind their headings and leaves the three tables open', async () => {
    await open();
    const form = screen.getByTestId('configuration-form');
    const folds = [...form.querySelectorAll<HTMLElement>('.disclosure__toggle')];
    expect(folds.map((toggle) => toggle.textContent?.trim())).toEqual(
      FOLDED_SECTIONS.map(([title]) => title),
    );
    for (const [title, pointer] of FOLDED_SECTIONS) {
      const toggle = foldOf(title);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      // Each is still a section named by its heading, which holds the toggle, and the fields stay in the document.
      const section = form.querySelector<HTMLElement>(`section[data-pointer="${pointer}"]`);
      const heading = document.getElementById(section?.getAttribute('aria-labelledby') ?? '');
      expect(heading, `the heading of ${title}`).toBe(toggle.closest('h3'));
      expect(toggle.closest('h3')).toHaveAccessibleName(title);
      expect(section?.querySelector('.disclosure__body')).toHaveAttribute('hidden', 'until-found');
    }
    // A table is no section: it stands open, outside every fold.
    for (const list of ['repositories', 'rights', 'categories']) {
      const table = form.querySelector<HTMLElement>(`[data-testid="table--${list}"]`);
      expect(table, `the table ${list}`).toBeVisible();
      expect(table?.closest('.disclosure__body')).toBeNull();
    }
  });

  it('opens a section on its toggle and keeps it as the person left it through a save', async () => {
    await open();
    await fireEvent.click(foldOf('Confirming identity again'));
    expect(foldOf('Confirming identity again')).toHaveAttribute('aria-expanded', 'true');
    await editAge();
    await save();
    await screen.findByTestId('saved-notice');
    await waitFor(() =>
      expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
        'Saved for everyone at 11:20 AM.',
      ),
    );
    expect(foldOf('Confirming identity again')).toHaveAttribute('aria-expanded', 'true');
    expect(foldOf('Drafts')).toHaveAttribute('aria-expanded', 'false');
    // A change of a field in another section leaves the open one open.
    await fireEvent.input(field(DRAFTS), { target: { value: 'P7D' } });
    expect(foldOf('Confirming identity again')).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens by itself the sections a refused save names, leaves the others folded and opens none again once folded', async () => {
    await open('config-admin#configuration-invalid');
    expect(foldOf('Web app')).toHaveAttribute('aria-expanded', 'false');
    await editAge('P0D');
    await save();
    await screen.findByTestId('violations');
    // The violation at "Web app › Sessions › Sign out after being idle for" shows its section.
    expect(foldOf('Web app')).toHaveAttribute('aria-expanded', 'true');
    expect(field(IDLE).closest('.field')).toBeVisible();
    expect(foldOf('Proof of the history')).toHaveAttribute('aria-expanded', 'false');
    // Folded again after reading, a correction of the field does not open it.
    await fireEvent.click(foldOf('Web app'));
    await fireEvent.input(field(IDLE), { target: { value: 'PT10M' } });
    expect(foldOf('Web app')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the section of a violation when the line that names it is chosen, although the person folded it again', async () => {
    await open('config-admin#configuration-invalid');
    await editAge('P0D');
    await save();
    const violations = await screen.findByTestId('violations');
    await fireEvent.click(foldOf('Web app'));
    expect(foldOf('Web app')).toHaveAttribute('aria-expanded', 'false');
    const idle = within(violations)
      .getAllByRole('button')
      .find((entry) => entry.textContent?.includes('Sign out after being idle for'));
    await fireEvent.click(idle!);
    expect(foldOf('Web app')).toHaveAttribute('aria-expanded', 'true');
    expect(field(IDLE)).toHaveFocus();
  });
});

describe('reading the configuration', () => {
  it('shows the form in the words of the domain, the facts in the margin and no notice for a head in force', async () => {
    await open();
    // The head, the tables and the headings are read from the elements themselves: a role query decides for every element
    // of the form whether it is hidden, and over this form that costs seconds. Each element is still checked for what a
    // role query checked: that it is shown and that its accessible name is the words.
    const head = document.querySelector('h1');
    expect(head).toHaveAccessibleName('Configuration');
    expect(head).toBeVisible();
    // The sections of the form carry the catalogue's words, never the names of the file.
    const form = screen.getByTestId('configuration-form');
    for (const [list, table] of [
      ['repositories', 'Repositories'],
      ['rights', 'Access'],
      ['categories', 'Categories'],
    ]) {
      expect(form.querySelector(`[data-testid="table--${list}"] table`)).toHaveAccessibleName(
        table,
      );
    }
    const headings = [...form.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6')];
    for (const name of ['Confirming identity again', 'Web app']) {
      const heading = headings.find((candidate) => candidate.textContent?.trim() === name);
      expect(heading, `a heading ${name}`).toBeDefined();
      expect(heading).toHaveAccessibleName(name);
      expect(heading).toBeVisible();
    }
    expect(form).not.toHaveTextContent(/step-up|\bacr\b|\bamr\b|\bmcp\b|yaml|schema/i);
    expect(screen.queryByTestId('head-notice')).not.toBeInTheDocument();
    const facts = screen.getByTestId('configuration-facts');
    expect(facts).toHaveTextContent('Noor Haddad');
    expect(facts).toHaveTextContent('0.1.0-SNAPSHOT');
    expect(facts).not.toHaveTextContent('d41c7a9');
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
      'Everything is saved for everyone.',
    );
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('configuration-save')).toHaveAccessibleDescription(
      'Nothing changed since the configuration in force.',
    );
    // The act is the domain act, and the identity line is in the margin.
    expect(screen.getByTestId('configuration-save')).toHaveTextContent(/^Save for everyone$/);
    expect(
      screen.getByText('You confirm your identity once more before the configuration is saved.'),
    ).toBeInTheDocument();
  });

  it('reads a length of time as words where it is not typed, and as it is typed where it is', async () => {
    await open();
    const rows = [...screen.getByTestId('table--repositories').querySelectorAll('tbody tr')];
    const retentions = rows.map((row) => row.querySelectorAll('td')[3].textContent?.trim());
    expect(retentions.slice(0, 5)).toEqual([
      '10 years',
      '10 years',
      '10 years',
      'Without an end',
      'Without an end',
    ]);
    expect(screen.getByTestId('table--repositories')).not.toHaveTextContent(/P10Y|unlimited/);
    // The field that is typed keeps the shape of the file.
    expect(field(AGE).value).toBe('PT5M');
  });

  it('reads a length of time in German where it is not typed', async () => {
    await open('config-admin', undefined, 'de');
    const row = screen.getByTestId('table--repositories').querySelectorAll('tbody tr')[3];
    expect(row.querySelectorAll('td')[3].textContent?.trim()).toBe('Ohne Ende');
  });

  it('says a length of time is written in the shape of the file once for the form, and gives each field a short example', async () => {
    await open();
    expect(screen.getByText(/^A length of time is written as P, then years/)).toBeInTheDocument();
    expect(screen.getAllByText(/^A length of time is written as P/)).toHaveLength(1);
    const age = field(AGE);
    expect(age).toHaveAccessibleDescription('For example PT5M: five minutes.');
    expect(screen.getByTestId('configuration-form')).not.toHaveTextContent(/A length of time: P,/);
  });

  it('names itself in the path of the top bar, with the settings as the way back, and leaves it when the page goes', async () => {
    await open();
    expect(get(breadcrumb)).toEqual([{ label: 'Configuration', href: '/settings/configuration' }]);
    cleanup();
    expect(get(breadcrumb)).toEqual([]);
  });

  it('shows the rights as rows, one per group and repository, with the actions in words', async () => {
    await open();
    const rights = screen.getByTestId('table--rights');
    const rows = [...rights.querySelectorAll('tbody tr')].map((row) =>
      [...row.querySelectorAll('td:not(.table__actions)')].map((cell) => cell.textContent?.trim()),
    );
    expect(rows).toHaveLength(12);
    expect(rows[0]).toEqual(['samm-assessors', 'samm-assessments', 'Read and Edit']);
    expect(rows[1]).toEqual([
      'threat-modelers',
      'threat-models',
      'Read, Edit, and Approve and release',
    ]);
    expect(rights).not.toHaveTextContent(/administer-categories|approve,/);
  });

  it('edits the actions of a right as a table of one column inside the row, and adds a right that can be completed', async () => {
    const kit = await open();
    await fireEvent.click(addRowAct(screen.getByTestId('table--rights'), 'Add access entry'));
    const dialog = await dialogNamed('Access: new row');
    await fireEvent.input(rowField(dialog, '/group', /^Group/), {
      target: { value: 'auditors' },
    });
    await fireEvent.input(rowField(dialog, '/repository', /^Repository/), {
      target: { value: 'samm-assessments' },
    });
    const actions = within(dialog).getByTestId('table--actions');
    await fireEvent.click(addRowAct(actions, 'Add right'));
    const inner = await dialogNamed('Rights: new row');
    // The row of a list of one column is its one field, at the row itself.
    const rights = rowField(inner, '', /^Rights/);
    // The offered values are the words of the actions, never their names.
    const options = [...rights.querySelectorAll('option')].map((option) => option.textContent);
    expect(options).toEqual(
      expect.arrayContaining([
        'Read',
        'Edit',
        'Approve and release',
        'Administer the catalogs',
        'Administer the categories',
      ]),
    );
    await fireEvent.change(rights, { target: { value: '0' } });
    await fireEvent.click(addToListAct(inner));
    await fireEvent.click(addToListAct(dialog));
    await save();
    await screen.findByTestId('saved-notice');
    const sent = SAVES(kit)[0].body as { head: string; value: { rights: unknown[] } };
    expect(sent.head).toBe('d41c7a9');
    expect(sent.value.rights).toHaveLength(13);
    expect(sent.value.rights.at(-1)).toEqual({
      group: 'auditors',
      repository: 'samm-assessments',
      actions: ['read'],
    });
  });

  it('offers the categories and their document types by name, in the list of categories', async () => {
    await open();
    const first = screen
      .getByTestId('table--categories')
      .querySelector<HTMLElement>('tr[data-row="0"]') as HTMLElement;
    await fireEvent.click(within(first).getByRole('button', { name: 'Edit row 1 of Categories' }));
    const dialog = await dialogNamed('Categories: row 1');
    const ids = [
      ...within(dialog)
        .getByLabelText(/^Category/)
        .querySelectorAll('option'),
    ].map((option) => option.textContent);
    expect(ids).toEqual(expect.arrayContaining(['SAMM', 'Threat models']));
    expect(ids).not.toContain('threat-models');
  });

  it('shows the categories at a glance with what each document type needs, and follows the edit', async () => {
    await open();
    const overview = screen.getByTestId('category-overview');
    expect(within(overview).getAllByRole('row')).toHaveLength(8);
    expect(screen.getByTestId('category-overview-samm')).toHaveTextContent('On');
    expect(screen.getByTestId('category-overview-samm')).toHaveTextContent(
      /Assessment, needs Scope/i,
    );
    expect(screen.getByTestId('category-overview-supplier-assessment')).toHaveTextContent('Off');
    expect(screen.getByTestId('category-overview-supplier-assessment')).toHaveTextContent('needs');
  });

  it.each([
    ['en', 'Assessment, needs Scope and Model'],
    ['de', 'Assessment, braucht Scope und Model'],
  ] as const)(
    'names what a document type needs as a list of the language, in %s',
    async (lang, text) => {
      await useProfile('config-admin', lang);
      // A document type that needs two others; the mock's needs only one each.
      const definitions = [
        {
          id: 'samm',
          kinds: [
            { id: 'scope', requires: [] },
            { id: 'model', requires: [] },
            { id: 'assessment', requires: ['scope', 'model'] },
          ],
        },
      ] as unknown as DefinitionRow[];
      render(CategoryOverview, { definitions, value: { categories: [{ id: 'samm' }] } });
      expect(screen.getByTestId('category-overview-samm')).toHaveTextContent(text);
    },
  );

  it('shows a category by the mark of its entry, and one without an entry as neither on nor off', async () => {
    await useProfile('config-admin', 'en');
    const definitions = [
      { id: 'samm', kinds: [{ id: 'scope', requires: [] }] },
      { id: 'threat-models', kinds: [{ id: 'model', requires: [] }] },
      { id: 'isms', kinds: [{ id: 'policy', requires: [] }] },
      { id: 'incident-reports', kinds: [{ id: 'incident', requires: [] }] },
    ] as unknown as DefinitionRow[];
    const value: JsonObject = {
      categories: [
        { id: 'samm' },
        { id: 'threat-models', off: true, 'exclude-kinds': ['model'] },
        { id: 'isms', off: false },
      ],
    };
    render(CategoryOverview, { definitions, value });
    const state = (id: string) =>
      screen
        .getByTestId(`category-overview-${id}`)
        .querySelector<HTMLElement>('td[data-label="State"]');
    expect(state('samm')).toHaveTextContent(/^On$/);
    expect(state('threat-models')).toHaveTextContent(/^Off$/);
    expect(state('isms')).toHaveTextContent(/^On$/);
    // A missing entry is no switch (configuration.adoc, the setting `categories`): the overview names it, in a box.
    expect(state('incident-reports')).toHaveTextContent(/^No entry$/);
    expect(state('incident-reports')?.querySelector('.reason')).not.toBeNull();
    expect(state('incident-reports')?.querySelector('.status')).toBeNull();
  });

  it.each([
    ['en', 'Switched off', /not listed/i],
    ['de', 'Ausgeschaltet', /nicht aufgeführt/i],
  ] as const)(
    'says in %s that a category is switched off by its mark, in the lede and in the help of the list',
    async (lang, mark, unlisted) => {
      await open('config-admin', undefined, lang);
      const lede = screen.getByTestId('category-overview').querySelector('.glance__lede');
      const help = loadMessages(lang)['category.configuration.audit-notary.field.categories.help'];
      // The mark is named by the label the form gives it.
      expect(loadMessages(lang)['category.configuration.audit-notary.field.categories.off']).toBe(
        mark,
      );
      for (const text of [lede?.textContent ?? '', help]) {
        expect(text).toContain(mark);
        expect(text).not.toMatch(unlisted);
      }
      expect(screen.getByText(help)).toBeInTheDocument();
    },
  );

  it('is read in German, with the words of the domain and no name of a right', async () => {
    await open('config-admin', undefined, 'de');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Konfiguration');
    expect(screen.getByTestId('configuration-save')).toHaveTextContent(/^Für alle speichern$/);
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(step-up|MFA|YAML|JSON|schema|administer-|approve)\b/i);
    const rights = screen.getByTestId('table--rights');
    expect(rights).toHaveTextContent('Lesen, Bearbeiten');
    expect(rights).toHaveTextContent('Prüfen und freigeben');
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
      'Alles ist für alle gespeichert.',
    );
  });
});

describe('the repositories', () => {
  it('says that every repository is served', async () => {
    await open();
    expect(screen.getByTestId('repository-states')).toHaveTextContent(
      'All 13 repositories are served.',
    );
    expect(screen.queryByTestId('repository-states-table')).not.toBeInTheDocument();
  });

  it('names a repository that is not served yet and one that was deleted after its retention ended', async () => {
    await open('config-admin#configuration-repositories-pending');
    const states = screen.getByTestId('repository-states');
    expect(states).toHaveTextContent('2 of the 14 repositories need your attention.');
    expect(screen.getByTestId('repository-state-isms-incidents-2027')).toHaveTextContent(
      'Not served yet',
    );
    expect(screen.getByTestId('repository-state-isms-incidents-2027')).toHaveTextContent(
      'tried again with every update',
    );
    const deleted = screen.getByTestId('repository-state-isms-incidents-2018');
    expect(deleted).toHaveTextContent('Deleted');
    expect(deleted).toHaveTextContent('deleted on Nov 25, 2026');
    expect(deleted).toHaveTextContent('Remove its entry');
  });
});

describe('the history', () => {
  it('lists the changes with who made them and what became of them, and offers the changes of each', async () => {
    await open();
    const table = await screen.findByTestId('history-table');
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    const head = screen.getByTestId('history-d41c7a9');
    expect(head).toHaveTextContent('Noor Haddad');
    expect(head).toHaveTextContent('In force');
    expect(head).toHaveTextContent('2');
    expect(screen.getByTestId('history-b82f0e5')).toHaveTextContent('Replaced');
    expect(screen.getByTestId('history-show-b82f0e5')).toHaveAttribute(
      'href',
      '/settings/configuration?at=b82f0e5',
    );
    expect(screen.getByTestId('history-show-b82f0e5')).toHaveAccessibleName(/^Show changes of /);
    expect(screen.queryByTestId('history-choose')).not.toBeInTheDocument();
    expect(table).not.toHaveTextContent(/[0-9a-f]{7}/);
  });

  it('shows what a change changed in the words of the form, with the periods said as people say them', async () => {
    await open('config-admin', { at: 'd41c7a9' });
    const record = await screen.findByTestId('configuration-record');
    const age = record.querySelector('[data-testid="record-step-up"]') as HTMLElement;
    expect(age).toHaveTextContent('Confirming identity again');
    expect(age).toHaveTextContent('How recent the confirmation must be');
    expect(age.querySelector('del')).toHaveTextContent('10 minutes');
    expect(age.querySelector('ins')).toHaveTextContent('5 minutes');
    expect(record).not.toHaveTextContent('PT10M');
    expect(screen.getByTestId('history-diff')).toHaveTextContent('Noor Haddad');
    expect(screen.getByTestId('history-d41c7a9')).toHaveAttribute('data-current', 'true');
    expect(screen.queryByTestId('history-choose')).not.toBeInTheDocument();
  });

  it('reads a list that changed row by row', async () => {
    await open('config-admin', { at: '7c3a9d1' });
    const record = await screen.findByTestId('configuration-record');
    const repositories = record.querySelector('[data-testid="record-repositories"]') as HTMLElement;
    expect(repositories).toHaveTextContent('Repositories › meeting-minutes');
    expect(repositories).toHaveTextContent('Retention: 2 years');
    const rights = record.querySelector('[data-testid="record-rights"]') as HTMLElement;
    expect(rights).toHaveTextContent('Access › category-admins in configuration');
    expect(rights).toHaveTextContent('Administer the categories');
    // A section that was added is its lines, not data.
    expect(record.querySelector('[data-testid="record-web"]')).toHaveTextContent(
      'Sign out after being idle for: 30 minutes',
    );
  });

  it('says that the changes of an entry that is not in the history cannot be shown', async () => {
    await open('config-admin', { at: '0000000' });
    expect(await screen.findByText('This entry is not in the history.')).toBeInTheDocument();
  });

  it('gives the heading of the changes the focus once the changes that were asked for are shown (UA-012)', async () => {
    await useProfile('config-admin', 'en');
    status.set(await apiClient.getStatus());
    const view = render(ConfigurationView, { query: {} });
    const show = await screen.findByTestId('history-show-b82f0e5');
    // SvelteKit's own reading of the link: its navigation does not reset the focus (nor the scroll) to the page. The
    // attribute `data-sveltekit-keepfocus` that SvelteKit 3 no longer reads leaves `reset` at true.
    expect(get_router_options(show).reset).toBe(false);
    show.addEventListener('click', (event) => event.preventDefault(), { once: true });
    show.focus();
    await fireEvent.click(show);
    // The focus stays on the link until the address it leads to is drawn, then moves to the heading of the changes.
    expect(show).toHaveFocus();
    await view.rerender({ query: { at: 'b82f0e5' } });
    await screen.findByTestId('configuration-record');
    await waitFor(() => expect(document.getElementById('configuration-changes')).toHaveFocus());
  });

  it.each([
    ['the Ctrl key', { ctrlKey: true }],
    ['the Meta key', { metaKey: true }],
    ['the Shift key', { shiftKey: true }],
    ['the middle button', { button: 1 }],
  ])(
    'leaves the focus alone for a click with %s, which opens the changes in another tab (UA-012)',
    async (_name, click) => {
      await useProfile('config-admin', 'en');
      status.set(await apiClient.getStatus());
      const view = render(ConfigurationView, { query: {} });
      const show = await screen.findByTestId('history-show-b82f0e5');
      show.addEventListener('click', (event) => event.preventDefault(), { once: true });
      show.focus();
      await fireEvent.click(show, click);
      // This page later comes to the same commit (the back button): its heading must not take the focus then.
      await view.rerender({ query: { at: 'b82f0e5' } });
      await screen.findByTestId('configuration-record');
      await vi.advanceTimersByTimeAsync(100);
      expect(document.getElementById('configuration-changes')).not.toHaveFocus();
    },
  );

  /**
   * Asks for the changes of a commit whose read is held back until the returned release is called.
   *
   * @param outcome whether the held read answers with the changes or fails
   * @returns the release of the read
   */
  async function askHeld(outcome: 'changes' | 'failure') {
    await useProfile('config-admin', 'en');
    status.set(await apiClient.getStatus());
    const original = apiClient.getConfigurationDiff.bind(apiClient);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.spyOn(apiClient, 'getConfigurationDiff').mockImplementation(async (commit) => {
      await gate;
      if (outcome === 'failure') throw new TypeError('Failed to fetch');
      return original(commit);
    });
    const view = render(ConfigurationView, { query: {} });
    const show = await screen.findByTestId('history-show-b82f0e5');
    show.addEventListener('click', (event) => event.preventDefault(), { once: true });
    show.focus();
    await fireEvent.click(show);
    await view.rerender({ query: { at: 'b82f0e5' } });
    await waitFor(() => expect(apiClient.getConfigurationDiff).toHaveBeenCalledWith('b82f0e5'));
    return { release };
  }

  it('waits with the focus until the changes asked for were read, however long the read takes', async () => {
    const { release } = await askHeld('changes');
    // The heading stands with "Loading…" under it: the changes are not there yet, so the heading does not take the focus.
    expect(document.getElementById('configuration-changes')).toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(100);
    expect(document.getElementById('configuration-changes')).not.toHaveFocus();
    release();
    await screen.findByTestId('configuration-record');
    await waitFor(() => expect(document.getElementById('configuration-changes')).toHaveFocus());
  });

  it('gives the heading the focus when the read of the changes asked for fails, over the notice of it', async () => {
    const { release } = await askHeld('failure');
    await vi.advanceTimersByTimeAsync(100);
    expect(document.getElementById('configuration-changes')).not.toHaveFocus();
    release();
    expect(
      await within(screen.getByTestId('history-diff')).findByTestId('notice'),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.getElementById('configuration-changes')).toHaveFocus());
  });

  it('takes no focus for changes that are opened by their address', async () => {
    await open('config-admin', { at: 'd41c7a9' });
    await screen.findByTestId('configuration-record');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.getElementById('configuration-changes')).not.toHaveFocus();
  });
});

describe('saving', () => {
  it('saves the whole value on top of the head that was read, and says so at the time it was saved', async () => {
    const kit = await open();
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
    await editAge();
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
      'Changed. Not saved for everyone yet.',
    );
    await save();
    const notice = await screen.findByTestId('saved-notice');
    // The mock saved at 10:20 UTC; the people of the installation read 11:20 (Europe/Berlin).
    expect(notice).toHaveTextContent('Saved for everyone at 11:20');
    expect(notice).toHaveTextContent('The configuration is in force now.');
    expect(notice).not.toHaveTextContent('f2a5c88');
    const [sent] = SAVES(kit);
    expect(sent.body).toMatchObject({ head: 'd41c7a9' });
    expect((sent.body as { value: { 'step-up': unknown } }).value['step-up']).toEqual({
      enabled: true,
      amr: ['mfa'],
      'max-age': 'PT10M',
    });
    // The page reads the configuration again: the form shows what is in force and is clean.
    await waitFor(() =>
      expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
        'Saved for everyone at 11:20 AM.',
      ),
    );
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
  });

  it('refuses nothing on the form before the check: the validation is the server’s and comes before the identity', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await open('config-admin#configuration-invalid');
    await editAge('P0D');
    await save();
    const violations = await screen.findByTestId('violations');
    expect(violations).toHaveTextContent('8 entries need a correction');
    const lines = [...violations.querySelectorAll('li')].map((line) => line.textContent?.trim());
    expect(lines).toHaveLength(8);
    expect(lines[0]).toBe(
      'Repositories, entry 4 › Alias Another repository already has this alias (Repositories, entry 2 › Alias). Every repository needs its own.',
    );
    expect(lines).toContain(
      'Web app › Sessions › Sign out after being idle for A session cannot stay idle longer than it lasts at all (Web app › Sessions › Sign out at the latest after). Shorten this time or lengthen the other.',
    );
    expect(lines.join(' ')).toContain('Choose one of the offered values.');
    // Nothing was confirmed, nothing was written, and the person's work stays.
    expect(stepUp).not.toHaveBeenCalled();
    expect(SAVES(kit)).toHaveLength(1);
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
      'Some entries need a correction. Nothing was saved.',
    );
    expect(field(AGE).value).toBe('P0D');
    // The errors that a field of the page has are shown at the field.
    expect(field(IDLE).closest('.field')).toHaveTextContent('A session cannot stay idle longer');
    // A person who corrects the field takes its error away.
    await fireEvent.input(field(IDLE), { target: { value: 'PT10M' } });
    expect(field(IDLE).closest('.field')).not.toHaveTextContent(
      'A session cannot stay idle longer',
    );
  });

  it('leads from each violation to the field or the row it marks, in the same words', async () => {
    await open('config-admin#configuration-invalid');
    await editAge('P0D');
    await save();
    const violations = await screen.findByTestId('violations');
    const entries = within(violations).getAllByRole('button');
    expect(entries).toHaveLength(8);
    // A violation of a row leads to the first act of that row: the row of a table has no control until it is opened.
    expect(entries[0]).toHaveTextContent('Repositories, entry 4 › Alias');
    await fireEvent.click(entries[0]);
    expect(
      within(screen.getByTestId('table--repositories')).getByRole('button', {
        name: 'Edit row 4 of Repositories',
      }),
    ).toHaveFocus();
    // A violation of a field leads to the field.
    const idle = entries.find((entry) =>
      entry.textContent?.includes('Sign out after being idle for'),
    );
    await fireEvent.click(idle!);
    expect(field(IDLE)).toHaveFocus();
  });

  it('names both sides where a document type that is needed was left out', async () => {
    await open('config-admin#configuration-kind-required');
    await editAge();
    await save();
    const violations = await screen.findByTestId('violations');
    expect(violations).toHaveTextContent(
      /Assessment needs Scope, so Scope must stay on while Assessment is on/,
    );
    expect(violations).toHaveTextContent('keeps documents in the repository supplier-assessments');
    expect(violations).toHaveTextContent('No category of this name exists.');
    expect(violations).not.toHaveTextContent(/REQUIRED|requiredBy|KIND/);
  });

  it('tells an overtaken save in words, keeps the edit and carries it over to the newer state', async () => {
    const kit = await open('config-admin#configuration-overtaken');
    await editAge();
    await save();
    const refusal = await screen.findByTestId('refusal');
    expect(refusal).toHaveAttribute('data-kind', 'overtaken');
    expect(refusal).toHaveTextContent(
      'Sam Okafor saved a newer configuration at Nov 26, 2026, 10:58 AM',
    );
    expect(refusal).toHaveTextContent('Nothing was saved.');
    expect(refusal).toHaveTextContent('parts you changed are kept as you left them');
    // The sections the person left alone show what Sam changed; what the person typed stays.
    await waitFor(() => expect(field(DRAFTS).value).toBe('P14D'));
    expect(field(AGE).value).toBe('PT10M');
    expect(screen.getByTestId('configuration-save')).not.toHaveAttribute('aria-disabled');
    await save();
    await screen.findByTestId('saved-notice');
    const [first, second] = SAVES(kit);
    expect(first.body).toMatchObject({ head: 'd41c7a9' });
    expect(second.body).toMatchObject({ head: 'a19e3d4' });
    expect((second.body as { value: { drafts: unknown } }).value.drafts).toEqual({
      expiry: 'P14D',
    });
    expect(
      (second.body as { value: { 'step-up': { 'max-age': string } } }).value['step-up']['max-age'],
    ).toBe('PT10M');
  });

  it('names the sections both changed, whose content the person’s replaces', async () => {
    await open('config-admin#configuration-overtaken');
    await fireEvent.input(field(DRAFTS), { target: { value: 'P7D' } });
    await save();
    const replaced = await screen.findByTestId('overtaken-replaced');
    expect(replaced).toHaveTextContent(
      'In these parts both of you made changes, and yours replace the other ones:',
    );
    expect(field(DRAFTS).value).toBe('P7D');
    // Each section is a way to its place in the form, in the same words, and the keyboard takes it.
    await fireEvent.click(within(replaced).getByRole('button', { name: 'Drafts' }));
    expect(field(DRAFTS)).toHaveFocus();
  });

  it('tells a change by someone else while the person edits, and takes it over silently where they have typed nothing', async () => {
    const kit = await open();
    kit.scenario.goto('configuration-overtaken-reread');
    kit.emit('configuration-applied', { commit: 'a19e3d4' });
    const refusal = await screen.findByTestId('refusal');
    expect(refusal).toHaveTextContent('Sam Okafor saved a newer configuration');
    expect(refusal).toHaveTextContent('The form shows it now.');
    await waitFor(() => expect(field(DRAFTS).value).toBe('P14D'));
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps what the person typed when another change is told while they edit', async () => {
    const kit = await open();
    await editAge();
    kit.scenario.goto('configuration-overtaken-reread');
    kit.emit('configuration-applied', { commit: 'a19e3d4' });
    const refusal = await screen.findByTestId('refusal');
    expect(refusal).toHaveTextContent('parts you changed are kept as you left them');
    await waitFor(() => expect(field(DRAFTS).value).toBe('P14D'));
    expect(field(AGE).value).toBe('PT10M');
  });

  it('does not tell the own save a second time when the event of it arrives', async () => {
    const kit = await open();
    await editAge();
    await save();
    await screen.findByTestId('saved-notice');
    const reads = kit.requests.filter(
      (request) => request === 'GET /api/v1/admin/configuration',
    ).length;
    kit.emit('configuration-applied', { commit: 'f2a5c88' });
    await waitFor(() => expect(screen.queryByTestId('refusal')).not.toBeInTheDocument());
    expect(
      kit.requests.filter((request) => request === 'GET /api/v1/admin/configuration'),
    ).toHaveLength(reads);
  });

  it('does not tell the own save as the change of someone else when its event comes before the answer', async () => {
    const kit = await open();
    await editAge();
    let answer: (saved: ConfigurationSaved) => void = () => {};
    const sending = vi.spyOn(apiClient, 'saveConfiguration').mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    await save();
    // The server tells the commit when it is made, which is before it answers the save.
    kit.emit('configuration-applied', { commit: 'f2a5c88' });
    answer({
      outcome: 'SAVED',
      commit: 'f2a5c88',
      at: '2026-11-26T10:20:00Z',
      applicationVersion: '0.1.0-SNAPSHOT',
    });
    await screen.findByTestId('saved-notice');
    expect(screen.queryByTestId('refusal')).not.toBeInTheDocument();
    sending.mockRestore();
  });

  it('says that nothing was saved where the server finds no change', async () => {
    await open('config-admin#configuration-repositories-pending');
    await editAge();
    await save();
    const refusal = await screen.findByTestId('refusal');
    expect(refusal).toHaveAttribute('data-kind', 'no-changes');
    expect(refusal).toHaveTextContent('Nothing was saved');
  });

  it('keeps what was typed where the Git server cannot be reached', async () => {
    await open('config-admin#configuration-git-unavailable');
    await editAge();
    await save();
    const refusal = await screen.findByTestId('refusal');
    expect(refusal).toHaveAttribute('data-kind', 'git');
    expect(refusal).toHaveTextContent('The Git server cannot be reached');
    expect(field(AGE).value).toBe('PT10M');
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent('Not saved.');
  });

  it('tells any other refusal with its own words', async () => {
    await open('config-admin', undefined, 'en', {
      'PUT /api/v1/admin/configuration': new Response('{"outcome":"REJECTED"}', { status: 409 }),
    });
    await editAge();
    await save();
    expect(await screen.findByTestId('refusal')).toHaveAttribute('data-kind', 'other');
  });
});

describe('the head that is not in force', () => {
  it('names a rejected head and the rules it broke, and saves on top of it without a change of the form', async () => {
    const kit = await open('config-admin#configuration-rejected-head');
    const notice = screen.getByTestId('head-notice');
    expect(notice).toHaveAttribute('data-kind', 'rejected');
    expect(notice).toHaveTextContent('The latest change of Nov 25, 2026, 7:02 PM is not in force');
    expect(notice).toHaveTextContent('It breaks rules of the configuration, listed below.');
    const lines = within(screen.getByTestId('head-violations')).getAllByRole('listitem');
    expect(lines).toHaveLength(3);
    expect(lines[2]).toHaveTextContent(
      'Web app › Sessions › Sign out after being idle for A session cannot stay idle longer than it lasts at all (Web app › Sessions › Sign out at the latest after).',
    );
    expect(screen.getByTestId('save-rejected-note')).toBeInTheDocument();
    // The form is clean, yet the save is offered: it repairs the head.
    expect(screen.getByTestId('configuration-save')).not.toHaveAttribute('aria-disabled');
    await save();
    await screen.findByTestId('saved-notice');
    expect(SAVES(kit)[0].body).toMatchObject({ head: '9f3c2b8' });
  });

  it('names an unsigned head by its reason alone', async () => {
    await open('config-admin#configuration-rejected-unsigned');
    const notice = screen.getByTestId('head-notice');
    expect(notice).toHaveTextContent('It was not signed.');
    expect(screen.queryByTestId('head-violations')).not.toBeInTheDocument();
  });

  it('says before the save that a head of a newer version is left out', async () => {
    const kit = await open('config-admin#configuration-newer-version-head');
    const notice = screen.getByTestId('head-notice');
    expect(notice).toHaveAttribute('data-kind', 'newer');
    expect(notice).toHaveTextContent('written by version 0.2.0');
    expect(notice).toHaveTextContent('leaves out the changes of that version');
    expect(screen.getByTestId('save-newer-note')).toHaveTextContent(
      'leaves out the changes of the newer version',
    );
    await save();
    await screen.findByTestId('saved-notice');
    expect(SAVES(kit)[0].body).toMatchObject({ head: '3e7b1c0' });
    // The history keeps what was skipped and says why.
    expect(screen.getByTestId('history-3e7b1c0')).toHaveTextContent('Written by version 0.2.0');
  });
});

describe('confirming the identity', () => {
  it('asks last, keeps the edit across the detour and gives it back on the return', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await open('config-admin#configuration-step-up');
    await editAge();
    await save();
    await waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(SAVES(kit)).toHaveLength(1);
    const kept = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) ?? '{}');
    expect(kept.head).toBe('d41c7a9');
    expect(kept.value['step-up']['max-age']).toBe('PT10M');
    // The return: the page is opened again and takes the edit back; the save finishes it.
    {
      cleanup();
      resetKit();
      const again = await open('config-admin#configuration-stepped-up');
      const notice = screen.getByTestId('waited-notice');
      expect(notice).toHaveTextContent('Your changes are back');
      expect(field(AGE).value).toBe('PT10M');
      await save();
      await screen.findByTestId('saved-notice');
      expect(SAVES(again)[0].body).toMatchObject({ head: 'd41c7a9' });
      expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
    }
  });

  it('says that the edit could not be kept where the configuration moved while the person confirmed', async () => {
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ head: 'a19e3d4', person: ME, value: { fetch: {} } }),
    );
    await open();
    expect(screen.getByTestId('waited-notice')).toHaveTextContent('Your changes could not be kept');
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not give an edit that waited to another person, and says nothing of it', async () => {
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({
        head: 'd41c7a9',
        person: 'p-someone-else',
        value: { 'step-up': { 'max-age': 'PT7M' } },
      }),
    );
    await open();
    expect(screen.queryByTestId('waited-notice')).not.toBeInTheDocument();
    expect(field(AGE).value).not.toBe('PT7M');
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it('asks for the password in a dialog and sends it with the save, where the installation confirms so', async () => {
    // The installation confirms by password from the start: set after the form is drawn, the status would update it once more.
    const kit = await useProfile('config-admin#configuration-step-up');
    status.set({ ...(await apiClient.getStatus()), stepUp: 'password' });
    render(ConfigurationView, {});
    await screen.findByTestId('configuration-sheet');
    await editAge();
    await save();
    const input = screen.getByTestId('configuration-password');
    const dialog = input.closest('dialog') as HTMLElement;
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    expect(
      within(dialog).getByText('Enter your password to save the configuration.'),
    ).toBeInTheDocument();
    kit.scenario.goto('configuration-stepped-up');
    await fireEvent.input(input, { target: { value: 'secret' } });
    await fireEvent.click(within(dialog).getByTestId('configuration-confirm'));
    await screen.findByTestId('saved-notice');
    expect(SAVES(kit)[1].body).toMatchObject({ head: 'd41c7a9', password: 'secret' });
  });

  it('says in the margin that the identity is confirmed once more, and leaves the line out where it is not', async () => {
    await open();
    expect(screen.getByTestId('configuration-sheet')).toHaveTextContent(
      'You confirm your identity once more',
    );
    cleanup();
    resetKit();
    await useProfile('config-admin');
    status.set({ ...(await apiClient.getStatus()), stepUp: 'off' });
    render(ConfigurationView, {});
    await screen.findByTestId('configuration-sheet');
    expect(screen.getByTestId('configuration-sheet')).not.toHaveTextContent(
      'You confirm your identity once more',
    );
  });
});

describe('the first configuration of an installation that has none', () => {
  it('leads to the first entries in words, with a save that waits for a repository', async () => {
    const kit = await open('new-installation');
    const notice = screen.getByTestId('head-notice');
    expect(notice).toHaveAttribute('data-kind', 'empty');
    expect(notice).toHaveTextContent('This installation has no configuration yet');
    expect(notice).toHaveTextContent('The first save asks you to confirm your identity.');
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('configuration-save')).toHaveAccessibleDescription(
      'Enter the first repository before you save.',
    );
    expect(screen.getByTestId('configuration-save-state')).toHaveTextContent(
      'Nothing is saved yet.',
    );
    expect(screen.getByTestId('repository-states')).toHaveTextContent('lists no repository');
    expect(screen.getByTestId('configuration-facts')).toHaveTextContent('Nothing yet');
    expect(await screen.findByTestId('history-empty')).toBeInTheDocument();
    expect(kit.requests).not.toContain('GET /api/v1/admin/configuration/diff');
  });

  it('adds the first repository in the row editor, saves with no head and confirms the identity last', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    const kit = await open('new-installation');
    await fireEvent.click(
      within(screen.getByTestId('table--repositories')).getByRole('button', {
        name: 'Add repository',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Repositories: new row' });
    await fireEvent.input(within(dialog).getByLabelText(/^Alias/), {
      target: { value: 'samm-assessments' },
    });
    await fireEvent.input(within(dialog).getByLabelText(/^Address on the Git server/), {
      target: { value: 'https://git.example.org/samm.git' },
    });
    await fireEvent.change(within(dialog).getByLabelText(/^Confidentiality/), {
      target: { value: '1' },
    });
    await fireEvent.input(within(dialog).getByLabelText(/^Retention/), {
      target: { value: 'P10Y' },
    });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    expect(screen.getByTestId('configuration-save')).not.toHaveAttribute('aria-disabled');
    await save();
    await waitFor(() => expect(stepUp).toHaveBeenCalled());
    expect(SAVES(kit)[0].body).toEqual({
      head: null,
      value: {
        repositories: [
          {
            alias: 'samm-assessments',
            remote: 'https://git.example.org/samm.git',
            confidentiality: 'restricted',
            retention: 'P10Y',
          },
        ],
      },
    });
    expect(JSON.parse(window.sessionStorage.getItem(PENDING_KEY) ?? '{}').head).toBe('');
  });

  it('finishes the first save after the identity was confirmed, and shows the installation as it is then', async () => {
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({
        head: '',
        person: ME,
        value: {
          repositories: [
            {
              alias: 'a',
              remote: 'https://x/a.git',
              confidentiality: 'restricted',
              retention: 'P1Y',
            },
          ],
        },
      }),
    );
    const kit = await open('new-installation#first-configuration-stepped-up');
    expect(screen.getByTestId('waited-notice')).toHaveTextContent('Your changes are back');
    await save();
    await screen.findByTestId('saved-notice');
    expect(SAVES(kit)[0].body).toMatchObject({ head: null });
    // The first configuration is in force: no notice about an empty installation, and its history has one entry.
    await waitFor(() => expect(screen.queryByTestId('head-notice')).not.toBeInTheDocument());
    expect(await screen.findByTestId('history-1a2b3c4')).toHaveTextContent('In force');
  });

  it('names the rules a first save broke before the identity is asked', async () => {
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await open('new-installation#first-configuration-invalid');
    await fireEvent.click(
      within(screen.getByTestId('table--repositories')).getByRole('button', {
        name: 'Add repository',
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Repositories: new row' });
    await fireEvent.input(within(dialog).getByLabelText(/^Alias/), { target: { value: 'a' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Add to the list' }));
    await save();
    expect(await screen.findByTestId('violations')).toHaveTextContent(
      '4 entries need a correction',
    );
    expect(stepUp).not.toHaveBeenCalled();
  });

  it('names a first configuration that was written and not applied', async () => {
    await open('new-installation#first-configuration-rejected-head');
    const notice = screen.getByTestId('head-notice');
    expect(notice).toHaveAttribute('data-kind', 'empty-rejected');
    expect(notice).toHaveTextContent('The latest change of Nov 25, 2026, 7:02 PM is not in force');
    expect(notice).toHaveTextContent('It was not signed.');
    expect(notice).toHaveTextContent('The form is empty. Enter the first configuration and save');
    // An empty form is nothing to save, even on top of a head that was rejected.
    expect(screen.getByTestId('configuration-save')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('save-rejected-note')).toBeInTheDocument();
    expect(await screen.findByTestId('history-9f3c2b8')).toHaveTextContent('Not in force');
  });
});

describe('who sees the configuration', () => {
  it.each(['workshop', 'read-only', 'category-admin'])(
    'says that it is not theirs in %s and asks nothing of the server',
    async (profile) => {
      const kit = await useProfile(profile);
      render(ConfigurationView, {});
      expect(await screen.findByTestId('configuration-no-right')).toHaveTextContent(
        'The configuration is not yours to change',
      );
      expect(screen.queryByTestId('configuration-sheet')).not.toBeInTheDocument();
      expect(kit.requests.filter((request) => request.includes('/admin/configuration'))).toEqual(
        [],
      );
    },
  );

  it('says it in German as a sentence, without the name of the right, and keeps the way back to the settings', async () => {
    await useProfile('workshop', 'de');
    render(ConfigurationView, {});
    const sentence = await screen.findByTestId('configuration-no-right');
    expect(sentence).toHaveTextContent(
      'Um die Konfiguration zu lesen oder zu ändern, brauchen Sie das Recht, sie zu verwalten.',
    );
    expect(sentence).not.toHaveTextContent(/administer|^Sie zu lesen/i);
    expect(get(breadcrumb)).toEqual([{ label: 'Konfiguration', href: '/settings/configuration' }]);
  });

  it('says the same where the server refuses a person whose session still shows the right', async () => {
    await useProfile('config-admin', 'en', {
      'GET /api/v1/admin/configuration': new Response('{"outcome":"FORBIDDEN"}', { status: 403 }),
    });
    render(ConfigurationView, {});
    expect(await screen.findByTestId('configuration-no-right')).toBeInTheDocument();
    expect(screen.queryByTestId('configuration-sheet')).not.toBeInTheDocument();
  });

  it('says that the page cannot be opened where the configuration cannot be read', async () => {
    await useProfile('config-admin', 'en', {
      'GET /api/v1/admin/configuration': new Response('{"outcome":"GIT_UNAVAILABLE"}', {
        status: 503,
      }),
    });
    render(ConfigurationView, {});
    expect(
      await screen.findByText(/Git server cannot be reached, so this page cannot be opened/),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('configuration-sheet')).not.toBeInTheDocument();
  });
});
