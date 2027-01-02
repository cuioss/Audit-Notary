import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations, useTheme } from './helpers/a11y.js';
import { expectScenario, expectScenarioReached, gotoState, useScenario } from './helpers/mock.js';
import { login, loginLocal } from './helpers/login.js';
import { DANGER_NOTICE } from './helpers/notices.js';
import { withoutRail } from './helpers/rail.js';
import { NOTES, field, noteAddress } from './helpers/documents.js';
import {
  CANDIDATES,
  DESCRIPTOR,
  IMPORT_ADDRESS,
  PERSONS_ADDRESS,
  PROFILE_ADDRESS,
  WELCOME_ADDRESS,
  fillPerson,
  pasteDescriptor,
} from './helpers/directory.js';
import {
  catalogAddress,
  chooseCatalogEntry,
  entryAddress,
  fillNewService,
  newEntryAddress,
} from './helpers/catalogs.js';
import {
  NEW_SCOPE_ADDRESS,
  OPEN,
  RELEASED,
  assessmentAddress,
  choose,
  chooseSubject,
  fillNewAssessment,
  newAssessmentAddress,
  patchRead,
  patchStatus,
  trendPath,
} from './helpers/samm.js';
import {
  PAIR,
  REPORTS_ADDRESS,
  RISKS_ADDRESS,
  RISKS_PATH,
  SUMMARY_PATH,
  THREATS_ADDRESS,
  TREND_ADDRESS,
  TREND_PATH,
  compareAddress,
  risksAddress,
  trendAddress,
} from './helpers/reports.js';

import {
  CHECKOUT,
  LENS_ADDRESS,
  editThreat,
  newAddress,
  releaseAddress,
  serviceAddress,
} from './helpers/threats.js';
import {
  ARCHIVE,
  CARD_DATA,
  CREDENTIAL_STUFFING,
  OUTAGE,
  PHISHING,
  SUSPICIOUS,
  WRONG_RECIPIENT,
  incidentAddress,
  createPath,
  newIncidentAddress,
  pinClock,
  readPath,
  refuseRead,
  releaseAddress as incidentReleaseAddress,
  withOpenDeadlines,
  yearAddress,
  yearPath,
} from './helpers/incidents.js';
import {
  ACCESS_POLICY,
  AUDIT_2025,
  AUDIT_2026,
  KINDS as ISMS_KINDS,
  POLICY,
  REGISTER_ADDRESS,
  SCOPE,
  SECURE_DEVELOPMENT,
  compareAddress as ismsCompareAddress,
  diffPath as ismsDiffPath,
  documentAddress as ismsDocumentAddress,
  documentsAddress as ismsDocumentsAddress,
  newAddress as ismsNewAddress,
  releaseAddress as ismsReleaseAddress,
} from './helpers/isms.js';
import {
  CHECKOUT_MODEL,
  COMPARED,
  DRAFT,
  FROM_THREAT,
  GAP_SM,
  GAP_ST,
  IN_REVIEW,
  OVERDUE,
  REGISTER_PATH,
  THREAT_T02,
  THREAT_T03,
  fillNewRisk,
  newRiskAddress,
  riskAddress,
  riskCompareAddress,
  riskReleaseAddress,
} from './helpers/isms-risks.js';
import {
  addRow,
  addThreat,
  fillName,
  goOn,
  routeCreate,
  stepField,
  stepHeading,
  walkEmpty,
} from './helpers/wizard.js';
import {
  CATEGORIES_ADDRESS,
  LIST_PATH as CATEGORY_LIST_PATH,
  TEST_NOTE,
  activateAddress,
  adminPath,
  editAddress,
  openForm,
} from './helpers/categories.js';
import {
  CONFIGURATION_ADDRESS,
  CONFIGURATION_PATH,
  SETTINGS_ADDRESS,
  addRepository,
  atAddress,
  confirmByPassword,
  listAlso,
  openActionsOfSecondRight,
  openAllSections,
  openSection,
  reviewDeletion,
  typeMaxAge,
} from './helpers/configuration.js';
import * as threatAddresses from './helpers/threats.js';
import * as riskAddresses from './helpers/isms-risks.js';
import {
  PAYMENTS,
  PAYMENTS_2025_Q4,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q4,
  IDENTITY,
  SHOP,
} from './helpers/samm-ids.js';
import { JORDAN_WEBER } from './helpers/person-ids.js';

/**
 * AUN-WEB-2: axe-core on every view in both themes; no violation of impact serious or critical. A row may name what is set
 * up before the login.
 */
const VIEWS = [
  ['workshop', '/', 'due-view'],
  ['empty', '/', 'due-view'],
  ['workshop', '/samm', 'samm-overview'],
  ['workshop', `/samm/scope/${PAYMENTS}`, 'scope-sheet'],
  ['workshop', `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`, 'assessment-sheet'],
  [
    'workshop',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    'practice-sheet',
  ],
  [
    'read-only',
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    'practice-sheet',
  ],
  ['release', `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`, 'release-view'],
  ['workshop', '/threat-models', 'threat-evaluation-table'],
  ['release', '/threat-models', 'threat-forbidden', withoutRail],
  ['release', '/threat-models', 'not-found-view'],
  ['workshop', threatAddresses.serviceAddress('payment-api'), 'model-list'],
  ['workshop', threatAddresses.newAddress('report-scheduler'), 'new-threat-model-sheet'],
  ['workshop', threatAddresses.modelAddress('payment-api', 'checkout-flow'), 'threat-model-sheet'],
  [
    'workshop',
    threatAddresses.modelAddress('payment-api', 'checkout-flow', 'v1'),
    'threat-model-sheet',
  ],
  ['read-only', threatAddresses.modelAddress('payment-api', 'checkout-flow'), 'threat-model-sheet'],
  [
    'workshop#threat-model-in-review',
    threatAddresses.releaseAddress('payment-api', 'checkout-flow'),
    'release-record',
  ],
  ['workshop', '/reports', 'reports-view'],
  ['workshop', '/reports/samm-trend', 'trend-chart'],
  ['workshop', `/reports/samm-trend?scope=${PAYMENTS}`, 'trend-functions-chart'],
  [
    'workshop',
    `/reports/samm-compare?scope=${PAYMENTS}&from=${PAYMENTS_2025_Q4}&to=${PAYMENTS_2026_Q2}`,
    'compare-chart',
  ],
  ['workshop', '/reports/threat-evaluation', 'threat-evaluation-table'],
  ['release', '/reports/threat-evaluation', 'threat-forbidden'],
  ['workshop', '/reports/risk-register', 'risk-table'],
  ['workshop', '/reports/risk-register?as-of=2027-01-01', 'risk-refused'],
  ['empty', '/reports', 'reports-view'],
  ['workshop', '/settings', 'settings-view'],
  ['workshop', '/no/such/view/at/all', 'not-found-view'],
  ['degraded', '/', 'due-view'],
  ['first-login', '/welcome', 'welcome-view'],
  // The notice of local test accounts on a shell page, and a session without a right (UC-ACC-7).
  ['local', '/', 'due-view'],
  ['no-rights', '/', 'no-rights-view'],
  ['no-rights', '/samm', 'no-rights-view'],
];

/**
 * The states of the documents lens (UC-DOC-1 to UC-DOC-6): each one is reached on the page, after the theme is chosen,
 * because choosing it reloads the page and a state that was reached by acting would be gone.
 */
