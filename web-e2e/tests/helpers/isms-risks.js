import { expect } from '@playwright/test';
import { pinClock } from './incidents.js';
import { loginToIsms, REGISTER_ADDRESS } from './isms.js';

/**
 * What the register of risks of the lens ISMS (UC-ISMS-2) needs of the page and of the mock (web-mock/README.adoc, ISMS):
 * the addresses, the paths of the requests, the eight risks of the mock and the shared steps. The fixtures are static: a
 * change of the mock fails the tests that read the value. Every step that opens a page pins the clock to the instant the
 * mock reads at (2026-11-26T10:00:00Z), because the review date of a risk is compared with it.
 */

/** The repository of the risks. */
export const REGISTER_REPOSITORY = 'isms-register';

/**
 * The eight risks in the order of the register (by number). `entry` is the address segment, `state` the state of the
 * working version, `rating` and `treatment` the words of the filters in English.
 */
export const RISKS = [
  {
    id: 'R-004',
    entry: 'r-004',
    title: 'Build agents run unpatched images',
    rating: 'High',
    treatment: 'Mitigate',
    state: 'released',
    row: 'Released as v3, Oct 21, 2026',
    review: 'Review due Apr 21, 2027',
  },
  {
    id: 'R-007',
    entry: 'r-007',
    title: 'Signing keys held by a single administrator',
    rating: 'Low',
    treatment: 'Accept',
    state: 'released',
    row: 'Released as v1, Feb 18, 2026',
    review: 'Review due Nov 18, 2026, 8 days overdue',
  },
  {
    id: 'R-009',
    entry: 'r-009',
    title: 'Replay of payment authorisations in the checkout flow',
    rating: 'Critical',
    treatment: 'Mitigate',
    state: 'released',
    row: 'Released as v2, Aug 11, 2026',
    review: 'Review due Feb 11, 2027',
  },
  {
    id: 'R-012',
    entry: 'r-012',
    title: 'Supplier access to production',
    rating: 'High',
    treatment: 'Mitigate',
    state: 'released',
    row: 'Released as v2, Sep 3, 2026',
    review: 'Review due Dec 15, 2026, in 19 days',
  },
  {
    id: 'R-015',
    entry: 'r-015',
    title: 'Security Testing of the payments scope is below its target',
    rating: 'Medium',
    treatment: 'Mitigate',
    state: 'released',
    row: 'Released as v1, Jul 2, 2026',
    review: 'Review due Jan 2, 2027',
  },
  {
    id: 'R-018',
    entry: 'r-018',
    title: 'No tested restore of the customer database',
    rating: 'High',
    treatment: 'Mitigate',
    state: 'in-review',
    row: 'In review, version 2, changed Nov 25, 2026 by Jordan Weber',
    review: 'Review due May 5, 2027',
  },
  {
    id: 'R-021',
    entry: 'r-021',
    title: 'Personal data in application logs',
    rating: 'Medium',
    treatment: 'Accept',
    state: 'released',
    row: 'Released as v1, Nov 12, 2026',
    review: 'Review due Nov 12, 2027',
  },
  {
    id: 'R-042',
    entry: 'r-042',
    title: 'Unpatched build agents',
    rating: 'High',
    treatment: null,
    state: 'draft',
    row: 'Draft, version 1, changed Nov 24, 2026 by Jordan Weber',
    review: null,
  },
];

/** The risk in review: the one that is released, saved by two persons, its review date far ahead. */
export const IN_REVIEW = RISKS[5];

/** The draft without a treatment: the submit is refused until one is chosen. */
export const DRAFT = RISKS[7];

/** The risk released three times: the one to compare. */
export const COMPARED = RISKS[0];

/** The risk made from the gap `st` of the scope Payments. */
export const FROM_GAP = RISKS[4];

/** The risk made from the threat `T-07`. */
export const FROM_THREAT = RISKS[2];

/** The risk released once, whose review date is overdue at the instant of the mock: no pair to compare. */
export const OVERDUE = RISKS[1];

/** The number the first save of a new risk assigns in the mock, and its address. */
export const CREATED = { id: 'R-043', entry: 'r-043' };

/** The reference of the gap `sm` of Payments, which no risk names yet, and of the gap `st`, which `R-015` names. */
export const GAP_SM = 'samm-assessments:assessment/payments-2026-q2#sm';
export const GAP_ST = 'samm-assessments:assessment/payments-2026-q2#st';

/** The reference of the threat `T-02`, which can be transferred, and of `T-07`, which is transferred to `R-009`. */
export const THREAT_T02 = 'threat-models:threat-model/payment-api-checkout-flow#T-02';
export const THREAT_T07 = 'threat-models:threat-model/payment-api-checkout-flow#T-07';

/** The reference of the threat `T-03`, which cannot be transferred (it is mitigated). */
export const THREAT_T03 = 'threat-models:threat-model/payment-api-checkout-flow#T-03';

/** The address of the threat model whose threats offer the transfer. */
export const CHECKOUT_MODEL = '/threat-models/payment-api/checkout-flow';

/** @returns the address of the register */
export function registerAddress() {
  return REGISTER_ADDRESS;
}

/** @returns the address of a risk, as it was at a release when one is named */
export function riskAddress(risk, at) {
  return `${REGISTER_ADDRESS}/${risk.entry}${at ? `?at=${at}` : ''}`;
}

/** @returns the address of the form of a new risk, made from an origin when one is named */
export function newRiskAddress(origin) {
  return `${REGISTER_ADDRESS}/new${origin ? `?origin=${encodeURIComponent(origin)}` : ''}`;
}

/** @returns the address of the review and release of a risk */
export function riskReleaseAddress(risk) {
  return `${REGISTER_ADDRESS}/${risk.entry}/release`;
}

/** @returns the address of the comparison of a risk; the pairs of neighbouring releases without `from` */
export function riskCompareAddress(risk, from, to) {
  const query = [from ? `from=${from}` : null, to ? `to=${to}` : null].filter(Boolean);
  return `${REGISTER_ADDRESS}/${risk.entry}/compare${query.length > 0 ? `?${query.join('&')}` : ''}`;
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
  await expect(page.getByTestId(view)).toBeVisible();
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

/** Fills the three mandatory fields of the form of a risk that the first save needs, by the words of the options. */
export async function fillNewRisk(page, title = 'Backups are kept on the production network') {
  await page.locator('[data-pointer="/title"]').getByRole('textbox').fill(title);
  await page
    .locator('[data-pointer="/rating"]')
    .getByRole('combobox')
    .selectOption({ label: 'High' });
  await page
    .locator('[data-pointer="/treatment"]')
    .getByRole('combobox')
    .selectOption({ label: 'Mitigate' });
  await page
    .locator('[data-pointer="/owner"]')
    .getByRole('combobox')
    .selectOption({ label: 'Security Office' });
}
