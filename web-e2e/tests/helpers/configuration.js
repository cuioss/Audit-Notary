import { expect } from '@playwright/test';
import { pinClock } from './incidents.js';
import { patchRead } from './samm.js';
import { FULL_LOAD_TIMEOUT } from './login.js';

/**
 * What the configuration editor (UC-OPS-1, UC-OPS-2, UC-OPS-6), the empty installation and the deletion of an expired
 * repository (UC-OPS-4) need of the page and of the mock (web-mock/README.adoc, Categories and Configuration): the addresses,
 * the paths of the requests, the facts of the configuration of the mock and the shared steps. The fixtures are static: a change
 * of the mock fails the tests that read the value.
 *
 * The clock of the page is the real one, and the times of the history and of the deadlines are shown in the zone of the
 * browser; every step that opens a page pins it to the instant the mock reads at (`pinClock` of `incidents.js`,
 * 2026-11-26T10:00:00Z), which also makes the "n days overdue" of an expired repository the same on every day.
 */

/** The address of the editor. */
export const CONFIGURATION_ADDRESS = '/settings/configuration';

/** The address of the page of the settings, where a configuration administrator finds the way to the editor. */
export const SETTINGS_ADDRESS = '/settings';

/** @returns the address of the editor with the changes of a commit of the history shown */
export function atAddress(commit) {
  return `${CONFIGURATION_ADDRESS}?at=${commit}`;
}

/** The paths of the requests at the mock. */
export const CONFIGURATION_PATH = '/api/v1/admin/configuration';
export const HISTORY_PATH = '/api/v1/admin/configuration/history';
export const DIFF_PATH = '/api/v1/admin/configuration/diff';
export const DUE_PATH = '/api/v1/due';

/** @returns the path of the deletion of an expired repository */
export function deletionPath(alias) {
  return `/api/v1/repositories/${alias}/deletion`;
}

/** The key of the edit that waits for the confirmation of the identity, and of the repository whose deletion waits. */
export const PENDING_KEY = 'audit_notary_configuration_pending';
export const DELETION_KEY = 'audit_notary_deletion_pending';

/** The head of the configuration of `config-admin` and the commits of its history, newest first (`admin-configuration.json`). */
export const HEAD = 'd41c7a9';
export const COMMITS = [
  {
    commit: 'd41c7a9',
    at: 'Nov 24, 2026, 5:40 PM',
    by: 'Noor Haddad',
    state: 'In force',
    changes: '2',
  },
  {
    commit: 'b82f0e5',
    at: 'Nov 20, 2026, 10:05 AM',
    by: 'Sam Okafor',
    state: 'Replaced',
    changes: '3',
  },
  {
    commit: '7c3a9d1',
    at: 'Nov 12, 2026, 2:22 PM',
    by: 'Noor Haddad',
    state: 'Replaced',
    changes: '5',
  },
  {
    commit: 'c91e6d2',
    at: 'Oct 8, 2026, 11:45 AM',
    by: 'Sam Okafor',
    state: 'Replaced',
    changes: '6',
  },
  {
    commit: '5a7c1f3',
    at: 'Sep 17, 2026, 4:10 PM',
    by: 'Noor Haddad',
    state: 'Replaced',
    changes: '3',
  },
  {
    commit: '0b9d2e4',
    at: 'Sep 3, 2026, 10:30 AM',
    by: 'Noor Haddad',
    state: 'Replaced',
    changes: '6',
  },
];

/** The thirteen repositories of the configuration, in the order of the list. */
export const REPOSITORIES = [
  'samm-assessments',
  'threat-models',
  'isms-register',
  'isms-core',
  'directory',
  'isms-incidents-2025',
  'isms-incidents-2026',
  'test-notes',
  'meeting-minutes',
  'supplier-assessments',
  'isms-incidents-2018',
  'isms-incidents-2019',
  'pilot-notes',
];

/**
 * The number of rows of the rights of the configuration and of its list of the categories: one entry for each of the seven
 * categories of the installation, the two that are off marked off (a category keeps its entry, configuration.adoc, the
 * setting `categories`).
 */
