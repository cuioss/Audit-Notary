import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { sentTo, useLanguage } from './helpers/documents.js';
import { DANGER_NOTICE } from './helpers/notices.js';
import {
  CATEGORIES_ADDRESS,
  DEFINITIONS,
  DRAFT_AT,
  FAILING_NOTE,
  FILES,
  LIST_PATH,
  RELEASED_NOTES,
  TEST_NOTE,
  activateAddress,
  adminPath,
  askAboutFailingDocuments,
  editAddress,
  fileSelection,
  listedDefinitions,
  loginToActivation,
  loginToCategories,
  loginToDefinitions,
  loginToEditor,
  openForm,
  typeIntoFile,
} from './helpers/categories.js';
import { acts, clearActs, gotoState, useScenario } from './helpers/mock.js';
import { lastBody, refuseRead } from './helpers/incidents.js';
import { patchRead } from './helpers/samm.js';

/**
 * The definitions of the categories (UC-KND-2 to UC-KND-4, AUN-WEB-3, AUN-WEB-6, rest-api.adoc, Category and Configuration
 * Requests): the section *Definitions* of the lens Documents, the new category and the copy, the editor of a category (its
 * files, the problems of the check, the form and the output it makes, the delivered category that is only read) and the review
 * of an activation (the diff, the report of the documents that would fail, the question, the fresh login and every refusal).
 * They run against the profiles `category-admin`, `config-admin`, `workshop` and `read-only` of the mock and its `category-*`
 * states (web-mock/README.adoc, Categories and Configuration). Every page is pinned to the instant the mock reads at
 * (2026-11-26T10:00:00Z), and the suite pins the zone to Europe/Berlin.
 */

/** The wait for the draft to be kept: after the second of rest of the typing, with room for a slow machine. */
const KEPT = { timeout: 10_000 };

/** @returns the requests that kept the draft of a category, in the order they were sent */
function keeps(sent, category = TEST_NOTE) {
  return sentTo(sent, adminPath(category, '/draft'), 'PUT');
}

/**
 * Counts the reads the page sends from now on, by path; the mock records only the requests that change something.
 *
 * @param page the page
 * @returns a function that gives the number of reads of a path so far
 */
function countReads(page) {
  const paths = [];
  page.on('request', (sent) => {
    if (sent.method() === 'GET') paths.push(new URL(sent.url()).pathname);
  });
  return (path) => paths.filter((entry) => entry === path).length;
}

/** @returns the requests of the activation of a category, in the order they were sent */
function activations(sent, category = TEST_NOTE) {
  return sentTo(sent, adminPath(category, '/activation'), 'POST');
}

test.describe('the definitions of the categories (UC-KND-2)', () => {
  test('a category administrator finds every category with its origin, whether it is on, its counts and its draft', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToDefinitions(page);
    await expect(page.getByTestId('view-title')).toHaveText('Documents');
    await expect(page.getByTestId('definitions')).toContainText('Definitions');
    expect(await listedDefinitions(page)).toEqual(DEFINITIONS.map((entry) => entry.id));
    for (const entry of DEFINITIONS) {
      const row = page.getByTestId(`definition-${entry.id}`);
      await expect(row).toContainText(entry.name);
      await expect(row).toContainText(entry.origin);
      await expect(row).toContainText(entry.state);
      await expect(row).toContainText(entry.types);
      await expect(row).toContainText(entry.documents);
      await expect(row).toHaveAttribute('href', editAddress(entry.id));
      if (entry.draft) await expect(row).toContainText(entry.draft);
      else await expect(row).not.toContainText('draft');
    }
    // The categories whose documents the lens shows stay in the list above: the definitions are no second lens.
    await expect(page.getByTestId('category-list')).toContainText('Test notes');
    await expect(page.getByTestId('category-list')).not.toContainText('OWASP SAMM');
    await expect(page.getByTestId('definition-new')).toHaveText('New category');
    await expectNoSeriousViolations(page, 'categories: definitions');
  });

  test('the list is read in German with the words of the domain', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToDefinitions(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('definitions')).toContainText('Definitionen');
    await expect(page.getByTestId('definition-new')).toHaveText('Neue Kategorie');
    await expect(page.getByTestId('definition-samm')).toContainText('Mitgeliefert');
    await expect(page.getByTestId('definition-samm')).toContainText('10 Dokumente');
    await expect(page.getByTestId('definition-test-note')).toContainText('Selbst angelegt');
    await expect(page.getByTestId('definition-test-note')).toContainText(
      'Ihr Entwurf ist aufbewahrt',
    );
    await expect(page.getByTestId('definition-meeting-minutes')).toContainText('Aus');
    await expect(page.getByTestId('definition-supplier-assessment')).toContainText(
      'Keine Dokumente',
    );
    await expectNoSeriousViolations(page, 'categories: definitions (de)');
  });

  test('a row opens the editor of the category, and a reload restores it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToDefinitions(page);
    await page.getByTestId('definition-meeting-minutes').click();
    await expect(page).toHaveURL(editAddress('meeting-minutes'));
    await expect(page.getByTestId('definition-sheet')).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(editAddress('meeting-minutes'));
    await expect(page.getByTestId('definition-sheet')).toBeVisible();
  });

  for (const profile of ['workshop', 'read-only']) {
    test(`a person without a right on categories (${profile}) finds no definitions and the editor is not found`, async ({
      page,
      request,
    }) => {
      await useScenario(request, profile);
      await loginToCategories(page, CATEGORIES_ADDRESS, 'documents-view');
      await expect(page).toHaveURL(`/categories/${TEST_NOTE}`);
      await expect(page.getByTestId('definitions')).toHaveCount(0);
      await expect(page.getByTestId('definition-new')).toHaveCount(0);
      for (const address of [editAddress(TEST_NOTE), activateAddress(TEST_NOTE)]) {
        await page.goto(address);
        await expect(page.getByTestId('not-found-view')).toBeVisible();
        await expect(page.getByTestId('definition-sheet')).toHaveCount(0);
      }
    });
  }

  test('an administrator of the configuration reads the list, without a draft, and writes nothing', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await clearActs(request);
    await loginToDefinitions(page);
    expect(await listedDefinitions(page)).toEqual(DEFINITIONS.map((entry) => entry.id));
    // A draft is the caller's own: this person has none.
    await expect(page.getByTestId('definition-test-note')).not.toContainText('Your draft is kept');
    await expectNoSeriousViolations(
      page,
      'categories: definitions of a configuration administrator',
    );
    // The mock has no route for a write of this profile: the create is refused and the dialog says so.
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form').locator(DANGER_NOTICE)).toBeVisible();
    await expect(page).toHaveURL(CATEGORIES_ADDRESS);
    expect(sentTo(await acts(request), LIST_PATH, 'POST')).toHaveLength(1);
  });

  test('a list the server refuses is told in words, and the way to create is withdrawn', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await refuseRead(page, `**${LIST_PATH}`, 403, { outcome: 'FORBIDDEN' });
    await loginToCategories(page, CATEGORIES_ADDRESS);
    await expect(page.getByTestId('definitions-forbidden')).toContainText(
      'You may not see the definitions',
    );
    await expect(page.getByTestId('definition-list')).toHaveCount(0);
    await expect(page.getByTestId('definition-new')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'categories: definitions forbidden');
  });

  test('a list that cannot be read says so and reads again on retry', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    let failing = true;
    await page.route(`**${LIST_PATH}`, (route) =>
      failing && route.request().method() === 'GET'
        ? route.fulfill({ status: 503, json: { outcome: 'GIT_UNAVAILABLE' } })
        : route.continue(),
    );
    await loginToCategories(page, CATEGORIES_ADDRESS);
    await expect(page.getByTestId('definitions-failure')).toContainText('Git server');
    await expectNoSeriousViolations(page, 'categories: definitions failure');
    failing = false;
    await page.getByTestId('definitions-failure').getByRole('button').click();
    await expect(page.getByTestId('definition-list')).toBeVisible();
    await expect(page.getByTestId('definitions-failure')).toHaveCount(0);
  });
});

