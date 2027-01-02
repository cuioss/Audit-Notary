import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { useLanguage } from './helpers/documents.js';
import { FULL_LOAD_TIMEOUT } from './helpers/login.js';
import {
  CATEGORY_ROWS,
  DELETED_ON,
  DELETION_KEY,
  DUE_PATH,
  EXPIRED,
  COMMITS,
  CONFIGURATION_ADDRESS,
  CONFIGURATION_PATH,
  DIFF_PATH,
  HEAD,
  HISTORY_PATH,
  OVERVIEW,
  PENDING_KEY,
  REPOSITORIES,
  RIGHTS_ROWS,
  SETTINGS_ADDRESS,
  addRepository,
  listAlso,
  loginToStart,
  adminRequests,
  allReads,
  deletionPath,
  deletions,
  FOLDED_SECTIONS,
  reviewDeletion,
  confirmByPassword,
  atAddress,
  countReads,
  listOf,
  tableOf,
  loginToConfiguration,
  loginToNoRight,
  openAllSections,
  openDialogWith,
  openSection,
  saveAnswered,
  saveBodies,
  setting,
  toggleOf,
  typeMaxAge,
} from './helpers/configuration.js';
import { acts, broadcast, clearActs, gotoState, useScenario } from './helpers/mock.js';
import { refuseRead } from './helpers/incidents.js';
import { NOOR_HADDAD } from './helpers/person-ids.js';

/**
 * The configuration editor (UC-OPS-1, UC-OPS-2, UC-OPS-6, AUN-WEB-3, AUN-WEB-6, rest-api.adoc, points 147 to 160): the page
 * `/settings/configuration` of a configuration administrator: the form generated from the schema of the read (the lists of
 * repositories, rights and categories with their dialogs over a copy, and the nested one for the actions of a right), what the
 * installation does with each repository, the categories at a glance, and the history with the changes of one commit. They
 * run against the profile `config-admin` of the mock and its `configuration-*` states (web-mock/README.adoc, Categories and
 * Configuration). Every page is pinned to the instant the mock reads at (2026-11-26T10:00:00Z), and the suite pins the zone to
 * Europe/Berlin.
 */

/** The rows of a table of the form: the heading row is one of them. */
async function rowsOf(table) {
  return (await table.getByRole('row').count()) - 1;
}

test.describe('the configuration editor reads the configuration (UC-OPS-6)', () => {
  test('a configuration administrator finds the repositories, the access, the categories, the settings and the history', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Configuration');
    await expect(page.getByTestId('configuration-view')).toContainText(
      'A change is saved for everyone at once.',
    );
    // What the installation does with the repositories, then the form, then the categories at a glance, then the history.
    const order = await page
      .getByTestId('configuration-sheet')
      .locator(
        '[data-testid="repository-states"], [data-testid="configuration-form"], [data-testid="category-overview"], [data-testid="configuration-history"]',
      )
      .evaluateAll((sections) => sections.map((section) => section.dataset.testid));
    expect(order).toEqual([
      'repository-states',
      'configuration-form',
      'category-overview',
      'configuration-history',
    ]);
    await expect(page.getByTestId('repository-states')).toContainText(
      'All 13 repositories are served.',
    );
    // The lists are tables, named by their captions; their captions are no headings.
    for (const caption of ['Repositories', 'Access', 'Categories']) {
      await expect(listOf(page, caption)).toBeVisible();
    }
    const repositories = tableOf(page, 'repositories');
    await expect.poll(() => rowsOf(repositories)).toBe(REPOSITORIES.length);
    for (const [index, alias] of REPOSITORIES.entries()) {
      await expect(repositories.getByRole('row').nth(index + 1)).toContainText(alias);
    }
    await expect(repositories.getByRole('row').nth(1)).toContainText(
      'https://git.example.org/audit/samm-assessments.git',
    );
    await expect(repositories.getByRole('row').nth(1)).toContainText('Restricted');
    // A length of time is words wherever it is not typed, as the record of a change reads it.
    await expect(repositories.getByRole('row').nth(1)).toContainText('10 years');
    await expect(repositories.getByRole('row').nth(4)).toContainText('Without an end');
    await expect(repositories).not.toContainText(/P\d+Y|unlimited/);
    await expect(repositories.getByRole('row').nth(6)).toContainText('Strongly restricted');
    await expect(repositories.getByRole('row').nth(8)).toContainText(
      'Public inside the organisation',
    );
    await expect.poll(() => rowsOf(tableOf(page, 'rights'))).toBe(RIGHTS_ROWS);
    // A right is its words, never its name; a person with no right to read the groups finds them as the identity provider gives them.
    const rights = tableOf(page, 'rights');
    await expect(rights.getByRole('row').nth(2)).toContainText('threat-modelers');
    // The actions of a right are a list of the language (Intl.ListFormat): in English the last one follows ", and".
    await expect(rights.getByRole('row').nth(2)).toContainText(
      'Read, Edit, and Approve and release',
    );
    await expect(rights.getByRole('row').nth(7)).toContainText(
      'Read, Edit, and Administer the catalogs',
    );
    await expect(rights.getByRole('row').nth(12)).toContainText('Administer the categories');
    await expect(rights).not.toContainText('administer-categories');
    await expect.poll(() => rowsOf(tableOf(page, 'categories'))).toBe(CATEGORY_ROWS);
    await expect(tableOf(page, 'categories').getByRole('row').nth(1)).toContainText('SAMM');
    // The sections of the form are headings of the sheet, in the words of the domain.
    for (const heading of [
      'Settings',
      'Confirming identity again',
      'Drafts',
      'Updates from the Git server',
      'Proof of the history',
      'Access for agents',
      'Web app',
      'Directory',
      'History of the configuration',
    ]) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
    // The heading of a section of the form is the sheet's, the same words stand in its margin: "Saving" is both.
    await expect(
      page.getByTestId('configuration-form').getByRole('heading', { name: 'Saving', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Repositories', exact: true })).toHaveCount(0);
    // The nine settings sections start folded behind their headings; the fields are read with every section open.
    // The helpers open the sections the form folds; the form folds exactly these nine, and a tenth fails here.
    await expect(page.locator('section.section--folded[data-pointer]')).toHaveCount(
      FOLDED_SECTIONS.length,
    );
    for (const pointer of FOLDED_SECTIONS) {
      await expect(toggleOf(page, pointer)).toHaveAttribute('aria-expanded', 'false');
    }
    await openAllSections(page);
    await expect(setting(page, '/step-up/enabled')).toContainText('Ask for the confirmation');
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT5M');
    // How a length of time is written is said once for the form; each field has a short example of its own, which describes it.
    await expect(page.getByText('A length of time is written as P, then years')).toHaveCount(1);
    await expect(
      setting(page, '/step-up/max-age').getByRole('textbox'),
    ).toHaveAccessibleDescription('For example PT5M: five minutes.');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveAccessibleDescription(
      'For example P7D: seven days.',
    );
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveValue('P30D');
    await expect(setting(page, '/web/session/idle-timeout').getByRole('textbox')).toHaveValue(
      'PT30M',
    );
    // The mock of this profile has no catalog of roles: the field says so in words (a limit of the mock).
    await expect(setting(page, '/directory/backstage/defaults/owner-role')).toContainText(
      'The list could not be loaded.',
    );
    // What is in force, how a save is made, and nothing to save yet.
    await expect(page.getByTestId('configuration-facts')).toContainText(
      'Nov 24, 2026, 5:40 PM, Noor Haddad',
    );
    await expect(page.getByTestId('configuration-facts')).toContainText('0.1.0-SNAPSHOT');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Everything is saved for everyone.',
    );
    await expect(page.getByTestId('configuration-save')).toHaveText('Save for everyone');
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await expect(page.getByTestId('configuration-sheet')).toContainText(
      'Nothing changed since the configuration in force.',
    );
    await expect(page.getByTestId('configuration-sheet')).toContainText(
      'A save adds one signed entry to the history and takes effect at once.',
    );
    // No head notice, no refusal, no request that changes something.
    for (const id of ['head-notice', 'refusal', 'violations', 'saved-notice', 'waited-notice']) {
      await expect(page.getByTestId(id)).toHaveCount(0);
    }
    await expectNoSeriousViolations(page, 'configuration: the configuration');
  });

  test('the page is read in German, with the words of the domain', async ({ page, request }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Konfiguration');
    await expect(page.getByTestId('repository-states')).toContainText('Alle 13 Repositories');
    await expect(listOf(page, 'Repositories')).toBeVisible();
    await expect(listOf(page, 'Zugriff')).toBeVisible();
    await expect(tableOf(page, 'rights').getByRole('row').nth(2)).toContainText('Lesen');
    await expect(tableOf(page, 'rights').getByRole('row').nth(2)).toContainText(
      'Prüfen und freigeben',
    );
    await expect(page.getByTestId('configuration-save')).toHaveText('Für alle speichern');
    await expect(page.getByTestId('configuration-save-state')).toContainText(
      'Alles ist für alle gespeichert.',
    );
    await expect(page.getByRole('heading', { name: 'Verlauf der Konfiguration' })).toBeVisible();
    await expect(page.getByTestId('configuration-facts')).toContainText('24.11.2026, 17:40');
    await expectNoSeriousViolations(page, 'configuration: the configuration (de)');
  });

  test('the categories at a glance say which category is on, from the value being edited, and write nothing', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await clearActs(request);
    // The categories of the installation are the registry's: the overview has a row for each of them, and for no other.
    const registry = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/v1/admin/categories',
    );
    await loginToConfiguration(page);
    const registered = ((await (await registry).json()).categories ?? []).map(
      (category) => category.id,
    );
    expect(registered.length).toBeGreaterThan(0);
    const overview = page.getByTestId('category-overview');
    await expect(overview).toContainText('Categories at a glance');
    await expect(overview.locator('tr[data-testid^="category-overview-"]')).toHaveCount(
      registered.length,
    );
    for (const id of registered) {
      await expect(page.getByTestId(`category-overview-${id}`)).toHaveCount(1);
    }
    // Which of them the configuration switches on is the fixture's: every registered category has its expected state.
    expect(OVERVIEW.map((entry) => entry.id).sort()).toEqual([...registered].sort());
    for (const entry of OVERVIEW) {
      const row = page.getByTestId(`category-overview-${entry.id}`);
      await expect(row).toContainText(entry.state);
    }
    // The kinds and what each needs are the catalogue's: Assessment needs Scope, Risk is a kind of ISMS.
    await expect(page.getByTestId('category-overview-samm')).toContainText(
      'Assessment, needs Scope',
    );
    await expect(page.getByTestId('category-overview-isms')).toContainText('Management review');
    await expect(page.getByTestId('category-overview-supplier-assessment')).toContainText(
      'Supplier review, needs Supplier questionnaire',
    );
    // The switch is the mark of the category's entry in the list above: without the mark Supplier assessment is on, before
    // anything is saved.
    const categories = tableOf(page, 'categories');
    const supplier = page.getByTestId('category-overview-supplier-assessment');
    const entry = categories.getByRole('button', { name: 'Edit row 7 of Categories', exact: true });
    await entry.click();
    let dialog = page.getByRole('dialog', { name: 'Categories: row 7' });
    await expect(
      dialog.getByRole('combobox', { name: 'Category' }).locator('option:checked'),
    ).toHaveText('Supplier assessment');
    await expect(dialog.getByRole('switch', { name: 'Switched off' })).toBeChecked();
    await dialog.getByRole('switch', { name: 'Switched off' }).click();
    await dialog.getByRole('button', { name: 'Apply changes' }).click();
    await expect(supplier).toContainText('On');
    await expect(supplier).not.toContainText('Off');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    // An entry that is removed is no switch: the overview says that the category has no entry, neither on nor off.
    await categories.getByRole('button', { name: 'Remove row 7 of Categories' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove row' }).click();
    await expect(supplier).toContainText('No entry');
    await expect(supplier).not.toContainText(/\bO(n|ff)\b/);
    // The entry with its mark switches the category off again, and the page has written nothing.
    await categories.getByRole('button', { name: 'Add category' }).click();
    dialog = page.getByRole('dialog', { name: 'Categories: new row' });
    await dialog
      .getByRole('combobox', { name: 'Category' })
      .selectOption({ label: 'Supplier assessment' });
    await dialog.getByRole('switch', { name: 'Switched off' }).click();
    await dialog.getByRole('button', { name: 'Add to the list' }).click();
    await expect(supplier).toContainText('Off');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Everything is saved for everyone.',
    );
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    expect(await acts(request)).toEqual([]);
    await expectNoSeriousViolations(page, 'configuration: the categories at a glance');
  });
});

