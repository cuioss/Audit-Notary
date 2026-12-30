import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { acts, clearActs, gotoState, useScenario } from './helpers/mock.js';
import { login } from './helpers/login.js';
import { PAYMENTS, PAYMENTS_2026_Q4, PAYMENTS_2026_Q4_DOCUMENT } from './helpers/samm-ids.js';

/**
 * The SAMM lens (UC-SAMM-1 … UC-SAMM-6): the chain of columns, the maturity seal, the workshop's practice sheet
 * with drafts, saves, conflicts and saves by others (AUN-WEB-5), and the release with step-up (AUN-WEB-6).
 */
const PRACTICE = `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/sm`;
const SAVE = `/api/v1/documents/samm-assessments/${PAYMENTS_2026_Q4_DOCUMENT}/save`;

test('the seal links every practice and the table states the same scores', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`);
  const seal = page.getByTestId('maturity-seal');
  await expect(seal.getByRole('link')).toHaveCount(15);
  await page.getByTestId('maturity-view-table').check({ force: true });
  await expect(page.getByTestId('maturity-table')).toContainText('Strategy and Metrics');
  await page.getByTestId('maturity-table').getByRole('link', { name: 'Threat Assessment' }).click();
  await expect(page).toHaveURL(
    `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/practice/ta`,
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Threat Assessment');
});

test('a lobe of the seal explains its figures under the pointer and on focus, and Escape closes it', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}`);
  const lobe = page.getByTestId('maturity-seal').locator('a[data-practice="sm"]');
  const tip = page.getByTestId('seal-tip-sm');
  const name = await lobe.getAttribute('aria-label');
  await expect(tip).toBeHidden();

  await lobe.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toContainText('Stream A');
  await expect(tip).toContainText('Practice score');
  // The pointer leaves the lobe and the tooltip both: the tooltip closes after its short grace.
  await page.mouse.move(0, 0);
  await expect(tip).toBeHidden();

  await lobe.focus();
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(lobe).toBeFocused();
  // The tooltip describes the lobe; the lobe's name stays what it was.
  await expect(lobe).toHaveAttribute('aria-label', name ?? '');
  await expect(lobe).toHaveAttribute('aria-describedby', (await tip.getAttribute('id')) ?? '');
});

test('a workshop answers with the number keys, keeps a draft and saves for everyone', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await clearActs(request);
  await login(page, PRACTICE);
  await page.getByTestId('answer-sm-a-1-0').focus();
  await page.keyboard.press('4');
  await expect(page.getByTestId('answer-sm-a-1-3')).toBeChecked();
  await expect(page.getByTestId('save-state')).toContainText('Saved for you');
  await page.keyboard.press('j');
  await page.keyboard.press('1');
  await expect(page.getByTestId('answer-sm-a-2-0')).toBeChecked();
  await page.getByTestId('save-everyone').click();
  await expect(page.getByTestId('save-state')).toContainText('Saved for everyone');
  const sent = (await acts(request)).filter((act) => act.path === SAVE);
  expect(sent).toHaveLength(1);
  expect(sent[0].body.parts.sm.fields).toMatchObject({
    'sm-a-1/answer': 1,
    'sm-a-2/answer': 0,
  });
});

test('a local user saves for everyone without a password question, and is asked only when the server demands it', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop#note-release-password');
  await clearActs(request);
  await login(page, PRACTICE);
  await page.getByTestId('answer-sm-a-1-0').check({ force: true });
  await page.getByTestId('save-everyone').click();
  await expect(page.getByTestId('save-state')).toContainText('Saved for everyone');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const bodies = [];
  let demanded = false;
  await page.route(`**${SAVE}`, (route) => {
    bodies.push(route.request().postDataJSON());
    if (demanded) return route.continue();
    demanded = true;
    return route.fulfill({
      status: 403,
      contentType: 'application/json',
      body: JSON.stringify({ outcome: 'STEP_UP_REQUIRED' }),
    });
  });
  await page.getByTestId('answer-sm-a-2-1').check({ force: true });
  await page.getByTestId('save-everyone').click();
  await expect(page.getByRole('dialog')).toContainText('Confirm your identity');
  await page.getByTestId('practice-password').fill('local-password');
  await page.getByTestId('practice-confirm').click();
  await expect(page.getByTestId('save-state')).toContainText('Saved for everyone');
  expect(bodies.map((body) => body.password)).toEqual([undefined, 'local-password']);
  expect(JSON.stringify(await acts(request))).not.toContain('local-password');
});

