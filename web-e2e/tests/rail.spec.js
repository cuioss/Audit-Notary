import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { useLanguage } from './helpers/documents.js';
import { gotoShell, login } from './helpers/login.js';
import { broadcast, useConfiguration, useScenario } from './helpers/mock.js';
import * as threatAddresses from './helpers/threats.js';

/**
 * The one list of the configuration in its four places (AUN-WEB-3, AUN-WEB-9): the rail, the phone's bar with "More", the
 * command palette and the go-to keys, for a module that is switched off, a document category placed among the modules, a new
 * order while the page is open, a long name and a list that cannot be read.
 */
const READY = [
  ['due', 'Due', '/'],
  ['samm', 'SAMM', '/samm'],
  ['threat-models', 'Threat models', '/threat-models'],
  ['incident-reports', 'Incident reports', '/incident-reports'],
  ['isms', 'ISMS', '/isms'],
  ['test-note', 'Test notes', '/test-note'],
  ['catalogs', 'Catalogs', '/catalogs'],
  ['reports', 'Reports', '/reports'],
  ['settings', 'Settings', '/settings'],
];

/** @returns the entries of the profile `workshop` in the order of the ids */
const inOrder = (...ids) => ids.map((id) => READY.find((entry) => entry[0] === id));

const PLACED = inOrder(
  'due',
  'samm',
  'test-note',
  'threat-models',
  'incident-reports',
  'isms',
  'catalogs',
  'reports',
  'settings',
);

const REORDERED = inOrder(
  'due',
  'test-note',
  'isms',
  'samm',
  'incident-reports',
  'threat-models',
  'catalogs',
  'reports',
  'settings',
);

const WITHOUT_THREAT_MODELS = READY.filter(([id]) => id !== 'threat-models');

/** A name longer than a place of the bar, and in German a word longer than one. */
const LONG_NAME = {
  en: 'Records of processing activities and technical measures',
  de: 'Verzeichnis der Verarbeitungstätigkeiten und technischen Maßnahmen',
};

const names = (entries) => entries.map(([, name]) => name);

/** The links of the rail, below the mark. */
const railLinks = (page) =>
  page.getByRole('navigation', { name: 'Main navigation' }).locator('a[data-testid^="nav-"]');

/** Presses G and the digit of a place, as the go-to keys. */
async function goTo(page, place) {
  await page.keyboard.press('g');
  await page.keyboard.press(String(place));
}

/** Fails unless the rail, the palette and the go-to keys hold the entries, in their order. */
async function expectPlaces(page, entries) {
  await expect(railLinks(page)).toHaveText(names(entries));
  await page.keyboard.press('ControlOrMeta+k');
  const views = page.getByTestId(/^search-result-(?!keys-)/);
  await expect(views).toHaveCount(entries.length);
  for (const [index, [id, name]] of entries.entries()) {
    await expect(views.nth(index)).toHaveAttribute('data-testid', `search-result-${id}`);
    await expect(views.nth(index)).toContainText(name);
    await expect(page.getByTestId(`search-result-keys-${id}`)).toHaveText(`G then ${index + 1}`);
  }
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('search-input')).toBeHidden();
  for (const [index, [id, , address]] of entries.entries()) {
    await goTo(page, index + 1);
    // A view may open its first object at once (the catalogs do), so the address may already go on below the entry's.
    await expect(page).toHaveURL(
      ({ pathname }) => pathname === address || pathname.startsWith(`${address}/`),
    );
    await expect(page.getByTestId(`nav-${id}`)).toHaveAttribute('aria-current', 'page');
  }
}

test('the four places hold the entries of the configuration', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  await login(page, '/settings');
  await expectPlaces(page, READY);
  // The groups of the configuration, and no entry for the document categories as a whole.
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }).getByRole('heading'),
  ).toHaveText(['Work', 'Documents', 'Registers']);
  await expect(page.getByTestId('nav-categories')).toHaveCount(0);
});