test.describe('a new category and a copy (UC-KND-2, UC-KND-3)', () => {
  test('the dialog asks for the id first, in words that say what the id is', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await clearActs(request);
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    const form = page.getByTestId('new-category-form');
    await expect(page.getByRole('dialog')).toContainText('New category');
    await expect(form).toContainText('This creates a draft that only you see');
    await expect(form).toContainText('Lower-case letters, digits and hyphens');
    await expect(page.getByTestId('new-category-submit')).toHaveText('Create category');
    await expectNoSeriousViolations(page, 'categories: new category');
    // No id, then an id of the wrong form: told in the dialog, nothing is sent.
    await page.getByTestId('new-category-submit').click();
    await expect(form).toContainText('Enter an id for the new category.');
    await page.getByTestId('new-category-id').fill('Access Review');
    await page.getByTestId('new-category-submit').click();
    await expect(form).toContainText('Use lower-case letters, digits and hyphens');
    expect(sentTo(await acts(request), LIST_PATH, 'POST')).toHaveLength(0);
    await expectNoSeriousViolations(page, 'categories: new category refused');
    // Cancel closes the dialog and writes nothing. The typed id asks before it is given up.
    await page.getByTestId('new-category-cancel').click();
    await page.getByTestId('dialog-discard-confirm').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(CATEGORIES_ADDRESS);
    expect(sentTo(await acts(request), LIST_PATH, 'POST')).toHaveLength(0);
  });

  test('the dialog is read in German', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToDefinitions(page);
    await useLanguage(page, 'de');
    await page.getByTestId('definition-new').click();
    await expect(page.getByRole('dialog')).toContainText('Neue Kategorie');
    await expect(page.getByTestId('new-category-submit')).toHaveText('Kategorie anlegen');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form')).toContainText(
      'Geben Sie eine Kennung für die neue Kategorie ein.',
    );
    await expectNoSeriousViolations(page, 'categories: new category (de)');
  });

  test('a blank category is created as a draft and its editor opens', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await clearActs(request);
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page).toHaveURL(editAddress('access-review'));
    expect(lastBody(await acts(request), LIST_PATH, 'POST')).toEqual({ id: 'access-review' });
  });

  test('a copy of a category is chosen by name, and the editor of the copy opens', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await clearActs(request);
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    await expect(page.getByTestId('new-category-copy')).toBeVisible();
    // Every category of the list can be copied: the delivered ones and the custom ones, and none is a blank one.
    await expect(page.getByTestId('new-category-copy').locator('option')).toHaveText([
      'A blank category',
      ...DEFINITIONS.map((entry) => entry.name),
    ]);
    await page.getByTestId('new-category-copy').selectOption({ label: 'Test notes' });
    await expect(page.getByTestId('new-category-submit')).toHaveText('Create the copy');
    await expect(page.getByTestId('new-category-form')).toContainText(
      'Every document type of the copy gets the new id in front of its name',
    );
    await expectNoSeriousViolations(page, 'categories: new category as a copy');
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page).toHaveURL(editAddress('access-review'));
    expect(lastBody(await acts(request), LIST_PATH, 'POST')).toEqual({
      id: 'access-review',
      copyOf: TEST_NOTE,
    });
    // The copy is a draft of the person, with every document type of the original under the id of the copy.
    await expect(page.getByTestId('definition-sheet')).toBeVisible();
    await expect(page.getByTestId('definition-save')).toContainText('Kept for you');
    await expect(page.getByTestId('definition-kinds')).toContainText('test-notes');
    await expect(page.getByTestId('definition-kinds').locator('tbody tr')).toHaveCount(1);
    await expect(page.getByTestId('definition-kind-access-review-note')).toBeVisible();
    await expectNoSeriousViolations(page, 'categories: the editor of a copy');
  });

  test('the list of the copy has eight rows, and a second create of the same id is refused with a word on the id', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-copied');
    await loginToDefinitions(page);
    expect(await listedDefinitions(page)).toHaveLength(8);
    await expect(page.getByTestId('definition-access-review')).toContainText('Your draft is kept');
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form')).toContainText(
      'A category with this id exists already, or you have a draft of it.',
    );
    // The dialog stays open with the id as it was typed, so that another can be chosen.
    await expect(page.getByTestId('new-category-id')).toHaveValue('access-review');
    await expect(page).toHaveURL(CATEGORIES_ADDRESS);
    await expectNoSeriousViolations(page, 'categories: new category id taken');
  });

  test('the first create is walked: ready, then the copy, then a second create of the same id is refused', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#ready');
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page).toHaveURL(editAddress('access-review'));
    // The mock moved to the state where the copy exists: asking for the same id again is refused.
    await expect(page.getByTestId('definition-sheet')).toBeVisible();
    await page.getByTestId('definition-copy').click();
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form')).toContainText(
      'A category with this id exists already',
    );
  });

  test('an id the server calls taken is told at the id', async ({ page, request }) => {
    await useScenario(request, 'category-admin#category-id-taken');
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('test-note');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form')).toContainText(
      'A category with this id exists already',
    );
    await expect(page).toHaveURL(CATEGORIES_ADDRESS);
  });

  test('an id the server calls invalid is told at the id, in the words of the pattern', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-create-invalid');
    await loginToDefinitions(page);
    await page.getByTestId('definition-new').click();
    await page.getByTestId('new-category-id').fill('valid-id');
    await page.getByTestId('new-category-submit').click();
    await expect(page.getByTestId('new-category-form')).toContainText(
      'Use lower-case letters, digits and hyphens',
    );
    await expect(page).toHaveURL(CATEGORIES_ADDRESS);
  });
});

