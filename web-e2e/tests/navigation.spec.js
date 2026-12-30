import { expect, test } from '@playwright/test';
import { useScenario } from './helpers/mock.js';
import { expectRingWhole } from './helpers/focus-ring.js';
import { FULL_LOAD_TIMEOUT, login, loginLocal } from './helpers/login.js';
import { useLanguage } from './helpers/documents.js';
import {
  PAYMENTS,
  PAYMENTS_2025_Q4,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q2_DOCUMENT,
  PAYMENTS_2026_Q4,
} from './helpers/samm-ids.js';

/**
 * AUN-WEB-3: the entries of the rail, one canonical address per view, and a reload restores it. The four places of the list and
 * their order are in `rail.spec.js`.
 */
const NOTE = '01JZ8W1E3G5J7M9P1R3T5X7Z9B';
const POLICY = '01JZB1C3E5G7J9M1P3R5T7W9Y2';

// [address, view, lens in the breadcrumb, page title]
const ADDRESSES = [
  ['/', 'due-view', 'Due', 'Due'],
  ['/samm', 'samm-view', 'SAMM', 'SAMM'],
  [
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`,
    'samm-view',
    'SAMM',
    'SAMM',
  ],
  // The forms of the SAMM completion: `new` is reserved in the place of a scope and of an assessment.
  ['/samm/scope/new', 'samm-view', 'SAMM', 'SAMM'],
  ['/samm/scope/shop/assessment/new', 'samm-view', 'SAMM', 'SAMM'],
  [
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`,
    'release-view',
    'SAMM',
    'Release',
  ],
  ['/threat-models', 'threat-models-view', 'Threat models', 'Threat models'],
  ['/threat-models/service/payment-api', 'threat-models-view', 'Threat models', 'Threat models'],
  [
    '/threat-models/service/report-scheduler/model/new',
    'threat-models-view',
    'Threat models',
    'Threat models',
  ],
  [
    '/threat-models/service/payment-api/model/checkout-flow',
    'threat-models-view',
    'Threat models',
    'Threat models',
  ],
  [
    '/threat-models/service/payment-api/model/checkout-flow?at=v1',
    'threat-models-view',
    'Threat models',
    'Threat models',
  ],
  [
    '/threat-models/service/payment-api/model/checkout-flow/release',
    'release-view',
    'Threat models',
    'Release',
  ],
  ['/incident-reports', 'incidents-view', 'Incident reports', 'Incident reports'],
  ['/incident-reports/year/2026', 'incidents-view', 'Incident reports', 'Incident reports'],
  [
    '/incident-reports/year/2026/incident/01JZ9T4M6Q8S0V2X4B6D8F0H2K',
    'incidents-view',
    'Incident reports',
    'Incident reports',
  ],
  [
    '/incident-reports/year/2026/incident/01JZ9T4M6Q8S0V2X4B6D8F0H2K?stage=notifications',
    'incidents-view',
    'Incident reports',
    'Incident reports',
  ],
  [
    '/incident-reports/year/2026/incident/01JZ8M3N5P7R9T1V3X5Z7B9D1F?at=v1',
    'incidents-view',
    'Incident reports',
    'Incident reports',
  ],
  // The form of a new incident.
  ['/incident-reports/year/2026/new', 'incidents-view', 'Incident reports', 'Incident reports'],
  // The risk register of the lens ISMS: the list, a risk and an earlier release of it, a new risk (alone and from a gap), the
  // release and the comparison of two releases.
  ['/isms/risk', 'risks-view', 'ISMS', 'ISMS'],
  ['/isms/risk/R-012', 'risks-view', 'ISMS', 'ISMS'],
  ['/isms/risk/R-004?at=v1', 'risks-view', 'ISMS', 'ISMS'],
  ['/isms/risk/new', 'risks-view', 'ISMS', 'ISMS'],
  [
    `/isms/risk/new?origin=${encodeURIComponent(`samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#sm`)}`,
    'risks-view',
    'ISMS',
    'ISMS',
  ],
  ['/isms/risk/R-018/release', 'release-view', 'ISMS', 'Release'],
  ['/isms/risk/R-004/compare?from=v2&to=v3', 'document-compare-view', 'ISMS', 'ISMS'],
  ['/isms', 'isms-view', 'ISMS', 'ISMS'],
  ['/isms/documents', 'isms-view', 'ISMS', 'ISMS'],
  ['/isms/policy', 'isms-view', 'ISMS', 'ISMS'],
  ['/isms/new', 'isms-view', 'ISMS', 'ISMS'],
  ['/isms/policy/new', 'isms-view', 'ISMS', 'ISMS'],
  [`/isms/policy/${POLICY}`, 'isms-view', 'ISMS', 'ISMS'],
  [`/isms/policy/${POLICY}?at=v1`, 'isms-view', 'ISMS', 'ISMS'],
  [`/isms/policy/${POLICY}/compare?from=v2&to=v3`, 'document-compare-view', 'ISMS', 'ISMS'],
  [`/isms/policy/${POLICY}/release`, 'release-view', 'ISMS', 'Release'],
  // The generic documents lens (rest-api.adoc, The Generic Documents Lens). `/categories` is no entry here: with one
  // category the lens opens it in place of this address (the test below).
  ['/test-note', 'documents-view', 'Documents', 'Documents'],
  ['/test-note/note/new', 'documents-view', 'Documents', 'Documents'],
  [`/test-note/note/${NOTE}`, 'documents-view', 'Documents', 'Documents'],
  [`/test-note/note/${NOTE}?at=v1`, 'documents-view', 'Documents', 'Documents'],
  [`/test-note/note/${NOTE}/release`, 'release-view', 'Documents', 'Release'],
  ['/catalogs/team/payments', 'catalogs-view', 'Catalogs', 'Catalogs'],
  // The lens Reports: the dashboard and the four reports; the generic `/reports/{report}` is no report (below).
  ['/reports', 'reports-view', 'Reports', 'Reports'],
  ['/reports/samm-trend', 'samm-trend-view', 'Reports', 'Reports'],
  [`/reports/samm-trend?scope=${PAYMENTS}`, 'samm-trend-view', 'Reports', 'Reports'],
  [
    `/reports/samm-compare?scope=${PAYMENTS}&from=${PAYMENTS_2025_Q4}&to=${PAYMENTS_2026_Q2}`,
    'samm-compare-view',
    'Reports',
    'Reports',
  ],
  ['/reports/threat-evaluation', 'threat-evaluation-view', 'Reports', 'Reports'],
  ['/reports/risk-register?as-of=2026-03-01', 'risk-register-view', 'Reports', 'Reports'],
  ['/settings', 'settings-view', 'Settings', 'Settings'],
];