test.describe('the lists of the form are edited in dialogs over a copy (UC-OPS-2)', () => {
  test('a repository is edited, added, moved and removed, and the form says it is changed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    const table = tableOf(page, 'repositories');
    // Edit the first row: cancelling changes nothing, applying does.
    await table.getByRole('button', { name: 'Edit row 1 of Repositories', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Repositories: row 1' });
    await expect(editor.getByRole('textbox', { name: /^Alias/ })).toHaveValue('samm-assessments');
    await editor.getByRole('textbox', { name: /^Retention/ }).fill('P12Y');
    await editor.getByRole('button', { name: 'Cancel' }).click();
    // A changed row asks before the change is given up.
    await page.getByTestId('dialog-discard-confirm').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(table.getByRole('row').nth(1)).not.toContainText('12 years');
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await table.getByRole('button', { name: 'Edit row 1 of Repositories', exact: true }).click();
    await page
      .getByRole('dialog')
      .getByRole('textbox', { name: /^Retention/ })
      .fill('P12Y');
    await page.getByRole('dialog').getByRole('button', { name: 'Apply changes' }).click();
    await expect(table.getByRole('row').nth(1)).toContainText('12 years');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    // Add a repository.
    await table.getByRole('button', { name: 'Add repository' }).click();
    const added = page.getByRole('dialog', { name: 'Repositories: new row' });
    await added.getByRole('textbox', { name: /^Alias/ }).fill('audit-evidence');
    await added
      .getByRole('textbox', { name: /^Address on the Git server/ })
      .fill('https://git.example.org/audit/audit-evidence.git');
    await added
      .getByRole('combobox', { name: /^Confidentiality/ })
      .selectOption({ label: 'Restricted' });
    await added.getByRole('textbox', { name: /^Retention/ }).fill('P3Y');
    await added.getByRole('button', { name: 'Add to the list' }).click();
    await expect.poll(() => rowsOf(table)).toBe(REPOSITORIES.length + 1);
    await expect(table.getByRole('row').nth(14)).toContainText('audit-evidence');
    // Move the new row up and remove the one it passes, after the question.
    await table.getByRole('button', { name: 'Move up, row 14 of Repositories' }).click();
    await expect(table.getByRole('row').nth(13)).toContainText('audit-evidence');
    await table.getByRole('button', { name: 'Remove row 14 of Repositories' }).click();
    await expect(page.getByRole('dialog')).toContainText('Remove row 14 of Repositories?');
    await page.getByRole('dialog').getByRole('button', { name: 'Remove row' }).click();
    await expect.poll(() => rowsOf(table)).toBe(REPOSITORIES.length);
    await expect(table).not.toContainText('pilot-notes');
    await expectNoSeriousViolations(page, 'configuration: the lists');
  });

  test('a right is edited with its actions in a dialog of its own, inside the dialog of the row', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    const rights = tableOf(page, 'rights');
    await rights.getByRole('button', { name: 'Edit row 2 of Access' }).click();
    const row = page.getByRole('dialog', { name: 'Access: row 2' });
    await expect(row.getByRole('textbox', { name: /^Group/ })).toHaveValue('threat-modelers');
    await expect(row.getByRole('textbox', { name: /^Repository/ })).toHaveValue('threat-models');
    // The actions are a table of one column in the row, named by its caption in the row's dialog.
    const actions = row.getByTestId('table--actions');
    await expect(actions).toContainText('Read');
    await expect(actions).toContainText('Approve and release');
    await expect.poll(() => rowsOf(actions.getByRole('table'))).toBe(3);
    await expectNoSeriousViolations(page, 'configuration: a right');
    // The second dialog opens over the first; both stay in the document, and Escape closes the inner one only.
    await actions.getByRole('button', { name: 'Add right' }).click();
    const inner = page.getByRole('dialog', { name: 'Rights: new row' });
    await expect(inner).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(2);
    await expectNoSeriousViolations(page, 'configuration: the actions of a right');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(row).toBeVisible();
    // Choose an action, add it to the list: the row's list grows, the outer dialog is still open.
    await actions.getByRole('button', { name: 'Add right' }).click();
    await page
      .getByRole('dialog', { name: 'Rights: new row' })
      .getByRole('combobox', { name: 'Rights' })
      .selectOption({ label: 'Administer the catalogs' });
    await page
      .getByRole('dialog', { name: 'Rights: new row' })
      .getByRole('button', { name: 'Add to the list' })
      .click();
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect.poll(() => rowsOf(actions.getByRole('table'))).toBe(4);
    // The table of the page behind has not changed, nor has the form: the row is a copy.
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await row.getByRole('button', { name: 'Cancel' }).click();
    // The row's list grew: the row asks before the change is given up.
    await page.getByTestId('dialog-discard-confirm').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(rights.getByRole('row').nth(2)).not.toContainText('Administer the catalogs');
    // Again, applying: the cell of the table lists the actions on one line, and the form is changed.
    await rights.getByRole('button', { name: 'Edit row 2 of Access' }).click();
    const again = page.getByRole('dialog', { name: 'Access: row 2' });
    await again.getByTestId('table--actions').getByRole('button', { name: 'Add right' }).click();
    await page
      .getByRole('dialog', { name: 'Rights: new row' })
      .getByRole('combobox', { name: 'Rights' })
      .selectOption({ label: 'Administer the catalogs' });
    await page
      .getByRole('dialog', { name: 'Rights: new row' })
      .getByRole('button', { name: 'Add to the list' })
      .click();
    await again
      .getByTestId('table--actions')
      .getByRole('button', { name: 'Remove row 1 of Rights', exact: true })
      .click();
    await page
      .getByRole('dialog', { name: /Remove row 1 of Rights\?/ })
      .getByRole('button', { name: 'Remove row' })
      .click();
    await again.getByRole('button', { name: 'Apply changes' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(rights.getByRole('row').nth(2)).toContainText(
      'Edit, Approve and release, and Administer the catalogs',
    );
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
  });

  test('leaving the page with changes asks first, and staying keeps them', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await page.getByTestId('nav-due').click();
    await expect(page.getByTestId('leave-stay')).toBeVisible();
    await expectNoSeriousViolations(page, 'configuration: leaving with changes');
    await page.getByTestId('leave-stay').click();
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await page.getByTestId('nav-due').click();
    await page.getByTestId('leave-confirm').click();
    await expect(page).toHaveURL('/');
    await expect(page.getByTestId('due-view')).toBeVisible();
  });

  test('a name of 200 letters without a place to break stays inside the form, in the list of repositories', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    const table = tableOf(page, 'repositories');
    await table.getByRole('button', { name: 'Add repository' }).click();
    const added = page.getByRole('dialog', { name: 'Repositories: new row' });
    await added.getByRole('textbox', { name: /^Alias/ }).fill('x'.repeat(200));
    // A browser error shows once its field is left: leave it before the click, so the grown dialog does not move the button.
    await added.getByRole('textbox', { name: /^Alias/ }).blur();
    await added.getByRole('button', { name: 'Add to the list' }).click();
    const row = table.getByRole('row').nth(REPOSITORIES.length + 1);
    await expect(row).toContainText('x'.repeat(200));
    const sheet = await page.getByTestId('configuration-sheet').boundingBox();
    const frame = await table.boundingBox();
    expect(frame.x + frame.width).toBeLessThanOrEqual(sheet.x + sheet.width + 0.5);
    // The page itself does not scroll sideways.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });

  test('choosing a change of the history is no departure and keeps what was typed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await page.getByTestId(`history-show-${COMMITS[2].commit}`).click();
    await expect(page).toHaveURL(atAddress(COMMITS[2].commit));
    await expect(page.getByTestId('leave-stay')).toBeHidden();
    await expect(page.getByTestId('history-diff')).toBeVisible();
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
  });

  test('the save key applies a changed row, the form says it is changed, and the browser saves no page', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    // Whether the save key reached the window with its default cancelled: a cancelled default is no save of the page.
    await page.evaluate(() => {
      window.saveKeyDefaults = [];
      window.addEventListener('keydown', (event) => {
        if (event.key.toLowerCase() === 's') window.saveKeyDefaults.push(event.defaultPrevented);
      });
    });
    const table = tableOf(page, 'repositories');
    await table.getByRole('button', { name: 'Edit row 1 of Repositories', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Repositories: row 1' });
    await expect(editor.getByRole('button', { name: 'Apply changes' })).toHaveAttribute(
      'aria-keyshortcuts',
      'Meta+S Control+S',
    );
    await editor.getByRole('textbox', { name: /^Retention/ }).fill('P12Y');
    // `ControlOrMeta` is Control on Windows and Linux and Meta on macOS
    // (https://playwright.dev/docs/api/class-keyboard#keyboard-press).
    await page.keyboard.press('ControlOrMeta+S');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(table.getByRole('row').nth(1)).toContainText('12 years');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    expect(await page.evaluate(() => window.saveKeyDefaults)).toEqual([true]);
  });

  test('Escape on a changed row asks, keeping on editing keeps the value, and discarding leaves the row as it was', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    const table = tableOf(page, 'repositories');
    await table.getByRole('button', { name: 'Edit row 1 of Repositories', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Repositories: row 1' });
    const retention = editor.getByRole('textbox', { name: /^Retention/ });
    await retention.fill('P12Y');
    await page.keyboard.press('Escape');
    const keep = page.getByTestId('dialog-discard-keep');
    await expect(keep).toBeFocused();
    await expect(page.locator('dialog[open]')).toHaveCount(2);
    await expectNoSeriousViolations(page, 'configuration: the discard question of a row');
    // The question is topmost and has no save act: the key applies nothing under it.
    await page.keyboard.press('ControlOrMeta+S');
    await expect(page.locator('dialog[open]')).toHaveCount(2);
    await keep.click();
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expect(retention).toHaveValue('P12Y');
    // Asked again, discarding closes the row and gives the change up.
    await retention.press('Escape');
    await page.getByTestId('dialog-discard-confirm').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(table.getByRole('row').nth(1)).not.toContainText('12 years');
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
  });
});

test.describe('the history of the configuration (UC-OPS-6)', () => {
  test('lists the changes newest first, with who, what became of each and how many things it changed, and asks for no changes yet', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    const reads = countReads(page);
    await loginToConfiguration(page);
    const history = page.getByTestId('configuration-history');
    await expect(history).toContainText('Every change, newest first, with what became of it.');
    const table = page.getByTestId('history-table');
    await expect.poll(() => rowsOf(table)).toBe(COMMITS.length);
    for (const [index, entry] of COMMITS.entries()) {
      const row = page.getByTestId(`history-${entry.commit}`);
      await expect(table.getByRole('row').nth(index + 1)).toHaveAttribute(
        'data-testid',
        `history-${entry.commit}`,
      );
      await expect(row).toContainText(entry.at);
      await expect(row).toContainText(entry.by);
      await expect(row).toContainText(entry.state);
      // The cell of its own: the date of the row holds digits as well.
      await expect(row.locator('td').nth(2)).toHaveText(entry.changes);
      // The hash is only in the address; no hash is shown.
      await expect(row).not.toContainText(entry.commit);
      await expect(page.getByTestId(`history-show-${entry.commit}`)).toHaveAttribute(
        'href',
        atAddress(entry.commit),
      );
    }
    await expect(page.getByTestId('history-show-d41c7a9')).toHaveAccessibleName(
      'Show changes of Nov 24, 2026, 5:40 PM',
    );
    await expect(page.getByTestId('history-choose')).toHaveCount(0);
    await expect(page.getByTestId('history-diff')).toHaveCount(0);
    expect(reads(HISTORY_PATH)).toBe(1);
    expect(reads(DIFF_PATH)).toBe(0);
  });

  test('a chosen change stands under the list as the record of a release, read row by row, with periods in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await page.getByTestId('history-show-7c3a9d1').click();
    await expect(page).toHaveURL(atAddress('7c3a9d1'));
    const diff = page.getByTestId('history-diff');
    await expect(diff).toContainText(
      'What the change of Nov 12, 2026, 2:22 PM by Noor Haddad changed',
    );
    const record = page.getByTestId('configuration-record');
    await expect(record).toBeVisible();
    // A list that the server names as one change is read by its rows: a row that is new, with its fields.
    await expect(record).toContainText('Repositories');
    await expect(record).toContainText('meeting-minutes');
    await expect(record).toContainText('Confidentiality: Public inside the organisation');
    await expect(record).toContainText('Retention: 2 years');
    await expect(record).toContainText('security-champions in meeting-minutes');
    await expect(record).toContainText('Rights: Administer the categories');
    await expect(record).toContainText('Sign out after being idle for: 30 minutes');
    await expect(record).toContainText('Sign out at the latest after: 8 hours');
    await expect(record).not.toContainText('PT30M');
    // The row of the list shows the chosen change and offers no link to it; the others offer one.
    await expect(page.getByTestId('history-7c3a9d1')).toContainText('Shown below');
    await expect(page.getByTestId('history-show-7c3a9d1')).toHaveCount(0);
    await expect(page.getByTestId('history-show-b82f0e5')).toBeVisible();
    await expect(page.getByTestId('history-choose')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'configuration: the changes of a commit');
    // A reload restores the same change from the address.
    await page.reload();
    await expect(page.getByTestId('configuration-record')).toContainText('meeting-minutes');
    // Another change replaces it, and the changes of a period are told from and to.
    await page.getByTestId('history-show-d41c7a9').click();
    await expect(page).toHaveURL(atAddress('d41c7a9'));
    await expect(page.getByTestId('configuration-record')).toContainText('10 minutes');
    await expect(page.getByTestId('configuration-record')).toContainText('5 minutes');
    await expect(page.getByTestId('configuration-record')).toContainText('15 minutes');
    await expect(page.getByTestId('configuration-record')).not.toContainText('meeting-minutes');
  });

  test('a chosen change gives the heading of its changes the focus, and a reload does not (UA-012)', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await page.getByTestId('history-show-7c3a9d1').click();
    await expect(page).toHaveURL(atAddress('7c3a9d1'));
    await expect(page.getByTestId('configuration-record')).toBeVisible();
    // The link keeps the focus through the real navigation; the heading of the changes takes it once they are drawn.
    const heading = page.locator('#configuration-changes');
    await expect(heading).toBeFocused();
    await page.getByTestId('history-show-d41c7a9').click();
    await expect(page).toHaveURL(atAddress('d41c7a9'));
    await expect(page.getByTestId('configuration-record')).toContainText('5 minutes');
    await expect(heading).toBeFocused();
    await page.reload();
    await expect(page.getByTestId('configuration-record')).toBeVisible();
    await expect(heading).not.toBeFocused();
  });

  test('the first change of the history is the whole configuration, and the German record is German', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page, atAddress('0b9d2e4'));
    await expect(page.getByTestId('configuration-record')).toContainText('Retention: 10 years');
    await expect(page.getByTestId('configuration-record')).toContainText('Without an end');
    await useLanguage(page, 'de');
    await expect(page.getByTestId('configuration-record')).toBeVisible();
    await expect(page.getByTestId('history-diff')).toContainText('Was die Änderung vom 03.09.2026');
    await expectNoSeriousViolations(page, 'configuration: the first change (de)');
  });

  test('an entry that is not in the history, or that cannot be read as a configuration, is told in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page, atAddress('0000000'));
    await expect(page.getByTestId('history-diff')).toContainText(
      'This entry is not in the history.',
    );
    await expect(page.getByTestId('configuration-record')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'configuration: an unknown change');
    await refuseRead(page, `**${DIFF_PATH}?*`, 422, { outcome: 'UNREADABLE' });
    await page.goto(atAddress('7c3a9d1'));
    await expect(page.getByTestId('history-diff')).toContainText(
      'The changes of this entry cannot be shown',
    );
    await expect(page.getByTestId('configuration-record')).toHaveCount(0);
    // The list of the history is still there to choose another change from.
    await expect(page.getByTestId('history-show-d41c7a9')).toBeVisible();
  });

  test('a history that cannot be read says so, and more than a hundred changes say that only the latest are listed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await refuseRead(page, `**${HISTORY_PATH}`, 503, { outcome: 'GIT_UNAVAILABLE' });
    await loginToConfiguration(page);
    await expect(page.getByTestId('configuration-history')).toContainText('Git server');
    await expect(page.getByTestId('history-table')).toHaveCount(0);
    // The form is not held back by it.
    await openSection(page, '/step-up');
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT5M');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await page.route(`**${HISTORY_PATH}`, async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      await route.fulfill({ response, json: { ...body, truncated: true } });
    });
    await page.reload();
    await expect(page.getByTestId('history-truncated')).toHaveText(
      'Only the latest 100 changes are listed.',
    );
  });
});