const DOCUMENT_STATES = [
  ['the list', 'workshop', '/test-note', 'document-list', async () => {}],
  ['the sheet', 'workshop', noteAddress(NOTES.N2), 'document-sheet', async () => {}],
  [
    'a conflict to decide',
    'workshop#note-conflict',
    noteAddress(NOTES.N2),
    'conflict-panel',
    async (page) => {
      await field(page, '/summary').getByRole('textbox').fill('Rotate every 90 days.');
      await field(page, '/status').getByRole('combobox').selectOption({ label: 'Agreed' });
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'an earlier state',
    'workshop',
    noteAddress(NOTES.N6, '?at=v1'),
    'revision-notice',
    async () => {},
  ],
  ['a new document', 'workshop', '/test-note/new', 'new-document-sheet', async () => {}],
  [
    'the mandatory fields that are empty',
    'workshop',
    noteAddress(NOTES.N3),
    'missing-fields',
    async (page) => {
      await page.getByTestId('transition-test-note.submit').click();
    },
  ],
  [
    'a sheet that is read only',
    'read-only',
    noteAddress(NOTES.N2),
    'document-sheet',
    async () => {},
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, prepare] of DOCUMENT_STATES) {
    test(`documents: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId('documents-view')).toBeVisible();
      await prepare(page);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectNoSeriousViolations(page, `documents: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The release of a note (UC-DOC-7) and the search of the documents (UC-DOC-1), each state reached on the page after the
 * theme is chosen. The Due list of `workshop` holds the release requests (UC-DOC-8), so its row above audits them too.
 */
const RELEASE_STATES = [
  [
    'the review of a first release',
    'workshop',
    `${noteAddress(NOTES.N4)}/release`,
    'release-record',
    async () => {},
  ],
  [
    'the review against the last release, with the request',
    'workshop',
    `${noteAddress(NOTES.N5)}/release`,
    'release-request',
    async () => {},
  ],
  [
    'the seal of a release',
    'workshop#note-release-request',
    `${noteAddress(NOTES.N5)}/release`,
    'release-seal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
  ],
  [
    'a refused release',
    'workshop#note-release-incomplete',
    `${noteAddress(NOTES.N4)}/release`,
    'release-record',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toBeVisible();
    },
  ],
  [
    'the confirmation of the release',
    'workshop#note-release-password',
    `${noteAddress(NOTES.N4)}/release`,
    'release-password',
    async (page) => {
      await page.getByTestId('release-act').click();
    },
  ],
  [
    'a release that cannot be taken',
    'read-only',
    `${noteAddress(NOTES.N4)}/release`,
    'release-act',
    async () => {},
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, prepare] of RELEASE_STATES) {
    test(`release: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId('release-view')).toBeVisible();
      await prepare(page);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectNoSeriousViolations(page, `release: ${name} (${scenario}, ${theme})`);
    });
  }

  test(`the command palette with results of workshop in the ${theme} theme`, async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await login(page, '/');
    await useTheme(page, theme);
    await page.getByTestId('search-open').click();
    await page.getByTestId('search-input').fill('Q4');
    await expect(page.getByTestId('search-documents')).toBeVisible();
    await expectNoSeriousViolations(page, `command palette with results (${theme})`);
    await page.getByTestId('search-input').fill('zzzz');
    await expect(page.getByTestId('search-status')).toContainText('No document matches.');
    await expectNoSeriousViolations(page, `command palette without a match (${theme})`);
  });
}

/**
 * The states of the catalogs lens (UC-CAT-1, UC-CAT-2): each one is reached on the page, after the theme is chosen,
 * because choosing it reloads the page and a state that was reached by acting would be gone.
 */
const CATALOG_STATES = [
  [
    'the catalogs and the entries of the first',
    'workshop',
    catalogAddress('team'),
    'entry-list',
    async () => {},
  ],
  ['the list of the services', 'workshop', catalogAddress('service'), 'entry-list', async () => {}],
  [
    'the filter without a match',
    'workshop',
    catalogAddress('service'),
    'catalog-list',
    async (page) => {
      await page.getByTestId('filter-name').fill('no such service');
      await expect(page.getByText('No entry matches')).toBeVisible();
    },
  ],
  [
    'a catalog without entries',
    'empty',
    catalogAddress('service'),
    'catalog-list',
    async (page) => {
      await expect(page.getByText('No entries yet')).toBeVisible();
    },
  ],
  [
    'the sheet of a service with its needs',
    'workshop',
    entryAddress('service', 'payment-api'),
    'service-needs',
    async () => {},
  ],
  [
    'the sheet of a service on a circle',
    'workshop',
    entryAddress('service', 'reporting'),
    'cycle-notice',
    async () => {},
  ],
  [
    'the sheet of a team',
    'workshop',
    entryAddress('team', 'payments'),
    'entry-sheet',
    async () => {},
  ],
  [
    'a sheet without the right',
    'read-only',
    entryAddress('service', 'payment-api'),
    'save-state',
    async () => {},
  ],
  [
    'the form of a new service',
    'catalog-admin',
    newEntryAddress('service'),
    'entry-form',
    async () => {},
  ],
  [
    'a retired entry',
    'catalog-admin',
    entryAddress('service', 'ledger'),
    'retired-notice',
    async () => {},
  ],
  [
    'the question before a retirement',
    'catalog-admin',
    entryAddress('service', 'customer-portal'),
    'retire-confirm',
    async (page) => {
      await page.getByTestId('retire-entry').click();
    },
  ],
  [
    'the question before a retirement with changes',
    'catalog-admin',
    entryAddress('service', 'customer-portal'),
    'retire-dirty',
    async (page) => {
      await field(page, '/description').getByRole('textbox').fill('Typed, not saved.');
      await page.getByTestId('retire-entry').click();
    },
  ],
  [
    'a form with field errors',
    'catalog-admin#catalog-invalid',
    newEntryAddress('service'),
    'failure-notice',
    async (page) => {
      await fillNewService(page, field, {
        id: 'notification-gateway',
        name: 'Notification gateway',
      });
      await page.getByTestId('save-entry').click();
    },
  ],
  [
    'an id that is taken',
    'catalog-admin#catalog-id-taken',
    newEntryAddress('service'),
    'failure-notice',
    async (page) => {
      await fillNewService(page, field, { id: 'ledger', name: 'Ledger again' });
      await page.getByTestId('save-entry').click();
    },
  ],
  [
    'a Git server that cannot be reached',
    'catalog-admin#git-unavailable',
    entryAddress('service', 'payment-api'),
    'failure-notice',
    async (page) => {
      await field(page, '/description').getByRole('textbox').fill('Kept.');
      await page.getByTestId('save-entry').click();
    },
  ],
  [
    'a change by someone else over an edit',
    'catalog-admin',
    entryAddress('service', 'payment-api'),
    'stale-notice',
    async (page, request) => {
      await field(page, '/description').getByRole('textbox').fill('My own wording.');
      await gotoState(request, 'catalog-changed-elsewhere');
    },
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, prepare] of CATALOG_STATES) {
    test(`catalogs: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId('catalogs-view')).toBeVisible();
      await prepare(page, request);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectNoSeriousViolations(page, `catalogs: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The directory pages (UC-ACC-4, UC-ACC-5, UC-CAT-3 to UC-CAT-5): each state is reached on the page, after the theme is
 * chosen, because choosing it reloads the page. `view` is the root of the page; `shown` is what the state must show.
 */
const DIRECTORY_STATES = [
  [
    'the choice of the documents',
    'catalog-admin',
    IMPORT_ADDRESS,
    'import-view',
    'import-choose',
    async () => {},
  ],
  [
    'the chosen documents',
    'catalog-admin',
    IMPORT_ADDRESS,
    'import-view',
    'import-documents',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
    },
  ],
  [
    'the check of the import',
    'catalog-admin',
    IMPORT_ADDRESS,
    'import-view',
    'import-left-out',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
      await page.getByTestId('import-check').click();
    },
  ],
  [
    'the result of the import',
    'catalog-admin',
    IMPORT_ADDRESS,
    'import-view',
    'import-updated',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
      await page.getByTestId('import-check').click();
      await page.getByTestId('import-apply').click();
      await expect(page.getByTestId('import-again')).toBeVisible();
    },
  ],
  [
    'an import without news',
    'catalog-admin#import-nothing-new',
    IMPORT_ADDRESS,
    'import-view',
    'import-left-out',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
      await page.getByTestId('import-check').click();
    },
  ],
  [
    'a descriptor that is not valid',
    'catalog-admin#import-invalid',
    IMPORT_ADDRESS,
    'import-view',
    'import-document-invalid',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
      await page.getByTestId('import-check').click();
    },
  ],
  [
    'a request that is too large',
    'catalog-admin#import-too-large',
    IMPORT_ADDRESS,
    'import-view',
    'import-failure',
    async (page) => {
      await pasteDescriptor(page, DESCRIPTOR);
      await page.getByTestId('import-check').click();
    },
  ],
  [
    'the import without the right',
    'workshop',
    IMPORT_ADDRESS,
    'import-view',
    'import-view',
    async () => {},
  ],
  [
    'the persons with the prefill',
    'catalog-admin',
    PERSONS_ADDRESS,
    'persons-view',
    'persons-add',
    async () => {},
  ],
  [
    'the persons without the right',
    'read-only',
    PERSONS_ADDRESS,
    'persons-view',
    'persons-read-only',
    async () => {},
  ],
  [
    'the persons of an empty installation',
    'empty',
    PERSONS_ADDRESS,
    'persons-view',
    'persons-add',
    async () => {},
  ],
  [
    'the prefill with a refusal on its row',
    'catalog-admin#persons-invalid',
    PERSONS_ADDRESS,
    'persons-view',
    'person-row-0',
    async (page) => {
      await fillPerson(page, 0, { name: 'Nadia Kovac' });
      await page.getByTestId('persons-add-row').click();
      await fillPerson(page, 1, { name: 'Omar Haddad' });
      await page.getByTestId('persons-submit').click();
      await expect(page.getByTestId('person-row-1')).toContainText('leads nowhere');
    },
  ],
  [
    'the question before an erasure',
    'catalog-admin',
    PERSONS_ADDRESS,
    'persons-view',
    'erase-confirm',
    async (page) => {
      await page.getByTestId(`erase-${JORDAN_WEBER}`).click();
    },
  ],
  [
    'persons kept in the source of the organisation',
    'catalog-admin#erase-managed-by-source',
    PERSONS_ADDRESS,
    'persons-view',
    'managed-notice',
    async (page) => {
      await page.getByTestId(`erase-${JORDAN_WEBER}`).click();
      await page.getByTestId('erase-confirm').click();
    },
  ],
  [
    'the own entry',
    'workshop',
    PROFILE_ADDRESS,
    'profile-view',
    'profile-last-confirmed',
    async () => {},
  ],
  [
    'the own entry with the question "Is this still right?"',
    'workshop#confirmation-due',
    PROFILE_ADDRESS,
    'profile-view',
    'profile-confirm',
    async () => {},
  ],
  [
    'the own entry with changes that are not saved',
    'workshop#confirmation-due',
    PROFILE_ADDRESS,
    'profile-view',
    'profile-confirm',
    async (page) => {
      await page.getByTestId('profile-name').fill('Alexandra Example');
      await expect(page.getByTestId('profile-confirm-act')).toBeDisabled();
    },
  ],
  [
    'the own entry refused by the server',
    'workshop#entry-invalid',
    PROFILE_ADDRESS,
    'profile-view',
    'profile-save',
    async (page) => {
      await page.getByTestId('profile-name').fill('Alexandra Example');
      await page.getByTestId('profile-save').click();
      await expect(page.getByTestId('profile-view')).toContainText('leads nowhere');
    },
  ],
  [
    'the notice of a due confirmation on a shell page',
    'workshop#confirmation-due',
    '/',
    'due-view',
    'confirmation-notice',
    async () => {},
  ],
  [
    'the entries a first login is offered',
    'first-login#candidates',
    WELCOME_ADDRESS,
    'welcome-view',
    'welcome-candidates',
    async (page) => {
      await page.getByTestId('welcome-role').selectOption({ label: 'Developer' });
      await page.getByTestId('welcome-save').click();
      await expect(page.getByRole('radio', { name: CANDIDATES[0].label })).toBeVisible();
    },
  ],
  [
    'an entry that cannot be taken over',
    'first-login#candidates-not-bindable',
    WELCOME_ADDRESS,
    'welcome-view',
    'welcome-candidates',
    async (page) => {
      await page.getByTestId('welcome-role').selectOption({ label: 'Developer' });
      await page.getByTestId('welcome-save').click();
      await page.getByRole('radio', { name: CANDIDATES[0].label }).check();
      await page.getByTestId('welcome-continue').click();
      await expect(page.getByTestId('welcome-candidates')).toContainText('cannot be taken over');
    },
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, shown, prepare] of DIRECTORY_STATES) {
    test(`directory: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await prepare(page);
      await expect(page.getByTestId(shown).first()).toBeVisible();
      await expectNoSeriousViolations(page, `directory: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The SAMM completion (UC-SAMM-1 to UC-SAMM-5), each state reached on the page after the theme is chosen: the forms of a
 * new scope and a new assessment with their refusals and notices, the targets with their conflict and refusal, the
 * evidence links with the editor, the question before a removal and a refusal, the frozen practice, the refused comparison and
 * the trend with the model versions it leaves out. `shown` is the test id that proves the state is on the page.
 */
const SAMM_COMPLETION_STATES = [
  [
    'a new scope',
    'workshop',
    NEW_SCOPE_ADDRESS,
    'new-scope-sheet',
    'new-scope-targets-editor',
    async () => {},
  ],
  [
    'a new scope that was refused',
    'workshop#scope-invalid',
    NEW_SCOPE_ADDRESS,
    'new-scope-sheet',
    'notice',
    async (page) => {
      await page.getByTestId('new-scope-title').fill('Bad');
      await chooseSubject(page, 'Payments');
      await choose(page, 'new-scope-targets-editor-ta-target', '2.5');
      await page.getByTestId('create-scope').click();
    },
  ],
  [
    'a new scope without the right',
    'read-only',
    NEW_SCOPE_ADDRESS,
    'new-scope-no-right',
    'new-scope-no-right',
    async () => {},
  ],
  [
    'a new scope without a pinned model',
    'workshop#models-none',
    NEW_SCOPE_ADDRESS,
    'new-scope-no-model',
    'new-scope-no-model',
    async () => {},
  ],
  [
    'a new assessment',
    'workshop',
    newAssessmentAddress(SHOP),
    'new-assessment-sheet',
    'assessor-self',
    async (page) => {
      await page.getByTestId('assessor-add').click();
    },
  ],
  [
    'a new assessment while one is open',
    'workshop',
    newAssessmentAddress(PAYMENTS),
    'new-assessment-sheet',
    'open-notice',
    async () => {},
  ],
  [
    'a new assessment that was refused',
    'workshop#assessment-invalid',
    newAssessmentAddress(SHOP),
    'new-assessment-sheet',
    'save-state',
    async (page) => {
      await fillNewAssessment(page, 'Web shop 2026 Q4');
      await page.getByTestId('create-assessment').click();
      await expect(page.getByTestId('new-assessment-date')).toHaveAttribute('aria-invalid', 'true');
    },
  ],
  [
    'the targets of a scope',
    'workshop',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'targets-ta-target',
    async () => {},
  ],
  [
    'the targets that were changed',
    'workshop',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'save-targets',
    async (page) => {
      await choose(page, 'targets-ta-target', '3');
    },
  ],
  [
    'a conflict of the targets',
    'workshop#targets-conflict',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'conflict-target-ta',
    async (page) => {
      await choose(page, 'targets-ta-target', '3');
      await page.getByTestId('save-targets').click();
    },
  ],
  [
    'the targets that were refused',
    'workshop#targets-invalid',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'targets-failure',
    async (page) => {
      await choose(page, 'targets-ta-target', '3');
      await page.getByTestId('save-targets').click();
      await expect(page.getByTestId('targets-ta-target')).toHaveAttribute('aria-invalid', 'true');
    },
  ],
  [
    'the targets read only',
    'read-only',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'targets',
    async () => {},
  ],
  [
    'the trend with the versions it leaves out',
    'workshop',
    `/samm/scope/${PAYMENTS}`,
    'scope-sheet',
    'trend-omitted',
    async (page) => {
      await patchRead(page, `**${trendPath(PAYMENTS)}`, (trend) => ({ ...trend, omitted: 2 }));
      await page.reload();
    },
  ],
  [
    'the evidence of a practice',
    'workshop',
    assessmentAddress(OPEN.scope, OPEN.assessment, 'sb'),
    'practice-sheet',
    'evidence-editor-table',
    async () => {},
  ],
  [
    'the editor of an evidence link',
    'workshop',
    assessmentAddress(OPEN.scope, OPEN.assessment, 'sb'),
    'practice-sheet',
    'evidence-editor-field-url',
    async (page) => {
      await page.getByRole('button', { name: 'Add evidence link' }).click();
      await page.getByTestId('evidence-editor-apply').click();
    },
  ],
  [
    'the question before an evidence link is removed',
    'workshop',
    assessmentAddress(OPEN.scope, OPEN.assessment, 'sb'),
    'practice-sheet',
    'evidence-editor-remove-confirm',
    async (page) => {
      await page.getByRole('button', { name: 'Remove row 1' }).click();
    },
  ],
  [
    'the evidence that was refused',
    'workshop#evidence-invalid',
    assessmentAddress(OPEN.scope, OPEN.assessment, 'sb'),
    'practice-sheet',
    'evidence-editor-errors',
    async (page) => {
      await page.getByTestId('comment-sb-b-1').fill('x');
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'a frozen practice with its evidence',
    'workshop',
    assessmentAddress(RELEASED.scope, RELEASED.assessment, 'sb'),
    'practice-sheet',
    'start-new-assessment',
    async () => {},
  ],
  [
    'a frozen assessment',
    'workshop',
    assessmentAddress(RELEASED.scope, RELEASED.assessment),
    'assessment-sheet',
    'start-new-assessment',
    async () => {},
  ],
  [
    'the refused comparison',
    'workshop#model-versions-differ',
    assessmentAddress(RELEASED.scope, RELEASED.assessment),
    'assessment-sheet',
    'versions-differ',
    async () => {},
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, shown, prepare] of SAMM_COMPLETION_STATES) {
    test(`samm completion: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await prepare(page);
      await expect(page.getByTestId(shown).first()).toBeVisible();
      await expectNoSeriousViolations(page, `samm completion: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The states of the lens Reports (UC-SAMM-5, UC-TM-4, UC-ISMS-3) beside the views above: the notices, the refusals, the empty
 * and the unavailable registers, the trend of one scope with what it leaves out, the comparison with its practices
 * opened. Each is reached on the page after the theme is chosen, which reloads it.
 */
const REPORT_STATES = [
  [
    'the dashboard of a person who may read no register',
    'workshop',
    REPORTS_ADDRESS,
    'reports-view',
    'reports-view',
    async (page) => {
      // The mock has no such session; the answer is cut down to its date.
      await patchRead(page, `**${SUMMARY_PATH}`, ({ today }) => ({ today }));
      await page.reload();
      await expect(page.getByText('No report to show')).toBeVisible();
    },
  ],
  [
    'the dashboard without threat models',
    'workshop#no-threat-models',
    REPORTS_ADDRESS,
    'reports-view',
    'reports-threats',
    async () => {},
  ],
  [
    'the dashboard of a person who may not read the threat models',
    'release',
    REPORTS_ADDRESS,
    'reports-view',
    'reports-risks',
    async () => {},
  ],
  [
    'the trend with the versions of the model',
    'workshop#trend-mixed-models',
    TREND_ADDRESS,
    'samm-trend-view',
    'trend-versions',
    async () => {},
  ],
  [
    'the trend with an assessment it leaves out',
    'workshop#trend-mixed-models',
    TREND_ADDRESS,
    'samm-trend-view',
    'trend-omitted',
    async () => {},
  ],
  [
    'the trend of a scope that is not there',
    'workshop',
    trendAddress('nope'),
    'samm-trend-view',
    'trend-scope-unknown',
    async () => {},
  ],
  [
    'the trend of a scope without a release',
    'workshop',
    trendAddress(IDENTITY),
    'samm-trend-view',
    'trend-scope-section',
    async () => {},
  ],
  [
    'the trend of a scope with one assessment',
    'workshop',
    trendAddress(SHOP),
    'samm-trend-view',
    'trend-functions-chart',
    async () => {},
  ],
  [
    'the trend with a sixth scope in the table only',
    'workshop',
    TREND_ADDRESS,
    'samm-trend-view',
    'trend-beyond',
    async (page) => {
      await patchRead(page, `**${TREND_PATH}`, (trend) => {
        const shop = trend.scopes.find((scope) => scope.scope === SHOP);
        const copy = (id) => ({
          ...shop,
          scope: id,
          title: id,
          points: shop.points.map((point) => ({ ...point, assessment: `${id}-1`, title: id })),
        });
        return { ...trend, scopes: [...trend.scopes, copy('extra-a'), copy('extra-b')] };
      });
      await page.reload();
    },
  ],
  [
    'the trend of the empty installation',
    'empty',
    TREND_ADDRESS,
    'samm-trend-view',
    'samm-trend-view',
    async () => {},
  ],
  [
    'the pairs of a scope and its pickers',
    'workshop',
    compareAddress(PAYMENTS),
    'samm-compare-view',
    'compare-pairs',
    async () => {},
  ],
  [
    'the scope that has too few assessments to compare',
    'workshop',
    compareAddress(SHOP),
    'samm-compare-view',
    'compare-too-few',
    async () => {},
  ],
  [
    'the practices of a business function opened',
    'workshop',
    compareAddress(PAIR.scope, PAIR.from, PAIR.to),
    'samm-compare-view',
    'dumbbell-governance-sm-A',
    async (page) => {
      await page.getByText('Practices of Governance').click();
    },
  ],
  [
    'the comparison of two model versions that is refused',
    'workshop#model-versions-differ',
    compareAddress(PAIR.scope, PAIR.from, PAIR.to),
    'samm-compare-view',
    'compare-differ',
    async () => {},
  ],
  [
    'the comparison with an assessment that is missing',
    'workshop',
    compareAddress(PAIR.scope, 'nope', PAIR.to),
    'samm-compare-view',
    'compare-missing',
    async () => {},
  ],
  [
    'the threat evaluation in another order',
    'workshop',
    THREATS_ADDRESS,
    'threat-evaluation-view',
    'threat-evaluation-table',
    async (page) => {
      await choose(page, 'threat-evaluation-sort', 'Open threats');
    },
  ],
  [
    'the threat evaluation without a model',
    'workshop#no-threat-models',
    THREATS_ADDRESS,
    'threat-evaluation-view',
    'threat-evaluation-none',
    async () => {},
  ],
  [
    'the threat evaluation of the empty installation',
    'empty',
    THREATS_ADDRESS,
    'threat-evaluation-view',
    'threat-evaluation-view',
    async () => {},
  ],
  [
    'the risk register of a day',
    'workshop',
    risksAddress('2026-03-01'),
    'risk-register-view',
    'risk-earlier-commit',
    async () => {},
  ],
  [
    'the risk register of a tag',
    'workshop',
    risksAddress('audit-2026-03'),
    'risk-register-view',
    'risk-table',
    async () => {},
  ],
  [
    'the risk register of a day before its first commit',
    'workshop',
    risksAddress('2025-06-01'),
    'risk-register-view',
    'risk-before-first',
    async () => {},
  ],
  [
    'the risk register of a day that has not come',
    'workshop',
    risksAddress('2027-01-01'),
    'risk-register-view',
    'risk-refused',
    async () => {},
  ],
  [
    'the risk register of a name that is no tag',
    'workshop',
    risksAddress('no-such-tag'),
    'risk-register-view',
    'risk-refused',
    async () => {},
  ],
  [
    'the risk register while the Git server is down',
    'workshop#risk-register-git-unavailable',
    risksAddress('2026-03-01'),
    'risk-register-view',
    'risk-git-unavailable',
    async () => {},
  ],
  [
    'the empty risk register',
    'workshop#risk-register-empty',
    RISKS_ADDRESS,
    'risk-register-view',
    'risk-result',
    async () => {},
  ],
  [
    'the risk register of a person who may not read it',
    'workshop',
    RISKS_ADDRESS,
    'risk-register-view',
    'risk-forbidden',
    async (page) => {
      // The mock has no profile that reads the reports and not the register; the register answers as the server does.
      await page.route(`**${RISKS_PATH}**`, (route) =>
        route.fulfill({ status: 403, json: { outcome: 'FORBIDDEN' } }),
      );
      await page.reload();
    },
  ],
];

/**
 * Waits for the part of the page an audit exists for, then checks that the mock is still in the state the page read: the
 * page reloaded after the first check (the theme), so a run that switched the shared mock meanwhile is named here and not
 * audited under the wrong state. A part that does not appear is checked first, so that the mismatch is the failure.
 */
async function shownInScenario(page, request, reference, testId) {
  try {
    await expect(page.getByTestId(testId).first()).toBeVisible();
  } catch (error) {
    await expectScenario(request, reference);
    throw error;
  }
  await expectScenarioReached(request, reference);
}

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, shown, prepare] of REPORT_STATES) {
    test(`reports: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      // The page reads what the profile answers: a mock that is no longer in it is named, not drawn.
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectScenario(request, scenario);
      await prepare(page);
      await shownInScenario(page, request, scenario, shown);
      await expectNoSeriousViolations(page, `reports: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The states of the lens Threat models (UC-TM-1, UC-TM-2, UC-TM-4) beside the views above: the evaluation of a person who
 * may only read and of an installation without a model or a service, the pages of a service, the sheet with its dialogs, its
 * review, its refusals and its steps, and the release with its refusals. Each is reached on the page after the theme is
 * chosen, which reloads it, so what a state needs (a change, a save, a click) is done by `prepare`.
 */
const THREAT_ADDRESS = CHECKOUT.address;
const RELEASE_ADDRESS = releaseAddress(CHECKOUT.service, CHECKOUT.model);

/** Changes a threat and saves for everyone: the way to the refusals of a save. */
async function changeAndSave(page) {
  await page.getByTestId('threat-status-T-01').selectOption({ label: 'Mitigated' });
  await page.getByTestId('save-everyone').click();
}

const THREAT_STATES = [
  [
    'the evaluation of a person who may only read',
    'read-only',
    LENS_ADDRESS,
    'threat-models-view',
    'threat-evaluation-without-table',
    async () => {},
  ],
  [
    'the lens without threat models',
    'workshop#no-threat-models',
    LENS_ADDRESS,
    'threat-models-view',
    'threat-evaluation-none',
    async () => {},
  ],
  [
    'the lens of the empty installation',
    'empty',
    LENS_ADDRESS,
    'threat-models-view',
    'evaluation-column',
    // The column is drawn while the evaluation is read: the audit waits for the notice it exists for.
    async (page) => {
      await expect(page.getByText('No service in the catalog')).toBeVisible();
    },
  ],
  [
    'a service with a recipe that was started',
    'workshop#recipe-draft-saved',
    serviceAddress('report-scheduler'),
    'threat-models-view',
    'recipe-drafts',
    async () => {},
  ],
  [
    'a service without a model',
    'workshop',
    serviceAddress('notification-gateway'),
    'threat-models-view',
    'service-no-models',
    async () => {},
  ],
  [
    'a service that is retired',
    'workshop',
    serviceAddress('ledger'),
    'threat-models-view',
    'service-retired',
    async () => {},
  ],
  [
    'a model that was never released',
    'workshop',
    threatAddresses.modelAddress('notification-service', 'notification-flows'),
    'threat-model-sheet',
    'review-status',
    async () => {},
  ],
  [
    'the review that was started',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'review-next-due',
    async (page) => {
      await page.getByTestId('start-review').click();
    },
  ],
  [
    'the dialog of a threat with its fields wrong',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'threats-field-name',
    async (page) => {
      await page.getByRole('button', { name: 'Add a threat' }).click();
      await page.getByTestId('threats-field-likelihood').fill('150');
      await page.getByTestId('threats-apply').click();
      await expect(page.getByRole('dialog')).toContainText('Fill in this field.');
    },
  ],
  [
    'the dialog that changes a threat',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'threats-field-status',
    async (page) => {
      await editThreat(page, 'T-02');
    },
  ],
  [
    'the question before a threat and its countermeasures are removed',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'threats-remove-treatments',
    async (page) => {
      await page.getByRole('button', { name: 'Remove T-03', exact: true }).click();
    },
  ],
  [
    'the dialog of a countermeasure with its fields wrong',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'mitigations-field-issues',
    async (page) => {
      await page.getByRole('button', { name: 'Add a countermeasure' }).click();
      await page.getByTestId('mitigations-field-issues').fill('X'.repeat(65));
      await page.getByTestId('mitigations-apply').click();
      await expect(page.getByRole('dialog')).toContainText('Fill in this field.');
    },
  ],
  [
    'the question before a countermeasure is removed',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'mitigations-remove-confirm',
    async (page) => {
      await page.getByRole('button', { name: 'Remove M-03', exact: true }).click();
    },
  ],
  [
    'a model with a threat that was added and not saved',
    'workshop',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'threat-untreated-T-10',
    async (page) => {
      await page.getByRole('button', { name: 'Add a threat' }).click();
      await page.getByTestId('threats-field-name').fill('Log injection');
      await page.getByTestId('threats-apply').click();
    },
  ],
  [
    'a model saved after its release',
    'workshop#threat-model-reopened',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'transition-threat-model.submit',
    async () => {},
  ],
  [
    'a model in review',
    'workshop#threat-model-in-review',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'transition-threat-model.release',
    async () => {},
  ],
  [
    'a model after its release',
    'workshop#threat-model-released',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'release-block',
    async () => {},
  ],
  [
    'a model with rows and fields the server refused',
    'workshop#threat-model-invalid',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'threats-errors',
    async (page) => {
      await page.getByTestId('start-review').click();
      await changeAndSave(page);
    },
  ],
  [
    'a model with a conflict to decide',
    'workshop#threat-model-saved-by-other',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'conflict-/threats',
    changeAndSave,
  ],
  [
    'a model while the Git server is down',
    'workshop#threat-model-git-unavailable',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'failure-notice',
    changeAndSave,
  ],
  [
    'a model submitted with fields missing',
    'workshop#threat-model-submit-incomplete',
    THREAT_ADDRESS,
    'threat-model-sheet',
    'missing-fields',
    async (page) => {
      await page.getByTestId('transition-threat-model.submit').click();
    },
  ],
  [
    'the release of a model that is released already',
    'workshop',
    RELEASE_ADDRESS,
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the seal of a release',
    'workshop#threat-model-in-review',
    RELEASE_ADDRESS,
    'release-view',
    'release-seal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
    // The release moved the mock on: the state the page ends in.
    'workshop#threat-model-released',
  ],
  [
    'a release that is to be checked again',
    'workshop#threat-model-release-changed',
    RELEASE_ADDRESS,
    'release-view',
    'notice',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toContainText(
        'Someone saved after you opened the release.',
      );
    },
    // The refused release moved the mock on: the state the page ends in.
    'workshop#threat-model-release-changed-reviewed',
  ],
  [
    'a release the Git server cannot make',
    'workshop#threat-model-in-review',
    RELEASE_ADDRESS,
    'release-view',
    'notice',
    async (page, request) => {
      // The view stands before its document is read: the state changes only once the page shows the document.
      await expect(page.getByTestId('release-act')).toBeVisible();
      await gotoState(request, 'threat-model-git-unavailable');
      await page.getByTestId('release-act').click();
      await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached.');
    },
    // The act moved the mock on: the state the page ends in.
    'workshop#threat-model-git-unavailable',
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, shown, prepare, after = scenario] of THREAT_STATES) {
    test(`threat models: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectScenario(request, scenario);
      await prepare(page, request);
      await shownInScenario(page, request, after, shown);
      await expectNoSeriousViolations(page, `threat models: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The recipe wizard of a new threat model (UC-TM-1) beside the views above: the choice of a recipe and what stands in its
 * place (no right, a retired service, a recipe that does not exist, no recipe), the steps with their tables and dialogs, the
 * last page, the refusals of the create and the questions the wizard asks. Each is reached on the page after the theme is
 * chosen, which reloads it, so what a state needs (a step, a click, a request) is done by `prepare`.
 */
const NEW_ADDRESS = newAddress('report-scheduler');
const QUICK_START = newAddress('report-scheduler', 'quick-start');

/** Goes on from the step the wizard is on to the last page, step by step. */
async function toLastPage(page, titles) {
  for (const title of titles) await goOn(page, title);
}

const WIZARD_STATES = [
  [
    'the choice of a recipe that was started',
    'workshop#recipe-draft-saved',
    NEW_ADDRESS,
    'new-threat-model-sheet',
    'recipe-started-quick-start',
    async () => {},
  ],
  [
    'an installation without a recipe',
    'workshop#threat-model-recipes-none',
    NEW_ADDRESS,
    'new-threat-model-sheet',
    'new-threat-model-sheet',
    // The sheet stands before the recipes are read: the audit waits for the empty state, not for the loading text.
    async (page) => {
      await expect(page.getByRole('heading', { name: 'No recipe is available' })).toBeVisible();
    },
  ],
  [
    'a recipe that does not exist',
    'workshop',
    newAddress('report-scheduler', 'nope'),
    'recipe-missing',
    'recipe-choose',
    async () => {},
  ],
  [
    'a person who may not create a model',
    'read-only',
    QUICK_START,
    'new-threat-model-no-right',
    'new-threat-model-no-right',
    async () => {},
  ],
  [
    'a retired service',
    'workshop',
    newAddress('ledger', 'quick-start'),
    'new-threat-model-retired',
    'new-threat-model-retired',
    async () => {},
  ],
  [
    'the first step of a recipe',
    'workshop',
    QUICK_START,
    'recipe-step',
    'step-guidance',
    async () => {},
  ],
  [
    'a draft that was continued',
    'workshop#recipe-draft-saved',
    QUICK_START,
    'recipe-step',
    'step-next',
    async () => {},
  ],
  [
    'a step with a field that is marked',
    'workshop',
    QUICK_START,
    'recipe-step',
    'step-next',
    async (page) => {
      // A browser error shows once its field is left.
      await stepField(page, 'Name').fill('x'.repeat(201));
      await stepField(page, 'Name').blur();
      await expect(page.getByTestId('step-next')).toHaveAttribute('aria-disabled', 'true');
    },
  ],
  [
    'a step with a table and its dialog',
    'workshop#recipe-draft-saved',
    QUICK_START,
    'recipe-step',
    'step-form',
    async (page) => {
      await page.getByTestId('step-back').click();
      await expect(page.getByRole('table', { name: 'Trust zones' })).toBeVisible();
      await addRow(page, 'Add a trust zone');
    },
  ],
  [
    'the dialog of a threat of the wizard with its fields wrong',
    'workshop#recipe-draft-saved',
    QUICK_START,
    'recipe-step',
    'wizard-threats-field-name',
    async (page) => {
      await goOn(page, 'Threats');
      await page.getByRole('button', { name: 'Add a threat' }).click();
      await page.getByTestId('wizard-threats-field-likelihood').fill('150');
      await page.getByTestId('wizard-threats-apply').click();
      await expect(page.getByRole('dialog')).toContainText('Fill in this field.');
    },
  ],
  [
    'the threats of the wizard with one that nothing treats',
    'workshop#recipe-draft-saved',
    QUICK_START,
    'recipe-step',
    'threat-untreated-T-01',
    async (page) => {
      await goOn(page, 'Threats');
      await addThreat(page);
    },
  ],
  [
    'the countermeasures of STRIDE with no threat to attach them to',
    'workshop',
    newAddress('report-scheduler', 'stride'),
    'recipe-step',
    'wizard-mitigations',
    async (page) => {
      await fillName(page);
      await toLastPage(page, [
        'Trust zones',
        'Components',
        'Data flows',
        'Threats (STRIDE)',
        'Countermeasures',
      ]);
    },
  ],
  [
    'the countermeasures of STRIDE with one',
    'workshop',
    newAddress('report-scheduler', 'stride'),
    'recipe-step',
    'mitigation-M-01',
    async (page) => {
      await fillName(page);
      await toLastPage(page, ['Trust zones', 'Components', 'Data flows', 'Threats (STRIDE)']);
      await addThreat(page);
      await goOn(page, 'Countermeasures');
      await page.getByRole('button', { name: 'Add a countermeasure' }).click();
      await page.getByTestId('wizard-mitigations-field-name').fill('Check the addressees');
      await page.getByTestId('wizard-mitigations-field-threat').selectOption({ value: 'T-01' });
      await page.getByTestId('wizard-mitigations-field-status').selectOption({ label: 'Planned' });
      await page.getByTestId('wizard-mitigations-field-reduction').fill('50');
      await page.getByTestId('wizard-mitigations-apply').click();
    },
  ],
  [
    'the last page with what was filled in',
    'workshop#recipe-draft-saved',
    QUICK_START,
    'recipe-step',
    'review-data',
    async (page) => {
      await toLastPage(page, ['Threats', 'Review and create']);
    },
  ],
  [
    'the last page of a model without a name',
    'workshop',
    QUICK_START,
    'recipe-step',
    'create-model',
    async (page) => {
      await toLastPage(page, ['Trust zones', 'Components', 'Threats', 'Review and create']);
      await expect(page.getByTestId('create-model')).toHaveAttribute('aria-disabled', 'true');
    },
  ],
  [
    'a create that the server refused at a field',
    'workshop#threat-model-create-invalid',
    QUICK_START,
    'recipe-step',
    'step-form',
    async (page) => {
      await fillName(page);
      await toLastPage(page, ['Trust zones', 'Components', 'Threats', 'Review and create']);
      await page.getByTestId('create-model').click();
      await expect(stepHeading(page)).toHaveText('The frame');
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  [
    'a create while the Git server is down',
    'workshop#threat-model-git-unavailable',
    QUICK_START,
    'recipe-step',
    'create-model',
    async (page) => {
      await walkEmpty(page);
      await page.getByTestId('create-model').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  [
    'the question before a wizard with what is kept nowhere is left',
    'workshop',
    QUICK_START,
    'recipe-step',
    'leave-stay',
    async (page) => {
      await fillName(page);
      await page.getByTestId('nav-settings').click();
      await expect(page.getByRole('dialog')).toContainText('Leave this page?');
    },
  ],
  [
    'the question for the password before a create',
    'workshop#note-release-password',
    QUICK_START,
    'recipe-step',
    'create-password',
    async (page) => {
      await walkEmpty(page);
      await routeCreate(page, (route) =>
        route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ outcome: 'STEP_UP_REQUIRED' }),
        }),
      );
      await page.getByTestId('create-model').click();
      await expect(page.getByRole('dialog')).toContainText('Confirm your identity');
    },
  ],
];

for (const theme of ['light', 'dark']) {
  for (const [name, scenario, address, view, shown, prepare, after = scenario] of WIZARD_STATES) {
    test(`threat model wizard: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectScenario(request, scenario);
      await prepare(page, request);
      await shownInScenario(page, request, after, shown);
      await expectNoSeriousViolations(page, `threat model wizard: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The lens Incidents (UC-IR-1, UC-IR-2, UC-IR-3) beside the views above: the years and the years that are not there, the
 * list of a year, the sheet with its stages (the ones that do not apply, the marker, the refusals), the deadline clock in
 * each of its states, the notices, the report, the confirmation of the review, the conflict and the refusals of a save, the
 * incident in review and the released one. Each is reached on the page after the theme is chosen, which reloads it, so what
 * a state needs (a click, a change, a route) is done by `prepare`. The clock of the page is pinned to the instant the mock
 * reads at, so a deadline is open or missed the same way on every run.
 */
const INCIDENT_STATES = [
  ['the years', 'workshop', '/incident-reports', 'incidents-view', 'year-list', async () => {}],
  [
    'the years of a repository that is not set up',
    'workshop#incident-year-missing',
    '/incident-reports',
    'incidents-view',
    'year-missing',
    async () => {},
  ],
  [
    'the years with one without a repository',
    'workshop#incident-year-no-entry',
    '/incident-reports',
    'incidents-view',
    'year-list',
    async () => {},
  ],
  [
    'the years with an unlimited retention',
    'workshop#incident-retention-unlimited',
    '/incident-reports',
    'incidents-view',
    'year-list',
    async () => {},
  ],
  [
    'the years of a person without a right',
    'release',
    '/incident-reports',
    'incidents-view',
    'years-none',
    async () => {},
    'release',
    withoutRail,
  ],
  [
    'the years of the empty installation',
    'empty',
    '/incident-reports',
    'incidents-view',
    'years-none',
    async () => {},
    'empty',
    withoutRail,
  ],
  [
    'the incidents of a year',
    'workshop',
    yearAddress(2026),
    'incident-list',
    'incident-list',
    async () => {},
  ],
  [
    'the incidents of a year that is over',
    'workshop',
    yearAddress(2025),
    'incident-list',
    'incident-list',
    async () => {},
  ],
  [
    'a year the server refuses',
    'workshop',
    yearAddress(2026),
    'incident-list',
    'incidents-forbidden',
    async (page) => {
      await page.route(`**${yearPath(2026)}`, (route) =>
        route.fulfill({ status: 403, json: { outcome: 'FORBIDDEN' } }),
      );
      await page.reload();
    },
  ],
  [
    'a year without an incident',
    'workshop',
    yearAddress(2026),
    'incident-list',
    'year-no-incidents',
    async (page) => {
      await patchRead(page, `**${yearPath(2026)}`, (body) => ({ ...body, incidents: [] }));
      await page.reload();
    },
  ],
  [
    'the sheet with the clock of the card data',
    'workshop',
    incidentAddress(CARD_DATA),
    'incident-sheet',
    'deadline-clock',
    async () => {},
  ],
  [
    'the notices of the card data',
    'workshop',
    incidentAddress(CARD_DATA, { stage: 'notifications' }),
    'incident-sheet',
    'notifications-table',
    async () => {},
  ],
  [
    'a stage that is completed',
    'workshop',
    incidentAddress(CARD_DATA, { stage: 'triage' }),
    'incident-sheet',
    'stage-reopen',
    async () => {},
  ],
  [
    'the triage with its title and protection needs',
    'workshop',
    incidentAddress(SUSPICIOUS, { stage: 'triage' }),
    'incident-sheet',
    'protection-needs',
    async () => {},
  ],
  [
    'an incident whose questions are not answered',
    'workshop',
    incidentAddress(SUSPICIOUS),
    'incident-sheet',
    'clock-none',
    async () => {},
  ],
  [
    'the refusal of a stage with its missing fields',
    'workshop',
    incidentAddress(SUSPICIOUS, { stage: 'triage' }),
    'incident-sheet',
    'missing-fields',
    async (page) => {
      await page.getByTestId('stage-complete').click();
    },
  ],
  [
    'the open stages before a stage that is refused',
    'workshop',
    incidentAddress(SUSPICIOUS, { stage: 'response' }),
    'incident-sheet',
    'stage-open-before',
    async (page) => {
      await patchRead(page, `**${readPath(SUSPICIOUS)}`, (body) => ({
        ...body,
        stages: body.stages.map((stage) =>
          stage.id === 'response' ? { ...stage, blockedBy: [] } : stage,
        ),
      }));
      await page.reload();
      await page.getByTestId('stage-complete').click();
    },
  ],
  [
    'a stage that waits for another',
    'workshop',
    incidentAddress(CARD_DATA, { stage: 'review' }),
    'incident-sheet',
    'stage-bar',
    async () => {},
  ],
  [
    'a stage that does not apply',
    'workshop',
    incidentAddress(CREDENTIAL_STUFFING, { stage: 'privacy-assessment' }),
    'incident-sheet',
    'stage-not-applicable',
    async () => {},
  ],
  [
    'the stages signed off before a stage was reopened',
    'workshop',
    incidentAddress(WRONG_RECIPIENT, { stage: 'response' }),
    'incident-sheet',
    'stage-predecessor-reopened',
    async () => {},
  ],
  [
    'the review that asks for a confirmation',
    'workshop',
    incidentAddress(CREDENTIAL_STUFFING, { stage: 'review' }),
    'incident-sheet',
    'stage-step-up-note',
    async () => {},
  ],
  [
    'the question for the password before the review is completed',
    'workshop#incident-review-stepped-up',
    incidentAddress(CREDENTIAL_STUFFING, { stage: 'review' }),
    'incident-sheet',
    'document-password',
    async (page) => {
      await patchStatus(page, (body) => ({
        ...body,
        loginProvider: 'local',
        stepUp: 'password',
      }));
      await page.reload();
      await page.getByTestId('stage-complete').click();
      await expect(page.getByRole('dialog')).toContainText('Confirm your identity');
    },
  ],
  [
    'the question to save before a stage is completed',
    'workshop',
    incidentAddress(CARD_DATA, { stage: 'privacy-assessment' }),
    'incident-sheet',
    'stage-save-first',
    async (page) => {
      await field(page.getByTestId('stage-form'), '/risk')
        .getByRole('combobox')
        .selectOption({ label: 'Risk' });
      await page.getByTestId('stage-complete').click();
    },
  ],
  [
    'a deadline without a date and a progress report',
    'workshop',
    incidentAddress(ARCHIVE, { stage: 'notifications' }),
    'incident-sheet',
    'deadline-clock',
    async () => {},
  ],
  [
    'a deadline the page has overtaken',
    'workshop',
    incidentAddress(PHISHING),
    'incident-sheet',
    'deadline-clock',
    async (page) => {
      await pinClock(page, '2026-11-27T10:00:00Z');
      await page.reload();
      // The audit is of the overdue state: wait for the row to stand in it.
      const row = page.getByTestId('deadline-clock-gdpr-art33-');
      await expect(row).toHaveAttribute('data-status', 'MISSED');
      await expect(row).toContainText('Overdue by');
    },
  ],
  [
    'the deadlines of the next day',
    'workshop#incident-clock-advanced',
    incidentAddress(PHISHING),
    'incident-sheet',
    'deadline-clock',
    async (page) => {
      await pinClock(page, '2026-11-27T10:00:00Z');
      await page.reload();
      // The audit is of the overdue state: wait for the row to stand in it.
      const row = page.getByTestId('deadline-clock-gdpr-art33-');
      await expect(row).toHaveAttribute('data-status', 'MISSED');
      await expect(row).toContainText('Overdue by');
    },
  ],
  [
    'the report preview',
    'workshop',
    incidentAddress(CARD_DATA),
    'incident-sheet',
    'report-preview',
    async (page) => {
      await page.getByTestId('report-toggle').click();
      await expect(page.getByTestId('report-section')).toHaveCount(8);
    },
  ],
  [
    'the report that a release committed',
    'workshop',
    incidentAddress(OUTAGE),
    'incident-sheet',
    'report-preview',
    async (page) => {
      await page.getByTestId('report-toggle').click();
      await expect(page.getByTestId('report-source')).toContainText('committed');
    },
  ],
  [
    'an incident that was released',
    'workshop',
    incidentAddress(OUTAGE),
    'incident-sheet',
    'clock-stopped',
    async () => {},
  ],
  [
    'an earlier state of an incident',
    'workshop',
    incidentAddress(OUTAGE, { at: 'v1' }),
    'incident-sheet',
    'revision-notice',
    async () => {},
  ],
  [
    'an incident of a person who may only read',
    'read-only',
    incidentAddress(CARD_DATA),
    'incident-sheet',
    'save-state',
    async () => {},
  ],
  [
    'an incident in review',
    'workshop#incident-submitted',
    incidentAddress(CREDENTIAL_STUFFING),
    'incident-sheet',
    'transition-incident.release',
    async () => {},
  ],
  [
    'an incident that was released meanwhile',
    'workshop#incident-released',
    incidentAddress(CREDENTIAL_STUFFING),
    'incident-sheet',
    'released-notice',
    async () => {},
  ],
  [
    'a conflict of the notices to decide',
    'workshop#incident-saved-by-other',
    incidentAddress(CARD_DATA, { stage: 'notifications' }),
    'incident-sheet',
    'conflict-panel',
    async (page) => {
      const authority = field(page.getByTestId('stage-form'), '/supervisory-authority');
      await authority.getByLabel('Sent at').fill('2026-11-26T10:45');
      // The recipient and the channel are entries of the catalogs `external` and `notification-channel`, chosen by
      // their names through their comboboxes.
      await chooseCatalogEntry(
        field(authority, '/supervisory-authority/recipient'),
        'State data protection authority',
      );
      await chooseCatalogEntry(
        field(authority, '/supervisory-authority/channel'),
        'Reporting portal',
      );
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'a stage that was completed meanwhile',
    'workshop#incident-stage-locked',
    incidentAddress(CARD_DATA, { stage: 'privacy-assessment' }),
    'incident-sheet',
    'stage-failure',
    async (page) => {
      await field(page.getByTestId('stage-form'), '/risk')
        .getByRole('combobox')
        .selectOption({ label: 'Risk' });
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'fields the server refused',
    'workshop#incident-invalid',
    incidentAddress(CARD_DATA, { stage: 'notifications' }),
    'incident-sheet',
    'save-state',
    async (page) => {
      const authority = field(page.getByTestId('stage-form'), '/supervisory-authority');
      await authority.getByLabel('Sent at').fill('2026-11-26T10:45');
      // The recipient and the channel are entries of the catalogs `external` and `notification-channel`, chosen by
      // their names through their comboboxes.
      await chooseCatalogEntry(
        field(authority, '/supervisory-authority/recipient'),
        'State data protection authority',
      );
      await chooseCatalogEntry(
        field(authority, '/supervisory-authority/channel'),
        'Reporting portal',
      );
      await page.getByTestId('save-everyone').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  [
    'a save while the Git server is down',
    'workshop#incident-git-unavailable',
    incidentAddress(CARD_DATA, { stage: 'privacy-assessment' }),
    'incident-sheet',
    'stage-failure',
    async (page) => {
      await field(page.getByTestId('stage-form'), '/risk')
        .getByRole('combobox')
        .selectOption({ label: 'Risk' });
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'a completion that is read again',
    'workshop#incident-complete-changed',
    incidentAddress(PHISHING, { stage: 'privacy-assessment' }),
    'incident-sheet',
    'stage-failure',
    async (page) => {
      await page.getByTestId('stage-complete').click();
    },
  ],
  [
    'the release of an incident in review',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-record',
    async () => {},
  ],
  [
    'the release of an incident with deadlines still open',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-deadlines',
    async (page) => {
      // The mock has no incident in review with a deadline still open: the read is patched.
      await withOpenDeadlines(page, CREDENTIAL_STUFFING);
      await page.reload();
      await expect(page.getByTestId('release-deadlines').locator('li')).toHaveCount(2);
    },
  ],
  [
    'the seal of the release of an incident',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-seal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
    // The release moved the mock on: the state the page ends in.
    'workshop#incident-released',
  ],
  [
    'the seal of the release of an incident whose deadlines were open',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-clock-stopped',
    async (page) => {
      await withOpenDeadlines(page, CREDENTIAL_STUFFING);
      await page.reload();
      await expect(page.getByTestId('release-deadlines').locator('li')).toHaveCount(2);
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
    'workshop#incident-released',
  ],
  [
    'a release refused because a stage is not completed',
    'workshop#incident-release-stages-open',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-refusal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-refusal-review')).toBeVisible();
    },
    'workshop#incident-release-stages-open-refused',
  ],
  [
    'a release of an incident that is to be checked again',
    'workshop#incident-release-changed',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'notice',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toContainText(
        'Someone saved after you opened the release.',
      );
    },
    // The refused release moved the mock on: the state the page ends in.
    'workshop#incident-release-changed-reviewed',
  ],
  [
    'a release of an incident that the Git server cannot make',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'notice',
    async (page, request) => {
      // The view stands before its document is read: the state changes only once the page shows the document.
      await expect(page.getByTestId('release-act')).toBeVisible();
      await gotoState(request, 'incident-git-unavailable');
      await page.getByTestId('release-act').click();
      await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached.');
    },
    'workshop#incident-git-unavailable',
  ],
  [
    'the confirmation of the release of an incident',
    'workshop#incident-release-stepped-up',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-password',
    async (page) => {
      await patchStatus(page, (body) => ({
        ...body,
        loginProvider: 'local',
        stepUp: 'password',
      }));
      await page.reload();
      await page.getByTestId('release-act').click();
      await expect(page.getByRole('dialog')).toContainText('Confirm your identity');
    },
  ],
  [
    'a release that cannot be taken by a person who may only read',
    'read-only',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the release of an incident that is released already',
    'workshop',
    incidentReleaseAddress(OUTAGE),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the release of an incident that is a draft',
    'workshop',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the release of an incident that cannot be read',
    'workshop#incident-submitted',
    incidentReleaseAddress(CREDENTIAL_STUFFING),
    'release-view',
    'notice',
    async (page) => {
      await page.route(`**${readPath(CREDENTIAL_STUFFING)}`, (route) =>
        route.fulfill({ status: 503, json: { outcome: 'GIT_UNAVAILABLE' } }),
      );
      await page.reload();
    },
  ],
  [
    'the form of a new incident',
    'workshop',
    newIncidentAddress(2026),
    'incidents-view',
    'new-incident-sheet',
    async () => {},
  ],
  [
    'the form of a new incident, typed',
    'workshop',
    newIncidentAddress(2026),
    'incidents-view',
    'create-incident',
    async (page) => {
      const sheet = page.getByTestId('new-incident-sheet');
      await sheet.getByLabel('Title').fill('Suspicious logins from the VPN gateway');
      await sheet.getByLabel('Became aware at').fill('2026-11-26T09:30');
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'changed');
    },
  ],
  [
    'the form of a new incident, refused at the title',
    'workshop#incident-create-invalid',
    newIncidentAddress(2026),
    'incidents-view',
    'new-incident-sheet',
    async (page) => {
      await page.getByTestId('new-incident-sheet').getByLabel('Title').fill('A title');
      await page.getByTestId('create-incident').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
      await expect(field(page.getByTestId('new-incident-sheet'), '/title')).toContainText(
        'Fill in this field.',
      );
    },
  ],
  [
    'the form of a new incident, refused at the awareness',
    'workshop',
    newIncidentAddress(2026),
    'incidents-view',
    'new-incident-sheet',
    async (page) => {
      // The mock has no state that refuses a create for the year: the create is answered here.
      await page.route(`**${createPath(2026)}`, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({
              status: 422,
              json: {
                outcome: 'VALIDATION',
                errors: [{ part: 'triage', pointer: '/aware-at', code: 'OUT_OF_YEAR' }],
              },
            })
          : route.continue(),
      );
      const sheet = page.getByTestId('new-incident-sheet');
      await sheet.getByLabel('Title').fill('A title');
      await sheet.getByLabel('Became aware at').fill('2025-12-31T23:30');
      await page.getByTestId('create-incident').click();
      await expect(field(sheet, '/aware-at')).toContainText('not in the year of the incident');
    },
  ],
  [
    'the form of a new incident while the Git server is down',
    'workshop#incident-git-unavailable',
    newIncidentAddress(2026),
    'incidents-view',
    'new-incident-sheet',
    async (page) => {
      await page.getByTestId('new-incident-sheet').getByLabel('Title').fill('A title');
      await page.getByTestId('create-incident').click();
      await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached.');
    },
  ],
  [
    'the confirmation of a new incident',
    'workshop',
    newIncidentAddress(2026),
    'incidents-view',
    'create-password',
    async (page) => {
      await patchStatus(page, (body) => ({
        ...body,
        loginProvider: 'local',
        stepUp: 'password',
      }));
      await page.reload();
      // The mock has no state that asks a local user for the password on a create: the create is answered here.
      await page.route(`**${createPath(2026)}`, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({ status: 403, json: { outcome: 'STEP_UP_REQUIRED' } })
          : route.continue(),
      );
      await page.getByTestId('new-incident-sheet').getByLabel('Title').fill('A title');
      await page.getByTestId('create-incident').click();
      await expect(page.getByRole('dialog')).toContainText('Confirm your identity');
    },
  ],
  [
    'the question before the form of a new incident is left',
    'workshop',
    newIncidentAddress(2026),
    'incidents-view',
    'leave-stay',
    async (page) => {
      await page.getByTestId('new-incident-sheet').getByLabel('Title').fill('A title');
      await page.getByTestId('nav-settings').click();
      await expect(page.getByRole('dialog')).toContainText('Leave this page?');
    },
  ],
  [
    'a new incident of a person who may only read',
    'read-only',
    newIncidentAddress(2026),
    'incidents-view',
    'new-incident-blocked',
    async () => {},
  ],
  [
    'a new incident while no repository is set up for today',
    'workshop#incident-year-missing',
    newIncidentAddress(2025),
    'incidents-view',
    'new-incident-blocked',
    async () => {},
  ],
  [
    'a new incident in a year without a repository',
    'workshop#incident-year-missing',
    newIncidentAddress(2026),
    'not-found-view',
    'not-found-view',
    async () => {},
  ],
  ['the deadlines in the Due list', 'workshop', '/', 'due-view', 'due-list', async () => {}],
];

for (const theme of ['light', 'dark']) {
  for (const state of INCIDENT_STATES) {
    const [name, scenario, address, view, shown, prepare, after = scenario, before] = state;
    test(`incidents: ${name} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await pinClock(page);
      await before?.(page);
      await login(page, address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view).first()).toBeVisible();
      await expectScenario(request, scenario);
      await prepare(page, request);
      await shownInScenario(page, request, after, shown);
      await expectNoSeriousViolations(page, `incidents: ${name} (${scenario}, ${theme})`);
    });
  }
}

/**
 * The lens ISMS, the documents (UC-ISMS-1): the types, a list, the sheet (with its review date overdue and due soon, an
 * earlier state, a conflict and the refusals of a save), the comparison of two releases in each of its states, a new document
 * and the review and release. Each is reached on the page after the theme and the language are chosen, which reload it, so
 * what a state needs (a click, a route) is done by `prepare`. Both themes in both languages, the clock pinned to the instant
 * the mock reads at.
 */
const ISMS_STATES = [
  ['the types', 'workshop', '/isms', 'isms-view', 'type-list', async () => {}],
  [
    'the types of a person who may not read the documents',
    'release',
    '/isms',
    'isms-view',
    'isms-forbidden',
    async () => {},
  ],
  ['no document yet', 'empty', ismsDocumentsAddress(), 'isms-view', 'types-empty', async () => {}],
  [
    'the documents of a type',
    'workshop',
    ismsDocumentsAddress(ISMS_KINDS[0].id),
    'isms-view',
    'document-list',
    async () => {},
  ],
  [
    'every document',
    'workshop',
    ismsDocumentsAddress(),
    'isms-view',
    'document-list',
    async () => {},
  ],
  [
    'the documents of a person who may only read',
    'read-only',
    ismsDocumentsAddress(ISMS_KINDS[0].id),
    'isms-view',
    'document-new',
    async () => {},
  ],
  [
    'the sheet of a released document',
    'workshop',
    ismsDocumentAddress(POLICY),
    'isms-view',
    'compare-link',
    async () => {},
  ],
  [
    'the sheet of a document whose review is overdue',
    'workshop',
    ismsDocumentAddress(SCOPE),
    'isms-view',
    'compare-link',
    async () => {},
  ],
  [
    'the sheet of a document whose review is due soon',
    'workshop',
    ismsDocumentAddress(ACCESS_POLICY),
    'isms-view',
    'compare-link',
    async () => {},
  ],
  [
    'the sheet of a document that cannot be compared yet',
    'workshop',
    ismsDocumentAddress(AUDIT_2025),
    'isms-view',
    'compare-none',
    async () => {},
  ],
  [
    'the sheet of a document in review',
    'workshop',
    ismsDocumentAddress(SECURE_DEVELOPMENT),
    'isms-view',
    'transition-isms.release',
    async () => {},
  ],
  [
    'an earlier state of a document',
    'workshop',
    ismsDocumentAddress(POLICY, 'v1'),
    'isms-view',
    'revision-notice',
    async () => {},
  ],
  [
    'a conflict of the statements to decide',
    'workshop#isms-document-saved-by-other',
    ismsDocumentAddress(POLICY),
    'isms-view',
    'conflict-panel',
    async (page) => {
      await field(page, '/statements')
        .getByRole('textbox')
        .first()
        .fill('Every exception to these rules is recorded and reviewed.');
      await page.getByTestId('save-everyone').click();
    },
  ],
  [
    'fields the server refused',
    'workshop#isms-document-invalid',
    ismsDocumentAddress(POLICY),
    'isms-view',
    'failure-notice',
    async (page) => {
      await field(page, '/title').getByRole('textbox').fill('Information security policy, 2027');
      await page.getByTestId('save-everyone').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  [
    'the comparison, the pairs to choose from',
    'workshop',
    ismsCompareAddress(POLICY),
    'document-compare-view',
    'compare-pairs',
    async () => {},
  ],
  [
    'the comparison of two releases',
    'workshop',
    ismsCompareAddress(POLICY, 'v2', 'v3'),
    'document-compare-view',
    'compare-record',
    async () => {},
  ],
  [
    'the comparison of two releases of the scope',
    'workshop',
    ismsCompareAddress(SCOPE, 'v1', 'v2'),
    'document-compare-view',
    'compare-record',
    async () => {},
  ],
  [
    'the comparison of the same version twice',
    'workshop',
    ismsCompareAddress(POLICY, 'v1', 'v1'),
    'document-compare-view',
    'compare-same',
    async () => {},
  ],
  [
    'the comparison of two versions that are equal',
    'workshop',
    ismsCompareAddress(POLICY, 'v1', 'v2'),
    'document-compare-view',
    'compare-equal',
    async (page) => {
      await patchRead(page, `**${ismsDiffPath(POLICY)}**`, (body) => ({ ...body, sections: [] }));
      await page.reload();
    },
  ],
  [
    'the comparison with a version that does not exist',
    'workshop',
    ismsCompareAddress(POLICY, 'v9', 'v3'),
    'document-compare-view',
    'compare-refused',
    async () => {},
  ],
  [
    'the comparison of a document with one release',
    'workshop',
    ismsCompareAddress(AUDIT_2025),
    'document-compare-view',
    'compare-too-few',
    async () => {},
  ],
  [
    'the choice of the type of a new document',
    'workshop',
    ismsNewAddress(),
    'isms-view',
    'new-document-choice',
    async () => {},
  ],
  [
    'the form of a new document',
    'workshop',
    ismsNewAddress('policy'),
    'isms-view',
    'new-document-sheet',
    async () => {},
  ],
  [
    'the form of a new document while the Git server is down',
    'workshop#isms-git-unavailable',
    ismsNewAddress('policy'),
    'isms-view',
    'save-state',
    async (page) => {
      await field(page, '/title').getByRole('textbox').fill('A title');
      await page.getByTestId('save-everyone').click();
      await expect(page.locator(DANGER_NOTICE)).toBeVisible();
    },
  ],
  [
    'a new document of a person who may only read',
    'read-only',
    ismsNewAddress('policy'),
    'isms-view',
    'new-document-sheet',
    async () => {},
  ],
  [
    'the review of a release',
    'workshop',
    ismsReleaseAddress(SECURE_DEVELOPMENT),
    'release-view',
    'release-record',
    async () => {},
  ],
  [
    'the seal of a release',
    'workshop',
    ismsReleaseAddress(SECURE_DEVELOPMENT),
    'release-view',
    'release-seal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
    'workshop#isms-document-released',
  ],
  [
    'a release that asks for a fresh login',
    'workshop#isms-document-release-step-up',
    ismsReleaseAddress(SECURE_DEVELOPMENT),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'a release the Git server cannot make',
    'workshop#isms-git-unavailable',
    ismsReleaseAddress(SECURE_DEVELOPMENT),
    'release-view',
    'notice',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.locator(DANGER_NOTICE)).toBeVisible();
    },
  ],
  [
    'a release of a person who may only read',
    'read-only',
    ismsReleaseAddress(SECURE_DEVELOPMENT),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the release of a draft',
    'workshop',
    ismsReleaseAddress(AUDIT_2026),
    'release-view',
    'release-act',
    async () => {},
  ],
];

/** The states that are audited in German too: one of each kind of page, so that the longer words are drawn on each. */
const ISMS_GERMAN = new Set([
  'the types',
  'the documents of a type',
  'every document',
  'the sheet of a document whose review is overdue',
  'an earlier state of a document',
  'a conflict of the statements to decide',
  'fields the server refused',
  'the comparison, the pairs to choose from',
  'the comparison of two releases',
  'the comparison of the same version twice',
  'the comparison with a version that does not exist',
  'the choice of the type of a new document',
  'the form of a new document',
  'the review of a release',
  'the seal of a release',
  'a release of a person who may only read',
]);

// A name that is no state of the table would drop its German audits without a word: the table is the one place of the names.
const UNKNOWN_GERMAN = [...ISMS_GERMAN].filter(
  (name) => !ISMS_STATES.some((state) => state[0] === name),
);
if (UNKNOWN_GERMAN.length > 0) {
  throw new Error(
    `ISMS_GERMAN names states that ISMS_STATES does not have: ${UNKNOWN_GERMAN.join('; ')}`,
  );
}

for (const theme of ['light', 'dark']) {
  for (const language of ['en', 'de']) {
    for (const [name, scenario, address, view, shown, prepare, after = scenario] of ISMS_STATES) {
      if (language === 'de' && !ISMS_GERMAN.has(name)) continue;
      test(`isms: ${name} of ${scenario} at ${address} in the ${theme} theme in ${language}`, async ({
        page,
        request,
      }) => {
        await useScenario(request, scenario);
        await pinClock(page);
        await login(page, address);
        await page.evaluate(
          (value) => window.localStorage.setItem('audit_notary_locale', value),
          language,
        );
        await useTheme(page, theme);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByTestId(view).first()).toBeVisible();
        await expectScenario(request, scenario);
        await prepare(page, request, language);
        await shownInScenario(page, request, after, shown);
        await expectNoSeriousViolations(page, `isms: ${name} (${scenario}, ${theme}, ${language})`);
      });
    }
  }
}

/**
 * The lens ISMS, the risk register (UC-ISMS-2, UC-SAMM-6, UC-TM-3): the list in each of its states, a risk (as it is, as it was,
 * with its review overdue, in conflict, refused), a new risk alone and from a gap or a threat, the refusals of an origin, the
 * review and release in each of its refusals, the comparison of two releases, and the two pages that lead into the register
 * (the gaps of a scope, the threats of a model). Both themes, one of each kind in German too, the clock pinned.
 */
/** The states of the table that are audited in German too: one of each kind of page, so that the longer words are drawn on each. */
const RISK_GERMAN = new Set();

/**
 * Marks a state of `RISK_STATES` as audited in German too: the mark is on the state itself, so a rename or a removal cannot
 * leave a second list behind.
 *
 * @param state an entry of the table
 * @returns the same entry
 */
function german(state) {
  RISK_GERMAN.add(state);
  return state;
}

const RISK_STATES = [
  german(['the register', 'workshop', REGISTER_ADDRESS, 'risks-view', 'risk-list', async () => {}]),
  german([
    'a register no filter matches',
    'workshop',
    REGISTER_ADDRESS,
    'risks-view',
    'register-none-match',
    async (page, request, language) => {
      await page
        .getByTestId('filter-rating')
        .selectOption({ label: language === 'de' ? 'Niedrig' : 'Low' });
      await page
        .getByTestId('filter-treatment')
        .selectOption({ label: language === 'de' ? 'Mindern' : 'Mitigate' });
    },
  ]),
  ['no risk yet', 'empty', REGISTER_ADDRESS, 'risks-view', 'register-empty', async () => {}],
  [
    'the register of a person who may only read',
    'read-only',
    REGISTER_ADDRESS,
    'risks-view',
    'risk-new',
    async () => {},
  ],
  [
    'a register the person may not read',
    'workshop',
    REGISTER_ADDRESS,
    'risks-view',
    'register-forbidden',
    async (page) => {
      await refuseRead(page, `**${REGISTER_PATH}**`, 403, { outcome: 'FORBIDDEN' });
      await page.reload();
    },
  ],
  [
    'a register that is cut off',
    'workshop',
    REGISTER_ADDRESS,
    'risks-view',
    'register-truncated',
    async (page) => {
      await patchRead(page, `**${REGISTER_PATH}**`, (body) => ({ ...body, truncated: true }));
      await page.reload();
    },
  ],
  [
    'the sheet of a risk in review',
    'workshop',
    riskAddress(IN_REVIEW),
    'risks-view',
    'compare-none',
    async () => {},
  ],
  german([
    'the sheet of a released risk with two comparable releases',
    'workshop',
    riskAddress(COMPARED),
    'risks-view',
    'compare-link',
    async () => {},
  ]),
  german([
    'the sheet of a risk whose review is overdue',
    'workshop',
    riskAddress(OVERDUE),
    'risks-view',
    'document-sheet',
    async () => {},
  ]),
  [
    'an earlier state of a risk',
    'workshop',
    riskAddress(COMPARED, 'v1'),
    'risks-view',
    'revision-notice',
    async () => {},
  ],
  [
    'the sheet of a draft',
    'workshop',
    riskAddress(DRAFT),
    'risks-view',
    'transition-isms.submit',
    async () => {},
  ],
  [
    'the missing fields of a submit',
    'workshop',
    riskAddress(DRAFT),
    'risks-view',
    'missing-fields',
    async (page) => {
      await page.getByTestId('transition-isms.submit').click();
    },
  ],
  german([
    'a conflict of two saves of a risk to decide',
    'workshop#risk-saved-by-other',
    riskAddress(IN_REVIEW),
    'risks-view',
    'conflict-panel',
    async (page) => {
      await field(page, '/description')
        .getByRole('textbox')
        .first()
        .fill('Backups are taken every night; the restore is tested once a quarter.');
      await page.getByTestId('save-everyone').click();
    },
  ]),
  [
    'fields of a risk the server refused',
    'workshop#risk-invalid',
    riskAddress(IN_REVIEW),
    'risks-view',
    'failure-notice',
    async (page) => {
      await field(page, '/title').getByRole('textbox').fill('No tested restore, 2027');
      await page.getByTestId('save-everyone').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  german([
    'a new risk',
    'workshop',
    newRiskAddress(),
    'risks-view',
    'new-document-sheet',
    async () => {},
  ]),
  [
    'a new risk the Git server cannot create',
    'workshop#isms-git-unavailable',
    newRiskAddress(),
    'risks-view',
    'save-state',
    async (page) => {
      await fillNewRisk(page, 'Kept text');
      await page.getByTestId('save-everyone').click();
      await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    },
  ],
  german([
    'a new risk from a gap',
    'workshop#risk-origin-gap',
    newRiskAddress(GAP_SM),
    'risks-view',
    'new-risk-origin',
    async () => {},
  ]),
  [
    'a new risk from a threat',
    'workshop#risk-origin-threat',
    newRiskAddress(THREAT_T02),
    'risks-view',
    'new-risk-origin',
    async () => {},
  ],
  german([
    'a gap that is a risk already',
    'workshop',
    newRiskAddress(GAP_ST),
    'risks-view',
    'risk-origin-refused',
    async () => {},
  ]),
  german([
    'a threat that cannot be transferred',
    'workshop',
    newRiskAddress(THREAT_T03),
    'risks-view',
    'risk-origin-refused',
    async () => {},
  ]),
  [
    'a person who may only read, with a new risk from a gap',
    'read-only',
    newRiskAddress(GAP_SM),
    'risks-view',
    'new-document-sheet',
    async () => {},
  ],
  german([
    'the transfer of a threat that the model does not name yet',
    'workshop#risk-origin-not-recorded',
    newRiskAddress(THREAT_T02),
    'risks-view',
    'transfer-pending',
    async (page) => {
      await field(page, '/rating').getByRole('combobox').selectOption({ index: 3 });
      await field(page, '/treatment').getByRole('combobox').selectOption({ index: 1 });
      await page.getByTestId('save-everyone').click();
    },
    'workshop#risk-created-not-recorded',
  ]),
  german([
    'the review of a release of a risk',
    'workshop',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'release-record',
    async () => {},
  ]),
  german([
    'the seal of a release of a risk',
    'workshop',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'release-seal',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-done')).toBeVisible();
    },
    'workshop#risk-released',
  ]),
  [
    'a release of a risk that asks for a fresh login',
    'workshop#risk-release-step-up',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'release-act',
    async () => {},
  ],
  german([
    'a release of a risk changed since the review',
    'workshop#risk-release-changed',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'notice',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toBeVisible();
      // The page reads the diff again after the refusal: that read moves the mock on, so it is waited for.
      await expect(page.getByTestId('record-issues')).toContainText('OPS-213');
    },
    'workshop#risk-release-changed-reviewed',
  ]),
  [
    'a release of a risk whose threat model does not name it',
    'workshop#risk-release-transfer-pending',
    riskAddresses.riskReleaseAddress({ id: 'R-043' }),
    'release-view',
    'release-record',
    async (page) => {
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toBeVisible();
    },
  ],
  [
    'a release of a risk that was released meanwhile',
    'workshop',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'notice',
    async (page, request) => {
      // The view stands before its document is read: the state changes only once the page shows the document.
      await expect(page.getByTestId('release-act')).toBeVisible();
      await gotoState(request, 'risk-release-released-meanwhile');
      await page.getByTestId('release-act').click();
      await expect(page.getByTestId('release-view').getByTestId('notice').first()).toBeVisible();
    },
    'workshop#risk-release-released-meanwhile',
  ],
  [
    'a release of a risk of a person who may only read',
    'read-only',
    riskReleaseAddress(IN_REVIEW),
    'release-view',
    'release-act',
    async () => {},
  ],
  [
    'the comparison of a risk, the pairs to choose from',
    'workshop',
    riskCompareAddress(COMPARED),
    'document-compare-view',
    'compare-pairs',
    async () => {},
  ],
  german([
    'the comparison of two releases of a risk',
    'workshop',
    riskCompareAddress(COMPARED, 'v1', 'v2'),
    'document-compare-view',
    'compare-result',
    async () => {},
  ]),
  [
    'the comparison of two releases of a risk, the longer way',
    'workshop',
    riskCompareAddress(COMPARED, 'v1', 'v3'),
    'document-compare-view',
    'compare-result',
    async () => {},
  ],
  [
    'the comparison of a risk with the same version twice',
    'workshop',
    riskCompareAddress(COMPARED, 'v1', 'v1'),
    'document-compare-view',
    'compare-same',
    async () => {},
  ],
  [
    'the comparison of a pair the server does not know',
    'workshop',
    riskCompareAddress(FROM_THREAT, 'v1', 'v2'),
    'document-compare-view',
    'compare-refused',
    async () => {},
  ],
  [
    'the comparison of a risk with one release',
    'workshop',
    riskCompareAddress(OVERDUE),
    'document-compare-view',
    'compare-too-few',
    async () => {},
  ],
  german([
    'the gaps of a scope',
    'workshop',
    `/samm/scope/${PAYMENTS}`,
    'samm-view',
    'gaps-table',
    // The long list is folded: the audit draws all of it, the link of a gap that has a risk among them.
    async (page) => {
      await page.getByTestId('gaps-toggle').click();
      await expect(page.getByTestId('gap-risk-st')).toBeVisible();
    },
  ]),
  [
    'the gaps of a scope of a person who may only read',
    'read-only',
    `/samm/scope/${PAYMENTS}`,
    'samm-view',
    'gaps-table',
    async () => {},
  ],
  [
    'the gaps of a scope that cannot be read',
    'workshop',
    `/samm/scope/${PAYMENTS}`,
    'samm-view',
    'gaps-failure',
    async (page) => {
      await refuseRead(page, '**/api/v1/samm/*/gaps', 503, { outcome: 'GIT_UNAVAILABLE' });
      await page.reload();
    },
  ],
  german([
    'the threats of a model with the transfer',
    'workshop',
    CHECKOUT_MODEL,
    'threat-models-view',
    'threat-transfer-T-02',
    async () => {},
  ]),
  [
    'the threats of a model of a person who may only read',
    'read-only',
    CHECKOUT_MODEL,
    'threat-models-view',
    'threat-transfer-T-02',
    async () => {},
  ],
];

for (const theme of ['light', 'dark']) {
  for (const language of ['en', 'de']) {
    for (const state of RISK_STATES) {
      const [name, scenario, address, view, shown, prepare, after = scenario] = state;
      if (language === 'de' && !RISK_GERMAN.has(state)) continue;
      test(`isms risks: ${name} of ${scenario} at ${address} in the ${theme} theme in ${language}`, async ({
        page,
        request,
      }) => {
        await useScenario(request, scenario);
        await pinClock(page);
        await login(page, address);
        await page.evaluate(
          (value) => window.localStorage.setItem('audit_notary_locale', value),
          language,
        );
        await useTheme(page, theme);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByTestId(view).first()).toBeVisible();
        await expectScenario(request, scenario);
        await prepare(page, request, language);
        await shownInScenario(page, request, after, shown);
        await expectNoSeriousViolations(
          page,
          `isms risks: ${name} (${scenario}, ${theme}, ${language})`,
        );
      });
    }
  }
}

/**
 * The definitions of the categories (UC-KND-2 to UC-KND-4): the list, the new category and the copy, the editor (clean, with its
 * problems, its form and its output in each state, a keep that is refused, a version activated meanwhile, a delivered
 * category) and the review of an activation (the diff and the report, the question, the fresh login, the seal of the done
 * activation and each refusal). Each is reached on the page after the theme and the language are chosen, which reload it, so
 * what a state needs (a click, a route, a typed text) is done by `prepare`. Both themes, one of each kind in German too, the
 * clock pinned.
 */
const CATEGORY_GERMAN = new Set();

/**
 * Marks a state of `CATEGORY_STATES` as audited in German too: the mark is on the state itself, so a rename or a removal cannot
 * leave a second list behind.
 *
 * @param state an entry of the table
 * @returns the same entry
 */
function inGerman(state) {
  CATEGORY_GERMAN.add(state);
  return state;
}

const TEMPLATE_FILE = 'note/template.adoc';

/** Answers the reads of one path with another status, then reads the page again. */
async function refuseAndReload(page, path, status, body) {
  await refuseRead(page, `**${path}`, status, body);
  await page.reload();
}

/** Opens the question about the documents that would fail. */
async function openQuestion(page) {
  await page.getByTestId('activation-act').click();
  await expect(page.locator('dialog[open]').getByTestId('activation-ack')).toBeVisible();
}

const CATEGORY_STATES = [
  inGerman([
    'the definitions',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'definition-list',
    async () => {},
  ]),
  [
    'the definitions of an administrator of the configuration',
    'config-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'definition-list',
    async () => {},
  ],
  [
    'the definitions the server refuses',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'definitions-forbidden',
    (page) => refuseAndReload(page, CATEGORY_LIST_PATH, 403, { outcome: 'FORBIDDEN' }),
  ],
  [
    'the definitions that cannot be read',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'definitions-failure',
    (page) => refuseAndReload(page, CATEGORY_LIST_PATH, 503, { outcome: 'GIT_UNAVAILABLE' }),
  ],
  inGerman([
    'the new category',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-new').click();
    },
  ]),
  [
    'the new category as a copy',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-new').click();
      await page.getByTestId('new-category-copy').selectOption({ index: 1 });
    },
  ],
  [
    'a new category whose id is of the wrong form',
    'category-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-new').click();
      await page.getByTestId('new-category-id').fill('Access Review');
      await page.getByTestId('new-category-submit').click();
      await expect(page.getByTestId('new-category-form')).toContainText(
        /lower-case|Kleinbuchstaben/,
      );
    },
  ],
  [
    'a new category whose id is taken',
    'category-admin#category-copied',
    CATEGORIES_ADDRESS,
    'documents-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-new').click();
      await page.getByTestId('new-category-id').fill('access-review');
      await page.getByTestId('new-category-submit').click();
      await expect(page.getByTestId('new-category-form')).toContainText(
        /exists already|gibt es schon/,
      );
    },
  ],
  [
    'a new category the mock has no route for',
    'config-admin',
    CATEGORIES_ADDRESS,
    'documents-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-new').click();
      await page.getByTestId('new-category-id').fill('access-review');
      await page.getByTestId('new-category-submit').click();
      await expect(page.getByTestId('new-category-form').locator(DANGER_NOTICE)).toBeVisible();
    },
  ],
  inGerman([
    'the editor',
    'category-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-sheet',
    async () => {},
  ]),
  [
    'the editor of an administrator of the configuration',
    'config-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-sheet',
    async () => {},
  ],
  inGerman([
    'the editor at the fields, with the form they make',
    'category-admin',
    editAddress(TEST_NOTE, 'note/schema.json'),
    'definition-view',
    'definition-form-preview',
    async (page) => {
      await openForm(page);
    },
  ]),
  [
    'the editor at fields that cannot be read yet',
    'category-admin',
    editAddress(TEST_NOTE, 'note/schema.json'),
    'definition-view',
    'definition-form-waiting',
    async (page) => {
      await page.getByTestId('file-text').fill('{ "type": "object", "properties": ');
      await openForm(page);
    },
  ],
  [
    'the editor with a draft that is kept',
    'category-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-save',
    async (page) => {
      await page.getByTestId('file-text').fill('id: test-note\nname: Revised\n');
      await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'draft', {
        timeout: 10_000,
      });
    },
  ],
  [
    'the editor with text that is not kept yet',
    'category-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-save',
    async (page) => {
      await page.getByTestId('file-text').fill('id: test-note\nname: Revised\n');
      await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'changed');
    },
  ],
  [
    'a keep the server refuses',
    'category-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-save',
    async (page) => {
      await page.route(`**${adminPath(TEST_NOTE, '/draft')}`, (route) =>
        route.fulfill({
          status: 422,
          json: {
            outcome: 'VALIDATION',
            errors: [{ pointer: '/files/0/content', code: 'MAX_LENGTH' }],
          },
        }),
      );
      await page.getByTestId('file-text').fill('id: test-note\nname: Too long\n');
      await expect(page.getByTestId('definition-save')).toHaveAttribute('data-state', 'failed', {
        timeout: 10_000,
      });
    },
  ],
  inGerman([
    'the editor with the problems of a check',
    'category-admin#category-draft-problems',
    editAddress(TEST_NOTE, 'kinds.yaml'),
    'definition-view',
    'file-problems',
    async (page) => {
      await page.getByTestId('definition-keep').click();
      await expect(page.getByTestId('check-errors')).toBeVisible();
    },
  ]),
  [
    'the editor with a note of a check',
    'category-admin#category-draft-problems',
    editAddress(TEST_NOTE, 'messages_en.properties'),
    'definition-view',
    'file-problems',
    async (page) => {
      await page.getByTestId('definition-keep').click();
      await expect(page.getByTestId('check-warnings')).toBeVisible();
    },
  ],
  [
    'the editor with the problem shown in the file',
    'category-admin#category-draft-problems',
    editAddress(TEST_NOTE, 'kinds.yaml'),
    'definition-view',
    'problem-show-0',
    async (page) => {
      await page.getByTestId('definition-keep').click();
      await page.getByTestId('problem-show-0').click();
      await expect(page.getByTestId('file-text')).toBeFocused();
    },
  ],
  inGerman([
    'the editor with the output of the template',
    'category-admin',
    editAddress(TEST_NOTE, TEMPLATE_FILE),
    'definition-view',
    'output-html',
    async (page) => {
      await page.getByTestId('output-show').click();
    },
  ]),
  [
    'the editor with a template that has an error',
    'category-admin#category-preview-invalid',
    editAddress(TEST_NOTE, TEMPLATE_FILE),
    'definition-view',
    'output-invalid',
    async (page) => {
      await page.getByTestId('output-show').click();
    },
  ],
  [
    'the editor with an output that cannot be made now',
    'category-admin#category-preview-unavailable',
    editAddress(TEST_NOTE, TEMPLATE_FILE),
    'definition-view',
    'output-unavailable',
    async (page) => {
      await page.getByTestId('output-show').click();
    },
  ],
  [
    'the editor with a document type without an output',
    'category-admin',
    editAddress(TEST_NOTE, TEMPLATE_FILE),
    'definition-view',
    'output-none',
    async (page) => {
      await page.route(`**${adminPath(TEST_NOTE, '/preview')}`, (route) =>
        route.fulfill({ status: 200, json: { kind: 'note', html: null } }),
      );
      await page.getByTestId('output-show').click();
    },
  ],
  [
    'the editor with a version activated meanwhile',
    'category-admin',
    editAddress(TEST_NOTE),
    'definition-view',
    'definition-activated-meanwhile',
    async (page, request) => {
      await gotoState(request, 'category-activated');
    },
    'category-admin#category-activated',
  ],
  inGerman([
    'the editor of a delivered category',
    'category-admin',
    editAddress('samm'),
    'definition-view',
    'definition-copy',
    async () => {},
  ]),
  [
    'the editor of a category that is off',
    'category-admin',
    editAddress('meeting-minutes'),
    'definition-view',
    'definition-sheet',
    async () => {},
  ],
  [
    'the copy of a delivered category',
    'category-admin',
    editAddress('samm'),
    'definition-view',
    'new-category-form',
    async (page) => {
      await page.getByTestId('definition-copy').click();
    },
  ],
  inGerman([
    'the review of an activation',
    'category-admin',
    activateAddress(TEST_NOTE),
    'activation-view',
    'compatibility-report',
    async () => {},
  ]),
  [
    'the review where every document fits',
    'category-admin#category-compat-clean',
    activateAddress(TEST_NOTE),
    'activation-view',
    'compatibility-report',
    async () => {},
  ],
  [
    'the review with nothing to activate',
    'category-admin',
    activateAddress('supplier-assessment'),
    'activation-view',
    'activation-no-changes',
    async () => {},
  ],
  [
    'the review of a delivered category',
    'category-admin',
    activateAddress('samm'),
    'activation-view',
    'activation-delivered',
    async () => {},
  ],
  [
    'the review that cannot be read',
    'category-admin',
    activateAddress(TEST_NOTE),
    'activation-view',
    'notice',
    (page) =>
      refuseAndReload(page, adminPath(TEST_NOTE, '/compatibility'), 503, {
        outcome: 'GIT_UNAVAILABLE',
      }),
  ],
  inGerman([
    'the question about the documents that would fail',
    'category-admin',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-ack',
    openQuestion,
    'category-admin#category-activation-acknowledged',
  ]),
  inGerman([
    'the activation that is done',
    'category-admin#category-compat-clean',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-done',
    async (page) => {
      await page.getByTestId('activation-act').click();
    },
    'category-admin#category-activated',
  ]),
  [
    'the activation that is done and stays off',
    'category-admin',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-stays-off',
    async (page) => {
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
      await page.getByTestId('activation-act').click();
    },
  ],
  [
    'the activation that asks for the password',
    'category-admin#category-activation-step-up',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-password',
    async (page) => {
      await patchStatus(page, (body) => ({ ...body, stepUp: 'password' }));
      await page.reload();
      await expect(page.getByTestId('activation-sheet')).toBeVisible();
      await page.getByTestId('activation-act').click();
    },
    'category-admin#category-activation-stepped-up',
  ],
  inGerman([
    'the activation that another administrator made first',
    'category-admin#category-activation-overtaken',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-refusal',
    async (page) => {
      await page.getByTestId('activation-act').click();
    },
  ]),
  [
    'the activation of a draft that changed',
    'category-admin#category-changed-since-review',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-refusal',
    async (page) => {
      await page.getByTestId('activation-act').click();
    },
  ],
  inGerman([
    'the activation of a draft that is invalid',
    'category-admin#category-activation-invalid',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-problems',
    async (page) => {
      await page.getByTestId('activation-act').click();
    },
  ]),
  [
    'the activation while the Git server is down',
    'category-admin#category-git-unavailable',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-refusal',
    async (page) => {
      await page.getByTestId('activation-act').click();
    },
  ],
  [
    'the activation a refusal of the server has no words for',
    'category-admin',
    activateAddress(TEST_NOTE),
    'activation-view',
    'activation-refusal',
    async (page) => {
      await page.route(`**${adminPath(TEST_NOTE, '/activation')}`, (route) =>
        route.fulfill({ status: 502, json: { outcome: 'REJECTED' } }),
      );
      await page.getByTestId('activation-act').click();
    },
  ],
];