test('a module that is switched off is in none of the places, and its addresses answer as unknown ones', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop@module-off');
  await login(page, '/settings');
  await expectPlaces(page, WITHOUT_THREAT_MODELS);
  // Eight entries are left: the ninth digit opens nothing, the eighth the last one.
  await gotoShell(page, '/');
  // Nor does the start page name what is due in the module.
  await expect(page.locator('[data-lens="samm"]').first()).toBeVisible();
  await expect(page.locator('[data-lens="threat-models"]')).toHaveCount(0);
  await goTo(page, 9);
  await expect(page).toHaveURL('/');
  await goTo(page, 8);
  await expect(page).toHaveURL('/settings');
  const asked = [];
  page.on('request', (sent) => {
    if (sent.url().includes('/api/v1/threat-models')) asked.push(sent.url());
  });
  await page.goto('/no/such/address');
  await expect(page.getByTestId('not-found-view')).toBeVisible();
  const unknown = await page.getByRole('main').innerText();
  for (const address of [
    '/threat-models',
    threatAddresses.modelAddress('payment-api', 'checkout-flow'),
    threatAddresses.releaseAddress('payment-api', 'checkout-flow'),
  ]) {
    await gotoShell(page, address);
    await expect(page.getByTestId('not-found-view')).toBeVisible();
    await expect(page).toHaveTitle('Address not found – Audit Notary');
    expect(await page.getByRole('main').innerText()).toBe(unknown);
  }
  expect(asked).toEqual([]);
});

test('a document category stands where the configuration places it, among the modules', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop@category-placed');
  await login(page, '/settings');
  await expectPlaces(page, PLACED);
  await expect(
    page.getByRole('navigation', { name: 'Main navigation' }).getByRole('heading'),
  ).toHaveText(['Work', 'Registers']);
});

test('a new order of the configuration is in the four places without a reload', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await login(page, '/settings');
  await expect(railLinks(page)).toHaveText(names(READY));
  await page.evaluate(() => {
    globalThis.notReloaded = true;
  });
  await useConfiguration(request, 'reordered');
  await broadcast(request, 'configuration-applied', { commit: 'e8b41c6' });
  await expect(railLinks(page)).toHaveText(names(REORDERED));
  await expectPlaces(page, REORDERED);
  expect(await page.evaluate(() => globalThis.notReloaded)).toBe(true);
});

test('a list that cannot be read leaves the fixed lenses, is said once, and is read again on demand', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  let failing = true;
  await page.route('**/api/v1/rail', (route) =>
    failing
      ? route.fulfill({ status: 503, json: { outcome: 'GIT_UNAVAILABLE' } })
      : route.fallback(),
  );
  await login(page, '/');
  await expect(railLinks(page)).toHaveText(['Due', 'Catalogs', 'Reports', 'Settings']);
  const notice = page
    .getByTestId('notice')
    .filter({ hasText: 'The navigation could not be read.' });
  await expect(notice).toHaveCount(1);
  // The view of a module still opens at its address: the server decides about its requests.
  await gotoShell(page, '/samm');
  await expect(page.getByTestId('samm-overview')).toBeVisible();
  failing = false;
  await notice.getByRole('button', { name: 'Try again' }).click();
  await expect(railLinks(page)).toHaveText(names(READY));
  await expect(notice).toHaveCount(0);
});

for (const [language, name, navigation] of [
  ['en', 'Records of processing activities and technical measures', 'Main navigation'],
  ['de', 'Verzeichnis der Verarbeitungstätigkeiten und Schutzmaßnahmen', 'Hauptnavigation'],
]) {
  test(`a long name is drawn whole in the rail (${language})`, async ({ page, request }) => {
    await useScenario(request, 'workshop@long-name');
    await login(page, '/');
    await useLanguage(page, language);
    const rail = page.getByRole('navigation', { name: navigation });
    const entry = rail.getByRole('link', { name, exact: true });
    await expect(entry).toBeVisible();
    const cut = await entry.evaluate((link) => {
      const label = link.querySelector('.rail__label');
      const box = label.getBoundingClientRect();
      const outer = link.closest('nav').getBoundingClientRect();
      return label.scrollWidth > label.clientWidth + 1 || box.right > outer.right;
    });
    expect(cut).toBe(false);
  });
}

