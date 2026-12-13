import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { CREATE_PATH, NOTES, field, noteAddress, savePath, sentTo } from './helpers/documents.js';
import { acts, clearActs, useScenario } from './helpers/mock.js';
import { login } from './helpers/login.js';

/**
 * The keyboard shortcuts (AUN-WEB-11, doc/concepts/visual-design.adoc, _Keyboard_): one path through the app by the keyboard
 * alone against the profile `workshop` of the mock. The help opens with `?` and passes the audit, the search opens with
 * Cmd/Ctrl+K, a lens is reached with G and the digit of its place on the rail, a document is started with N and created,
 * and a change is saved for everyone with Cmd/Ctrl+S; Escape closes the help and the search. No step uses the mouse:
 * a field is filled and an act is pressed through the keyboard of the page. The integration lane is not targeted: the UI
 * is tested against the scenario mock by decision (ADR-0003).
 */
const LENS = '/categories/test-note';

test('the keyboard alone opens the help and the search, goes to a lens, creates a document and saves it', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await clearActs(request);
  await login(page, '/');
  await expect(page.getByTestId('due-view')).toBeVisible();

  // The help key opens the help, which passes the audit; Escape closes it again.
  await page.keyboard.press('?');
  const help = page.getByTestId('shortcut-help');
  await expect(help).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveAccessibleName('Keyboard shortcuts');
  await expectNoSeriousViolations(page, 'keyboard: the shortcut help');
  // The help was opened by a key, so its first focus, on its close act, is keyboard focus, and the tooltip of the close
  // act shows. The first Escape belongs to the tooltip, which it dismisses while the help stays open; the second belongs
  // to the dialog, which it closes.
  const tooltip = page.locator('dialog[open] [role="tooltip"]:not([hidden])');
  await expect(tooltip).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);

  // The search opens on Cmd/Ctrl+K with the focus in its field, and Escape closes it. No tooltip stands in the way of this
  // Escape: the first focus of the search is its field, not the close act, and no pointer rests on an act.
  await page.keyboard.press('ControlOrMeta+k');
  const search = page.getByTestId('search-input');
  await expect(search).toBeFocused();
  await expect(tooltip).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(search).toBeHidden();

  // G then 6: the sixth entry of the rail, the lens Documents, which opens its only category.
  await page.keyboard.press('g');
  await page.keyboard.press('6');
  await expect(page).toHaveURL(LENS);
  await expect(page.getByTestId('document-list')).toBeVisible();

  // N starts a new document of the only document type.
  await page.keyboard.press('n');
  await expect(page).toHaveURL(`${LENS}/new`);
  await expect(page.getByTestId('new-document-sheet')).toBeVisible();
  await field(page, '/title').getByRole('textbox').fill('Keyboard drill notes');
  await field(page, '/noted').locator('input').fill('2026-11-26T09:30:00');
  const status = field(page, '/status').getByRole('combobox');
  await status.selectOption({ label: 'Open' });
  // The save act is reached by the keyboard from the field last set. The status band of the sheet stands before the record
  // in the page (Sheet.svelte), so the act lies behind the fields above the status: Shift+Tab walks back to it. The walk
  // is bounded, and the focus assertion after it fails when the act was not reached.
  await status.focus();
  const saveAct = page.getByTestId('save-everyone');
  const MAX_TAB_STOPS = 20;
  for (
    let presses = 0;
    presses < MAX_TAB_STOPS &&
    !(await saveAct.evaluate((element) => element === document.activeElement));
    presses += 1
  ) {
    await page.keyboard.press('Shift+Tab');
  }
  await expect(saveAct).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(noteAddress(NOTES.N10));
  await expect(page.getByTestId('document-sheet')).toBeVisible();
  expect(sentTo(await acts(request), CREATE_PATH, 'POST')).toHaveLength(1);

  // A change, saved for everyone with Cmd/Ctrl+S from the field it was typed in.
  await field(page, '/summary').getByRole('textbox').fill('Every act has a key or a Tab stop.');
  await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'draft');
  await page.keyboard.press('ControlOrMeta+s');
  await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'saved');
  const saves = sentTo(await acts(request), savePath(NOTES.N10), 'POST');
  expect(saves).toHaveLength(1);
  expect(saves[0].body.parts.data.fields).toMatchObject({
    '/summary': 'Every act has a key or a Tab stop.',
  });
});