for (const theme of ['light', 'dark']) {
  for (const language of ['en', 'de']) {
    for (const state of CATEGORY_STATES) {
      const [name, scenario, address, view, shown, prepare, after = scenario] = state;
      if (language === 'de' && !CATEGORY_GERMAN.has(state)) continue;
      test(`categories: ${name} of ${scenario} at ${address} in the ${theme} theme in ${language}`, async ({
        page,
        request,
      }) => {
        await useScenario(request, scenario);
        await pinClock(page);
        await login(page, address);
        await page.evaluate(
          (value) => window.localStorage.setItem('audit_notary_locale', value),
          language,
        );
        await useTheme(page, theme);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByTestId(view).first()).toBeVisible();
        await expectScenario(request, scenario);
        await prepare(page, request, language);
        await shownInScenario(page, request, after, shown);
        await expectNoSeriousViolations(
          page,
          `categories: ${name} (${scenario}, ${theme}, ${language})`,
        );
      });
    }
  }
}

/**
 * The configuration editor, the empty installation and the expired repositories of the start page (UC-OPS-1, UC-OPS-2,
 * UC-OPS-4, UC-OPS-6): the page clean, with the changes of a commit, with each head that is not in force, the violations of
 * a save, a save that was overtaken, saved, refused and asked for the password; the dialogs of a row and of the actions of a
 * right; a person without the right; the way to it from the settings and the start page; the empty installation; the Due list
 * with the expired repositories, the question before a deletion and its two refusals (the Git server that is down, a retention
 * that has not ended; the refusals of a repository that is gone or of a person without the right are the functional suite's). Each is reached on the page after the theme
 * and the language are chosen, which reload it, so what a state needs (a click, a route, a typed text) is done by `prepare`.
 * Both themes, one of each kind in German too, the clock pinned.
 */