test.describe('the editor of a category (UC-KND-2, UC-KND-3)', () => {
  test('the files are listed by what they are for, the first is shown, and a link names each file', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test notes');
    await expect(page.getByTestId('definition-view')).toContainText(
      'The document types, fields, steps, output and texts of this category',
    );
    // The document types of the category as a table.
    const kinds = page.getByTestId('definition-kinds');
    await expect(kinds).toContainText('test-notes');
    await expect(page.getByTestId('definition-kind-note')).toContainText('Note');
    await expect(page.getByTestId('definition-kind-note')).toContainText('On');
    await expect(page.getByTestId('definition-kind-note')).toContainText('9');
    // The words of a file are those of what it is for: never a path, never a format.
    const list = page.getByTestId('file-list');
    for (const [index, entry] of FILES.entries()) {
      const link = page.getByTestId(`file-${entry.path}`);
      await expect(link).toHaveText(entry.label);
      await expect(link).toHaveAttribute(
        'href',
        index === 0 ? editAddress(TEST_NOTE) : editAddress(TEST_NOTE, entry.path),
      );
    }
    await expect(list.getByRole('link')).toHaveCount(FILES.length);
    await expect(list).not.toContainText(/\.(yaml|json|adoc|properties)/);
    // The first file is shown and says so; its text is the file as it stands.
    await expect(page.getByTestId('file-category.yaml')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('file-text')).toHaveAccessibleName('Category');
    await expect(page.getByTestId('file-text')).not.toHaveJSProperty('readOnly', true);
    await expect(page.getByTestId('file-text')).not.toHaveValue('');
    // The margin says what the category is and when the version in use was activated.
    await expect(page.getByTestId('definition-sheet')).toContainText('Activated by Alex Example');
    await expect(page.getByTestId('definition-history').getByRole('listitem')).toHaveCount(2);
    await expect(page.getByTestId('definition-history')).toContainText('Activated version 2');
    await expect(page.getByTestId('definition-check')).toContainText('Not checked in this visit');
    await expect(page.getByTestId('definition-save')).toContainText('Kept for you');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft');
    await expectNoSeriousViolations(page, 'categories: editor');
  });

  test('a file is chosen by the address, and a reload keeps it', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/schema.json');
    await expect(page.getByTestId('file-note/schema.json')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('file-category.yaml')).not.toHaveAttribute('aria-current');
    await expect(page.getByTestId('file-text')).toHaveAccessibleName('Fields of Note');
    await expect(page.getByTestId('file-text')).toHaveValue(/"properties"/);
    await page.getByTestId('file-messages_de.properties').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE, 'messages_de.properties'));
    await expect(page.getByTestId('file-text')).toHaveAccessibleName('Texts in German');
    await page.reload();
    await expect(page.getByTestId('file-messages_de.properties')).toHaveAttribute(
      'aria-current',
      'page',
    );
    // The way back to the first file leaves the file out of the address.
    await page.getByTestId('file-category.yaml').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE));
    // A file the category does not have is the first one.
    await page.goto(editAddress(TEST_NOTE, 'nothing/here.json'));
    await expect(page.getByTestId('file-category.yaml')).toHaveAttribute('aria-current', 'page');
  });

  test('a category that does not exist is not found', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToCategories(page, editAddress('nope'), 'not-found-view');
    await expect(page.getByTestId('definition-sheet')).toHaveCount(0);
    await page.goto(activateAddress('nope'));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
  });

  test('the editor is read in German, with the words of what a file is for', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('definition-review')).toHaveText('Prüfen und aktivieren');
    await expect(page.getByTestId('definition-keep')).toHaveText('Aufbewahren und prüfen');
    await expect(page.getByTestId('definition-copy')).toHaveText('Diese Kategorie kopieren');
    await expect(page.getByTestId('definition-check')).toContainText(
      'Seit dem Öffnen dieser Seite nicht geprüft',
    );
    for (const text of await page.getByTestId('file-list').getByRole('link').allInnerTexts()) {
      expect(text).not.toMatch(/schema|yaml|json|properties|workflow|template/i);
    }
    await expectNoSeriousViolations(page, 'categories: editor (de)');
    await page.getByTestId('file-note/schema.json').click();
    await openForm(page);
    await expect(page.getByTestId('definition-form-preview')).toBeVisible();
    await expectNoSeriousViolations(page, 'categories: editor, the form (de)');
  });

  test('what is typed is kept as a draft after a second of rest, as the whole set of files', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await clearActs(request);
    await typeIntoFile(page, 'id: test-note\nname: Test notes, revised\n');
    // Typing changes nothing on the server at once: the state says there is something to keep.
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'changed');
    expect(keeps(await acts(request))).toHaveLength(0);
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
    const sent = keeps(await acts(request));
    expect(sent).toHaveLength(1);
    // The whole working set goes in one request, every file with its whole text.
    expect(sent[0].body.files.map((file) => file.path)).toEqual(FILES.map((file) => file.path));
    expect(sent[0].body.files[0].content).toBe('id: test-note\nname: Test notes, revised\n');
    await expect(page.getByTestId('definition-check')).toContainText('No problems.');
    await expect(page.getByTestId('definition-save')).toContainText('Kept for you');
    await expectNoSeriousViolations(page, 'categories: editor, draft kept');
  });

  test('a person who asks to keep and check gets the check at once, also for a draft that was read', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await clearActs(request);
    await expect(page.getByTestId('definition-check')).toContainText('Not checked in this visit');
    await page.getByTestId('definition-keep').click();
    await expect(page.getByTestId('definition-check')).toContainText('No problems.', KEPT);
    expect(keeps(await acts(request))).toHaveLength(1);
  });

  test('a draft with problems is kept; each is told at its file, the ones to fix block the review and each can be shown in the file', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-draft-problems');
    await loginToEditor(page, TEST_NOTE, 'kinds.yaml');
    // Problems are unknown until the first check of the visit: the margin says so, and nothing is marked yet.
    await expect(page.getByTestId('definition-check')).toContainText('Not checked in this visit');
    await expect(page.getByTestId('file-problems')).toHaveCount(0);
    await page.getByTestId('definition-keep').click();
    await expect(page.getByTestId('check-errors')).toHaveText('5 problems to fix', KEPT);
    await expect(page.getByTestId('check-warnings')).toHaveText('One note');
    // The file shown has one problem, at a line, with where it is and what to do.
    const problem = page.getByTestId('problem-0');
    await expect(page.getByTestId('file-problems').getByRole('listitem')).toHaveCount(1);
    await expect(problem).toHaveAttribute('data-severity', 'error');
    await expect(problem).toContainText('To fix');
    await expect(problem).toContainText('Line 3, column 17');
    await expect(problem).toContainText('The repository test-note-archive is not set up.');
    // The list of the files marks the ones that need the person, with how many.
    await expect(page.getByTestId('file-kinds.yaml')).toContainText('One to fix');
    await expect(page.getByTestId('file-note/schema.json')).toContainText('One to fix');
    await expect(page.getByTestId('file-note/workflow.yaml')).toContainText('One to fix');
    await expect(page.getByTestId('file-note/template.adoc')).toContainText('One to fix');
    await expect(page.getByTestId('file-messages_de.properties')).toContainText('One to fix');
    // A note is no error: the file with only a note is not marked.
    await expect(page.getByTestId('file-messages_en.properties')).not.toContainText('to fix');
    await expect(page.getByTestId('file-category.yaml')).not.toContainText('to fix');
    // The review cannot be taken, and says why in words, to the person who cannot press it too.
    await expect(page.getByTestId('definition-review')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('definition-status')).toContainText(
      'Fix the 5 marked problems first.',
    );
    await expectNoSeriousViolations(page, 'categories: editor, problems');
    // Show in the file puts the cursor at the place of the problem: its line from the column on.
    await page.getByTestId('problem-show-0').click();
    const shown = await fileSelection(page);
    expect(shown.end).toBeGreaterThan(shown.start);
    expect(shown.text).not.toContain('\n');
    await expect(page.getByTestId('file-text')).toBeFocused();
    // The note of the other file is worded as a note.
    await page.getByTestId('file-messages_en.properties').click();
    await expect(page.getByTestId('problem-0')).toHaveAttribute('data-severity', 'warning');
    await expect(page.getByTestId('problem-0')).toContainText('Note');
    await expect(page.getByTestId('problem-0')).toContainText(
      'The text category.test-note.note.field.legacy is used by no field or step.',
    );
    // A problem of the file as a whole has no line, so nothing can be shown.
    await expect(page.getByTestId('problem-show-0')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'categories: editor, a note');
  });

  test('the problems are read in German, and a problem with a language names it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-draft-problems');
    await loginToEditor(page, TEST_NOTE, 'messages_de.properties');
    await useLanguage(page, 'de');
    await page.getByTestId('definition-keep').click();
    await expect(page.getByTestId('check-errors')).toHaveText('5 Probleme zu beheben', KEPT);
    await expect(page.getByTestId('problem-0')).toContainText('Zu beheben');
    await expect(page.getByTestId('problem-0')).toContainText('Deutsch');
    await expectNoSeriousViolations(page, 'categories: editor, problems (de)');
  });

  test('a person who types is kept from leaving before the draft is kept, and not asked after', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await typeIntoFile(page, 'id: test-note\nname: Not kept yet\n');
    await page.getByTestId('nav-settings').click();
    await expect(page.getByRole('dialog')).toContainText('Leave this page?');
    await page.getByTestId('leave-stay').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE));
    await expect(page.getByTestId('file-text')).toHaveValue('id: test-note\nname: Not kept yet\n');
    // Once the draft is kept nothing is lost by leaving: no question.
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
    await page.getByTestId('nav-settings').click();
    await expect(page).toHaveURL('/settings');
  });

  test('another file of the editor is no departure: what was typed stays and nothing is asked', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await typeIntoFile(page, 'id: test-note\nname: Not kept yet\n');
    await page.getByTestId('file-messages_de.properties').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE, 'messages_de.properties'));
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByTestId('file-category.yaml').click();
    await expect(page.getByTestId('file-text')).toHaveValue('id: test-note\nname: Not kept yet\n');
  });

  test('the review keeps what was typed first, then opens', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await typeIntoFile(page, 'id: test-note\nname: Reviewed\n');
    await clearActs(request);
    await expect(page.getByTestId('definition-review')).toHaveText('Review and activate');
    await page.getByTestId('definition-review').click();
    await expect(page).toHaveURL(activateAddress(TEST_NOTE));
    expect(keeps(await acts(request))).toHaveLength(1);
    await expect(page.getByTestId('activation-sheet')).toBeVisible();
  });

  test('a draft that was kept leads to the review by a link', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await expect(page.getByTestId('definition-review')).toHaveAttribute(
      'href',
      activateAddress(TEST_NOTE),
    );
    await page.getByTestId('definition-review').click();
    await expect(page).toHaveURL(activateAddress(TEST_NOTE));
  });

  test('a keep the server refuses says so in the state of the draft and keeps the text', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await page.route(`**${adminPath(TEST_NOTE, '/draft')}`, (route) =>
      route.fulfill({
        status: 422,
        json: {
          outcome: 'VALIDATION',
          errors: [{ pointer: '/files/0/content', code: 'MAX_LENGTH' }],
        },
      }),
    );
    await typeIntoFile(page, 'id: test-note\nname: Too long\n');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed', KEPT);
    await expect(page.getByTestId('definition-save')).toContainText('A file is too large to keep.');
    await expect(page.getByTestId('file-text')).toHaveValue('id: test-note\nname: Too long\n');
    await expectNoSeriousViolations(page, 'categories: editor, keep refused');
  });

  test('the editor of an administrator of the configuration reads, and a keep is refused in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToEditor(page);
    await expect(page.getByTestId('definition-save')).toContainText('Nothing changed.');
    await expect(page.getByTestId('definition-review')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('definition-status')).toContainText('Change a file first.');
    await typeIntoFile(page, 'id: test-note\n');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed', KEPT);
    await expectNoSeriousViolations(page, 'categories: editor of a configuration administrator');
  });

  test('a version that another administrator activates meanwhile is told, and the draft stays as it is', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page);
    await typeIntoFile(page, 'id: test-note\nname: Mine\n');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
    await expect(page.getByTestId('definition-activated-meanwhile')).toHaveCount(0);
    await gotoState(request, 'category-activated');
    const notice = page.getByTestId('definition-activated-meanwhile');
    await expect(notice).toContainText('Alex Example activated a new version on');
    await expect(notice).toContainText('Your draft is kept and was not merged.');
    // The history knows the new activation; the text the person typed is not replaced.
    await expect(page.getByTestId('definition-history').getByRole('listitem')).toHaveCount(3);
    await expect(page.getByTestId('file-text')).toHaveValue('id: test-note\nname: Mine\n');
    await expectNoSeriousViolations(page, 'categories: editor, activated meanwhile');
  });
});

