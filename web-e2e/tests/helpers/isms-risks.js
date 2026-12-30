import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { chooseCatalogEntry } from './catalogs.js';
import { pinClock } from './incidents.js';
import { loginToIsms, REGISTER_ADDRESS } from './isms.js';
import { FULL_LOAD_TIMEOUT } from './login.js';
import * as threatAddresses from './threats.js';
import { PAYMENTS_2026_Q2_DOCUMENT } from './samm-ids.js';

/**
 * What the register of risks of the lens ISMS (UC-ISMS-2) needs of the page and of the mock (web-mock/README.adoc, ISMS):
 * the addresses, the paths of the requests, the risks of the mock and the shared steps. The risks are read from the mock's own
 * fixture; the words the page says of them are written out here. Every step that opens a page pins the clock to the instant the
 * mock reads at (2026-11-26T10:00:00Z), because the review date of a risk is compared with it.
 */

/** The repository of the risks. */
export const REGISTER_REPOSITORY = 'isms-register';

/**
 * The register of the mock (`isms-register.json`), read when the suite loads: the membership, the order, the number, the
 * address segment, the title and the state of the working version are the fixture's, so a risk added to it or moved in it is a
 * change of the tests, not a copy to keep in step.
 */
const FIXTURE = JSON.parse(
  readFileSync(
    new URL(
      '../../../web-mock/src/main/resources/scenarios/data/isms-register.json',
      import.meta.url,
    ),
    'utf8',
  ),
).risks;

/**
 * What the page says of a risk, written out on purpose and independent of the fixture: the words of the filters in English,
 * the sentence of the row and the review date as the page formats them at the instant of the mock. A risk of the fixture that
 * is not named here fails the suite at once.
 */
const SAID = {
  'R-004': {
    rating: 'High',
    treatment: 'Mitigate',
    row: 'Released as v3, Oct 21, 2026',
    review: 'Review due Apr 21, 2027',
  },
  'R-007': {
    rating: 'Low',
    treatment: 'Accept',
    row: 'Released as v1, Feb 18, 2026',
    review: 'Review due Nov 18, 2026, 8 days overdue',
  },
  'R-009': {
    rating: 'Critical',
    treatment: 'Mitigate',
    row: 'Released as v2, Aug 11, 2026',
    review: 'Review due Feb 11, 2027',
  },
  'R-012': {
    rating: 'High',
    treatment: 'Mitigate',
    row: 'Released as v2, Sep 3, 2026',
    review: 'Review due Dec 15, 2026, in 19 days',
  },
  'R-015': {
    rating: 'Medium',
    treatment: 'Mitigate',
    row: 'Released as v1, Jul 2, 2026',
    review: 'Review due Jan 2, 2027',
  },
  'R-018': {
    rating: 'High',
    treatment: 'Mitigate',
    row: 'In review, version 2, changed Nov 25, 2026 by Jordan Weber',
    review: 'Review due May 5, 2027',
  },
  'R-021': {
    rating: 'Medium',
    treatment: 'Accept',
    row: 'Released as v1, Nov 12, 2026',
    review: 'Review due Nov 12, 2027',
  },
  'R-042': {
    rating: 'High',
    treatment: null,
    row: 'Draft, version 1, changed Nov 24, 2026 by Jordan Weber',
    review: null,
  },
};

/**
 * The risks in the order of the register (by number). `id` is the address segment, `entry` the one of the test ids,
 * `state` the state of the working version, `rating` and `treatment` the words of the filters in English.
 */
export const RISKS = FIXTURE.map(({ id, entry, title, state }) => {
  if (!SAID[id]) throw new Error(`The risk ${id} of isms-register.json has no words in SAID`);
  return { id, entry, title, state, ...SAID[id] };
});

/** @returns the risk with the number `id` */
export function riskById(id) {
  const found = RISKS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`The risk ${id} is not in isms-register.json`);
  return found;
}

/** The risk in review: the one that is released, saved by two persons, its review date far ahead. */
export const IN_REVIEW = riskById('R-018');