test.describe('the person without the right to administer the configuration (UC-OPS-6)', () => {
  for (const profile of ['workshop', 'read-only', 'category-admin', 'catalog-admin']) {
    test(`says in one sentence that the configuration is not theirs (${profile}) and asks the server for nothing`, async ({
      page,
      request,
    }) => {
      await useScenario(request, profile);
      await clearActs(request);
      const requests = adminRequests(page);
      await loginToNoRight(page);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Configuration');
      await expect(page.getByTestId('configuration-no-right')).toContainText(
        'The configuration is not yours to change',
      );
      await expect(page.getByTestId('configuration-no-right')).toContainText(
        'Reading and changing it needs the right to administer the configuration.',
      );
      for (const id of ['configuration-sheet', 'configuration-form', 'configuration-save']) {
        await expect(page.getByTestId(id)).toHaveCount(0);
      }
      expect(requests()).toEqual([]);
      expect(await acts(request)).toEqual([]);
      await expectNoSeriousViolations(page, `configuration: no right (${profile})`);
    });
  }

  test('a read the server refuses says the same, and a read that fails says that the page cannot be opened', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await refuseRead(page, `**${CONFIGURATION_PATH}`, 403, { outcome: 'FORBIDDEN' });
    await loginToNoRight(page);
    await expect(page.getByTestId('configuration-no-right')).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await refuseRead(page, `**${CONFIGURATION_PATH}`, 503, { outcome: 'GIT_UNAVAILABLE' });
    await page.reload();
    await expect(page.getByTestId('configuration-view')).toContainText('Git server');
    await expect(page.getByTestId('configuration-sheet')).toHaveCount(0);
    await expect(page.getByTestId('configuration-no-right')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'configuration: the page cannot be opened');
  });

  test('the German sentence is German', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToNoRight(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('configuration-no-right')).toContainText(
      'Die Konfiguration können Sie nicht ändern',
    );
    await expect(page.getByTestId('configuration-no-right')).toContainText(
      'Um die Konfiguration zu lesen oder zu ändern, brauchen Sie das Recht, sie zu verwalten.',
    );
    await expect(page.getByTestId('configuration-no-right')).not.toContainText('administer');
    await expectNoSeriousViolations(page, 'configuration: no right (de)');
  });
});