/** @returns the requests of the preview of the output of a category, in the order they were sent */
function previews(sent, category = TEST_NOTE) {
  return sentTo(sent, adminPath(category, '/preview'), 'POST');
}

test.describe('the form and the output of a document type in the editor (UC-KND-3)', () => {
  test('the form is the one the fields make, follows what is typed and keeps its sample to itself', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/schema.json');
    await clearActs(request);
    const form = page.getByTestId('definition-form-preview');
    // The form is folded: it is long, and the output it feeds comes next; it is opened to be read.
    const fold = page.getByTestId('definition-form-fold');
    const toggle = fold.getByRole('heading', { level: 2 }).getByRole('button');
    await expect(fold).toContainText('Form of Note');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(fold.locator('.disclosure__body')).toHaveAttribute('hidden', 'until-found');
    await openForm(page);
    await expect(page.getByTestId('definition-view')).toContainText(
      'What you type here is sample data and is never saved.',
    );
    for (const pointer of ['/title', '/noted', '/status', '/summary', '/actions', '/priority']) {
      await expect(form.locator(`[data-pointer="${pointer}"]`)).toBeVisible();
    }
    // The lists the fields of a reference read are answered: no field says that its list could not be loaded.
    await expect(form.locator('[data-pointer="/service"]')).toBeVisible();
    await expect(form).not.toContainText('could not be loaded');
    await expect(form.locator('[data-pointer="/priority"]')).toContainText('low');
    await expect(form.locator('[data-pointer="/priority"]')).not.toContainText('urgent');
    // A change of the fields is drawn at once, before the draft is kept.
    const text = await page.getByTestId('file-text').inputValue();
    await typeIntoFile(page, text.replace('"high"', '"high", "urgent"'));
    await expect(form.locator('[data-pointer="/priority"]')).toContainText('urgent');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
    // What is typed into the form is sample data: nothing changes in the draft, nothing is sent.
    await clearActs(request);
    await form.locator('[data-pointer="/title"]').getByRole('textbox').fill('A sample title');
    await expect(form.locator('[data-pointer="/title"]').getByRole('textbox')).toHaveValue(
      'A sample title',
    );
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft');
    expect((await acts(request)).filter((act) => act.method !== 'GET')).toEqual([]);
    await expectNoSeriousViolations(page, 'categories: editor, the form');
  });

  test('fields that cannot be read yet say so in place of the form, and the form returns with the text', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/schema.json');
    await openForm(page);
    const good = await page.getByTestId('file-text').inputValue();
    await typeIntoFile(page, '{ "type": "object", "properties": ');
    await expect(page.getByTestId('definition-form-waiting')).toContainText(
      'The form appears as soon as the fields of this document type can be read.',
    );
    await expect(page.getByTestId('definition-form-preview')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'categories: editor, the form waits');
    await typeIntoFile(page, good);
    await expect(page.getByTestId('definition-form-preview')).toBeVisible();
    await expect(page.getByTestId('definition-form-waiting')).toHaveCount(0);
  });

  test('the output is asked for, keeps the draft first, shows what the server made of the sample and then follows it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await clearActs(request);
    await expect(page.getByRole('heading', { name: 'Output of Note' })).toBeVisible();
    await expect(page.getByTestId('output-preview')).toContainText(
      'The document the output text makes of the sample data of the form.',
    );
    // Nothing is asked of the server before the person asks.
    expect(previews(await acts(request))).toHaveLength(0);
    await openForm(page);
    await page
      .getByTestId('definition-form-preview')
      .locator('[data-pointer="/title"]')
      .getByRole('textbox')
      .fill('Sample title');
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-html')).toBeVisible();
    await expect(page.getByTestId('output-preview')).toHaveAttribute('data-outcome', 'shown');
    await expect(page.getByTestId('output-html').getByRole('heading')).toHaveText('Key rotation');
    await expect(page.getByTestId('output-html')).toContainText('We agree to rotate the keys.');
    await expect(page.getByTestId('output-show')).toHaveText('Show the output again');
    const first = previews(await acts(request));
    expect(first).toHaveLength(1);
    expect(first[0].body).toEqual({ kind: 'note', sample: { title: 'Sample title' } });
    await expectNoSeriousViolations(page, 'categories: editor, the output');
    // Once asked for, the output follows the sample.
    await page
      .getByTestId('definition-form-preview')
      .locator('[data-pointer="/title"]')
      .getByRole('textbox')
      .fill('Another title');
    await expect.poll(async () => previews(await acts(request)).length).toBe(2);
    expect(lastBody(await acts(request), adminPath(TEST_NOTE, '/preview'), 'POST').sample).toEqual({
      title: 'Another title',
    });
  });

  test('the output of a draft that is typed is made after the draft is kept', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await typeIntoFile(page, '= {{title}}\n\nChanged text.\n');
    await clearActs(request);
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-html')).toBeVisible();
    const sent = await acts(request);
    expect(keeps(sent)).toHaveLength(1);
    // The draft goes first: the output is that of what was kept.
    const order = sent
      .filter((act) => act.method !== 'GET')
      .map((act) => act.path.split('/').at(-1));
    expect(order).toEqual(['draft', 'preview']);
  });

  test('a template with an error is told with the place of the error, and the editor goes on', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-preview-invalid');
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await page.getByTestId('output-show').click();
    const invalid = page.getByTestId('output-invalid');
    await expect(invalid).toContainText('The output cannot be made: its text has an error.');
    await expect(invalid).toContainText('Line 3, column 12');
    await expect(page.getByTestId('output-html')).toHaveCount(0);
    await expect(page.getByTestId('output-preview')).toHaveAttribute('data-outcome', 'invalid');
    await expectNoSeriousViolations(page, 'categories: editor, the output is invalid');
    await typeIntoFile(page, '= {{title}}\n');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
  });

  test('an output that cannot be made now costs the output only', async ({ page, request }) => {
    await useScenario(request, 'category-admin#category-preview-unavailable');
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-unavailable')).toContainText(
      'The output cannot be shown now. You can go on editing.',
    );
    await expectNoSeriousViolations(page, 'categories: editor, the output is unavailable');
    await typeIntoFile(page, '= {{title}}\n');
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', KEPT);
  });

  test('a document type without a template, a sample that is too large and a failure are each told in words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    let answer = { status: 200, json: { kind: 'note', html: null } };
    await page.route(`**${adminPath(TEST_NOTE, '/preview')}`, (route) => route.fulfill(answer));
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-none')).toHaveText('This document type has no output.');
    await expectNoSeriousViolations(page, 'categories: editor, no output');
    answer = { status: 413, json: { outcome: 'TOO_LARGE' } };
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-too-large')).toContainText(
      'The sample data is too large to show the output.',
    );
    answer = { status: 500, json: { outcome: 'INTERNAL' } };
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-failed')).toContainText('The output could not be made.');
    await expectNoSeriousViolations(page, 'categories: editor, the output failed');
  });

  test('the output is read in German', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, TEST_NOTE, 'note/template.adoc');
    await useLanguage(page, 'de');
    await expect(page.getByRole('heading', { name: 'Ausgabe von Notiz' })).toBeVisible();
    await page.getByTestId('output-show').click();
    await expect(page.getByTestId('output-html')).toBeVisible();
    await expectNoSeriousViolations(page, 'categories: editor, the output (de)');
  });
});