/** The draft without a treatment: the submit is refused until one is chosen. */
export const DRAFT = riskById('R-042');

/** The risk released three times: the one to compare. */
export const COMPARED = riskById('R-004');

/** The risk made from the gap `st` of the scope Payments. */
export const FROM_GAP = riskById('R-015');

/** The risk made from the threat `T-07`. */
export const FROM_THREAT = riskById('R-009');

/** The risk released once, whose review date is overdue at the instant of the mock: no pair to compare. */
export const OVERDUE = riskById('R-007');

/** The number the first save of a new risk assigns in the mock, and its address. */
export const CREATED = { id: 'R-043', entry: 'r-043' };

/** The reference of the gap `sm` of Payments, which no risk names yet, and of the gap `st`, which `R-015` names. */
export const GAP_SM = `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#sm`;
export const GAP_ST = `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#st`;

/** The reference of the threat `T-02`, which can be transferred, and of `T-07`, which is transferred to `R-009`. */
export const THREAT_T02 = 'threat-models/service/payment-api/model/checkout-flow/threat/T-02';
export const THREAT_T07 = 'threat-models/service/payment-api/model/checkout-flow/threat/T-07';

/** The reference of the threat `T-03`, which cannot be transferred (it is mitigated). */
export const THREAT_T03 = 'threat-models/service/payment-api/model/checkout-flow/threat/T-03';

/** The address of the threat model whose threats offer the transfer. */
export const CHECKOUT_MODEL = threatAddresses.modelAddress('payment-api', 'checkout-flow');

/** @returns the address of the register */
export function registerAddress() {
  return REGISTER_ADDRESS;
}

/** @returns the address of a risk, as it was at a release when one is named */
export function riskAddress(risk, at) {
  return `${REGISTER_ADDRESS}/${risk.id}${at ? `?at=${at}` : ''}`;
}

/** @returns the address of the form of a new risk, made from an origin when one is named */
export function newRiskAddress(origin) {
  return `${REGISTER_ADDRESS}/new${origin ? `?origin=${encodeURIComponent(origin)}` : ''}`;
}

/** @returns the address of the review and release of a risk */
export function riskReleaseAddress(risk) {
  return `${REGISTER_ADDRESS}/${risk.id}/release`;
}

/** @returns the address of the comparison of a risk; the pairs of neighbouring releases without `from` */
export function riskCompareAddress(risk, from, to) {
  const query = [from ? `from=${from}` : null, to ? `to=${to}` : null].filter(Boolean);
  return `${REGISTER_ADDRESS}/${risk.id}/compare${query.length > 0 ? `?${query.join('&')}` : ''}`;
}

/** @returns the path of a request of a risk at the mock; `tail` starts with a `/` */
export function riskPath(risk, tail = '') {
  return `/api/v1/documents/${REGISTER_REPOSITORY}/${risk.id}${tail}`;
}

/** @returns the path of the save of a risk at the mock */
export function riskSavePath(risk) {
  return riskPath(risk, '/save');
}

/** @returns the path of the submit of a risk at the mock */
export function riskSubmitPath(risk) {
  return riskPath(risk, '/transitions/isms.submit');
}

/** @returns the path of the release of a risk at the mock */
export function riskReleasePath(risk) {
  return `/api/v1/releases/${REGISTER_REPOSITORY}/${risk.id}`;
}

/** @returns the path of the diff of a risk at the mock */
export function riskDiffPath(risk) {
  return riskPath(risk, '/diff');
}

/** The path of the create of a risk at the mock. */
export const CREATE_RISK_PATH = `/api/v1/documents/${REGISTER_REPOSITORY}`;

/** The path of the register at the mock. */
export const REGISTER_PATH = '/api/v1/isms/register';

/** The path of the draft of a risk from an origin at the mock. */
export const DRAFT_PATH = '/api/v1/isms/risks/draft';

/** The path of the words the mock serves for the values the module ISMS keeps (rating, treatment). */
export const LABELS_PATH = '/api/v1/labels/isms';

/** The path of the workflow states the mock serves for the document types of the category ISMS. */
export const STATES_PATH = '/api/v1/categories/isms/states';

