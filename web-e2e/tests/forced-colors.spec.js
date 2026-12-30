import { expect, test } from '@playwright/test';
import { NOTES, loginToDocuments, noteAddress } from './helpers/documents.js';
import { loginToConfiguration, setting, toggleOf } from './helpers/configuration.js';
import { login } from './helpers/login.js';
import { useScenario } from './helpers/mock.js';
import { loginToSamm } from './helpers/samm.js';
import { PAYMENTS, PAYMENTS_2026_Q4 } from './helpers/samm-ids.js';

/**
 * Forced colours (doc/concepts/visual-design.adoc, Accessibility; audit-notary-design §5): the system drops shadows and
 * paints backgrounds in its own colours, so every component that draws a state or the focus with a shadow or a
 * background alone draws it with an outline or a border in a system colour as well. Each check reads the computed style
 * under `forced-colors: active` and compares it with the system colour the page resolves.
 */
test.use({ forcedColors: 'active' });

const ASSESSMENT = `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`;
const PRACTICE = `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`;

/**
 * @param page the page
 * @param keyword a system colour keyword, such as `Highlight`
 * @returns the colour the page resolves the keyword to, as `getComputedStyle` writes it
 */
function systemColour(page, keyword) {
  return page.evaluate((value) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, keyword);
}

/**
 * @param locator the element
 * @param properties the computed properties to read
 * @returns the computed values, by property
 */
function computed(locator, properties) {
  return locator.evaluate(
    (element, names) =>
      Object.fromEntries(names.map((name) => [name, getComputedStyle(element)[name]])),
    properties,
  );
}

/**
 * Asserts the transparent-outline focus: an outline of 2 px, solid, which the system paints in its own colour.
 *
 * @param locator the element that draws the focus
 */
async function expectFocusOutline(locator) {
  const style = await computed(locator, ['outlineStyle', 'outlineWidth']);
  expect(style).toEqual({ outlineStyle: 'solid', outlineWidth: '2px' });
}