test.describe('a delivered category is read and copied (UC-KND-2, UC-KND-3)', () => {
  test('its files are shown read only, and the only act is to copy it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, 'samm');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('OWASP SAMM');
    await expect(page.getByTestId('definition-view')).toContainText(
      'It ships with the application: you can read it and copy it, but not change it.',
    );
    await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'read-only');
    await expect(page.getByTestId('definition-save')).toContainText(
      'Read only. This category ships with the application.',
    );
    // The text is there to read and to select; it cannot be changed.
    await expect(page.getByTestId('file-text')).toHaveJSProperty('readOnly', true);
    await expect(page.getByTestId('file-text')).not.toHaveValue('');
    // No act of a draft: neither the review, nor the keep. The copy is the primary act.
    await expect(page.getByTestId('definition-review')).toHaveCount(0);
    await expect(page.getByTestId('definition-keep')).toHaveCount(0);
    await expect(page.getByTestId('definition-copy')).toHaveText('Copy this category');
    // The margin has no check, no activations and no output: there is nothing to draft.
    await expect(page.getByTestId('definition-check')).toHaveCount(0);
    await expect(page.getByTestId('definition-history')).toHaveCount(0);
    await expect(page.getByTestId('output-preview')).toHaveCount(0);
    await expect(page.getByTestId('definition-sheet')).toContainText('Delivered');
    await expectNoSeriousViolations(page, 'categories: a delivered category');
  });

  test('every file of a delivered category can be read', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, 'isms');
    const links = page.getByTestId('file-list').getByRole('link');
    await expect.poll(() => links.count()).toBeGreaterThan(5);
    const count = await links.count();
    for (let index = 0; index < count; index += 1) {
      await links.nth(index).click();
      await expect(page.getByTestId('file-text')).toHaveJSProperty('readOnly', true);
      await expect(page.getByTestId('file-text')).not.toHaveValue('');
    }
  });

  test('the copy asks for the new id, names the category and opens the editor of the copy', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, 'samm');
    await clearActs(request);
    await page.getByTestId('definition-copy').click();
    await expect(page.getByRole('dialog')).toContainText('Copy OWASP SAMM');
    // The category to copy is fixed: there is no choice to make.
    await expect(page.getByTestId('new-category-copy')).toHaveCount(0);
    await expect(page.getByTestId('new-category-submit')).toHaveText('Create the copy');
    await expectNoSeriousViolations(page, 'categories: the copy of a delivered category');
    await page.getByTestId('new-category-id').fill('access-review');
    await page.getByTestId('new-category-submit').click();
    await expect(page).toHaveURL(editAddress('access-review'));
    expect(lastBody(await acts(request), LIST_PATH, 'POST')).toEqual({
      id: 'access-review',
      copyOf: 'samm',
    });
  });

  test('a category that is custom and off says so, and who switches it on', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToEditor(page, 'meeting-minutes');
    await expect(page.getByTestId('definition-sheet')).toContainText(
      'A configuration administrator switches it on.',
    );
    await expect(page.getByTestId('definition-save')).toContainText('Nothing changed.');
    await expectNoSeriousViolations(page, 'categories: a category that is off');
  });
});