/**
 * The English words of the ratings of a risk, in the declared order: the rating filter offers them. They are the served
 * labels of the `enum` of the schema of a risk; `isms-risks.spec.js` compares them with what the mock serves.
 */
export const RATING_WORDS = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };

/** The English words of the treatments of a risk, in the declared order: the treatment filter offers them. */
export const TREATMENT_WORDS = {
  mitigate: 'Mitigate',
  accept: 'Accept',
  transfer: 'Transfer',
  avoid: 'Avoid',
};

/**
 * The English words of the workflow states of a risk, in the order of its workflow: the state filter offers them. They are
 * the states the mock serves for the document type `risk`.
 */
export const STATE_WORDS = { draft: 'Draft', 'in-review': 'In review', released: 'Released' };

/** Signs in and waits for the register. */
export async function loginToRegister(page) {
  await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
  await expect(page.getByTestId('risk-list')).toBeVisible();
}

/** Signs in and waits for the sheet of a risk. */
export async function loginToRisk(page, risk, at) {
  await loginToIsms(page, riskAddress(risk, at), 'risks-view');
  await expect(page.getByTestId('document-sheet')).toBeVisible();
}

/** Signs in and waits for the form of a new risk. */
export async function loginToNewRisk(page, origin) {
  await loginToIsms(page, newRiskAddress(origin), 'risks-view');
  await expect(page.getByTestId('new-document-sheet')).toBeVisible();
}

/** Signs in and waits for the release page of a risk with its record read. */
export async function loginToRiskRelease(page, risk) {
  await loginToIsms(page, riskReleaseAddress(risk), 'release-view');
  await expect(page.getByTestId('release-record')).toBeVisible();
}

/** Signs in and waits for the page that compares releases of a risk. */
export async function loginToRiskCompare(page, risk, from, to) {
  await loginToIsms(page, riskCompareAddress(risk, from, to), 'document-compare-view');
}

/**
 * Signs in at an address of the app that is no page of the lens ISMS (the scope sheet, a threat model), with the clock pinned.
 *
 * @param page the page
 * @param address the canonical address
 * @param view the test id of the view that is drawn there
 */
export async function loginTo(page, address, view) {
  await pinClock(page);
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/**
 * @param page the page
 * @returns the numbers of the rows of the list of risks, in the order shown
 */
export async function listedRisks(page) {
  return page
    .getByTestId('risk-list')
    .locator('[data-testid^="risk-r-"]')
    .evaluateAll((rows) =>
      rows
        .map((row) => row.getAttribute('data-testid'))
        .filter((id) => /^risk-r-\d+$/.test(id))
        .map((id) => id.replace('risk-', '').toUpperCase()),
    );
}

/**
 * Follows the "add risk" link of a gap or a threat and waits for what the address of the new risk draws: the form, or the
 * view of a page that is not found.
 *
 * @param page the page
 * @param link the locator of the link (`gap-create-<practice>` or `threat-transfer-<threat>`)
 * @returns `form` when the form of the new risk is drawn, `not-found` when the not-found view is
 */
export async function followAddRisk(page, link) {
  await link.click();
  const form = page.getByTestId('new-document-sheet');
  const notFound = page.getByTestId('not-found-view');
  await expect(form.or(notFound)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
  return (await form.isVisible()) ? 'form' : 'not-found';
}

/** Fills the three mandatory fields of the form of a risk that the first save needs, by the words of the options. */
export async function fillNewRisk(page, title = 'Backups are kept on the production network') {
  await page.locator('[data-pointer="/title"]').getByRole('textbox').fill(title);
  await page
    .locator('[data-pointer="/rating"]')
    .getByRole('combobox')
    .selectOption({ label: RATING_WORDS.high });
  await page
    .locator('[data-pointer="/treatment"]')
    .getByRole('combobox')
    .selectOption({ label: TREATMENT_WORDS.mitigate });
  // The owner is an entry of a catalog, chosen through its combobox.
  await chooseCatalogEntry(page.locator('[data-pointer="/owner"]'), 'Security Office');
}