test.describe('the save of the configuration (UC-OPS-6, AUN-CONF-4)', () => {
  test('saves the whole configuration on top of the head and says when, and the page reads it again', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await clearActs(request);
    await loginToConfiguration(page);
    const reads = countReads(page);
    await typeMaxAge(page);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await saveAnswered(page, 200);
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:20 AM');
    await expect(page.getByTestId('saved-notice')).toContainText(
      'The configuration is in force now.',
    );
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Saved for everyone at 11:20 AM.',
    );
    // The own save is not told a second time as a change of someone else, whichever of the answer and the event comes first.
    await expect(page.getByTestId('refusal')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies).toHaveLength(1);
    expect(bodies[0].head).toBe(HEAD);
    expect(bodies[0].value['step-up']['max-age']).toBe('PT10M');
    expect(bodies[0].value.repositories).toHaveLength(REPOSITORIES.length);
    expect(Object.keys(bodies[0])).toEqual(['head', 'value']);
    // The page shows what the server reads now: the save added Supplier assessment, the history has a commit more.
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await expect(page.getByTestId('category-overview-supplier-assessment')).toContainText('On');
    await expect(page.getByTestId('history-f2a5c88')).toContainText('In force');
    await expect(page.getByTestId('history-d41c7a9')).toContainText('Replaced');
    await expect(page.getByTestId('configuration-facts')).toContainText(
      'Nov 26, 2026, 11:20 AM, Noor Haddad',
    );
    expect(reads(CONFIGURATION_PATH)).toBeGreaterThanOrEqual(1);
    expect(reads(HISTORY_PATH)).toBe(1);
    await expectNoSeriousViolations(page, 'configuration: saved');
  });

  test('a form with a second save that changes nothing is told so in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-saved');
    await loginToConfiguration(page);
    await typeMaxAge(page, 'PT3M');
    await saveAnswered(page, 409);
    const refusal = page.getByTestId('refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'no-changes');
    await expect(refusal).toContainText(
      'Nothing was saved: the configuration in force is the one in the form.',
    );
    await expect(page.getByTestId('saved-notice')).toHaveCount(0);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expectNoSeriousViolations(page, 'configuration: nothing to save');
  });

  test('the save of the German page is told in German', async ({ page, request }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await typeMaxAge(page);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Geändert. Noch nicht für alle gespeichert.',
    );
    await saveAnswered(page, 200);
    await expect(page.getByTestId('saved-notice')).toContainText('Um 11:20 für alle gespeichert');
    await expect(page.getByTestId('configuration-save-state')).toContainText('11:20');
    await expectNoSeriousViolations(page, 'configuration: saved (de)');
  });

  test('a save that the Git server cannot take keeps what was typed and says so', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-git-unavailable');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 503);
    const refusal = page.getByTestId('refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'git');
    await expect(refusal).toContainText('The Git server cannot be reached');
    await expect(refusal).toContainText('Nothing was saved.');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Not saved. What you typed stays on this page.',
    );
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    await expectNoSeriousViolations(page, 'configuration: the Git server cannot be reached');
    // Saving again asks again, and the refusal is the same.
    await saveAnswered(page, 503);
    await expect(page.getByTestId('refusal')).toHaveAttribute('data-kind', 'git');
  });

  test('a refusal the page has no words for says that it failed, and keeps what was typed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await page.route(`**${CONFIGURATION_PATH}`, (route) =>
      route.request().method() === 'PUT'
        ? route.fulfill({ status: 403, json: { outcome: 'FORBIDDEN' } })
        : route.continue(),
    );
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 403);
    await expect(page.getByTestId('refusal')).toHaveAttribute('data-kind', 'other');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Not saved. What you typed stays on this page.',
    );
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
  });
});

test.describe('the confirmation of the identity comes last (UC-ACC-3, UC-OPS-6)', () => {
  test('asks the person to confirm their identity after the check, and takes the typed changes back on the return', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-step-up');
    await clearActs(request);
    await loginToConfiguration(page);
    await typeMaxAge(page);
    const demanded = page.waitForResponse(
      (response) =>
        response.url().endsWith(CONFIGURATION_PATH) &&
        response.request().method() === 'PUT' &&
        response.status() === 403,
    );
    await page.getByTestId('configuration-save').click();
    await demanded;
    // The app leaves for the fresh login and returns to the editor, with what was typed carried over the detour.
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
    const waited = page.getByTestId('waited-notice');
    await expect(waited).toContainText('Your changes are back');
    await expect(waited).toContainText('Check what you typed and save again to finish.');
    // The return draws the page again: the sections are folded, and what was typed is in the field of its section.
    await openSection(page, '/step-up');
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    // The note is used up by the return; nothing was saved by it.
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), PENDING_KEY),
    ).toBeNull();
    expect(await rightsAfterReturn(request)).toEqual([HEAD]);
    await expectNoSeriousViolations(page, 'configuration: back from the confirmation');
    await page.getByTestId('configuration-save').click();
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:20 AM');
    await expect(page.getByTestId('waited-notice')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies.map((body) => body.head)).toEqual([HEAD, HEAD]);
    expect(bodies.map((body) => body.value['step-up']['max-age'])).toEqual(['PT10M', 'PT10M']);
  });

  test('keeps the typed changes in the tab while the app is away, and nothing else', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-step-up');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    // The note is gone after the return; what the page kept is read from the tab's name, where the test copied it as it was written.
    await page.evaluate((key) => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function copied(name, value) {
        if (name === key) window.name = `kept:${value}`;
        return set.call(this, name, value);
      };
    }, PENDING_KEY);
    await page.getByTestId('configuration-save').click();
    await expect(page.getByTestId('waited-notice')).toBeVisible();
    const kept = (await page.evaluate(() => window.name)).slice('kept:'.length);
    const note = JSON.parse(kept);
    // The head, who typed it (the pseudonym of the session: the note is given back to them alone) and the value.
    expect(Object.keys(note).sort()).toEqual(['head', 'person', 'value']);
    expect(note.person).toBe(NOOR_HADDAD);
    expect(note.head).toBe(HEAD);
    expect(note.value['step-up']['max-age']).toBe('PT10M');
    expect(JSON.stringify(note)).not.toContain('password');
  });

  test('says that the changes could not be kept where the configuration moved while the person confirmed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    // A note typed on another head: the configuration moved since.
    const value = await page.evaluate(async () => {
      const response = await fetch('/api/v1/admin/configuration');
      return (await response.json()).value;
    });
    await page.evaluate(
      ([key, held, person]) =>
        window.sessionStorage.setItem(
          key,
          JSON.stringify({ head: '0000000', person, value: held }),
        ),
      [PENDING_KEY, value, NOOR_HADDAD],
    );
    await page.reload();
    const waited = page.getByTestId('waited-notice');
    await expect(waited).toContainText('Your changes could not be kept');
    await expect(waited).toContainText('make your changes again');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Everything is saved for everyone.',
    );
    await expectNoSeriousViolations(page, 'configuration: the changes could not be kept');
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), PENDING_KEY),
    ).toBeNull();
  });

  test('asks for the password in a dialog and sends it with the save, where the installation confirms so', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-step-up');
    await confirmByPassword(page);
    await clearActs(request);
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await page.getByTestId('configuration-save').click();
    const field = page.getByTestId('configuration-password');
    await expect(field).toBeVisible();
    const dialog = openDialogWith(page, 'configuration-password');
    await expect(dialog).toContainText('Enter your password to save the configuration.');
    await expect(page.getByTestId('configuration-confirm')).toHaveText('Save for everyone');
    await expectNoSeriousViolations(page, 'configuration: the password');
    // An empty field is no password; nothing is sent.
    await page.getByTestId('configuration-confirm').click();
    await expect(dialog).toContainText('Fill in this field.');
    expect(saveBodies(await acts(request))).toHaveLength(1);
    await field.fill('secret');
    await page.getByTestId('configuration-confirm').click();
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:20 AM');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).not.toHaveProperty('password');
    // The mock does not keep a password: what it records is that one was sent.
    expect(bodies[1]).toMatchObject({ head: HEAD, password: '[redacted]' });
  });

  test('cancelling the question keeps the changes and saves nothing', async ({ page, request }) => {
    await useScenario(request, 'config-admin#configuration-step-up');
    await confirmByPassword(page);
    await clearActs(request);
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await page.getByTestId('configuration-save').click();
    const dialog = openDialogWith(page, 'configuration-password');
    await expect(dialog).toBeVisible();
    await dialog.locator('form').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expect(page.getByTestId('saved-notice')).toHaveCount(0);
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    expect(saveBodies(await acts(request))).toHaveLength(1);
  });
});