/** @returns the bodies of the requests of the activation of `test-note`, in the order they were sent */
function activationBodies(sent) {
  return activations(sent).map((act) => act.body);
}

test.describe('the review of an activation (UC-KND-4)', () => {
  test('shows what changes in the files, in the words of the files and of the changes', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Activate Test notes');
    await expect(page.getByTestId('activation-view')).toContainText(
      'Check what changes before the new version takes the place of the one in use.',
    );
    const record = page.getByTestId('activation-record');
    // Three files changed: their words are those of what the file is for, with how many changes each.
    await expect(record).toContainText('Texts in German');
    await expect(record).toContainText('Texts in English');
    await expect(record).toContainText('Fields of Note');
    await expect(page.getByTestId('record-note/schema.json')).toContainText('3 changes');
    await expect(page.getByTestId('record-messages_en.properties')).toContainText('2 changes');
    await expect(page.getByTestId('record-note/schema.json')).toContainText(
      'Status › Offered values',
    );
    await expect(page.getByTestId('record-note/schema.json')).toContainText(
      'Open, Decided, and Dropped',
    );
    await expect(record).not.toContainText('category.test-note');
    await expect(record).not.toContainText('properties');
    // The value before is struck through, the value after is marked as added.
    expect(
      await page.getByTestId('record-note/schema.json').locator('del').count(),
    ).toBeGreaterThan(0);
    expect(
      await page.getByTestId('record-note/schema.json').locator('ins').count(),
    ).toBeGreaterThan(0);
    await expect(page.getByTestId('activation-act')).toHaveText('Activate');
    await expect(page.getByTestId('activation-act')).not.toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('activation-back')).toHaveAttribute(
      'href',
      editAddress(TEST_NOTE),
    );
    // The margin says what the person confirms: the draft, the documents, the identity.
    const checks = page.getByTestId('activation-checks');
    await expect(checks).toContainText('Your draft was kept Nov 25, 2026, 6:20 PM.');
    await expect(checks).toContainText(
      'One document that is not released will not fit; you confirm this when you activate.',
    );
    await expect(checks).toContainText('2 released documents stay as they were released.');
    await expect(checks).toContainText(
      'You confirm your identity once more before the activation.',
    );
    await expectNoSeriousViolations(page, 'categories: activation review');
  });

  test('lists the documents that would fail apart from the released ones, with the field and what is wrong', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    const report = page.getByTestId('compatibility-report');
    await expect(report).toContainText('9 saved documents checked.');
    const failing = page.getByTestId('compat-note-failing');
    await expect(failing.locator('tbody tr')).toHaveCount(1);
    const document = page.getByTestId(`compat-document-${FAILING_NOTE.id}`);
    await expect(document).toContainText(FAILING_NOTE.title);
    await expect(document).toContainText('In review');
    await expect(document).toContainText('Version 2');
    await expect(document).toContainText('Status: Choose one of the offered values.');
    await expect(document.getByRole('link', { name: FAILING_NOTE.title })).toHaveAttribute(
      'href',
      `/categories/${TEST_NOTE}/${FAILING_NOTE.id}`,
    );
    // The released ones are listed apart, and the page says that they are never changed.
    const released = page.getByTestId('compat-note-released');
    await expect(released.locator('tbody tr')).toHaveCount(2);
    for (const note of RELEASED_NOTES) {
      await expect(page.getByTestId(`compat-document-${note.id}`)).toContainText(note.title);
      await expect(page.getByTestId(`compat-document-${note.id}`)).toContainText('Released');
    }
    await expect(report).toContainText('A released document is never changed.');
    // A saved document is a link to the document, so that the person can look at what would not fit.
    await expect(failing.getByRole('link')).toHaveCount(1);
  });

  test('says that every document fits where none fails, and still names the released ones apart', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-compat-clean');
    await loginToActivation(page);
    await expect(page.getByTestId('compat-note-failing')).toHaveCount(0);
    await expect(page.getByTestId('compat-note-released')).toBeVisible();
    await expect(page.getByTestId('activation-checks')).toContainText(
      'Every saved document fits the new fields.',
    );
    await expectNoSeriousViolations(page, 'categories: activation review, every document fits');
  });

  test('is read in German with the words of the domain only', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await useLanguage(page, 'de');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testnotizen aktivieren');
    await expect(page.getByTestId('activation-act')).toHaveText('Aktivieren');
    await expect(page.getByTestId('compatibility-report')).toContainText(
      'Ein Dokument, das nicht freigegeben ist',
    );
    for (const text of await page
      .getByTestId('activation-view')
      .locator('button, a[href]')
      .allInnerTexts()) {
      expect(text).not.toMatch(/Passwort|Schritt|MFA|Token|schema|YAML|JSON/i);
    }
    await expectNoSeriousViolations(page, 'categories: activation review (de)');
  });

  test('has nothing to activate for a category whose draft equals the version in use', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToCategories(page, activateAddress('supplier-assessment'), 'activation-view');
    await expect(page.getByTestId('activation-no-changes')).toContainText('Nothing to activate');
    await expect(page.getByTestId('activation-no-changes')).toContainText(
      'The review lists every file that differs from the version in use',
    );
    await expect(page.getByTestId('activation-act')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('activation-sheet')).toContainText(
      'You have no draft of this category. Change it in the editor first.',
    );
    await expectNoSeriousViolations(page, 'categories: activation review, nothing to activate');
  });

  test('a delivered category is read in the review and cannot be activated: the way back is the only act', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    const reads = countReads(page);
    await loginToCategories(page, activateAddress('samm'), 'activation-view');
    await expect(page.getByTestId('activation-delivered')).toContainText(
      'A delivered category cannot be activated. Copy it to change it.',
    );
    await expect(page.getByTestId('activation-act')).toHaveCount(0);
    await expect(page.getByTestId('activation-back')).toHaveAttribute('href', editAddress('samm'));
    // The server is asked for nothing of a draft that cannot exist.
    await expect(page.getByTestId('activation-delivered')).toBeVisible();
    expect(reads(adminPath('samm'))).toBe(1);
    expect(reads(adminPath('samm', '/diff'))).toBe(0);
    expect(reads(adminPath('samm', '/compatibility'))).toBe(0);
    await expectNoSeriousViolations(page, 'categories: activation review, delivered');
  });

  test('the way back leads to the editor', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await page.getByTestId('activation-back').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE));
    await expect(page.getByTestId('definition-sheet')).toBeVisible();
  });

  test('a review that cannot be read says so and offers no act', async ({ page, request }) => {
    await useScenario(request, 'category-admin');
    await refuseRead(page, `**${adminPath(TEST_NOTE, '/compatibility')}`, 503, {
      outcome: 'GIT_UNAVAILABLE',
    });
    await loginToCategories(page, activateAddress(TEST_NOTE), 'activation-view');
    await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached');
    await expect(page.getByTestId('activation-act')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'categories: activation review, unreadable');
  });
});

