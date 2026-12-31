/**
 * The table of the accessibility sweep (`a11y-sweep.spec.js`): every canonical address of
 * `canonical-addresses.json` with one representative address, the profile of the mock that shows it, and the test id of
 * the view that proves the page is drawn. The sweep checks the table against the file, so a new route fails the suite until
 * it has a row here.
 *
 * A row is `[name, route, scenario, address, view, ready, reveal, before]`:
 *
 * - `name` names the state in the title of a test; the first row of a route carries the route id as its name.
 * - `route` is the route id of `canonical-addresses.json` the address belongs to.
 * - `scenario` is the profile of the mock, `name` or `name#state` (web-mock/README.adoc), with `@configuration` behind
 *   it for another configuration of the test server (test-server/README.adoc).
 * - `address` is a canonical address, with its query.
 * - `view` is the test id the page shows when it is drawn (the same ids as `router-coverage.test.ts`).
 * - `ready` is optional: the test id of a part that the view draws only after its own request is answered (the view test id
 *   is there before). The passes wait for it before they audit, so that the part is not left out.
 * - `reveal` is optional: a step `(page) => Promise` that every pass runs once the page is drawn, to show what the page folds
 *   away (the sections of the configuration form) or a state no address shows (a list narrowed by a tag, a picker with its
 *   list open). A row that folds is listed twice, as it stands and with everything revealed, so that the passes look at the
 *   folded page and at the page with every part shown.
 * - `before` is optional: a step `(page) => Promise` that every pass runs once before the page is opened, for a state that
 *   needs an answer the profile does not give (a read that fails).
 *
 * The keyboard pass looks at the focus before the step (a visit leaves it nowhere) and again after it. A step moves no
 * focus (`openAllSections` opens the sections with an event that moves none), or it says which control of the page it
 * uses: `usingControl(step, control)`. After a step that says nothing the pass asserts that the focus is still nowhere;
 * after one that names a control it asserts that the focus stands in that control, and only then starts the walk at the
 * top. A step that moves the focus without saying so, or to another place than it says, fails the pass.
 */
import { expect } from '@playwright/test';
import { openCatalogPicker } from './catalogs.js';
import { openAllSections } from './configuration.js';
import { chooseTag, tagField } from './directory.js';
import { field } from './documents.js';
import { withoutRail } from './rail.js';
import {
  PAYMENTS,
  PAYMENTS_2025_Q4,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q4,
  paymentsPractice,
} from './samm-ids.js';

/** The steps that use a control of the page and leave the focus in it, each with the control it names. */
const CONTROL_STEPS = new WeakMap();

/**
 * Marks a step that uses a control of the page (it types into a filter, opens a picker with a key) and leaves the focus
 * there.
 *
 * @param step the step of a row
 * @param control `(page) => Locator`: the control the step uses, or the field that holds it; the keyboard pass asserts
 * that the focus stands in it after the step
 * @returns the same step
 */
function usingControl(step, control) {
  CONTROL_STEPS.set(step, control);
  return step;
}

/**
 * @param step the step of a row, or none
 * @returns the control the step says it uses, as `(page) => Locator`, so that the keyboard walk starts at the top;
 * `undefined` for a step that says nothing, which therefore moves no focus
 */
export function controlOf(step) {
  return step === undefined ? undefined : CONTROL_STEPS.get(step);
}

/** Narrows the persons table to the persons of catalogs/company/gip; the tag is named alike in both languages. */
const filterByGip = usingControl(
  async (page) => {
    await chooseTag(page, 'persons-filter-all', 'GIP');
  },
  (page) => tagField(page, 'persons-filter-all'),
);

/**
 * Opens the filters of the list of the test notes, which stand folded where the list has no room for them (the phone), and
 * waits for the tag filter.
 */
async function openNoteFilters(page) {
  const filters = page.getByTestId('document-filters');
  if (!(await filters.evaluate((details) => details.open))) {
    await filters.locator('summary').click();
  }
  await expect(page.getByTestId('filter-tags')).toBeVisible();
}