const CONFIGURATION_GERMAN = new Set();

/**
 * Marks a state of `CONFIGURATION_STATES` as audited in German too: the mark is on the state itself, so a rename or a removal
 * cannot leave a second list behind.
 *
 * @param state an entry of the table
 * @returns the same entry
 */
function inGermanToo(state) {
  CONFIGURATION_GERMAN.add(state);
  return state;
}

/** Changes a length of time and saves, so that the server answers with what the state holds. */
async function saveChanged(page) {
  await typeMaxAge(page);
  await page.getByTestId('configuration-save').click();
}

/** Opens the question before the deletion of the first expired repository. */
async function askToDelete(page) {
  await reviewDeletion(page);
}

const CONFIGURATION_STATES = [
  inGermanToo([
    'the configuration',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-sheet',
    async () => {},
  ]),
  // The nine settings sections start folded: the page is audited with every section open as well, so that the fields of
  // the sections are audited in both themes and in both languages.
  inGermanToo([
    'the configuration with every section open',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-sheet',
    openAllSections,
  ]),
  inGermanToo([
    'the changes of a commit',
    'config-admin',
    atAddress('7c3a9d1'),
    'configuration-view',
    'configuration-record',
    async () => {},
  ]),
  [
    'the first change of the history',
    'config-admin',
    atAddress('0b9d2e4'),
    'configuration-view',
    'configuration-record',
    async () => {},
  ],
  [
    'a change that is not in the history',
    'config-admin',
    atAddress('0000000'),
    'configuration-view',
    'history-diff',
    async () => {},
  ],
  [
    'a history that cannot be read',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-history',
    async (page) => {
      await refuseRead(page, '**/api/v1/admin/configuration/history', 503, {
        outcome: 'GIT_UNAVAILABLE',
      });
      await page.reload();
    },
  ],
  [
    'a configuration that cannot be read',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'notice',
    async (page) => {
      await refuseRead(page, `**${CONFIGURATION_PATH}`, 503, { outcome: 'GIT_UNAVAILABLE' });
      await page.reload();
    },
  ],
  [
    'a form that is changed',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-save-state',
    async (page) => {
      await typeMaxAge(page);
      await addRepository(page);
    },
  ],
  [
    'the dialog of a repository',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'table--repositories',
    async (page) => {
      await page
        .getByTestId('table--repositories')
        .getByRole('button', { name: 'Edit row 1 of Repositories', exact: true })
        .click();
      await expect(page.locator('dialog[open]')).toBeVisible();
    },
  ],
  inGermanToo([
    'the actions of a right, a dialog inside a dialog',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'table--actions',
    openActionsOfSecondRight,
  ]),
  inGermanToo([
    'a head that broke the rules',
    'config-admin#configuration-rejected-head',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'head-violations',
    async () => {},
  ]),
  [
    'a head that was not signed',
    'config-admin#configuration-rejected-unsigned',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'head-notice',
    async () => {},
  ],
  inGermanToo([
    'a head written by a newer version',
    'config-admin#configuration-newer-version-head',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'save-newer-note',
    async () => {},
  ]),
  [
    'repositories that are not served',
    'config-admin#configuration-repositories-pending',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'repository-states-table',
    async () => {},
  ],
  inGermanToo([
    'the violations of a save',
    'config-admin#configuration-invalid',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'violations',
    saveChanged,
  ]),
  [
    'the violations of the switches of the categories',
    'config-admin#configuration-kind-required',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'violations',
    saveChanged,
  ],
  inGermanToo([
    'a save that another administrator overtook',
    'config-admin#configuration-overtaken',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'overtaken-replaced',
    async (page) => {
      await page.getByTestId('configuration-sheet').waitFor();
      await openSection(page, '/drafts');
      await page.locator('[data-pointer="/drafts/expiry"] input').fill('P3D');
      await page.getByTestId('configuration-save').click();
    },
    'config-admin#configuration-overtaken-reread',
  ]),
  [
    'a save that the Git server cannot take',
    'config-admin#configuration-git-unavailable',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'refusal',
    saveChanged,
  ],
  [
    'a save that changes nothing',
    'config-admin#configuration-saved',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'refusal',
    saveChanged,
  ],
  inGermanToo([
    'a configuration that is saved',
    'config-admin',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'saved-notice',
    saveChanged,
    'config-admin#configuration-saved',
  ]),
  [
    'a configuration back from the confirmation of the identity',
    'config-admin#configuration-step-up',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'waited-notice',
    async (page) => {
      await typeMaxAge(page);
      await page.getByTestId('configuration-save').click();
    },
    'config-admin#configuration-stepped-up',
  ],
  [
    'a save that asks for the password',
    'config-admin#configuration-step-up',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-password',
    async (page) => {
      await confirmByPassword(page);
      await page.reload();
      await expect(page.getByTestId('configuration-sheet')).toBeVisible();
      await saveChanged(page);
    },
    'config-admin#configuration-stepped-up',
  ],
  inGermanToo([
    'a person who may not administer the configuration',
    'workshop',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-no-right',
    async () => {},
  ]),
  [
    'the settings of a configuration administrator',
    'config-admin',
    SETTINGS_ADDRESS,
    'settings-view',
    'settings-configuration-section',
    async () => {},
  ],
  inGermanToo([
    'the empty installation',
    'new-installation',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'head-notice',
    async () => {},
  ]),
  [
    'the empty installation with its first repository',
    'new-installation',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'configuration-save-state',
    (page) => addRepository(page, 'samm-assessments'),
  ],
  [
    'the first save that is invalid',
    'new-installation#first-configuration-invalid',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'violations',
    async (page) => {
      await addRepository(page, 'samm-assessments');
      await page.getByTestId('configuration-save').click();
    },
  ],
  [
    'the empty installation whose only change was rejected',
    'new-installation#first-configuration-rejected-head',
    CONFIGURATION_ADDRESS,
    'configuration-view',
    'save-rejected-note',
    async () => {},
  ],
  inGermanToo([
    'the start page of the empty installation',
    'new-installation',
    '/',
    'due-view',
    'configuration-notice',
    async () => {},
  ]),
  [
    'the start page with a head that is not in force',
    'config-admin#configuration-rejected-head',
    '/',
    'due-view',
    'configuration-notice',
    async () => {},
  ],
  inGermanToo([
    'the start page with the expired repositories',
    'catalog-admin',
    '/',
    'due-view',
    'due-expired-facts',
    async () => {},
  ]),
  inGermanToo([
    'the question before a deletion',
    'catalog-admin',
    '/',
    'due-view',
    'expired-dialog',
    askToDelete,
  ]),
  inGermanToo([
    'a repository that was deleted',
    'catalog-admin',
    '/',
    'due-view',
    'due-deleted',
    async (page) => {
      await askToDelete(page);
      await page.getByTestId('expired-act').click();
    },
    'catalog-admin#repository-deleted',
  ]),
  [
    'a deletion back from the confirmation of the identity',
    'catalog-admin#repository-deletion-step-up',
    '/',
    'due-view',
    'expired-returned',
    async (page) => {
      await askToDelete(page);
      await page.getByTestId('expired-act').click();
    },
    'catalog-admin#repository-deletion-stepped-up',
  ],
  [
    'a deletion that asks for the password',
    'catalog-admin#repository-deletion-step-up',
    '/',
    'due-view',
    'expired-password',
    async (page) => {
      await confirmByPassword(page);
      await page.reload();
      await expect(page.getByTestId('due-list')).toBeVisible();
      await askToDelete(page);
      await page.getByTestId('expired-act').click();
    },
    'catalog-admin#repository-deletion-stepped-up',
  ],
  inGermanToo([
    'a deletion while the Git server is down',
    'catalog-admin#repository-deletion-git-unavailable',
    '/',
    'due-view',
    'expired-failure',
    async (page) => {
      await askToDelete(page);
      await page.getByTestId('expired-act').click();
      await expect(page.getByTestId('expired-failure')).toHaveAttribute('data-kind', 'git');
    },
  ]),
  inGermanToo([
    'a deletion before the retention has ended',
    'catalog-admin',
    '/',
    'due-view',
    'expired-failure',
    async (page) => {
      await listAlso(page, 'isms-incidents-2019', '2026-12-31');
      await page.reload();
      await reviewDeletion(page, 'isms-incidents-2019');
      await page.getByTestId('expired-act').click();
      // The refusal that is audited is the one of a retention that has not ended, and no other.
      await expect(page.getByTestId('expired-failure')).toHaveAttribute('data-kind', 'not-expired');
    },
  ]),
];