test.describe('on the phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [configuration, entries] of [
    ['default', READY],
    ['module-off', WITHOUT_THREAT_MODELS],
    ['category-placed', PLACED],
  ]) {
    test(`the bar holds the first four entries and "More" the others (${configuration})`, async ({
      page,
      request,
    }) => {
      await useScenario(request, `workshop@${configuration}`);
      await login(page, '/');
      const bar = page.locator('a[data-testid^="bottom-nav-"]');
      await expect(bar).toHaveText(names(entries.slice(0, 4)));
      await page.getByTestId('bottom-more').click();
      const more = page.getByRole('dialog').getByRole('link');
      await expect(more).toHaveText(names(entries.slice(4)));
      const last = entries.at(-2);
      await page.getByRole('dialog').getByRole('link', { name: last[1], exact: true }).click();
      await expect(page).toHaveURL(last[2]);
    });
  }

  test('a long name keeps the bar and "More" within the screen', async ({ page, request }) => {
    await useScenario(request, 'workshop@long-name');
    await login(page, '/');
    await page.getByTestId('bottom-more').click();
    await expect(
      page.getByRole('link', { name: 'Records of processing activities and technical measures' }),
    ).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expectNoSeriousViolations(page, 'the long name in "More" (phone)');
  });

  for (const locale of ['en', 'de']) {
    test(`each name of the bar stays in its place, a long one as well (${locale})`, async ({
      page,
      request,
    }) => {
      await useScenario(request, 'workshop');
      await page.route('**/api/v1/rail', async (route) => {
        const answer = await route.fetch();
        const list = await answer.json();
        list.groups[0].entries[1].display.name = LONG_NAME;
        await route.fulfill({ json: list });
      });
      await login(page, '/');
      await useLanguage(page, locale);
      const items = page.locator('a[data-testid^="bottom-nav-"], [data-testid="bottom-more"]');
      await expect(items).toHaveCount(5);
      await expect(items.nth(1)).toHaveText(LONG_NAME[locale]);
      const outside = await items.evaluateAll(
        (all) =>
          all.filter((item) => {
            const text = document.createRange();
            text.selectNodeContents(item.querySelector('span:last-child'));
            const [place, drawn] = [item.getBoundingClientRect(), text.getBoundingClientRect()];
            return drawn.left < place.left || drawn.right > place.right;
          }).length,
      );
      expect(outside).toBe(0);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test('the tooltip of an entry leaves the other entries free', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  await login(page, '/');
  const toggle = page.getByTestId('rail-toggle');
  for (const collapsed of ['false', 'true']) {
    if ((await toggle.getAttribute('aria-pressed')) !== collapsed) await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', collapsed);
    for (const id of ['nav-due', 'nav-isms', 'nav-settings']) {
      await page.getByTestId(id).hover();
      await expect(page.getByTestId(`rail-tip-${id}`)).toBeVisible();
      const covered = await railLinks(page).evaluateAll(
        (all) =>
          all.filter((entry) => {
            const box = entry.getBoundingClientRect();
            const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
            return !entry.contains(document.elementFromPoint(x, y));
          }).length,
      );
      expect(covered, `${id}, collapsed ${collapsed}`).toBe(0);
    }
  }
  // From the entry onto its tooltip: the pointer crosses no gap that would close it.
  const tip = page.getByTestId('rail-tip-nav-isms');
  await page.getByTestId('nav-isms').hover();
  await expect(tip).toBeVisible();
  const from = await page.getByTestId('nav-isms').boundingBox();
  const to = await tip.boundingBox();
  await page.mouse.move(to.x + to.width / 2, from.y + from.height / 2, { steps: 12 });
  await expect(tip).toBeVisible();
});

test('the tooltip of an entry lies over the page and the top bar', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  await login(page, '/');
  await page.getByTestId('rail-toggle').click();
  await page.getByTestId('nav-samm').hover();
  const tooltip = page.getByTestId('rail-tip-nav-samm');
  await expect(tooltip).toBeVisible();
  const covered = await tooltip.evaluate((tip) => {
    const box = tip.firstElementChild.getBoundingClientRect();
    const corners = [
      [box.left + 4, box.top + 4],
      [box.right - 4, box.top + 4],
      [box.left + 4, box.bottom - 4],
      [box.right - 4, box.bottom - 4],
    ];
    return corners.filter(([x, y]) => !tip.contains(document.elementFromPoint(x, y))).length;
  });
  expect(covered).toBe(0);
});