test.describe('the violations of a save (UC-OPS-6, AUN-CONF-1)', () => {
  test('lists every violation once, with its place in words, and marks it where it stands, before the identity is asked', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-invalid');
    await clearActs(request);
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 422);
    const violations = page.getByTestId('violations');
    await expect(violations).toContainText('8 entries need a correction');
    await expect(violations).toContainText(
      'Nothing was saved. Correct them where they are marked, then save again.',
    );
    const lines = violations.getByRole('listitem');
    await expect(lines).toHaveCount(8);
    // Each is a way to its place, in the same words: a row leads to the first act of the row, a field to the field.
    await lines.nth(0).getByRole('button').click();
    await expect(
      tableOf(page, 'repositories').getByRole('button', {
        name: 'Edit row 4 of Repositories',
        exact: true,
      }),
    ).toBeFocused();
    await expect(
      tableOf(page, 'repositories').getByRole('button', {
        name: 'Edit row 4 of Repositories',
        exact: true,
      }),
    ).toBeInViewport();
    await lines.nth(5).getByRole('button').press('Enter');
    await expect(setting(page, '/web/session/idle-timeout').getByRole('textbox')).toBeFocused();
    await expect(setting(page, '/web/session/idle-timeout')).toBeInViewport();
    // The place of each is in words, never a pointer; the other place of a pair is told in words too.
    await expect(lines.nth(0)).toContainText('Repositories, entry 4 › Alias');
    await expect(lines.nth(0)).toContainText(
      'Another repository already has this alias (Repositories, entry 2 › Alias).',
    );
    await expect(lines.nth(1)).toContainText('Repositories, entry 5 › Alias');
    await expect(lines.nth(1)).toContainText('This name is kept for the settings themselves.');
    await expect(lines.nth(2)).toContainText('Repositories, entry 7 › Retention');
    await expect(lines.nth(3)).toContainText('Access, entry 3 › Repository');
    await expect(lines.nth(4)).toContainText('Access, entry 6 › Rights, entry 2');
    await expect(lines.nth(5)).toContainText('Web app › Sessions › Sign out after being idle for');
    await expect(lines.nth(5)).toContainText('(Web app › Sessions › Sign out at the latest after)');
    await expect(lines.nth(6)).toContainText('Web app › Information text');
    await expect(lines.nth(7)).toContainText('Access for agents › Public address');
    await expect(violations).not.toContainText('/web/session');
    await expect(violations).not.toContainText('DUPLICATE_ALIAS');
    // The fields are marked where they stand: a field, and the row of a list with its flag.
    await expect(setting(page, '/web/session/idle-timeout')).toContainText(
      'A session cannot stay idle longer than it lasts at all',
    );
    await expect(setting(page, '/web/information-text')).toContainText(
      'The installation has no text of this name.',
    );
    await expect(setting(page, '/mcp/canonical-uri')).toContainText(
      'This is not a complete web address.',
    );
    const repositories = tableOf(page, 'repositories');
    for (const row of [3, 4, 6]) {
      await expect(repositories.getByTestId(`row-error-${row}`)).toBeVisible();
    }
    await expect(repositories.getByTestId('row-error-0')).toHaveCount(0);
    await expect(tableOf(page, 'rights').getByTestId('row-error-2')).toBeVisible();
    // The state says it, the typed changes stay, the identity was not asked and one request was sent.
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Some entries need a correction. Nothing was saved.',
    );
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(saveBodies(await acts(request))).toHaveLength(1);
    await expectNoSeriousViolations(page, 'configuration: the violations');
  });

  test('a row with a violation opens in its dialog with the field marked', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-invalid');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 422);
    await tableOf(page, 'repositories')
      .getByRole('button', { name: 'Edit row 7 of Repositories', exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Repositories: row 7' });
    await expect(dialog).toContainText(
      'This is not a usable length of time. Zero is not allowed, and neither is a period that is too long.',
    );
    await expectNoSeriousViolations(page, 'configuration: a row with a violation');
  });

  test('the violations of the German page are German, with the places in the words of the form', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-invalid');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await typeMaxAge(page);
    await saveAnswered(page, 422);
    const violations = page.getByTestId('violations');
    await expect(violations).toContainText('8 Einträge müssen korrigiert werden');
    await expect(violations.getByRole('listitem').nth(0)).toContainText(
      'Repositories, Eintrag 4 › Alias',
    );
    await expect(violations.getByRole('listitem').nth(5)).toContainText('Web-App › Sitzungen');
    await expectNoSeriousViolations(page, 'configuration: the violations (de)');
  });

  test('a switch that needs another document type, or a repository that is not listed, is told with the names of the domain', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-kind-required');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 422);
    const violations = page.getByTestId('violations');
    await expect(violations).toContainText('3 entries need a correction');
    const lines = violations.getByRole('listitem');
    await expect(lines).toHaveCount(3);
    await expect(lines.nth(0)).toContainText(
      'Categories, entry 1 › Document types left out, entry 1',
    );
    await expect(lines.nth(0)).toContainText(
      'Assessment needs Scope, so Scope must stay on while Assessment is on. Keep Scope, or leave out Assessment as well.',
    );
    await expect(lines.nth(1)).toContainText('Categories, entry 7 › Category');
    await expect(lines.nth(1)).toContainText(
      'This category keeps documents in the repository supplier-assessments, which is not in the list of repositories.',
    );
    await expect(lines.nth(2)).toContainText('No category of this name exists.');
    await expect(violations).not.toContainText('scope');
    await expectNoSeriousViolations(page, 'configuration: a switch needs a document type');
  });
});

test.describe('another change that came in between (UC-OPS-6, AUN-CONF-5)', () => {
  test('refuses the save, tells who saved and when, keeps what the person typed and takes over the rest', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-overtaken');
    await clearActs(request);
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 409);
    const refusal = page.getByTestId('refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'overtaken');
    await expect(refusal).toContainText(
      'Sam Okafor saved a newer configuration at Nov 26, 2026, 10:58 AM',
    );
    await expect(refusal).toContainText('Nothing was saved.');
    await expect(refusal).toContainText('the parts you changed are kept as you left them');
    // The sections the person left alone are the newer state's, the ones they changed are theirs: no section is replaced here.
    await openSection(page, '/drafts');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveValue('P14D');
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
    await expect(page.getByTestId('overtaken-replaced')).toHaveCount(0);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expect(page.getByTestId('configuration-facts')).toContainText('Sam Okafor');
    await expect(page.getByTestId('saved-notice')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'configuration: overtaken');
    // The save that follows names the newer head, keeps what Sam changed and what the person typed, and succeeds.
    await saveAnswered(page, 200);
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:21 AM');
    await expect(page.getByTestId('refusal')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies.map((body) => body.head)).toEqual([HEAD, 'a19e3d4']);
    expect(bodies[1].value.drafts.expiry).toBe('P14D');
    expect(bodies[1].value['step-up']['max-age']).toBe('PT10M');
  });

  test('names the sections both changed, whose content the person’s replaces', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-overtaken');
    await loginToConfiguration(page);
    await openSection(page, '/drafts');
    await setting(page, '/drafts/expiry').getByRole('textbox').fill('P3D');
    await saveAnswered(page, 409);
    await expect(page.getByTestId('refusal')).toHaveAttribute('data-kind', 'overtaken');
    const replaced = page.getByTestId('overtaken-replaced');
    await expect(replaced).toContainText(
      'In these parts both of you made changes, and yours replace the other ones:',
    );
    await expect(replaced.getByRole('listitem')).toHaveText(['Drafts']);
    // The section is a way to its place: the field is shown and takes the focus, by the keyboard as well.
    await replaced.getByRole('button', { name: 'Drafts' }).press('Enter');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toBeFocused();
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveValue('P3D');
    await expectNoSeriousViolations(page, 'configuration: overtaken, a section both changed');
  });

  test('a change of someone else that is told while the person edits is told in words, and what they typed stays', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    // The installation moves to the state Sam made, and the event stream names the commit.
    await gotoState(request, 'configuration-overtaken-reread');
    await broadcast(request, 'configuration-applied', { commit: 'a19e3d4' });
    const refusal = page.getByTestId('refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'overtaken');
    await expect(refusal).toContainText('Sam Okafor saved a newer configuration');
    await expect(refusal).toContainText('the parts you changed are kept as you left them');
    await openSection(page, '/drafts');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveValue('P14D');
    await expect(setting(page, '/step-up/max-age').getByRole('textbox')).toHaveValue('PT10M');
  });

  test('a change of someone else that is told while nothing was typed is taken over with a short notice', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    await gotoState(request, 'configuration-overtaken-reread');
    await broadcast(request, 'configuration-applied', { commit: 'a19e3d4' });
    const refusal = page.getByTestId('refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'overtaken');
    await expect(refusal).toContainText('The form shows it now.');
    await openSection(page, '/drafts');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toHaveValue('P14D');
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await expect(page.getByTestId('configuration-facts')).toContainText('Sam Okafor');
  });

  test('the German notice names the person and the time in German', async ({ page, request }) => {
    await useScenario(request, 'config-admin#configuration-overtaken');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await typeMaxAge(page);
    await saveAnswered(page, 409);
    await expect(page.getByTestId('refusal')).toContainText('Sam Okafor');
    await expect(page.getByTestId('refusal')).toContainText('26.11.2026, 10:58');
    await expectNoSeriousViolations(page, 'configuration: overtaken (de)');
  });
});

test.describe('the head of the configuration that is not in force (UC-OPS-6, AUN-CONF-4)', () => {
  test('a head that broke the rules is told with the rules, and the form shows the configuration in force', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-rejected-head');
    await loginToConfiguration(page);
    const notice = page.getByTestId('head-notice');
    await expect(notice).toHaveAttribute('data-kind', 'rejected');
    await expect(notice).toContainText(
      'The latest change of Nov 25, 2026, 7:02 PM is not in force',
    );
    await expect(notice).toContainText('It breaks rules of the configuration, listed below.');
    await expect(notice).toContainText(
      'the save is made on top of the change that was not applied',
    );
    const lines = page.getByTestId('head-violations').getByRole('listitem');
    await expect(lines).toHaveCount(3);
    await expect(lines.nth(0)).toContainText('Repositories, entry 14 › Retention');
    await expect(lines.nth(1)).toContainText('Access, entry 13 › Repository');
    await expect(lines.nth(2)).toContainText('Web app › Sessions › Sign out after being idle for');
    await expect(page.getByTestId('save-rejected-note')).toHaveText(
      'This save is made on top of the change that was not applied and replaces it.',
    );
    await expect(page.getByTestId('save-newer-note')).toHaveCount(0);
    // The form shows what is in force, and the history says the change is not.
    await expect(tableOf(page, 'repositories').getByRole('row')).toHaveCount(
      REPOSITORIES.length + 1,
    );
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('Not in force');
    await expect(page.getByTestId('history-9f3c2b8')).toContainText(
      'It broke rules of the configuration.',
    );
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('No one is named');
    await expectNoSeriousViolations(page, 'configuration: a head that broke the rules');
  });

  test('a clean form is saved all the same on top of the head, which the save replaces', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-rejected-head');
    await clearActs(request);
    await loginToConfiguration(page);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Everything is saved for everyone.',
    );
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    await saveAnswered(page, 200);
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:22 AM');
    await expect(page.getByTestId('head-notice')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies.map((body) => body.head)).toEqual(['9f3c2b8']);
    await expect(page.getByTestId('history-c4d8e02')).toContainText('In force');
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('Not in force');
    await expect(page.getByTestId('save-rejected-note')).toHaveCount(0);
  });

  test('a head that was not signed says so, without a list of rules', async ({ page, request }) => {
    await useScenario(request, 'config-admin#configuration-rejected-unsigned');
    await loginToConfiguration(page);
    const notice = page.getByTestId('head-notice');
    await expect(notice).toHaveAttribute('data-kind', 'rejected');
    await expect(notice).toContainText('It was not signed.');
    await expect(page.getByTestId('head-violations')).toHaveCount(0);
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('It was not signed.');
    await expectNoSeriousViolations(page, 'configuration: a head that was not signed');
  });

  test('a head written by a newer version is told with the version, and the save leaves its changes out', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-newer-version-head');
    await clearActs(request);
    await loginToConfiguration(page);
    const notice = page.getByTestId('head-notice');
    await expect(notice).toHaveAttribute('data-kind', 'newer');
    await expect(notice).toContainText('was written by version 0.2.0');
    await expect(notice).toContainText(
      'It is not in force, because this version does not know it.',
    );
    await expect(page.getByTestId('save-newer-note')).toHaveText(
      'This save starts from the configuration in force and leaves out the changes of the newer version. They stay in the history.',
    );
    await expect(page.getByTestId('save-rejected-note')).toHaveCount(0);
    await expect(page.getByTestId('history-3e7b1c0')).toContainText('Not in force');
    await expect(page.getByTestId('history-3e7b1c0')).toContainText('Written by version 0.2.0');
    await expectNoSeriousViolations(page, 'configuration: a head of a newer version');
    await saveAnswered(page, 200);
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:23 AM');
    expect(saveBodies(await acts(request)).map((body) => body.head)).toEqual(['3e7b1c0']);
  });

  test('the notices of a head that is not in force are German in German', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-rejected-head');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('head-notice')).toContainText('25.11.2026, 19:02');
    await expect(page.getByTestId('head-notice')).toContainText('gilt nicht');
    await expect(page.getByTestId('head-violations').getByRole('listitem').nth(0)).toContainText(
      'Eintrag 14',
    );
    await expectNoSeriousViolations(page, 'configuration: a head that broke the rules (de)');
  });
});