test.describe('forced colours on the desktop', () => {
  test('an element that takes the focus without a rule of its own keeps the transparent outline', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await login(page, ASSESSMENT);
    const focusable = await page.evaluateHandle(() => {
      const element = document.createElement('div');
      element.tabIndex = 0;
      element.dataset.testid = 'forced-colours-probe';
      element.append('probe');
      (document.querySelector('main') ?? document.body).append(element);
      return element;
    });
    await page.keyboard.press('Tab');
    await focusable.evaluate((element) => element.focus());
    await expectFocusOutline(page.getByTestId('forced-colours-probe'));
  });

  test('an icon is painted in the forced colour of the link that holds it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await login(page, ASSESSMENT);
    // Chromium knows `preserve-parent-color` (Icon.svelte), so the icon takes the colour the system gives the link; a
    // browser without it keeps the fallback, the colour of plain text.
    const icon = page.locator('.rail a .ui-icon').first();
    await expect(icon).toBeVisible();
    const linkColour = await icon.evaluate(
      (element) => getComputedStyle(element.closest('a') ?? element).color,
    );
    expect(linkColour).toBe(await systemColour(page, 'LinkText'));
    expect(await computed(icon, ['forcedColorAdjust', 'backgroundColor'])).toEqual({
      forcedColorAdjust: 'preserve-parent-color',
      backgroundColor: linkColour,
    });
  });

  test('the segmented control frames the chosen option in the highlight and shows the focus', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await login(page, ASSESSMENT);
    const table = page.getByTestId('maturity-view-table');
    await table.check({ force: true });
    const option = table.locator('xpath=ancestor::label[1]');
    await expect(option).toHaveClass(/segmented__option--chosen/);
    const highlight = await systemColour(page, 'Highlight');
    expect(await computed(option, ['borderTopStyle', 'borderTopColor'])).toEqual({
      borderTopStyle: 'solid',
      borderTopColor: highlight,
    });
    await table.focus();
    await page.keyboard.press('ArrowLeft');
    const seal = page.locator('label.segmented__option:has(input:focus-visible)');
    await expect(seal).toHaveCount(1);
    await expectFocusOutline(seal);
  });

  test('the answer scale marks the chosen answer by a border, apart from the focus outline', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await login(page, PRACTICE);
    const answer = page.getByTestId('answer-sm-a-1-0');
    await answer.check({ force: true });
    const option = answer.locator('xpath=ancestor::label[1]');
    await expect(option).toHaveClass(/scale__option--chosen/);
    // The border colour is transitioned (AnswerScale.svelte), so it is read until it has settled on the highlight: a
    // single read right after the class is set can still see the colour of the unchosen option.
    const highlight = await systemColour(page, 'Highlight');
    await expect(option).toHaveCSS('border-top-color', highlight);
    expect(await computed(option, ['borderTopStyle', 'borderTopWidth', 'borderTopColor'])).toEqual({
      borderTopStyle: 'solid',
      borderTopWidth: '3px',
      borderTopColor: highlight,
    });
    await answer.focus();
    await page.keyboard.press('ArrowRight');
    const focused = page.locator('label.scale__option:has(input:focus-visible)');
    await expect(focused).toHaveCount(1);
    await expectFocusOutline(focused);
  });

  test('the selected row of a list column has an edge of the highlight, and a row shows the focus', async ({
    page,
    request,
  }) => {
    // The catalogs lens shows its list column beside the entries; the selected row is the open catalog.
    await page.setViewportSize({ width: 1600, height: 1000 });
    await useScenario(request, 'workshop');
    await login(page, '/catalogs/team');
    const selected = page.getByTestId('catalog-list').getByTestId('catalog-team');
    await expect(selected).toBeVisible();
    await expect(selected).toHaveAttribute('aria-current', 'page');
    await expect(selected).toHaveClass(/\brow\b/);
    expect(
      await computed(selected, ['borderLeftStyle', 'borderLeftWidth', 'borderLeftColor']),
    ).toEqual({
      borderLeftStyle: 'solid',
      borderLeftWidth: '3px',
      borderLeftColor: await systemColour(page, 'Highlight'),
    });
    await page.keyboard.press('Tab');
    await selected.focus();
    await expectFocusOutline(selected);
  });

  test('a switch draws its thumb in the text colour and, when on, its track in the highlight', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToDocuments(page, noteAddress(NOTES.N3));
    await page.getByTestId('table--actions').getByRole('button', { name: 'Add action' }).click();
    const toggle = page.getByRole('dialog').getByRole('switch', { name: 'Done' });
    await expect(toggle).toBeVisible();
    const track = toggle.locator('.toggle__track');
    const thumb = toggle.locator('.toggle__thumb');
    const [canvasText, highlight, highlightText] = [
      await systemColour(page, 'CanvasText'),
      await systemColour(page, 'Highlight'),
      await systemColour(page, 'HighlightText'),
    ];
    expect(await computed(thumb, ['forcedColorAdjust', 'backgroundColor'])).toEqual({
      forcedColorAdjust: 'none',
      backgroundColor: canvasText,
    });
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    // The track changes its colour with a short transition: the colour it ends at is the one checked.
    await expect
      .poll(async () => (await computed(track, ['backgroundColor'])).backgroundColor)
      .toBe(highlight);
    await expect
      .poll(async () => (await computed(thumb, ['backgroundColor'])).backgroundColor)
      .toBe(highlightText);
    await expectFocusOutline(toggle);
  });

  test('the heading of a folded section of the configuration shows the focus, folded and open', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'config-admin');
    await loginToConfiguration(page);
    const toggle = toggleOf(page, '/drafts');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.focus();
    await expectFocusOutline(toggle);
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(setting(page, '/drafts/expiry').getByRole('textbox')).toBeVisible();
    await expectFocusOutline(toggle);
    // The fields of an open section keep the focus outline too.
    await setting(page, '/drafts/expiry').getByRole('textbox').focus();
    await expectFocusOutline(setting(page, '/drafts/expiry').getByRole('textbox'));
  });
});

test.describe('forced colours on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the bottom bar outlines the active lens in the highlight, as the rail does', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToSamm(page, ASSESSMENT);
    const active = page.locator('.bottom-bar__item--active');
    await expect(active).toHaveCount(1);
    expect(await computed(active, ['outlineStyle', 'outlineWidth', 'outlineColor'])).toEqual({
      outlineStyle: 'solid',
      outlineWidth: '2px',
      outlineColor: await systemColour(page, 'Highlight'),
    });
  });
});
