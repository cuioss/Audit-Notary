import { expect } from '@playwright/test';
import { chooseCatalogEntry } from './catalogs.js';
import { FULL_LOAD_TIMEOUT } from './login.js';
import {
  PAYMENTS,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q2_DOCUMENT,
  PAYMENTS_2026_Q4,
  PAYMENTS_2026_Q4_DOCUMENT,
  SHOP,
  ORGANISATION,
  MOBILE,
  SHOP_2026_Q4,
  ORGANISATION_2026_H2,
  MOBILE_2026_Q4,
} from './samm-ids.js';
import { JORDAN_WEBER } from './person-ids.js';

/**
 * What the SAMM completion of the end-to-end suite needs of the page and of the mock (web-mock/README.adoc, SAMM
 * Completion): the addresses, the paths of the requests, the fixtures the pages show and the shared steps. The fixtures
 * are static: `samm-completion.spec.js` has one test that compares them with what the mock answers, so a change of the
 * mock fails that test and not every test that uses a value.
 */

/** The canonical addresses. */
export const NEW_SCOPE_ADDRESS = '/samm/scope/new';
export const SAMM_ADDRESS = '/samm';

/** @returns the canonical address of the form of a new assessment of a scope */
export function newAssessmentAddress(scope) {
  return `/samm/scope/${scope}/assessment/new`;
}

/** @returns the canonical address of an assessment, or of one of its practices */
export function assessmentAddress(scope, assessment, practice) {
  return `/samm/scope/${scope}/assessment/${assessment}${practice ? `/practice/${practice}` : ''}`;
}

/** The paths of the requests at the mock. */
export const SCOPES_PATH = '/api/v1/samm/scopes';
export const MODELS_PATH = '/api/v1/samm/models';

/** @returns the path of the creation of an assessment of a scope */
export function assessmentsPath(scope) {
  return `/api/v1/samm/${scope}/assessments`;
}

/** @returns the path of the trend of a scope */
export function trendPath(scope) {
  return `/api/v1/samm/${scope}/trend`;
}

/** @returns the path of the comparison of a scope's two newest released assessments */
export function comparePath(scope) {
  return `/api/v1/samm/${scope}/compare`;
}

/** @returns the path of the save of a scope's targets, or of an assessment */
export function savePath(document) {
  return `/api/v1/documents/samm-assessments/${document}/save`;
}

/** @returns the path of the draft of an assessment */
export function draftPath(document) {
  return `/api/v1/drafts/samm-assessments/${document}`;
}

/** @returns the path of the submit of an assessment */
export function submitPath(document) {
  return `/api/v1/documents/samm-assessments/${document}/transitions/samm.submit`;
}

/** @returns the path of the release of an assessment */
export function releasePath(document) {
  return `/api/v1/releases/samm-assessments/${document}`;
}

/** What the mock answers to a create (the creates are fixed: the body is not read, README.adoc, Limits). */
export const CREATED = {
  scope: { id: MOBILE, document: MOBILE, address: `/samm/scope/${MOBILE}` },
  shop: {
    id: SHOP_2026_Q4,
    document: SHOP_2026_Q4,
    address: `/samm/scope/${SHOP}/assessment/${SHOP_2026_Q4}`,
  },
  organisation: {
    id: ORGANISATION_2026_H2,
    document: ORGANISATION_2026_H2,
    address: `/samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H2}`,
  },
  mobile: {
    id: MOBILE_2026_Q4,
    document: MOBILE_2026_Q4,
    address: `/samm/scope/${MOBILE}/assessment/${MOBILE_2026_Q4}`,
  },
};

/** The pinned model versions, the default first. */
export const MODELS = [
  { version: 'v2.2.0', default: true },
  { version: 'v2.1.0', default: false },
];

/** The steps a target takes: 0 to 3 in steps of one half (AUN-SAMM-6). */
export const TARGET_STEPS = ['0', '0.5', '1', '1.5', '2', '2.5', '3'];

/** The persons of the directory the assessors are picked from. */
export const JORDAN = { pseudonym: JORDAN_WEBER, name: 'Jordan Weber' };

/** The released assessment of Payments the frozen flows read, and the tag its writes answer. */
export const RELEASED = {
  scope: PAYMENTS,
  assessment: PAYMENTS_2026_Q2,
  document: PAYMENTS_2026_Q2_DOCUMENT,
  tag: `assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1`,
};

/** The open workshop of Payments. */
export const OPEN = {
  scope: PAYMENTS,
  assessment: PAYMENTS_2026_Q4,
  document: PAYMENTS_2026_Q4_DOCUMENT,
};

/** The evidence links of the practice `sb` of the open workshop, in order. */
export const EVIDENCE = [
  {
    question: 'sb-b-1',
    title: 'Pipeline of the payment service',
    url: 'https://ci.example/payments/pipeline',
  },
  {
    question: null,
    title: 'Dependency policy',
    url: 'https://wiki.example/payments/dependency-policy',
  },
];

/** The targets of Payments the roadmap flows start from (the practices they change). */
export const PAYMENTS_TARGETS = {
  sm: { target: 2 },
  ta: { target: 2.5, due: '2027-03-31' },
  rt: { target: 1.5 },
  om: { target: 1.5 },
};

/** @returns the headers of a state-changing request of the signed-in page */
export async function csrf(page) {
  const session = await (await page.request.get('/api/v1/session')).json();
  return { 'X-CSRF-Token': session.csrfToken };
}

/**
 * Signs in at the mock and waits for the SAMM lens at the returned address. On a phone the top bar shows only the last
 * step of a path, so the title of the lens (which `login` waits for) is not visible there.
 *
 * @param page the page
 * @param address the canonical address to return to
 */