test.beforeEach(async ({ request }) => {
  await useScenario(request, 'workshop');
});

for (const [address, view, lens, title] of ADDRESSES) {
  test(`${address} opens and reloads into the same view`, async ({ page }) => {
    await login(page, address);
    await expect(page.getByTestId(view)).toBeVisible();
    await expect(page.getByTestId('view-title')).toHaveText(lens);
    await page.reload();
    await expect(page).toHaveURL(address);
    await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
    await expect(page).toHaveTitle(`${title} – Audit Notary`);
  });
}

// The definitions of the categories (UC-KND-2 to UC-KND-4) are for a category administrator: [address, view, page title].
const DEFINITION_ADDRESSES = [
  ['/categories', 'documents-view', 'Documents'],
  ['/categories/test-note/edit', 'definition-view', 'Documents'],
  ['/categories/test-note/edit?file=note%2Fschema.json', 'definition-view', 'Documents'],
  ['/categories/samm/edit', 'definition-view', 'Documents'],
  ['/categories/test-note/activate', 'activation-view', 'Documents'],
];

for (const [address, view, title] of DEFINITION_ADDRESSES) {
  test(`${address} opens and reloads into the same view for a category administrator`, async ({
    page,
    request,
  }) => {
    await useScenario(request, 'category-admin');
    await login(page, address);
    await expect(page.getByTestId(view)).toBeVisible();
    await expect(page.getByTestId('view-title')).toHaveText('Documents');
    await page.reload();
    await expect(page).toHaveURL(address);
    await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
    await expect(page).toHaveTitle(`${title} – Audit Notary`);
  });
}

// The configuration editor (UC-OPS-6) is for a configuration administrator: [address, view, page title]. The lens is the
// settings; the query `at` names the change of the history whose differences are shown.
const CONFIGURATION_ADDRESSES = [
  ['/settings/configuration', 'configuration-view', 'Configuration'],
  ['/settings/configuration?at=7c3a9d1', 'configuration-view', 'Configuration'],
];

for (const [address, view, title] of CONFIGURATION_ADDRESSES) {
  test(`${address} opens and reloads into the same view for a configuration administrator`, async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await login(page, address);
    await expect(page.getByTestId(view)).toBeVisible();
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
    // The page names itself, and the settings are the way back, as for the entry of the person.
    const crumbs = page.getByRole('navigation', { name: 'You are here' });
    await expect(page.getByTestId('view-title')).toHaveText('Settings');
    await expect(crumbs.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText('Configuration');
    await expect(page.getByTestId('nav-settings')).toHaveAttribute('aria-current', 'page');
    await page.reload();
    await expect(page).toHaveURL(address);
    await expect(page.getByTestId(view)).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
    await expect(page.getByTestId('configuration-sheet')).toBeVisible();
    await expect(page).toHaveTitle(`${title} – Audit Notary`);
  });
}

