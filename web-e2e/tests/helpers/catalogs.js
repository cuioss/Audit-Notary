import { expect } from '@playwright/test';
import { FULL_LOAD_TIMEOUT } from './login.js';

/**
 * What the catalogs lens of the end-to-end suite needs of the page and of the mock (web-mock/README.adoc, Directory and
 * Catalogs): the addresses, the paths of the requests and the shared steps.
 */

/**
 * The catalogs the server declares, in their declared order, as the mock answers them (`GET /api/v1/catalogs`). The
 * suite keeps no list of its own: the server is the authority on which catalogs there are, and the first test of
 * `catalogs.spec.js` compares this answer with the rows the lens draws.
 *
 * @param page the page, signed in
 * @returns the declared catalogs, each `{ id, descriptor, readOnly, source, tailoredIn, tag }`
 */
export async function declaredCatalogs(page) {
  const answer = await page.request.get('/api/v1/catalogs');
  expect(answer.ok()).toBe(true);
  const { catalogs } = await answer.json();
  expect(catalogs.length).toBeGreaterThan(0);
  return catalogs;
}

/**
 * The retired entries of the declared catalogs, as the mock answers them: the entry list of every declared catalog
 * (`GET /api/v1/catalogs/{catalog}`, the request the lens makes) is read, and each entry whose `retired` is `true` is
 * taken. The suite keeps no list of its own: the server (the mock's fixtures) is the authority on which entries are
 * retired, so an entry retired in a fixture, or a catalog that gains one, is checked without a change here. A catalog
 * whose list does not answer fails the step; it is never skipped.
 *
 * @param page the page, signed in
 * @returns one `{ catalog, id }` per retired entry, the catalogs in their declared order and the entries in theirs; at
 * least one
 */
export async function retiredEntries(page) {
  const retired = [];
  for (const { id: catalog } of await declaredCatalogs(page)) {
    const answer = await page.request.get(`/api/v1/catalogs/${catalog}`);
    expect(answer.ok(), `the entry list of ${catalog}`).toBe(true);
    const { entries } = await answer.json();
    for (const entry of entries) {
      if (entry.retired === true) retired.push({ catalog, id: entry.id });
    }
  }
  expect(retired.length).toBeGreaterThan(0);
  return retired;
}

/** @returns the canonical address of a catalog */
export function catalogAddress(catalog) {
  return `/catalogs/${catalog}`;
}

/** @returns the canonical address of an entry */
export function entryAddress(catalog, id) {
  return `/catalogs/${catalog}/${id}`;
}

/** @returns the canonical address of the form for a new entry */
export function newEntryAddress(catalog) {
  return `/catalogs/${catalog}/new`;
}

/** @returns the path of the creation of an entry at the mock */
export function createPath(catalog) {
  return `/api/v1/catalogs/${catalog}`;
}

/** @returns the path of the change of an entry at the mock */
export function changePath(catalog, id) {
  return `/api/v1/catalogs/${catalog}/${id}`;
}

/** @returns the path of the retirement of an entry at the mock */
export function retirePath(catalog, id) {
  return `/api/v1/catalogs/${catalog}/${id}/retirement`;
}

/**
 * Signs in at the mock and waits for the catalogs lens at the returned address. On a phone the top bar shows only the
 * last step of a path, so the title of the lens (which `login` waits for) is not visible there.
 *
 * @param page the page
 * @param address the canonical address to return to
 */
export async function loginToCatalogs(page, address) {
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId('catalogs-view')).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/**
 * The protection dimensions the service schema requires, read from the schema the form is generated from.
 *
 * @param page the page, signed in
 * @returns the names of the required dimensions
 */
export async function requiredDimensions(page) {
  const answer = await page.request.get('/api/v1/catalogs/service/schema');
  expect(answer.ok()).toBe(true);
  const { schema } = await answer.json();
  const dimensions = schema.properties['protection-needs'].required;
  expect(dimensions.length).toBeGreaterThan(0);
  return dimensions;
}

/**
 * Fills the mandatory fields of a new service.
 *
 * @param page the page
 * @param field the helper that finds the holder of a field by its JSON Pointer
 * @param values the id and the name of the service
 */
export async function fillNewService(page, field, { id, name }) {
  await field(page, '/id').getByRole('textbox').fill(id);
  await field(page, '/name').getByRole('textbox').fill(name);
  await field(page, '/lifecycle').getByRole('combobox').selectOption({ label: 'Active' });
  await field(page, '/owner/team').getByRole('combobox').selectOption({ label: 'Payments' });
  await field(page, '/owner/role').getByRole('combobox').selectOption({ label: 'Service Owner' });
  for (const dimension of await requiredDimensions(page)) {
    await field(page, `/protection-needs/${dimension}`)
      .getByRole('combobox')
      .selectOption({ label: 'Normal' });
  }
}
