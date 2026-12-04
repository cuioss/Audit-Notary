import { expect } from '@playwright/test';
import { pinClock } from './incidents.js';
import { FULL_LOAD_TIMEOUT } from './login.js';

/**
 * What the definitions of the categories (UC-KND-2 to UC-KND-4) need of the page and of the mock (web-mock/README.adoc,
 * Categories and Configuration): the addresses, the paths of the requests, the categories of the mock and the shared steps.
 * The fixtures are static: a change of the mock fails the tests that read the value.
 *
 * The clock of the page is the real one, and the times of a draft and of an activation are shown in the zone of the browser;
 * every step that opens a page pins it to the instant the mock reads at (`pinClock` of `incidents.js`,
 * 2026-11-26T10:00:00Z).
 */

/** The canonical address of the lens Documents, whose first column holds the definitions of a category administrator. */
export const CATEGORIES_ADDRESS = '/categories';

/** The category the editor and the activation are walked on: custom, on, with a draft of the person. */
export const TEST_NOTE = 'test-note';

/** The seven categories in the order of the list, with what the row says of each in English. */
export const DEFINITIONS = [
  {
    id: 'samm',
    name: 'OWASP SAMM',
    origin: 'Delivered',
    state: 'On',
    types: '2 document types',
    documents: '10 documents',
  },
  {
    id: 'threat-models',
    name: 'Threat models',
    origin: 'Delivered',
    state: 'On',
    types: 'One document type',
    documents: '6 documents',
  },
  {
    id: 'incident-reports',
    name: 'Incident reports',
    origin: 'Delivered',
    state: 'On',
    types: 'One document type',
    documents: '9 documents',
  },
  {
    id: 'isms',
    name: 'ISMS',
    origin: 'Delivered',
    state: 'On',
    types: '5 document types',
    documents: '16 documents',
  },
  {
    id: 'test-note',
    name: 'Test notes',
    origin: 'Custom',
    state: 'On',
    types: 'One document type',
    documents: '9 documents',
    draft: 'Your draft is kept',
  },
  {
    id: 'meeting-minutes',
    name: 'Meeting minutes',
    origin: 'Custom',
    state: 'Off',
    types: 'One document type',
    documents: '2 documents',
  },
  {
    id: 'supplier-assessment',
    name: 'Supplier assessment',
    origin: 'Custom',
    state: 'Off',
    types: '2 document types',
    documents: 'No documents',
  },
];

/** The files of `test-note` in the order of the layout: the path and what the editor calls the file in English. */
export const FILES = [
  { path: 'category.yaml', label: 'Category' },
  { path: 'kinds.yaml', label: 'Document types' },
  { path: 'note/schema.json', label: 'Fields of Note' },
  { path: 'note/workflow.yaml', label: 'Steps of Note' },
  { path: 'note/template.adoc', label: 'Output of Note' },
  { path: 'messages_en.properties', label: 'Texts in English' },
  { path: 'messages_de.properties', label: 'Texts in German' },
];

/** The identity of the draft of `test-note` that the mock holds: the activation names it. */
export const DRAFT_AT = '2026-11-25T17:20:00Z';

/** The document `test-note` would fail once the draft is active, and that is not released: the one the report lists. */
export const FAILING_NOTE = { id: '01JZ8V8D0F2H4K6N8Q0S2W4Y6A', title: 'Access review cadence' };

/** The two released notes the draft would fail too: they are never changed. */
export const RELEASED_NOTES = [
  { id: '01JZ8Q4Y5N6V7X8B9C0D1E2F3G', title: 'Key rotation, decision of 24 November' },
  { id: '01JZ8W1E3G5J7M9P1R3T5X7Z9B', title: 'Vendor onboarding questions' },
];

/** The path of the list of the definitions at the mock. */
export const LIST_PATH = '/api/v1/admin/categories';

/** @returns the path of a request of a category of the administration at the mock; `tail` starts with a `/` */
export function adminPath(category, tail = '') {
  return `${LIST_PATH}/${category}${tail}`;
}

/** @returns the address of the editor of a category; `file` is the path of the file shown */
export function editAddress(category, file) {
  return `/categories/${category}/edit${file ? `?file=${encodeURIComponent(file)}` : ''}`;
}

/** @returns the address of the review of the activation of a category */
export function activateAddress(category) {
  return `/categories/${category}/activate`;
}

/**
 * Signs in at the mock and waits for the page at the returned address. On a phone the top bar shows only the last step of a
 * path, so the title of the lens (which `login` waits for) is not visible there.
 *
 * @param page the page
 * @param address the canonical address to return to
 * @param view the test id of the view that is drawn there
 */
export async function loginToCategories(
  page,
  address = CATEGORIES_ADDRESS,
  view = 'documents-view',
) {
  await pinClock(page);
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/** Signs in and waits for the list of the definitions. */
export async function loginToDefinitions(page) {
  await loginToCategories(page, CATEGORIES_ADDRESS);
  await expect(page.getByTestId('definition-list')).toBeVisible();
}

/** Signs in and waits for the editor of a category with its sheet drawn. */
export async function loginToEditor(page, category = TEST_NOTE, file) {
  await loginToCategories(page, editAddress(category, file), 'definition-view');
  await expect(page.getByTestId('definition-sheet')).toBeVisible();
}

/** Signs in and waits for the review of an activation with the report read: the sheet is drawn once both are there. */
export async function loginToActivation(page, category = TEST_NOTE) {
  await loginToCategories(page, activateAddress(category), 'activation-view');
  await expect(page.getByTestId('activation-sheet')).toBeVisible();
}

/**
 * @param page the page
 * @returns the test ids of the rows of the list of the definitions, without the prefix, in the order shown
 */
export async function listedDefinitions(page) {
  return page
    .getByTestId('definition-list')
    .locator('[data-testid^="definition-"]')
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute('data-testid').replace('definition-', '')),
    );
}

/**
 * Opens the question about the documents that would fail: the act, and the dialog that asks. The dialog is in the document
 * from the start, so its being open is what is waited for.
 *
 * @param page the page
 */
export async function askAboutFailingDocuments(page) {
  await page.getByTestId('activation-act').click();
  await expect(page.locator('dialog[open]').getByTestId('activation-ack')).toBeVisible();
}

/**
 * Types into the text of the file the editor shows, as a person does: the text is replaced, the draft is kept after a pause.
 *
 * @param page the page
 * @param text the new text
 */
export async function typeIntoFile(page, text) {
  await page.getByTestId('file-text').fill(text);
}

/**
 * Opens the fold of the form of the document type: the form is folded until the person asks for it, and stays as it was left.
 * The fold is a level-2 heading with a button that says whether the form is open (`aria-expanded`), not a `details`.
 *
 * @param page the page
 */
export async function openForm(page) {
  const fold = page.getByTestId('definition-form-fold');
  await expect(fold).toBeVisible();
  const toggle = fold.getByRole('heading', { level: 2 }).getByRole('button');
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

/**
 * @param page the page
 * @returns the text and the selection of the text of the file the editor shows
 */
export async function fileSelection(page) {
  return page.getByTestId('file-text').evaluate((area) => ({
    text: area.value.slice(area.selectionStart, area.selectionEnd),
    start: area.selectionStart,
    end: area.selectionEnd,
  }));
}