test('the address of the editor is the same view, with its sentence, for a person who may not administer the configuration', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await login(page, '/settings/configuration');
  await expect(page.getByTestId('configuration-view')).toBeVisible();
  await expect(page.getByTestId('configuration-no-right')).toBeVisible();
  await expect(page).toHaveTitle('Configuration – Audit Notary');
  await expect(
    page.getByRole('navigation', { name: 'You are here' }).getByRole('link', { name: 'Settings' }),
  ).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL('/settings/configuration');
  await expect(page.getByTestId('configuration-no-right')).toBeVisible({
    timeout: FULL_LOAD_TIMEOUT,
  });
});

test('the editor keeps its change when the history is chosen, ignores a name it does not admit and does not find a name given twice', async ({
  page,
  request,
}) => {
  await useScenario(request, 'config-admin');
  await login(page, '/');
  await page.goto('/settings/configuration?at=7c3a9d1&utm_source=mail');
  await expect(page.getByTestId('configuration-record')).toBeVisible();
  await expect(page.getByTestId('history-7c3a9d1')).toContainText('Shown below');
  await page.goto('/settings/configuration?at=7c3a9d1&at=d41c7a9');
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  await page.goto('/settings/configurations');
  await expect(page.getByTestId('configuration-view')).toHaveCount(0);
});

test('a login with the identity provider returns to the editor with its query', async ({
  page,
  request,
}) => {
  await useScenario(request, 'config-admin');
  const address = '/settings/configuration?at=d41c7a9';
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId('configuration-record')).toBeVisible();
});

test('a name the editor does not admit is ignored, and a name given twice is not found', async ({
  page,
  request,
}) => {
  await useScenario(request, 'category-admin');
  await login(page, '/');
  await page.goto('/categories/test-note/edit?file=kinds.yaml&utm_source=mail');
  await expect(page.getByTestId('definition-view')).toBeVisible();
  await expect(page.getByTestId('file-kinds.yaml')).toHaveAttribute('aria-current', 'page');
  await page.goto('/categories/test-note/edit?file=kinds.yaml&file=category.yaml');
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  await page.goto('/categories/test-note/activate?file=kinds.yaml');
  await expect(page.getByTestId('activation-view')).toBeVisible();
});

test('the documents lens opens its only category in place of /categories', async ({ page }) => {
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent('/categories')}`);
  await expect(page).toHaveURL('/test-note');
  await expect(page.getByTestId('document-list')).toBeVisible();
});

test('the rail offers the entries of the configuration and marks the current one', async ({
  page,
}) => {
  await login(page, '/');
  const rail = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(rail.getByRole('link')).toHaveText([
    'Audit Notary',
    'Due',
    'SAMM',
    'Threat models',
    'Incident reports',
    'ISMS',
    'Test notes',
    'Catalogs',
    'Reports',
    'Settings',
  ]);
  await page.getByTestId('nav-incident-reports').click();
  await expect(page).toHaveURL('/incident-reports');
  await expect(page.getByTestId('nav-incident-reports')).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL('/');
});

/*
 * The user in the top bar is one link to the own entry: the avatar and the name at the width of a desk, the avatar alone on a
 * phone. While the entry is shown the link is the current page.
 */
for (const { width, height, name } of [
  { width: 1440, height: 900, name: true },
  { width: 390, height: 844, name: false },
]) {
  test.describe(`the user in the top bar at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    test('opens the own entry and marks the link as the current page', async ({ page }) => {
      await login(page, '/');
      await expect(page.getByTestId('due-view')).toBeVisible();
      const link = page.getByRole('link', { name: 'Your entry, signed in as Alex Example' });
      await expect(link).toBeVisible();
      await expect(link).not.toHaveAttribute('aria-current');
      if (name) await expect(link.getByText('Alex Example', { exact: true })).toBeVisible();
      else await expect(link.getByText('Alex Example', { exact: true })).toBeHidden();
      await link.click();
      await expect(page).toHaveURL('/settings/profile');
      await expect(page.getByTestId('profile-view')).toBeVisible();
      await expect(link).toHaveAttribute('aria-current', 'page');
    });

    test('names the link to the own entry in German', async ({ page }) => {
      await login(page, '/');
      await expect(page.getByTestId('due-view')).toBeVisible();
      await useLanguage(page, 'de');
      const link = page.getByRole('link', { name: 'Ihr Eintrag, angemeldet als Alex Example' });
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL('/settings/profile');
      await expect(page.getByTestId('profile-view')).toBeVisible();
      await expect(link).toHaveAttribute('aria-current', 'page');
    });
  });
}