export const RIGHTS_ROWS = 12;
export const CATEGORY_ROWS = 7;

/** The categories at a glance: the seven categories of the installation and whether the mark of their entry switches them on. */
export const OVERVIEW = [
  { id: 'samm', state: 'On' },
  { id: 'threat-models', state: 'On' },
  { id: 'incident-reports', state: 'On' },
  { id: 'isms', state: 'On' },
  { id: 'test-note', state: 'On' },
  { id: 'meeting-minutes', state: 'Off' },
  { id: 'supplier-assessment', state: 'Off' },
];

/** The two repositories of the Due list whose retention has ended, with what the entry and the dialog say in English. */
export const EXPIRED = {
  'isms-incidents-2018': {
    retention: 'Kept for 7 years from the end of 2018.',
    ended: 'December 31, 2025',
    overdue: '330 days overdue',
  },
  'pilot-notes': {
    retention: 'Kept for 1 year from March 14, 2025, the day it was created.',
    ended: 'March 14, 2026',
    overdue: '257 days overdue',
  },
};

/** What a deletion of the mock answers: the day the repository was deleted. */
export const DELETED_ON = 'November 26, 2026';

/**
 * Signs in at the mock and waits for the editor at the returned address: the sheet is drawn once the configuration is read.
 * On a phone the top bar shows only the last step of a path, so the title of the page is not what is waited for.
 *
 * @param page the page
 * @param address the canonical address to return to
 * @param view the test id that shows the page is drawn
 */