for (const theme of ['light', 'dark']) {
  for (const language of ['en', 'de']) {
    for (const state of CONFIGURATION_STATES) {
      const [name, scenario, address, view, shown, prepare, after = scenario] = state;
      if (language === 'de' && !CONFIGURATION_GERMAN.has(state)) continue;
      test(`configuration: ${name} of ${scenario} at ${address} in the ${theme} theme in ${language}`, async ({
        page,
        request,
      }) => {
        await useScenario(request, scenario);
        await pinClock(page);
        await login(page, address.split('?')[0] === '/' ? '/' : address);
        await page.evaluate(
          (value) => window.localStorage.setItem('audit_notary_locale', value),
          language,
        );
        await useTheme(page, theme);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.getByTestId(view).first()).toBeVisible();
        await expectScenario(request, scenario);
        await prepare(page, request, language);
        await shownInScenario(page, request, after, shown);
        await expectNoSeriousViolations(
          page,
          `configuration: ${name} (${scenario}, ${theme}, ${language})`,
        );
      });
    }
  }
}

/** The pages outside the shell: no login, no shell (UC-ACC-1, UC-ACC-2). */
const OUTSIDE_VIEWS = [
  ['local', '/login', 'login-view'],
  ['workshop', '/signed-out', 'signed-out-view'],
  ['login-trouble#idp-unavailable', '/login-problem?reason=idp-unavailable', 'login-problem-view'],
  ['login-trouble#too-many-logins', '/login-problem?reason=too-many-logins', 'login-problem-view'],
  [
    'login-trouble#unknown-transaction',
    '/login-problem?reason=unknown-transaction',
    'login-problem-view',
  ],
  ['login-trouble#recovered', '/login-problem', 'login-problem-view'],
];

for (const theme of ['light', 'dark']) {
  for (const [scenario, address, view, before = async () => {}] of VIEWS) {
    test(`${view} of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await before(page);
      await (scenario === 'local' ? loginLocal : login)(
        page,
        address === '/no/such/view/at/all' ? '/' : address,
      );
      if (address === '/no/such/view/at/all') await page.goto(address);
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectNoSeriousViolations(page, `${view} (${scenario}, ${theme})`);
    });
  }
}

for (const theme of ['light', 'dark']) {
  for (const [scenario, address, view] of OUTSIDE_VIEWS) {
    test(`${view} outside the shell of ${scenario} at ${address} in the ${theme} theme`, async ({
      page,
      request,
    }) => {
      await useScenario(request, scenario);
      await page.goto(address);
      await expect(page.getByTestId(view)).toBeVisible();
      await useTheme(page, theme);
      await expect(page.getByTestId(view)).toBeVisible();
      await expectNoSeriousViolations(page, `${view} (${scenario}, ${theme})`);
    });
  }
}

test('the command palette passes the audit', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  await login(page, '/');
  await page.getByTestId('search-open').click();
  await expect(page.getByTestId('search-input')).toBeVisible();
  await expectNoSeriousViolations(page, 'command palette');
});