/** Narrows the list of the test notes to the notes of catalogs/company/gip; the tag is named alike in both languages. */
const filterNotesByGip = usingControl(
  async (page) => {
    await openNoteFilters(page);
    await chooseTag(page, 'filter-tags-all', 'GIP');
  },
  (page) => tagField(page, 'filter-tags-all'),
);

/** Opens the list of the catalog picker of the owner team, with its options and their descriptors. */
const openOwnerTeamPicker = usingControl(
  async (page) => {
    await openCatalogPicker(field(page, '/owner/team'));
  },
  (page) => field(page, '/owner/team'),
);

const NOTE = '01JZ8W1E3G5J7M9P1R3T5X7Z9B';
/** N1: released and tagged, with catalogs/topic/key-management and catalogs/company/gip. */
const TAGGED_NOTE = '01JZ8Q4Y5N6V7X8B9C0D1E2F3G';
const NOTE_IN_REVIEW = '01JZ8T5C7E9G1J3M5P7R9V1X3Z';
const POLICY = '01JZB1C3E5G7J9M1P3R5T7W9Y2';
const CARD_DATA = '01JZ9T4M6Q8S0V2X4B6D8F0H2K';
const CREDENTIAL_STUFFING = '01JZ9V7P9S1T3W5Y7A9C1E3G5J';
const ORIGIN = encodeURIComponent(paymentsPractice(PAYMENTS_2026_Q2, 'sm'));