test.describe('what the installation does with each repository (UC-OPS-2, UC-OPS-4)', () => {
  test('lists a repository that is not served yet and one that was deleted after its retention, with the day', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-repositories-pending');
    await loginToConfiguration(page);
    const states = page.getByTestId('repository-states');
    await expect(states).toContainText('2 of the 14 repositories need your attention.');
    const table = page.getByTestId('repository-states-table');
    await expect(table.getByRole('row')).toHaveCount(3);
    const deleted = page.getByTestId('repository-state-isms-incidents-2018');
    await expect(deleted).toContainText('Deleted');
    await expect(deleted).toContainText('Its retention ended and it was deleted on Nov 25, 2026.');
    await expect(deleted).toContainText(
      'Remove its entry from the list below when it is no longer needed.',
    );
    const pending = page.getByTestId('repository-state-isms-incidents-2027');
    await expect(pending).toContainText('Not served yet');
    await expect(pending).toContainText('It is tried again with every update.');
    await expect(states).not.toContainText('isms-core');
    await expectNoSeriousViolations(page, 'configuration: repositories that need a look');
  });

  test('a save in that state that changes nothing says so, in words', async ({ page, request }) => {
    await useScenario(request, 'config-admin#configuration-repositories-pending');
    await loginToConfiguration(page);
    await typeMaxAge(page);
    await saveAnswered(page, 409);
    await expect(page.getByTestId('refusal')).toHaveAttribute('data-kind', 'no-changes');
  });

  test('the German words of the states and of the deleted repository are German', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin#configuration-repositories-pending');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('repository-state-isms-incidents-2018')).toContainText(
      'Gelöscht',
    );
    await expect(page.getByTestId('repository-state-isms-incidents-2027')).toContainText(
      'Noch nicht bereitgestellt',
    );
    await expectNoSeriousViolations(page, 'configuration: repositories that need a look (de)');
  });
});

test.describe('the empty installation (UC-OPS-1)', () => {
  test('the editor says that there is no configuration yet, asks for the first repository and says what the first save asks', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation');
    await loginToConfiguration(page);
    const notice = page.getByTestId('head-notice');
    await expect(notice).toHaveAttribute('data-kind', 'empty');
    await expect(notice).toContainText('This installation has no configuration yet');
    await expect(notice).toContainText('The first save asks you to confirm your identity.');
    await expect(page.getByTestId('repository-states')).toContainText(
      'The configuration in force lists no repository.',
    );
    await expect(page.getByTestId('configuration-facts')).toContainText('Nothing yet');
    await expect(page.getByTestId('configuration-save-state')).toHaveText('Nothing is saved yet.');
    // An empty form is nothing to write: the act says why it is not offered.
    await expect(page.getByTestId('configuration-save')).toBeDisabled();
    await expect(page.getByTestId('configuration-sheet')).toContainText(
      'Enter the first repository before you save.',
    );
    await expect(tableOf(page, 'repositories')).toContainText('No rows yet.');
    await expect(page.getByTestId('history-empty')).toHaveText('There is no change yet.');
    await expect(page.getByTestId('save-rejected-note')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'configuration: the empty installation');
  });

  test('the editor of the empty installation is German in German', async ({ page, request }) => {
    await useScenario(request, 'new-installation');
    await loginToConfiguration(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('head-notice')).toContainText('noch keine Konfiguration');
    await expect(page.getByTestId('configuration-save-state')).toContainText(
      'Noch ist nichts gespeichert.',
    );
    await expectNoSeriousViolations(page, 'configuration: the empty installation (de)');
  });

  test('the start page leads a configuration administrator to the editor in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation');
    await loginToStart(page, 'configuration-notice');
    const notice = page.getByTestId('configuration-notice');
    await expect(notice).toHaveAttribute('data-kind', 'empty');
    await expect(notice).toContainText('This installation has no configuration yet');
    await expect(notice).toContainText(
      'Nobody can work with documents before the repositories and the access of the groups are entered.',
    );
    await expect(page.getByTestId('configuration-notice-open')).toHaveText(
      'Enter the configuration',
    );
    await expectNoSeriousViolations(page, 'start: the empty installation');
    await useLanguage(page, 'de');
    await expect(page.getByTestId('configuration-notice')).toContainText(
      'noch keine Konfiguration',
    );
    await expect(page.getByTestId('configuration-notice-open')).toHaveText(
      'Konfiguration eintragen',
    );
    await expectNoSeriousViolations(page, 'start: the empty installation (de)');
    await page.getByTestId('configuration-notice-open').click();
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
  });

  test('the first save asks the person to confirm their identity, takes the repository back on the return and saves the first configuration', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation');
    await clearActs(request);
    await loginToConfiguration(page);
    await addRepository(page, 'samm-assessments');
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Changed. Not saved for everyone yet.',
    );
    await expect(page.getByTestId('configuration-save')).toBeEnabled();
    await expect(page.getByTestId('configuration-sheet')).not.toContainText(
      'Enter the first repository before you save.',
    );
    const demanded = page.waitForResponse(
      (response) =>
        response.url().endsWith(CONFIGURATION_PATH) &&
        response.request().method() === 'PUT' &&
        response.status() === 403,
    );
    await page.getByTestId('configuration-save').click();
    await demanded;
    // The app leaves for the fresh login and comes back with the repository that was typed: an installation has no head.
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    await expect(page.getByTestId('waited-notice')).toContainText('Your changes are back');
    await expect(tableOf(page, 'repositories').getByRole('row').nth(1)).toContainText(
      'samm-assessments',
    );
    await page.getByTestId('configuration-save').click();
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:08 AM');
    await expect(page.getByTestId('head-notice')).toHaveCount(0);
    await expect(page.getByTestId('history-1a2b3c4')).toContainText('In force');
    await expect(page.getByTestId('refusal')).toHaveCount(0);
    const bodies = saveBodies(await acts(request));
    expect(bodies).toHaveLength(2);
    for (const body of bodies) {
      expect(body.head).toBeNull();
      expect(body.value.repositories).toEqual([
        {
          alias: 'samm-assessments',
          remote: 'https://git.example.org/audit/samm-assessments.git',
          confidentiality: 'restricted',
          retention: 'P10Y',
        },
      ]);
    }
    await expectNoSeriousViolations(page, 'configuration: the first configuration is saved');
  });

  test('the first save asks for the password where the installation confirms so', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation');
    await confirmByPassword(page);
    await clearActs(request);
    await loginToConfiguration(page);
    await addRepository(page, 'samm-assessments');
    await page.getByTestId('configuration-save').click();
    const dialog = openDialogWith(page, 'configuration-password');
    await expect(dialog).toBeVisible();
    await page.getByTestId('configuration-password').fill('secret');
    await page.getByTestId('configuration-confirm').click();
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:08 AM');
    const bodies = saveBodies(await acts(request));
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toMatchObject({ head: null, password: '[redacted]' });
  });

  test('the first save is checked before the identity is asked, and the violations are listed once', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation#first-configuration-invalid');
    await clearActs(request);
    await loginToConfiguration(page);
    await addRepository(page, 'samm-assessments');
    await saveAnswered(page, 422);
    const violations = page.getByTestId('violations');
    await expect(violations).toContainText('4 entries need a correction');
    await expect(violations.getByRole('listitem')).toHaveCount(4);
    await expect(violations.getByRole('listitem').nth(0)).toContainText(
      'Repositories, entry 4 › Alias',
    );
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.getByTestId('configuration-save-state')).toHaveText(
      'Some entries need a correction. Nothing was saved.',
    );
    expect(saveBodies(await acts(request))).toHaveLength(1);
    await expectNoSeriousViolations(page, 'configuration: the first save is invalid');
  });

  test('an installation whose only change was rejected says so, and the first save replaces it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation#first-configuration-rejected-head');
    await clearActs(request);
    await loginToConfiguration(page);
    const notice = page.getByTestId('head-notice');
    await expect(notice).toHaveAttribute('data-kind', 'empty-rejected');
    await expect(notice).toContainText(
      'The latest change of Nov 25, 2026, 7:02 PM is not in force',
    );
    await expect(notice).toContainText('It was not signed.');
    await expect(notice).toContainText('The form is empty. Enter the first configuration and save');
    await expect(page.getByTestId('save-rejected-note')).toHaveText(
      'This save is made on top of the change that was not applied and replaces it.',
    );
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('Not in force');
    await expectNoSeriousViolations(page, 'configuration: the first change was rejected');
    // The start page says the same and leads here.
    await page.goto('/');
    await expect(page.getByTestId('configuration-notice')).toHaveAttribute(
      'data-kind',
      'empty-rejected',
    );
    await expect(page.getByTestId('configuration-notice')).toContainText(
      'The first configuration of Nov 25, 2026, 7:02 PM is not in force',
    );
    await page.getByTestId('configuration-notice-open').click();
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    // The save is made on top of the rejected head: the confirmation of the identity first, then the first configuration.
    await addRepository(page, 'samm-assessments');
    await page.getByTestId('configuration-save').click();
    await expect(page.getByTestId('waited-notice')).toBeVisible();
    await page.getByTestId('configuration-save').click();
    await expect(page.getByTestId('saved-notice')).toContainText('Saved for everyone at 11:09 AM');
    expect(saveBodies(await acts(request)).map((body) => body.head)).toEqual([
      '9f3c2b8',
      '9f3c2b8',
    ]);
    await expect(page.getByTestId('history-7b3d9e1')).toContainText('In force');
    await expect(page.getByTestId('history-9f3c2b8')).toContainText('Not in force');
  });
});