test('a conflict shows both answers and lets the person decide', async ({ page, request }) => {
  await useScenario(request, 'workshop#conflict');
  await login(page, PRACTICE);
  await page.getByTestId('answer-sm-a-2-1').check({ force: true });
  await page.getByTestId('save-everyone').click();
  await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'conflict');
  const conflict = page.getByTestId('conflict-sm-a-2');
  await expect(conflict).toContainText('Jordan Weber saved');
  await conflict.getByRole('button', { name: 'Take the answer of Jordan Weber' }).click();
  await page.getByTestId('conflict-sm-b-1').getByRole('button', { name: 'Keep mine' }).click();
  await expect(page.getByTestId('save-everyone')).not.toHaveAttribute('aria-disabled', 'true');
});

test('a save by another assessor refreshes the practice and says who saved', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await login(page, PRACTICE);
  await expect(page.locator('.app-shell')).toHaveAttribute('data-stream', 'connected');
  // The stream is open before the practice is read. A read that answers only after the other save has the other save as
  // the first version the sheet sees, and a first version is no save by someone else: nothing is told. The sheet draws its
  // save state once the practice is read.
  await expect(page.getByTestId('save-state')).toBeVisible();
  await gotoState(request, 'saved-by-other');
  await expect(page.getByText('Jordan Weber just saved this practice.').first()).toBeVisible();
  // The other assessor answered sm-b-1 with 0.25 and sm-b-2 with 1 (the fixture of saved-by-other).
  await expect(page.getByTestId('answer-sm-b-1-1')).toBeChecked();
  await expect(page.getByTestId('answer-sm-b-2-3')).toBeChecked();
});

test('a person with the right read only reads the practice', async ({ page, request }) => {
  await useScenario(request, 'read-only');
  await login(page, PRACTICE);
  await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'read-only');
  await expect(page.getByTestId('save-everyone')).toHaveCount(0);
});

test('an approver releases: the identity is confirmed first, then the seal', async ({
  page,
  request,
}) => {
  await useScenario(request, 'release');
  await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`);
  await expect(page.getByTestId('release-act')).toHaveText('Release');
  // The first press answers STEP_UP_REQUIRED and leaves for the step-up address, which returns to the release.
  const stepUp = page.waitForResponse(
    (response) => response.url().includes('/api/v1/releases/') && response.status() === 403,
  );
  const back = page.waitForURL(/\/api\/v1\/auth\/login\?.*step-up=mfa/);
  await page.getByTestId('release-act').click();
  await stepUp;
  await back;
  await expect(page).toHaveURL(`/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`);
  await expect(page.getByTestId('release-act')).not.toHaveAttribute('data-busy', 'true');
  await page.getByTestId('release-act').click();
  await expect(page.getByTestId('release-done')).toContainText('Released as v1');
  await expect(page.getByTestId('release-seal')).toHaveAttribute('data-sealed', 'v1');
  await expectNoSeriousViolations(page, 'release done');
});

test('a local user confirms the release with the password', async ({ page, request }) => {
  await useScenario(request, 'release#wrong-password');
  await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`);
  await expect(page.getByTestId('release-act')).toHaveText('Release');
  await page.getByTestId('release-act').click();
  await page.getByTestId('release-password').fill('wrong');
  await page.getByTestId('release-confirm').click();
  await expect(page.getByRole('dialog')).toContainText('The password is not right');
  await useScenario(request, 'release#password');
  // The dialog may have cleared the field after the wrong password: the person types it again.
  await page.getByTestId('release-password').fill('right');
  await page.getByTestId('release-confirm').click();
  await expect(page.getByTestId('release-done')).toBeVisible();
});

test('the workshop assessor cannot release and is told why', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  await login(page, `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q4}/release`);
  await expect(page.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByText('Releasing needs the approve right.')).toBeVisible();
});