test.describe('the activation (UC-KND-4)', () => {
  test('asks first about the documents that would fail, then activates with that acknowledgement', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await clearActs(request);
    // The question is in the page from the start: it is open only when it is asked.
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await askAboutFailingDocuments(page);
    const question = page.getByTestId('activation-ack');
    await expect(page.locator('dialog[open]')).toContainText(
      'Activate although documents will not fit?',
    );
    await expect(question).toContainText(
      'One document that is not released does not fit the new fields.',
    );
    await expect(question).toContainText('Their next save asks for the fields the new form needs.');
    await expect(question).toContainText(
      '2 released documents do not fit and stay as they were released.',
    );
    await expectNoSeriousViolations(page, 'categories: activation, the question');
    // The first request carried no acknowledgement; nothing else was sent.
    expect(activationBodies(await acts(request))).toEqual([
      { draft: DRAFT_AT, acknowledgeFailing: false },
    ]);
    await page.getByTestId('activation-ack-act').click();
    await expect(page.getByTestId('activation-done')).toContainText('Activated');
    await expect(page.getByTestId('activation-done')).not.toContainText('e3a9c52');
    await expect(page.getByTestId('activation-done')).toContainText('In use since');
    // The same request, sent again with what the person confirmed.
    expect(activationBodies(await acts(request))).toEqual([
      { draft: DRAFT_AT, acknowledgeFailing: false },
      { draft: DRAFT_AT, acknowledgeFailing: true },
    ]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Test notes is activated');
    await expect(page.getByTestId('activation-view')).toContainText(
      'The new version is in use. No document was changed.',
    );
    await expect(page.getByTestId('activation-open')).toHaveAttribute(
      'href',
      editAddress(TEST_NOTE),
    );
    await expect(page.getByTestId('activation-act')).toHaveCount(0);
    // The saved state stands as an id beside its word, not as a version number (UA-064).
    await expect(page.getByTestId('activation-commit')).toContainText('Saved state');
    await expect(page.getByTestId('activation-commit').locator('.chip')).toHaveText('e3a9c52');
    // The category was on, so nothing is said of being off.
    await expect(page.getByTestId('activation-stays-off')).toHaveCount(0);
    await expect(page.getByTestId('activation-excluded')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'categories: activation, done');
    await page.getByTestId('activation-open').click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE));
  });

  test('the question is answered in German, and the way back from it sends nothing more', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await useLanguage(page, 'de');
    await clearActs(request);
    await askAboutFailingDocuments(page);
    await expect(page.locator('dialog[open]')).toContainText(
      'Aktivieren, obwohl Dokumente nicht passen?',
    );
    await expectNoSeriousViolations(page, 'categories: activation, the question (de)');
    await page.getByTestId('activation-ack-back').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.getByTestId('activation-done')).toHaveCount(0);
    expect(activations(await acts(request))).toHaveLength(1);
    // The act is there again, and asks again: the first request never carried the acknowledgement.
    await expect(page.getByTestId('activation-act')).toBeEnabled();
  });

  test('sends nothing more when the person goes back from the question, and asks again on the next try', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await clearActs(request);
    await askAboutFailingDocuments(page);
    await page.getByTestId('activation-ack-back').click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(activations(await acts(request))).toHaveLength(1);
    await expect(page.getByTestId('activation-done')).toHaveCount(0);
  });

  test('activates at once where no saved document fails, without a question', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-compat-clean');
    await loginToActivation(page);
    await clearActs(request);
    await page.getByTestId('activation-act').click();
    await expect(page.getByTestId('activation-done')).toContainText('Activated');
    expect(activations(await acts(request))).toHaveLength(1);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('asks the person to confirm their identity last, and does not ask about the documents again on the way back', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await loginToActivation(page);
    await clearActs(request);
    await askAboutFailingDocuments(page);
    // The installation asks for a fresh login of the person who confirmed the documents.
    await gotoState(request, 'category-activation-step-up');
    const demanded = page.waitForResponse(
      (response) =>
        response.url().includes(adminPath(TEST_NOTE, '/activation')) && response.status() === 403,
    );
    await page.getByTestId('activation-ack-act').click();
    await demanded;
    // The app leaves for the fresh login and returns to the review.
    await expect(page).toHaveURL(activateAddress(TEST_NOTE));
    await expect(page.getByTestId('activation-sheet')).toBeVisible();
    expect(activationBodies(await acts(request))).toEqual([
      { draft: DRAFT_AT, acknowledgeFailing: false },
      { draft: DRAFT_AT, acknowledgeFailing: true },
    ]);
    // The confirmation of the documents was kept for the draft that was reviewed, and is used up by the return.
    await expect(page.getByTestId('activation-act')).not.toHaveAttribute('data-busy', 'true');
    expect(
      await page.evaluate(() =>
        window.sessionStorage.getItem('audit_notary_activation_ack:test-note'),
      ),
    ).toBeNull();
    await page.getByTestId('activation-act').click();
    await expect(page.getByTestId('activation-done')).toContainText('Activated');
    await expect(page.getByTestId('activation-commit')).toContainText('e3a9c52');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(activationBodies(await acts(request)).at(-1)).toEqual({
      draft: DRAFT_AT,
      acknowledgeFailing: true,
    });
    expect(activations(await acts(request))).toHaveLength(3);
  });

  test('asks for the password in a dialog and sends it with the activation, where the installation confirms so', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-activation-step-up');
    // The status of the mock names the identity provider; the installation that confirms by password is the status patched.
    await patchRead(page, '**/api/v1/status', (body) => ({ ...body, stepUp: 'password' }));
    await loginToActivation(page);
    await clearActs(request);
    await page.getByTestId('activation-act').click();
    const field = page.getByTestId('activation-password');
    await expect(field).toBeVisible();
    const dialog = page.locator('dialog[open]').filter({ has: field });
    await expect(dialog).toContainText('Enter your password to activate Test notes.');
    await expect(page.getByTestId('activation-confirm')).toHaveText('Activate');
    await expectNoSeriousViolations(page, 'categories: activation, the password');
    await field.fill('secret');
    await page.getByTestId('activation-confirm').click();
    await expect(page.getByTestId('activation-done')).toContainText('Activated');
    await expect(page.getByTestId('activation-commit')).toContainText('e3a9c52');
    const bodies = activationBodies(await acts(request));
    expect(bodies[0]).toEqual({ draft: DRAFT_AT, acknowledgeFailing: false });
    // The mock does not keep a password: what it records is that one was sent.
    expect(bodies[1]).toMatchObject({ draft: DRAFT_AT, password: '[redacted]' });
  });

  test('says that a new category or a document type that was added stays off', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await page.route(`**${adminPath(TEST_NOTE, '/activation')}`, (route) =>
      route.fulfill({
        status: 200,
        json: {
          outcome: 'ACTIVATED',
          commit: 'abc1234',
          at: '2026-11-26T10:25:00Z',
          enabled: false,
          excludedKinds: ['note'],
        },
      }),
    );
    await loginToActivation(page);
    await page.getByTestId('activation-act').click();
    await expect(page.getByTestId('activation-done')).toContainText('Activated');
    await expect(page.getByTestId('activation-commit')).toContainText('abc1234');
    await expect(page.getByTestId('activation-stays-off')).toHaveText(
      'The category stays off until a configuration administrator switches it on.',
    );
    await expect(page.getByTestId('activation-excluded')).toContainText(
      'These document types stay off until a configuration administrator switches them on: Note.',
    );
    await expectNoSeriousViolations(page, 'categories: activation, stays off');
  });
});