/**
 * The height of the shell (tokens.css, `--bar-height`; AppShell and NavRail, `100dvh`): at 1024 px the rail is as high
 * as the window, the shell at least as high, and the top bar 56 px.
 */
test.describe('the shell at 1024 px', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('fills the height of the window and keeps the top bar at 56 px', async ({ page }) => {
    await login(page, '/');
    const rail = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(rail).toBeVisible();
    // The sizes are read again until the layout has settled: under load the first read can come before the last style.
    const sizes = () =>
      page.evaluate(() => {
        const height = (selector) =>
          document.querySelector(selector)?.getBoundingClientRect().height ?? 0;
        return {
          window: innerHeight,
          shellFillsTheWindow: height('.app-shell') >= innerHeight - 0.5,
          rail: Math.round(height('nav.rail')),
          bar: Math.round(height('.top-bar')),
        };
      });
    await expect
      .poll(sizes)
      .toEqual({ window: 768, shellFillsTheWindow: true, rail: 768, bar: 56 });
  });

  /*
   * A reader's default font of 32 px (the root font size; base.css sets it as 100 %): the search and the sign-out need
   * about 66 px, more than the least height of 56 px. The bar grows around them, and the scroll padding and the sticky
   * status of a sheet stand clear of the height it really has (shell/barHeight.ts).
   */
  test('grows the top bar around its controls at a 32 px default font', async ({ page }) => {
    await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`);
    await expect(page.getByTestId('sign-out')).toBeVisible();
    // The status of the sheet is measured below, and the shell is drawn before the sheet is read.
    await expect(page.locator('.sheet__status')).toBeVisible();
    await page.evaluate(() => document.documentElement.style.setProperty('font-size', '32px'));
    const geometry = () =>
      page.evaluate(() => {
        const bar = document.querySelector('.top-bar').getBoundingClientRect();
        const status = document.querySelector('.sheet__status');
        return {
          top: bar.top,
          bottom: bar.bottom,
          height: bar.height,
          controls: ['search-open', 'sign-out'].map((id) => {
            const box = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect();
            return { id, top: box.top, bottom: box.bottom, height: box.height };
          }),
          padding: parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop),
          sticky: status ? parseFloat(getComputedStyle(status).top) : null,
        };
      });
    await expect.poll(async () => (await geometry()).height).toBeGreaterThan(66);
    const drawn = await geometry();
    expect(drawn.top).toBeGreaterThanOrEqual(0);
    for (const control of drawn.controls) {
      expect(control.height, control.id).toBeGreaterThan(60);
      expect(control.top, control.id).toBeGreaterThanOrEqual(drawn.top - 0.5);
      expect(control.bottom, control.id).toBeLessThanOrEqual(drawn.bottom + 0.5);
    }
    await expect.poll(async () => (await geometry()).padding).toBeCloseTo(drawn.height, 0);
    expect(drawn.sticky).not.toBeNull();
    await expect.poll(async () => (await geometry()).sticky).toBeCloseTo(drawn.height, 0);
  });
});

test('the search opens a view', async ({ page }) => {
  await login(page, '/');
  await page.keyboard.press('Control+k');
  await page.getByTestId('search-input').fill('thre');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/threat-models');
});

test('the due list leads to the document address', async ({ page }) => {
  await login(page, '/');
  const first = page.getByTestId('due-list').getByRole('link').first();
  const href = await first.getAttribute('href');
  await first.click();
  await expect(page).toHaveURL(href);
});

test('an unknown address answers with the not-found view', async ({ page }) => {
  await login(page, '/');
  await page.goto('/no/such/view/at/all');
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  await page.getByRole('link', { name: 'Go to Due' }).click();
  await expect(page.getByTestId('due-view')).toBeVisible();
});

test('an address no grammar reads, or of an element the configuration does not have, is not found, and nothing redirects', async ({
  page,
}) => {
  await login(page, '/samm');
  for (const address of [
    '/incidents',
    '/incidents/2026',
    '/incidents/2026/01JZ9T4M6Q8S0V2X4B6D8F0H2K',
    '/incidents/2026/01JZ9T4M6Q8S0V2X4B6D8F0H2K/release',
    '/incidents/2026/new',
    '/incident-reports/2026',
    '/incident-reports/year/abc',
    '/incident-reports/year/20261/new',
    '/samm/payments/2026-q4',
    '/samm/payments',
    '/threat-models/payment-api',
    '/threat-models/payment-api/checkout-flow',
    '/threat-models/payment-api/checkout-flow/release',
    '/threat-models/payment-api/new',
    '/threat-models/service/payment-api/model/new/release',
    '/samm/scope/payments/target/sm',
  ]) {
    await page.goto(address);
    await expect(page.getByTestId('not-found-view')).toBeVisible();
    await expect(page).toHaveURL(address);
  }
});

for (const [name, addresses] of [
  [
    'the documents',
    [
      `/isms/documents/${POLICY}`,
      `/isms/documents/${POLICY}/release`,
      `/isms/documents/${POLICY}/compare`,
      '/isms/documents/new',
      '/isms/nonsense',
      '/isms/policy/new/release',
      `/isms/audit-report/${POLICY}`,
    ],
  ],
  [
    'the risks',
    [
      '/isms/risks',
      '/isms/risks/new',
      '/isms/risks/r-018',
      '/isms/risks/r-018/release',
      '/isms/risk/new/release',
      '/isms/risk/r-018',
      '/isms/risk/r-018/release',
    ],
  ],
]) {
  test(`an address of the ISMS in its earlier form, of a type or a number it does not have or below a new one is not found, and nothing redirects: ${name}`, async ({
    page,
  }) => {
    await login(page, '/samm');
    for (const address of addresses) {
      await page.goto(address);
      await expect(page.getByTestId('not-found-view')).toBeVisible();
      await expect(page).toHaveURL(address);
    }
  });
}

test('the generic address of the lens Reports is no report', async ({ page }) => {
  await login(page, '/reports');
  await page.goto('/reports/trends');
  await expect(page.getByTestId('not-found-view')).toBeVisible();
});

test('a name an address does not admit is ignored, a bad value of one it admits is not found', async ({
  page,
}) => {
  await login(page, '/');
  await page.goto(`/test-note/note/${NOTE}?at=v1&utm_source=mail`);
  await expect(page.getByTestId('document-sheet')).toBeVisible();
  await page.goto(`/test-note/note/${NOTE}?at=latest`);
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  await page.goto(`/test-note/note/${NOTE}?at=v1&at=v2`);
  await expect(page.getByTestId('not-found-view')).toBeVisible();
});

test('a login with the identity provider returns to the address with its query', async ({
  page,
}) => {
  const address = `/test-note/note/${NOTE}?at=v1`;
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId('document-sheet')).toBeVisible();
});

test('a login with a query the address does not admit returns to the start page', async ({
  page,
}) => {
  await page.goto(
    `/api/v1/auth/login?return=${encodeURIComponent(`/test-note/note/${NOTE}?at=v1&x=1`)}`,
  );
  await expect(page).toHaveURL('/');
  await expect(page.getByTestId('due-view')).toBeVisible();
});

test('the login page of local test accounts returns to the address with its query', async ({
  page,
  request,
}) => {
  await useScenario(request, 'local');
  const address = `/test-note/note/${NOTE}?at=4be0c3a`;
  await loginLocal(page, address);
  // The profile `local` has no category, so the address is kept and the lens says it is not found.
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(address);
  await expect(page.getByTestId('not-found-view')).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
});

/**
 * The first list column of a chain of levels scrolls by itself (`TriagePage.svelte`), so it clips what stands past its
 * edges: the focus ring of a row reaches 4 px past the row, and the column keeps that room at its start (UA-110). Read on
 * a desktop with a mouse, where a row has no padding of a touch target around it, at the widths with two and three
 * columns.
 */
for (const [width, height] of [
  [1440, 900],
  [1024, 768],
]) {
  test.describe(`the focus ring of a row in the first list column at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const [lens, address] of [
      ['the years of the incidents', '/incident-reports/year/2026'],
      ['the registers of the ISMS', '/isms/risk'],
      ['the catalogs', '/catalogs/service'],
    ]) {
      test(`is drawn whole for ${lens}`, async ({ page, request }) => {
        await useScenario(request, 'workshop');
        await login(page, address);
        const column = page.locator('.triage__column--list').first();
        await expect(column).toBeVisible();
        const controls = column.locator('a[href], button');
        await expect(controls.first()).toBeVisible();
        // The act of the column can stand before the rows of its read.
        await expect.poll(() => controls.count()).toBeGreaterThan(1);
        const count = Math.min(await controls.count(), 6);
        for (let index = 0; index < count; index += 1) {
          await expectRingWhole(page, controls.nth(index));
        }
      });
    }
  });
}