/** The views inside the shell: the person signs in, then the page is opened. */
export const SHELL_VIEWS = [
  ['due', 'due', 'workshop', '/', 'due-view'],
  ['due without a release request', 'due', 'empty', '/', 'due-view'],
  ['due while the stream is degraded', 'due', 'degraded', '/', 'due-view'],
  // A document category with a long name in the rail; the phone's "More" is opened in rail.spec.js.
  ['due rail long name', 'due', 'workshop@long-name', '/', 'due-view'],
  ['welcome', 'welcome', 'first-login', '/welcome', 'welcome-view'],
  ['no rights', 'due', 'no-rights', '/', 'no-rights-view'],
  ['not found', 'reports.report', 'workshop', '/reports/trends', 'not-found-view'],
  ['no such address', 'none', 'workshop', '/no/such/view/at/all', 'not-found-view'],

  ['samm', 'samm', 'workshop', '/samm', 'samm-view'],
  ['samm.new', 'samm.new', 'workshop', '/samm/scope/new', 'samm-view'],
  ['samm.scope', 'samm.scope', 'workshop', `/samm/scope/${PAYMENTS}`, 'samm-view', 'targets'],
  [
    'samm.assessment.new',
    'samm.assessment.new',
    'workshop',
    `/samm/scope/${PAYMENTS}/assessment/new`,
    'samm-view',
  ],
  [
    'samm.assessment',
    'samm.assessment',
    'workshop',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`,
    'samm-view',
  ],
  [
    'samm.release',
    'samm.release',
    'release',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`,
    'release-view',
  ],
  [
    'samm.practice',
    'samm.practice',
    'workshop',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    'samm-view',
  ],
  [
    'samm.practice read only',
    'samm.practice',
    'read-only',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    'samm-view',
  ],

  ['threat-models', 'threat-models', 'workshop', '/threat-models', 'threat-models-view'],
  [
    'threat-models without the right',
    'threat-models',
    'release',
    '/threat-models',
    'threat-models-view',
    undefined,
    undefined,
    withoutRail,
  ],
  [
    'threat-models.service',
    'threat-models.service',
    'workshop',
    '/threat-models/service/payment-api',
    'threat-models-view',
  ],
  [
    'threat-models.new',
    'threat-models.new',
    'workshop',
    '/threat-models/service/report-scheduler/model/new',
    'threat-models-view',
  ],
  [
    'threat-models.new with a recipe',
    'threat-models.new',
    'workshop',
    '/threat-models/service/report-scheduler/model/new?recipe=quick-start',
    'threat-models-view',
  ],
  [
    'threat-models.model',
    'threat-models.model',
    'workshop',
    '/threat-models/service/payment-api/model/checkout-flow',
    'threat-models-view',
  ],
  [
    'threat-models.model earlier state',
    'threat-models.model',
    'workshop',
    '/threat-models/service/payment-api/model/checkout-flow?at=v1',
    'threat-models-view',
  ],
  [
    'threat-models.model read only',
    'threat-models.model',
    'read-only',
    '/threat-models/service/payment-api/model/checkout-flow',
    'threat-models-view',
  ],
  [
    'threat-models.release',
    'threat-models.release',
    'workshop#threat-model-in-review',
    '/threat-models/service/payment-api/model/checkout-flow/release',
    'release-view',
  ],

  ['incidents', 'incidents', 'workshop', '/incident-reports', 'incidents-view'],
  ['incidents.year', 'incidents.year', 'workshop', '/incident-reports/year/2026', 'incidents-view'],
  [
    'incidents.new',
    'incidents.new',
    'workshop',
    '/incident-reports/year/2026/new',
    'incidents-view',
  ],
  [
    'incidents.incident',
    'incidents.incident',
    'workshop',
    `/incident-reports/year/2026/incident/${CARD_DATA}`,
    'incidents-view',
  ],
  [
    'incidents.incident stage',
    'incidents.incident',
    'workshop',
    `/incident-reports/year/2026/incident/${CARD_DATA}?stage=notifications`,
    'incidents-view',
  ],
  [
    'incidents.incident earlier state',
    'incidents.incident',
    'workshop',
    '/incident-reports/year/2026/incident/01JZ8M3N5P7R9T1V3X5Z7B9D1F?at=v1',
    'incidents-view',
  ],
  [
    'incidents.release',
    'incidents.release',
    'workshop',
    `/incident-reports/year/2026/incident/${CREDENTIAL_STUFFING}/release`,
    'release-view',
  ],

  ['isms', 'isms', 'workshop', '/isms', 'isms-view'],
  ['isms.risks', 'isms.risks', 'workshop', '/isms/risk', 'risks-view'],
  ['isms.risks.new', 'isms.risks.new', 'workshop', '/isms/risk/new', 'risks-view'],
  [
    'isms.risks.new from a gap',
    'isms.risks.new',
    'workshop',
    `/isms/risk/new?origin=${ORIGIN}`,
    'risks-view',
  ],
  ['isms.risk', 'isms.risk', 'workshop', '/isms/risk/R-012', 'risks-view'],
  ['isms.risk earlier state', 'isms.risk', 'workshop', '/isms/risk/R-004?at=v1', 'risks-view'],
  [
    'isms.risk.release',
    'isms.risk.release',
    'workshop',
    '/isms/risk/R-018/release',
    'release-view',
  ],
  [
    'isms.risk.compare',
    'isms.risk.compare',
    'workshop',
    '/isms/risk/R-004/compare?from=v2&to=v3',
    'document-compare-view',
  ],
  ['isms.documents', 'isms.documents', 'workshop', '/isms/documents', 'isms-view'],
  ['isms.documents.type', 'isms.documents.type', 'workshop', '/isms/policy', 'isms-view'],
  [
    'isms.documents.type.new',
    'isms.documents.type.new',
    'workshop',
    '/isms/policy/new',
    'isms-view',
  ],
  ['isms.documents.new', 'isms.documents.new', 'workshop', '/isms/new', 'isms-view'],
  ['isms.document', 'isms.document', 'workshop', `/isms/policy/${POLICY}`, 'isms-view'],
  [
    'isms.document earlier state',
    'isms.document',
    'workshop',
    `/isms/policy/${POLICY}?at=v1`,
    'isms-view',
  ],
  [
    'isms.document.compare',
    'isms.document.compare',
    'workshop',
    `/isms/policy/${POLICY}/compare?from=v2&to=v3`,
    'document-compare-view',
  ],
  [
    'isms.document.release',
    'isms.document.release',
    'workshop',
    `/isms/policy/${POLICY}/release`,
    'release-view',
  ],

  ['categories', 'categories', 'workshop', '/categories', 'documents-view'],
  ['categories.category', 'categories.category', 'workshop', '/test-note', 'documents-view'],
  [
    'categories.category with tag chips and the open filter',
    'categories.category',
    'workshop',
    '/test-note',
    'documents-view',
    'document-list',
    openNoteFilters,
  ],
  [
    'categories.category filtered by a tag',
    'categories.category',
    'workshop',
    '/test-note',
    'documents-view',
    'document-list',
    filterNotesByGip,
  ],
  ['categories.choose', 'categories.choose', 'workshop', '/test-note/new', 'documents-view'],
  ['categories.new', 'categories.new', 'workshop', '/test-note/note/new', 'documents-view'],
  [
    'categories.document',
    'categories.document',
    'workshop',
    `/test-note/note/${NOTE}`,
    'documents-view',
  ],
  [
    'categories.document with its tag fields',
    'categories.document',
    'workshop',
    `/test-note/note/${TAGGED_NOTE}`,
    'documents-view',
    'document-sheet',
  ],
  [
    'categories.document earlier state',
    'categories.document',
    'workshop',
    `/test-note/note/${NOTE}?at=v1`,
    'documents-view',
  ],
  [
    'categories.release',
    'categories.release',
    'workshop',
    `/test-note/note/${NOTE_IN_REVIEW}/release`,
    'release-view',
  ],
  [
    'categories.edit',
    'categories.edit',
    'category-admin',
    '/categories/test-note/edit',
    'definition-view',
  ],
  [
    'categories.edit with a file',
    'categories.edit',
    'category-admin',
    '/categories/test-note/edit?file=note%2Fschema.json',
    'definition-view',
  ],
  [
    'categories.edit of a delivered category',
    'categories.edit',
    'category-admin',
    '/categories/samm/edit',
    'definition-view',
  ],
  [
    'categories.activate',
    'categories.activate',
    'category-admin',
    '/categories/test-note/activate',
    'activation-view',
  ],

  ['catalogs', 'catalogs', 'workshop', '/catalogs', 'catalogs-view'],
  ['catalogs.catalog', 'catalogs.catalog', 'workshop', '/catalogs/service', 'catalogs-view'],
  [
    'catalogs.catalog without entries',
    'catalogs.catalog',
    'empty',
    '/catalogs/service',
    'catalogs-view',
  ],
  [
    'catalogs.catalog read only',
    'catalogs.catalog',
    'catalog-admin',
    '/catalogs/notification-channel',
    'catalogs-view',
    'entry-reporting-portal',
  ],
  [
    'catalogs.catalog of tags',
    'catalogs.catalog',
    'catalog-admin',
    '/catalogs/company',
    'catalogs-view',
    'entry-google',
  ],
  ['catalogs.new', 'catalogs.new', 'catalog-admin', '/catalogs/service/new', 'catalogs-view'],
  [
    'catalogs.new of a read-only catalog',
    'catalogs.new',
    'catalog-admin',
    '/catalogs/notification-channel/new',
    'catalogs-view',
    'entry-no-right',
  ],
  [
    'catalogs.entry',
    'catalogs.entry',
    'workshop',
    '/catalogs/service/payment-api',
    'catalogs-view',
  ],
  [
    'catalogs.entry with the catalog picker of the owner team open',
    'catalogs.entry',
    'catalog-admin',
    '/catalogs/service/payment-api',
    'catalogs-view',
    'entry-sheet',
    openOwnerTeamPicker,
  ],
  [
    'catalogs.entry of a team',
    'catalogs.entry',
    'workshop',
    '/catalogs/team/payments',
    'catalogs-view',
  ],
  [
    'catalogs.entry read only',
    'catalogs.entry',
    'read-only',
    '/catalogs/service/payment-api',
    'catalogs-view',
  ],
  [
    'catalogs.entry of a read-only catalog',
    'catalogs.entry',
    'catalog-admin',
    '/catalogs/notification-channel/reporting-portal',
    'catalogs-view',
    'entry-sheet',
  ],
  [
    'catalogs.entry of a tag catalog',
    'catalogs.entry',
    'catalog-admin',
    '/catalogs/company/gip',
    'catalogs-view',
    'entry-sheet',
  ],
  ['catalogs.import', 'catalogs.import', 'catalog-admin', '/directory/import', 'import-view'],
  ['catalogs.persons', 'catalogs.persons', 'catalog-admin', '/directory/persons', 'persons-view'],
  [
    'catalogs.persons with tags and the filter',
    'catalogs.persons',
    'workshop',
    '/directory/persons',
    'persons-view',
    'persons-filter',
  ],
  [
    'catalogs.persons filtered by a tag',
    'catalogs.persons',
    'workshop',
    '/directory/persons',
    'persons-view',
    'persons-filter',
    filterByGip,
  ],

  ['reports', 'reports', 'workshop', '/reports', 'reports-view'],
  ['reports without registers', 'reports', 'empty', '/reports', 'reports-view'],
  [
    'reports.samm-trend',
    'reports.samm-trend',
    'workshop',
    '/reports/samm-trend',
    'samm-trend-view',
  ],
  [
    'reports.samm-trend of a scope',
    'reports.samm-trend',
    'workshop',
    `/reports/samm-trend?scope=${PAYMENTS}`,
    'samm-trend-view',
  ],
  [
    'reports.samm-compare',
    'reports.samm-compare',
    'workshop',
    `/reports/samm-compare?scope=${PAYMENTS}&from=${PAYMENTS_2025_Q4}&to=${PAYMENTS_2026_Q2}`,
    'samm-compare-view',
  ],
  [
    'reports.threat-evaluation',
    'reports.threat-evaluation',
    'workshop',
    '/reports/threat-evaluation',
    'threat-evaluation-view',
  ],
  [
    'reports.risk-register',
    'reports.risk-register',
    'workshop',
    '/reports/risk-register',
    'risk-register-view',
  ],
  [
    'reports.risk-register as of a day',
    'reports.risk-register',
    'workshop',
    '/reports/risk-register?as-of=2026-03-01',
    'risk-register-view',
  ],

  ['settings', 'settings', 'workshop', '/settings', 'settings-view'],
  ['settings.profile', 'settings.profile', 'workshop', '/settings/profile', 'profile-view'],
  [
    'settings.profile with its tags',
    'settings.profile',
    'workshop',
    '/settings/profile',
    'profile-view',
    'profile-tags',
  ],
  [
    'settings.configuration',
    'settings.configuration',
    'config-admin',
    '/settings/configuration',
    'configuration-view',
  ],
  [
    'settings.configuration with every section open',
    'settings.configuration',
    'config-admin',
    '/settings/configuration',
    'configuration-view',
    'configuration-sheet',
    openAllSections,
  ],
  [
    'settings.configuration of a commit',
    'settings.configuration',
    'config-admin',
    '/settings/configuration?at=7c3a9d1',
    'configuration-view',
  ],
  [
    'settings.configuration without the right',
    'settings.configuration',
    'workshop',
    '/settings/configuration',
    'configuration-view',
  ],
  ['settings.section', 'settings.section', 'workshop', '/settings/appearance', 'settings-view'],
];

/** The pages outside the shell (UC-ACC-1, UC-ACC-2): no session, no shell. */
export const OUTSIDE_VIEWS = [
  ['login', 'login', 'local', '/login', 'login-view'],
  ['signed-out', 'signed-out', 'workshop', '/signed-out', 'signed-out-view'],
  [
    'login-problem',
    'login-problem',
    'login-trouble#idp-unavailable',
    '/login-problem?reason=idp-unavailable',
    'login-problem-view',
  ],
  [
    'login-problem recovered',
    'login-problem',
    'login-trouble#recovered',
    '/login-problem',
    'login-problem-view',
  ],
];