export async function loginToConfiguration(
  page,
  address = CONFIGURATION_ADDRESS,
  view = 'configuration-sheet',
) {
  await pinClock(page);
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/** Signs in and waits for the page of a person who may not administer the configuration. */
export async function loginToNoRight(page) {
  await loginToConfiguration(page, CONFIGURATION_ADDRESS, 'configuration-no-right');
}

/**
 * Signs in and waits for the start page, with the daybook drawn.
 *
 * @param page the page
 * @param view the test id that shows the page is drawn
 */
export async function loginToStart(page, view = 'due-list') {
  await pinClock(page);
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent('/')}`);
  await expect(page).toHaveURL('/');
  await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/**
 * Makes the installation one that confirms the identity by password: the status of the mock names the identity provider.
 *
 * @param page the page
 */
export async function confirmByPassword(page) {
  await patchRead(page, '**/api/v1/status', (body) => ({ ...body, stepUp: 'password' }));
}

/**
 * The holder of a field of the form of the configuration.
 *
 * @param page the page
 * @param pointer the JSON Pointer of the property
 */
export function setting(page, pointer) {
  return page.locator(`[data-testid="configuration-form"] [data-pointer="${pointer}"]`);
}

/** The folded sections of the rendered form (the tables of the form are no section). */
const FOLDED = '[data-testid="configuration-form"] section.section--folded[data-pointer]';

/**
 * The toggle of the heading of a folded section: the one place that names how a spec finds it.
 *
 * @param page the page
 * @param pointer the JSON Pointer of the section (`/drafts`)
 */
export function toggleOf(page, pointer) {
  return page.locator(`section[data-pointer="${pointer}"] .disclosure__toggle`);
}

/**
 * The nine settings sections that the form folds today, as the specs expect them: a spec that asserts the state of every
 * section (`configuration.spec.js`, `mobile.spec.js`) names them here. The helpers below do not read this list: they find the
 * folded sections in the rendered form, so a tenth section is opened by them without an edit.
 *
 * A spec of this suite finds no field of a section by a role query and cannot fill it while its section is folded (the first
 * desktop run of the fold failed on exactly that), so a spec opens the section first.
 */
export const FOLDED_SECTIONS = [
  '/rail',
  '/step-up',
  '/save',
  '/drafts',
  '/fetch',
  '/anchor',
  '/mcp',
  '/web',
  '/directory',
];

/**
 * The one way a spec opens a folded section of the form: it presses the toggle of the heading and waits until the section
 * says it is open. A section that is open already, or a part of the form that does not fold, is left as it is.
 *
 * @param page the page
 * @param pointer the JSON Pointer of the section (`/drafts`) or of a field below it (`/drafts/expiry`)
 * @param options `quietly` opens it with a click event that moves no focus: after a click on the toggle, the Tab walk of the
 * keyboard sweep (`walkWithTab`) began behind that toggle and reached none of the controls before it (seen in the first run of
 * the sweep row with every section open)
 */
export async function openSection(page, pointer, { quietly = false } = {}) {
  const section = `/${pointer.split('/')[1]}`;
  // The form may not be drawn yet (a language, a return from the login draw it again): wait for the place of the section,
  // then look whether the form folds it. A table of the form is no section and has no toggle.
  await page
    .locator(`[data-testid="configuration-form"] [data-pointer="${section}"]`)
    .first()
    .waitFor();
  const folded = page.locator(`${FOLDED}[data-pointer="${section}"]`);
  if ((await folded.count()) === 0) return;
  const toggle = toggleOf(page, section);
  await toggle.waitFor();
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await (quietly ? toggle.dispatchEvent('click') : toggle.click());
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/**
 * Opens every folded section of the form, for a pass that has to read all of it (an accessibility, contrast or theme pass).
 * It moves no focus, so a keyboard pass after it still walks the whole page from its start.
 *
 * @param page the page
 */
export async function openAllSections(page) {
  // The form is drawn once its first section is: the sections are the ones the rendered form folds.
  await page.locator(FOLDED).first().waitFor();
  const sections = await page
    .locator(FOLDED)
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-pointer')));
  for (const section of sections) {
    await openSection(page, section, { quietly: true });
  }
}

/**
 * Types a new length of time into "How recent the confirmation must be": the smallest edit that makes the form changed.
 * Its section is opened first.
 *
 * @param page the page
 * @param period the period, `PT10M` by default
 */
export async function typeMaxAge(page, period = 'PT10M') {
  await openSection(page, '/step-up');
  await setting(page, '/step-up/max-age').getByRole('textbox').fill(period);
}

/** The list of the form with its acts, by the key of its pointer (`repositories`, `rights`, `categories`). */
export function tableOf(page, key) {
  return page.getByTestId(`table--${key}`);
}

/** The table of a list of the form by its caption, which is its accessible name and no heading. */
export function listOf(page, caption) {
  return page.getByRole('table', { name: caption, exact: true });
}

/**
 * Presses the act and waits for the answer of the server to the save.
 *
 * @param page the page
 * @param status the status the save is answered with
 */
export async function saveAnswered(page, status) {
  const answered = page.waitForResponse(
    (response) =>
      response.url().endsWith(CONFIGURATION_PATH) &&
      response.request().method() === 'PUT' &&
      response.status() === status,
  );
  await page.getByTestId('configuration-save').click();
  await answered;
}

/**
 * Counts the reads the page sends from now on, by path; the mock records only the requests that change something.
 *
 * @param page the page
 * @returns a function that gives the number of reads of a path so far
 */
export function countReads(page) {
  const paths = [];
  page.on('request', (sent) => {
    if (sent.method() === 'GET') paths.push(new URL(sent.url()).pathname);
  });
  return (path) => paths.filter((entry) => entry === path).length;
}

/**
 * Records every read (GET) the page sends to the API, whatever its path (the files of the app itself are no reads of data).
 *
 * @param page the page
 * @returns a function that gives the reads so far, as `path?query`
 */
export function allReads(page) {
  const sent = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') return;
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/')) sent.push(`${url.pathname}${url.search}`);
  });
  return () => [...sent];
}

/**
 * Counts every request the page sends to the administration of the configuration, reads included.
 *
 * @param page the page
 * @returns a function that gives the paths so far
 */
export function adminRequests(page) {
  const paths = [];
  page.on('request', (sent) => {
    const path = new URL(sent.url()).pathname;
    if (path.startsWith('/api/v1/admin/')) paths.push(`${sent.method()} ${path}`);
  });
  return () => [...paths];
}

/**
 * @param sent the recorded requests of the mock
 * @returns the bodies of the saves of the configuration, in the order they were sent
 */
export function saveBodies(sent) {
  return sent
    .filter((act) => act.path === CONFIGURATION_PATH && act.method === 'PUT')
    .map((act) => act.body);
}

/**
 * @param sent the recorded requests of the mock
 * @param alias the repository
 * @returns the bodies of the deletions of a repository, in the order they were sent
 */
export function deletions(sent, alias) {
  return sent
    .filter((act) => act.path === deletionPath(alias) && act.method === 'POST')
    .map((act) => act.body);
}

/**
 * Opens the confirmation of the deletion of an expired repository from the start page and waits until the dialog is open.
 *
 * @param page the page
 * @param alias the repository
 */
export async function reviewDeletion(page, alias = 'isms-incidents-2018') {
  // The button is named by its whole alias ("Review deletion of pilot-notes", in German "Löschen prüfen: pilot-notes"): exactly,
  // so that another repository whose alias starts the same (`pilot-notes-archive`) is another button.
  const entries = page.locator('li[data-kind="expired"]');
  await entries
    .getByRole('button', { name: `Review deletion of ${alias}`, exact: true })
    .or(entries.getByRole('button', { name: `Löschen prüfen: ${alias}`, exact: true }))
    .click();
  await expect(page.locator('dialog[open]').getByTestId('expired-dialog')).toBeVisible();
}

/**
 * The dialog that is open and holds a test id: the page keeps several in the document, so the open one is what is asked.
 *
 * @param page the page
 * @param testId the test id of what the dialog holds
 */
export function openDialogWith(page, testId) {
  return page.locator('dialog[open]').filter({ has: page.getByTestId(testId) });
}

/**
 * Adds a repository to the list of the form through the dialog of a new row, as a person does.
 *
 * @param page the page
 * @param alias the alias
 * @param options the address, the confidentiality (its words) and the retention (its shape in the file)
 */
export async function addRepository(
  page,
  alias = 'audit-evidence',
  {
    remote = `https://git.example.org/audit/${alias}.git`,
    confidentiality = 'Restricted',
    retention = 'P10Y',
  } = {},
) {
  await tableOf(page, 'repositories').getByRole('button', { name: 'Add repository' }).click();
  const dialog = page.getByRole('dialog', { name: 'Repositories: new row' });
  await dialog.getByRole('textbox', { name: /^Alias/ }).fill(alias);
  await dialog.getByRole('textbox', { name: /^Address on the Git server/ }).fill(remote);
  await dialog
    .getByRole('combobox', { name: /^Confidentiality/ })
    .selectOption({ label: confidentiality });
  await dialog.getByRole('textbox', { name: /^Retention/ }).fill(retention);
  await dialog.getByRole('button', { name: 'Add to the list' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
}

/**
 * The Due list of the mock with one more repository whose retention has ended, as a stale list of a person would show it.
 *
 * @param page the page
 * @param repository the alias
 * @param due the day the retention is said to have ended
 */
export async function listAlso(page, repository, due) {
  await patchRead(page, `**${DUE_PATH}`, (body) => ({
    ...body,
    items: [
      ...body.items,
      {
        kind: 'expired',
        lens: 'settings',
        title: `Repository ${repository}`,
        address: null,
        due,
        repository,
        retention: 'P7Y',
        basis: 'YEAR_END',
        startedOn: '2019-12-31',
      },
    ],
  }));
}

/**
 * Opens the dialog of the second right of the list, and in it the dialog that adds an action, in either language: the row is
 * found by its place, the act that adds by its place in the table, not by their words.
 *
 * @param page the page
 */
export async function openActionsOfSecondRight(page) {
  await tableOf(page, 'rights').locator('tr[data-row="1"] button').first().click();
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page
    .locator('dialog[open]')
    .getByTestId('table--actions')
    .locator('.table__add button')
    .click();
  await expect(page.locator('dialog[open]')).toHaveCount(2);
}