test.describe('the way to the editor (UC-OPS-6)', () => {
  test('the settings of a configuration administrator lead to the configuration, and the others have no such section', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page, SETTINGS_ADDRESS, 'settings-view');
    const section = page.getByTestId('settings-configuration-section');
    await expect(section).toContainText('Configuration');
    await expect(section).toContainText(
      'The repositories, the access of the groups, the categories and the settings of this installation.',
    );
    await expect(page.getByTestId('settings-configuration')).toHaveText('Open the configuration');
    await expectNoSeriousViolations(page, 'settings: the way to the configuration');
    await page.getByTestId('settings-configuration').click();
    await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
    for (const profile of ['workshop', 'read-only', 'category-admin', 'catalog-admin']) {
      await useScenario(request, profile);
      await page.goto(SETTINGS_ADDRESS);
      await expect(page.getByTestId('settings-view')).toBeVisible();
      await expect(page.getByTestId('settings-configuration-section'), profile).toHaveCount(0);
      await expect(page.getByTestId('settings-configuration'), profile).toHaveCount(0);
    }
  });

  test('the settings are German in German', async ({ page, request }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page, SETTINGS_ADDRESS, 'settings-view');
    await useLanguage(page, 'de');
    await expect(page.getByTestId('settings-configuration')).toHaveText('Konfiguration öffnen');
    await expectNoSeriousViolations(page, 'settings: the way to the configuration (de)');
  });

  for (const [state, kind, title] of [
    [
      'config-admin#configuration-rejected-head',
      'rejected',
      'The latest change of the configuration, of Nov 25, 2026, 7:02 PM, is not in force',
    ],
    ['config-admin#configuration-rejected-unsigned', 'rejected', 'is not in force'],
    ['config-admin#configuration-newer-version-head', 'newer', 'was written by version 0.2.0'],
  ]) {
    test(`the start page tells a configuration administrator about a latest change that is not in force (${state})`, async ({
      page,
      request,
    }) => {
      await useScenario(request, state);
      await loginToStart(page, 'configuration-notice');
      const notice = page.getByTestId('configuration-notice');
      await expect(notice).toHaveAttribute('data-kind', kind);
      await expect(notice).toContainText(title);
      await expect(page.getByTestId('configuration-notice-open')).toHaveText(
        'Open the configuration',
      );
      await expectNoSeriousViolations(page, `start: ${state}`);
      await page.getByTestId('configuration-notice-open').click();
      await expect(page).toHaveURL(CONFIGURATION_ADDRESS);
      await expect(page.getByTestId('head-notice')).toBeVisible();
    });
  }

  test('the start page says nothing while the latest change is in force, and nothing to a person who may not administer the configuration', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    const configuration = adminRequests(page);
    await loginToStart(page, 'due-view');
    await expect(page.getByTestId('configuration-notice')).toHaveCount(0);
    // The page asked for the configuration, which is in force.
    await expect.poll(() => configuration()).toContain(`GET ${CONFIGURATION_PATH}`);
    for (const profile of ['workshop', 'read-only', 'category-admin']) {
      await useScenario(request, profile);
      const asked = adminRequests(page);
      await page.goto('/');
      await expect(page.getByTestId('due-view')).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
      await expect(page.getByTestId('configuration-notice'), profile).toHaveCount(0);
      expect(asked(), profile).toEqual([]);
    }
  });

  test('a read of the configuration that fails leaves the notice out', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'new-installation');
    await refuseRead(page, `**${CONFIGURATION_PATH}`, 503, { outcome: 'GIT_UNAVAILABLE' });
    await loginToStart(page, 'due-view');
    await expect(page.getByTestId('configuration-notice')).toHaveCount(0);
  });
});

test.describe('the expired repositories on the start page (UC-OPS-4, AUN-DP-4)', () => {
  test('lists a repository whose retention has ended with what it is kept for and how long it is overdue, and no link', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await expect(page.getByTestId('due-summary')).toHaveText(
      '2 entries are overdue. Nothing else is due this week. The entries below are counted; this week means today and the next six days.',
    );
    const entries = page.locator('li[data-kind="expired"]');
    await expect(entries).toHaveCount(2);
    // The one that ended first stands first; both are overdue, counted from the pinned clock.
    await expect(entries.nth(0)).toContainText('Repository isms-incidents-2018');
    await expect(entries.nth(0)).toContainText('Retention ended in Settings');
    await expect(entries.nth(0).getByTestId('due-expired-facts')).toHaveText(
      EXPIRED['isms-incidents-2018'].retention,
    );
    await expect(entries.nth(0).getByTestId('due-overdue')).toHaveText(
      EXPIRED['isms-incidents-2018'].overdue,
    );
    await expect(entries.nth(1)).toContainText('Repository pilot-notes');
    await expect(entries.nth(1).getByTestId('due-expired-facts')).toHaveText(
      EXPIRED['pilot-notes'].retention,
    );
    await expect(entries.nth(1).getByTestId('due-overdue')).toHaveText(
      EXPIRED['pilot-notes'].overdue,
    );
    // The day it ended stands in the gutter; the entry has no page, so it has no link, only the act.
    await expect(page.getByTestId('due-list')).toContainText('December 31, 2025');
    await expect(page.getByTestId('due-list')).toContainText('March 14, 2026');
    await expect(entries.getByRole('link')).toHaveCount(0);
    await expect(entries.getByTestId('due-expired-act')).toHaveCount(2);
    await expect(entries.nth(0).getByRole('button')).toHaveAccessibleName(
      'Review deletion of isms-incidents-2018',
    );
    await expect(entries.nth(0).getByRole('button')).toHaveText('Review deletion');
    // A person who is no configuration administrator is not told about the configuration here.
    await expect(page.getByTestId('configuration-notice')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'start: expired repositories');
  });

  test('the entries are German in German, with the days counted in German', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await useLanguage(page, 'de');
    const entries = page.locator('li[data-kind="expired"]');
    await expect(entries).toHaveCount(2);
    await expect(entries.nth(0)).toContainText('Repository isms-incidents-2018');
    await expect(entries.nth(0).getByTestId('due-expired-facts')).toContainText(
      'Aufbewahrt für 7 Jahre ab dem Ende des Jahres 2018.',
    );
    await expect(entries.nth(1).getByTestId('due-expired-facts')).toContainText('14. März 2025');
    await expect(entries.nth(0).getByTestId('due-overdue')).toContainText('330 Tage überfällig');
    await expect(entries.nth(0).getByRole('button')).toHaveText('Löschen prüfen');
    await expectNoSeriousViolations(page, 'start: expired repositories (de)');
  });

  test('a person with nothing due and no right is shown none of it', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToStart(page, 'due-view');
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(0);
  });
});

test.describe('the question before a repository is deleted (UC-OPS-4)', () => {
  test('names the repository, its retention and the day it ended, and says what the deletion does and what it leaves to the operator', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await clearActs(request);
    const reads = allReads(page);
    const admin = adminRequests(page);
    await loginToStart(page);
    const listed = { reads: reads(), admin: admin() };
    await reviewDeletion(page, 'isms-incidents-2018');
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toHaveAccessibleName('Delete the repository isms-incidents-2018?');
    const facts = page.getByTestId('expired-dialog');
    await expect(facts).toContainText('Repository');
    await expect(facts).toContainText('isms-incidents-2018');
    await expect(facts).toContainText(EXPIRED['isms-incidents-2018'].retention);
    await expect(facts).toContainText(`Ended on ${EXPIRED['isms-incidents-2018'].ended}`);
    await expect(facts).toContainText(
      'Its documents leave this application: they can no longer be read or found here.',
    );
    await expect(facts).toContainText(
      'The copy on the Git server and the backups are not touched. Your operator deletes them.',
    );
    await expect(facts).toContainText('The deletion is recorded and cannot be undone.');
    await expect(facts).toContainText(
      'You confirm your identity once more before the repository is deleted.',
    );
    // The way out stands first, the danger act is the second; no note of a return, no refusal.
    const acts_ = facts.getByRole('button');
    await expect(acts_.nth(0)).toHaveText('Do not delete');
    await expect(acts_.nth(1)).toHaveText('Delete the repository');
    await expect(page.getByTestId('expired-returned')).toHaveCount(0);
    await expect(page.getByTestId('expired-failure')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'start: the question before a deletion');
    // Opening the question deletes nothing, and reads nothing at all: no read of the list, none of the administration.
    expect(await acts(request)).toEqual([]);
    expect(reads()).toEqual(listed.reads);
    expect(admin()).toEqual(listed.admin);
  });

  test('the second repository has its own facts, with the day it was created', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await reviewDeletion(page, 'pilot-notes');
    const facts = page.getByTestId('expired-dialog');
    await expect(facts).toContainText('pilot-notes');
    await expect(facts).toContainText(EXPIRED['pilot-notes'].retention);
    await expect(facts).toContainText(EXPIRED['pilot-notes'].ended);
    await expect(page.locator('dialog[open]')).toHaveAccessibleName(
      'Delete the repository pilot-notes?',
    );
  });

  test('closing the dialog, by the way out, by its close act or by Escape, deletes nothing and leaves the list as it was', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await clearActs(request);
    await loginToStart(page);
    const reads = countReads(page);
    await reviewDeletion(page);
    await page.getByTestId('expired-back').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await reviewDeletion(page);
    await page.locator('dialog[open]').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await reviewDeletion(page, 'pilot-notes');
    await expect(page.locator('dialog[open] [role="tooltip"]:not([hidden])')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(await acts(request)).toEqual([]);
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(2);
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
    expect(reads(DUE_PATH)).toBe(0);
  });

  test('the question is German in German, and says the same', async ({ page, request }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await useLanguage(page, 'de');
    await page.getByRole('button', { name: 'Löschen prüfen: isms-incidents-2018' }).click();
    const facts = page.getByTestId('expired-dialog');
    await expect(facts).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveAccessibleName(
      'Das Repository isms-incidents-2018 löschen?',
    );
    await expect(facts).toContainText('Aufbewahrt für 7 Jahre ab dem Ende des Jahres 2018.');
    await expect(facts).toContainText('Abgelaufen am 31. Dezember 2025');
    await expect(facts.getByRole('button').nth(0)).toHaveText('Nicht löschen');
    await expect(facts.getByRole('button').nth(1)).toHaveText('Repository löschen');
    await expectNoSeriousViolations(page, 'start: the question before a deletion (de)');
  });
});