export async function loginToSamm(page, address) {
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId('samm-view')).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/**
 * Chooses an option of a native select by its label: the model version of a new scope and the targets of a practice.
 * Who is assessed is an entry of a catalog, chosen through its combobox with `chooseSubject`.
 *
 * @param page the page
 * @param testId the test id of the select
 * @param label the text of the option
 */
export async function choose(page, testId, label) {
  await page.getByTestId(testId).selectOption({ label });
}

/**
 * The picker of who is assessed in a new scope, a catalog picker (a combobox) of the teams or of the services: the
 * element that holds its input (test id `new-scope-subject`), its chip and its list, and no other combobox.
 *
 * @param page the page, at `/samm/scope/new`
 * @returns the holder of the picker
 */
export function subjectPicker(page) {
  return page.locator('.combobox').filter({ has: page.getByTestId('new-scope-subject') });
}

/**
 * Chooses who is assessed in a new scope, an entry of the picker's catalog, by its name through the combobox.
 *
 * @param page the page, at `/samm/scope/new`
 * @param name the entry's name as the picker shows it
 */
export async function chooseSubject(page, name) {
  await chooseCatalogEntry(subjectPicker(page), name);
}

/**
 * Types a title, chooses a team and the targets of the created scope of the mock (`sm` 2, `ta` 2.5 due 2027-03-31,
 * `sb` 1.5), the values the data file shows afterwards.
 *
 * @param page the page, at `/samm/scope/new`
 */
export async function fillNewScope(page) {
  await page.getByTestId('new-scope-title').fill('Mobile Apps');
  await chooseSubject(page, 'Mobile Apps');
  await expect(page.getByTestId('new-scope-targets-editor-sm-target')).toBeVisible();
  await choose(page, 'new-scope-targets-editor-sm-target', '2');
  await choose(page, 'new-scope-targets-editor-ta-target', '2.5');
  await page.getByTestId('new-scope-targets-editor-ta-due').fill('2027-03-31');
  await choose(page, 'new-scope-targets-editor-sb-target', '1.5');
}

/**
 * Fills the required fields of a new assessment.
 *
 * @param page the page, at `/samm/scope/<scope>/assessment/new`
 * @param title the title
 * @param date the date, `YYYY-MM-DD`
 */
export async function fillNewAssessment(page, title, date = '2026-11-26') {
  await page.getByTestId('new-assessment-title').fill(title);
  await page.getByTestId('new-assessment-date').fill(date);
}

/**
 * Patches the status the page reads, so an installation no scenario has can be shown: one that confirms a person by a
 * password, for example. The application sends its status again as the event `status` whenever the event stream
 * connects (doc/specification/rest-api.adoc, `GET /api/v1/events`), which would put the unpatched status back, so the
 * page of this test does not get the `status` events of the stream. Call it before the page is loaded.
 *
 * @param page the page
 * @param patch a function that gets the parsed status and returns the changed one
 */
export async function patchStatus(page, patch) {
  await patchRead(page, '**/api/v1/status', patch);
  await page.addInitScript(() => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const response = await original(input, init);
      const url = typeof input === 'string' ? input : (input.url ?? String(input));
      if (!url.includes('/api/v1/events') || !response.ok || !response.body) return response;
      const decoder = new TextDecoder();
      const encoder = new TextEncoder();
      let pending = '';
      const withoutStatus = new TransformStream({
        transform(chunk, controller) {
          pending += decoder.decode(chunk, { stream: true });
          let end = pending.indexOf('\n\n');
          while (end !== -1) {
            const frame = pending.slice(0, end + 2);
            pending = pending.slice(end + 2);
            if (!/^event: ?status$/m.test(frame)) controller.enqueue(encoder.encode(frame));
            end = pending.indexOf('\n\n');
          }
        },
        flush(controller) {
          if (pending !== '') controller.enqueue(encoder.encode(pending));
        },
      });
      return new Response(response.body.pipeThrough(withoutStatus), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    };
  });
}

/**
 * Patches the answer of a read, so a state the mock has no profile for can be shown. The real answer is fetched and
 * changed; the test says what it changes.
 *
 * @param page the page
 * @param pattern the glob of the URL
 * @param patch a function that gets the parsed body and returns the changed one
 * @param options `times`: how many reads are patched, the first ones; the later ones are the mock's own answer
 */
export async function patchRead(page, pattern, patch, { times = Infinity } = {}) {
  let left = times;
  await page.route(pattern, async (route) => {
    if (route.request().method() !== 'GET' || left <= 0) return route.continue();
    left -= 1;
    let response;
    let body;
    try {
      response = await route.fetch();
      body = await response.json();
    } catch (error) {
      if (endedWithTheTest(page, error)) return undefined;
      throw error;
    }
    // A fault of the test's own patch is never taken for the end of the test.
    const json = patch(body);
    try {
      return await route.fulfill({ response, json });
    } catch (error) {
      if (endedWithTheTest(page, error)) return undefined;
      throw error;
    }
  });
}

/**
 * The test may end while a read the page started is on its way (a read after a refusal): the answer of this route is no
 * one's then. The page may not be marked closed yet while the answer of this route is already disposed, so Playwright's
 * own words for the end of this route's request count as well; any other failure is the test's to see.
 *
 * @param page the page of the route
 * @param error what the fetch or the fulfil of the route threw
 * @returns whether the failure is only the end of the test under the route's own request
 */
function endedWithTheTest(page, error) {
  if (page.isClosed()) return true;
  const message = String(error?.message);
  return ENDED_WITH_THE_TEST.some((words) => message.includes(words));
}

/** Playwright's words for a route whose request ended with the test, each the whole of what it says. */
const ENDED_WITH_THE_TEST = [
  'Response has been disposed',
  'Test ended',
  'Target page, context or browser has been closed',
];