test.describe('the refusals of the activation (UC-KND-4)', () => {
  /** Opens the review in a state whose first activation is refused, presses the act and waits for the refusal. */
  async function refused(page, request, state, kind) {
    await useScenario(request, `category-admin#${state}`);
    await loginToActivation(page);
    await page.getByTestId('activation-act').click();
    const refusal = page.getByTestId('activation-refusal');
    await expect(refusal).toHaveAttribute('data-kind', kind);
    await expect(page.getByTestId('activation-done')).toHaveCount(0);
    return refusal;
  }

  test('another activation that came first is told with who and when, and the review is read again', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin#category-activation-overtaken');
    const reads = countReads(page);
    await loginToActivation(page);
    const paths = [
      adminPath(TEST_NOTE),
      adminPath(TEST_NOTE, '/diff'),
      adminPath(TEST_NOTE, '/compatibility'),
    ];
    expect(paths.map(reads)).toEqual([1, 1, 1]);
    await page.getByTestId('activation-act').click();
    const refusal = page.getByTestId('activation-refusal');
    await expect(refusal).toHaveAttribute('data-kind', 'overtaken');
    await expect(refusal).toContainText('Lea Brandt activated a new version first, on');
    await expect(refusal).toContainText('Your draft is kept and was not merged.');
    // The review is read again against the new version: the draft, the diff and the report once more.
    await expect.poll(() => paths.map(reads)).toEqual([2, 2, 2]);
    await expect(page.getByTestId('activation-act')).toBeEnabled();
    await expectNoSeriousViolations(page, 'categories: activation refused, overtaken');
  });

  test('a draft that changed after the review was opened is told, and the review is read again', async ({
    page,
    request,
  }) => {
    const refusal = await refused(page, request, 'category-changed-since-review', 'changed');
    await expect(refusal).toContainText('The draft changed after you opened this page');
    await expect(refusal).toContainText('Nothing was activated.');
    await expect(page.getByTestId('activation-sheet')).toBeVisible();
    await expectNoSeriousViolations(page, 'categories: activation refused, changed since review');
  });

  test('a draft that is invalid by now names every problem and leads to its file', async ({
    page,
    request,
  }) => {
    const refusal = await refused(page, request, 'category-activation-invalid', 'invalid');
    await expect(refusal).toContainText('The draft has problems that must be fixed');
    const list = page.getByTestId('activation-problems');
    await expect(list.getByRole('listitem')).toHaveCount(5);
    await expect(list).toContainText('Line 14, column 5');
    await expect(list).toContainText('Fields of Note');
    // The files are those of what they are for, never a path.
    await expect(list).not.toContainText(/\.(json|yaml|adoc|properties)/);
    await expect(list.getByRole('link').first()).toHaveAttribute(
      'href',
      editAddress(TEST_NOTE, 'note/schema.json'),
    );
    await expectNoSeriousViolations(page, 'categories: activation refused, invalid');
    await list.getByRole('link').first().click();
    await expect(page).toHaveURL(editAddress(TEST_NOTE, 'note/schema.json'));
    await expect(page.getByTestId('file-note/schema.json')).toHaveAttribute('aria-current', 'page');
  });

  test('the Git server that cannot be reached is told, and nothing was activated', async ({
    page,
    request,
  }) => {
    const refusal = await refused(page, request, 'category-git-unavailable', 'git');
    await expect(refusal).toContainText('The Git server cannot be reached.');
    await expect(refusal).toContainText('Nothing was activated; your draft is kept.');
    await expect(page.getByTestId('activation-act')).toBeEnabled();
    await expectNoSeriousViolations(page, 'categories: activation refused, Git unavailable');
  });

  test('the refusals are read in German', async ({ page, request }) => {
    await useScenario(request, 'category-admin#category-activation-overtaken');
    await loginToActivation(page);
    await useLanguage(page, 'de');
    await page.getByTestId('activation-act').click();
    await expect(page.getByTestId('activation-refusal')).toContainText('Lea Brandt');
    await expect(page.getByTestId('activation-refusal')).toContainText('zuerst');
    await expectNoSeriousViolations(page, 'categories: activation refused, overtaken (de)');
  });

  test('a refusal the page has no words for is told in the general words', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await page.route(`**${adminPath(TEST_NOTE, '/activation')}`, (route) =>
      route.fulfill({ status: 502, json: { outcome: 'REJECTED' } }),
    );
    await loginToActivation(page);
    await page.getByTestId('activation-act').click();
    await expect(page.getByTestId('activation-refusal')).toHaveAttribute('data-kind', 'other');
    await expect(page.getByTestId('activation-refusal').locator(DANGER_NOTICE)).toBeVisible();
  });
});