test.describe('the deletion of an expired repository (UC-OPS-4, AUN-DP-4)', () => {
  test('deletes the repository on the confirmation, says what was done and reads the list again', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await clearActs(request);
    await loginToStart(page);
    const reads = countReads(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    const notice = page.getByTestId('due-deleted');
    await expect(notice).toContainText(
      `The repository isms-incidents-2018 was deleted on ${DELETED_ON}`,
    );
    await expect(notice).toContainText(
      'The deletion is recorded. The copy on the Git server and the backups are for your operator to delete.',
    );
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    // The list is read again: the deleted repository is no longer due.
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(1);
    await expect(page.getByTestId('due-list')).not.toContainText('isms-incidents-2018');
    await expect(page.getByTestId('due-summary')).toHaveText(
      'One entry is overdue. Nothing else is due this week. The entries below are counted; this week means today and the next six days.',
    );
    expect(reads(DUE_PATH)).toBe(1);
    const sent = await acts(request);
    expect(deletions(sent, 'isms-incidents-2018')).toHaveLength(1);
    expect(deletions(sent, 'pilot-notes')).toHaveLength(0);
    await expectNoSeriousViolations(page, 'start: a repository was deleted');
  });

  test('deletes the other repository first, and then the second one, until nothing is due', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await clearActs(request);
    await loginToStart(page);
    await reviewDeletion(page, 'pilot-notes');
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('due-deleted')).toContainText(
      `The repository pilot-notes was deleted on ${DELETED_ON}`,
    );
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(1);
    await expect(page.locator('li[data-kind="expired"]')).toContainText('isms-incidents-2018');
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('due-deleted')).toContainText(
      `The repository isms-incidents-2018 was deleted on ${DELETED_ON}`,
    );
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(0);
    await expect(page.getByTestId('due-list')).toHaveCount(0);
    await expect(page.getByTestId('due-view')).toContainText('Nothing is due');
    const sent = await acts(request);
    expect(deletions(sent, 'pilot-notes')).toHaveLength(1);
    expect(deletions(sent, 'isms-incidents-2018')).toHaveLength(1);
    await expectNoSeriousViolations(page, 'start: nothing is due any more');
  });

  test('the notice of the deletion is German in German', async ({ page, request }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await useLanguage(page, 'de');
    await page.getByRole('button', { name: 'Löschen prüfen: isms-incidents-2018' }).click();
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('due-deleted')).toContainText('isms-incidents-2018');
    await expect(page.getByTestId('due-deleted')).toContainText('26. November 2026');
    await expectNoSeriousViolations(page, 'start: a repository was deleted (de)');
  });

  test('asks the person to confirm their identity after the question, and asks the question again on the return, with the note that nothing is deleted yet', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin#repository-deletion-step-up');
    await clearActs(request);
    // The write of the app is observed, not injected: every value stored under the key is copied to a key of its own, which
    // the app does not touch and which outlives the detour to the identity provider.
    await page.addInitScript((key) => {
      const store = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key) store.call(this, `${key}.written`, value);
        return store.call(this, name, value);
      };
    }, DELETION_KEY);
    await loginToStart(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    const demanded = page.waitForResponse(
      (response) =>
        response.url().endsWith(deletionPath('isms-incidents-2018')) && response.status() === 403,
    );
    await page.getByTestId('expired-act').click();
    await demanded;
    // The app leaves for the fresh login and comes back to the start page, with the question asked again.
    await expect(page).toHaveURL('/');
    await expect(page.locator('dialog[open]').getByTestId('expired-dialog')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveAccessibleName(
      'Delete the repository isms-incidents-2018?',
    );
    await expect(page.getByTestId('expired-returned')).toHaveText(
      'You confirmed your identity. Nothing is deleted yet: delete the repository to finish.',
    );
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), DELETION_KEY),
    ).toBeNull();
    // What the app kept while it was away is exactly the alias: no object, no more than the repository.
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(`${key}.written`), DELETION_KEY),
    ).toBe('isms-incidents-2018');
    expect(deletions(await acts(request), 'isms-incidents-2018')).toHaveLength(1);
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(2);
    await expectNoSeriousViolations(page, 'start: back from the confirmation');
    // One act finishes it.
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('due-deleted')).toContainText('isms-incidents-2018');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(deletions(await acts(request), 'isms-incidents-2018')).toHaveLength(2);
    // The next visit asks nothing again.
    await page.reload();
    await expect(page.getByTestId('due-list')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('takes back a kept alias only for a repository that is still listed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    await page.evaluate(
      (key) => window.sessionStorage.setItem(key, 'no-such-repository'),
      DELETION_KEY,
    );
    await page.reload();
    await expect(page.getByTestId('due-list')).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(
      await page.evaluate((key) => window.sessionStorage.getItem(key), DELETION_KEY),
    ).toBeNull();
    await page.evaluate((key) => window.sessionStorage.setItem(key, 'pilot-notes'), DELETION_KEY);
    await page.reload();
    await expect(page.locator('dialog[open]').getByTestId('expired-dialog')).toContainText(
      'pilot-notes',
    );
    await expect(page.getByTestId('expired-returned')).toBeVisible();
  });

  test('asks for the password in a dialog and sends it with the deletion, where the installation confirms so', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin#repository-deletion-step-up');
    await confirmByPassword(page);
    await clearActs(request);
    await loginToStart(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    const field = page.getByTestId('expired-password');
    await expect(field).toBeVisible();
    const dialog = openDialogWith(page, 'expired-password');
    await expect(dialog).toContainText(
      'Enter your password to delete the repository isms-incidents-2018.',
    );
    await expect(page.getByTestId('expired-confirm')).toHaveText('Delete the repository');
    await expectNoSeriousViolations(page, 'start: the password before a deletion');
    await field.fill('secret');
    await page.getByTestId('expired-confirm').click();
    await expect(page.getByTestId('due-deleted')).toContainText('isms-incidents-2018');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    const bodies = deletions(await acts(request), 'isms-incidents-2018');
    expect(bodies).toHaveLength(2);
    expect(bodies[0]?.password).toBeUndefined();
    // The mock does not keep a password: what it records is that one was sent.
    expect(bodies[1]).toMatchObject({ password: '[redacted]' });
  });

  test('cancelling the password question deletes nothing and leaves the question open', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin#repository-deletion-step-up');
    await confirmByPassword(page);
    await clearActs(request);
    await loginToStart(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    const dialog = openDialogWith(page, 'expired-password');
    await expect(dialog).toBeVisible();
    await dialog.locator('form').getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('dialog[open]').getByTestId('expired-dialog')).toBeVisible();
    await expect(page.getByTestId('expired-act')).not.toHaveAttribute('data-busy', 'true');
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
    expect(deletions(await acts(request), 'isms-incidents-2018')).toHaveLength(1);
  });
});

test.describe('the refusals of a deletion (UC-OPS-4)', () => {
  test('a Git server that cannot be reached is told, nothing was deleted, and the act stays', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin#repository-deletion-git-unavailable');
    await clearActs(request);
    await loginToStart(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    const failure = page.getByTestId('expired-failure');
    await expect(failure).toHaveAttribute('data-kind', 'git');
    await expect(failure).toContainText('The Git server cannot be reached');
    await expect(failure).toContainText('Nothing was deleted.');
    await expect(page.getByTestId('expired-act')).toBeVisible();
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(1);
    await expectNoSeriousViolations(page, 'start: a deletion, the Git server cannot be reached');
    // The list stays, trying again is the same refusal, and a new question starts without the old answer.
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('expired-failure')).toHaveAttribute('data-kind', 'git');
    expect(deletions(await acts(request), 'isms-incidents-2018')).toHaveLength(2);
    await page.getByTestId('expired-back').click();
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(2);
    await reviewDeletion(page, 'pilot-notes');
    await expect(page.getByTestId('expired-failure')).toHaveCount(0);
  });

  test('a repository whose retention has not ended after all names the day it ends, reads the list again and leaves only the way out', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await listAlso(page, 'isms-incidents-2019', '2026-12-31');
    await clearActs(request);
    await loginToStart(page);
    const reads = countReads(page);
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(3);
    await reviewDeletion(page, 'isms-incidents-2019');
    await page.getByTestId('expired-act').click();
    const failure = page.getByTestId('expired-failure');
    await expect(failure).toHaveAttribute('data-kind', 'not-expired');
    await expect(failure).toContainText(
      'The retention of this repository has not ended: it ends on December 31, 2026',
    );
    await expect(failure).toContainText('Nothing was deleted.');
    // The day the list gave is not true any more: the question no longer says the retention ended.
    await expect(page.getByTestId('expired-dialog')).not.toContainText('Ended on');
    await expect(page.getByTestId('expired-act')).toHaveCount(0);
    await expect(page.getByTestId('expired-back')).toBeVisible();
    expect(reads(DUE_PATH)).toBe(1);
    expect(deletions(await acts(request), 'isms-incidents-2019')).toHaveLength(1);
    await expectNoSeriousViolations(page, 'start: a deletion, the retention has not ended');
    await page.getByTestId('expired-back').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
  });

  test('a repository that is not served any more is told, the list is read again and only the way out is left', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'catalog-admin');
    await loginToStart(page);
    const reads = countReads(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    // Another administrator deleted it while the question was open.
    await gotoState(request, 'repository-deleted');
    await page.getByTestId('expired-act').click();
    const failure = page.getByTestId('expired-failure');
    await expect(failure).toHaveAttribute('data-kind', 'not-found');
    await expect(failure).toContainText('This repository is not served');
    await expect(failure).toContainText('It may have been deleted already.');
    await expect(failure).toContainText('Nothing was deleted now; the list is read again.');
    await expect(page.getByTestId('expired-act')).toHaveCount(0);
    await expect(page.getByTestId('expired-back')).toBeVisible();
    expect(reads(DUE_PATH)).toBe(1);
    await expectNoSeriousViolations(page, 'start: a deletion, the repository is not served');
    await page.getByTestId('expired-back').click();
    await expect(page.locator('li[data-kind="expired"]')).toHaveCount(1);
    await expect(page.getByTestId('due-list')).not.toContainText('isms-incidents-2018');
  });

  test('a person without the right is refused in words and nothing is deleted', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await listAlso(page, 'isms-incidents-2018', '2025-12-31');
    await clearActs(request);
    await loginToStart(page);
    await reviewDeletion(page, 'isms-incidents-2018');
    await page.getByTestId('expired-act').click();
    const failure = page.getByTestId('expired-failure');
    await expect(failure).toHaveAttribute('data-kind', 'other');
    await expect(failure).toContainText('Nothing was deleted.');
    await expect(page.getByTestId('expired-act')).toBeVisible();
    await expect(page.getByTestId('due-deleted')).toHaveCount(0);
  });

  test('the refusals are German in German', async ({ page, request }) => {
    await useScenario(request, 'catalog-admin');
    await listAlso(page, 'isms-incidents-2019', '2026-12-31');
    await loginToStart(page);
    await useLanguage(page, 'de');
    await page.getByRole('button', { name: 'Löschen prüfen: isms-incidents-2019' }).click();
    await page.getByTestId('expired-act').click();
    await expect(page.getByTestId('expired-failure')).toContainText('31. Dezember 2026');
    await expect(page.getByTestId('expired-failure')).toContainText('Es wurde nichts gelöscht.');
    await expectNoSeriousViolations(page, 'start: a deletion, the retention has not ended (de)');
  });
});

/**
 * @param request the request fixture
 * @returns the heads the saves of the mock were made on, to say that the return from the confirmation saved nothing more
 */
async function rightsAfterReturn(request) {
  return saveBodies(await acts(request)).map((body) => body.head);
}
