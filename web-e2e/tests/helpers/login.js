import { expect } from '@playwright/test';

/**
 * How long the shell may take to draw itself after a full load of a page. A full load (a `goto`, a reload, the return
 * of a login) has the dev server answer every module of the app again, about 700 requests, before the shell draws;
 * on a machine busy with other shards and builds that took longer than the 5 s of an assertion, and the page was still
 * blank (the e2e run of 2026-12-02 20:16, two tests at once). It is a bound for the shell to appear, not a pause: the
 * wait ends as soon as the shell is drawn. A navigation inside the app loads no modules and keeps the default.
 */
export const FULL_LOAD_TIMEOUT = 15_000;

/**
 * Waits for the shell after a full load of a page.
 *
 * @param page the page
 */
export async function expectShell(page) {
  await expect(page.getByTestId('view-title')).toBeVisible({ timeout: FULL_LOAD_TIMEOUT });
}

/**
 * Loads an address of the app as a full load and waits for the shell.
 *
 * @param page the page, already signed in
 * @param address the canonical address
 */
export async function gotoShell(page, address) {
  await page.goto(address);
  await expectShell(page);
}

/**
 * Signs in at the mock (AUN-AUTH-1 emulated) and waits for the shell at the returned address.
 *
 * @param page the page
 * @param address the canonical address to return to
 */
export async function login(page, address = '/') {
  await page.goto(`/api/v1/auth/login?return=${encodeURIComponent(address)}`);
  await expectShell(page);
  await expect(page).toHaveURL(address);
}

/** The test account of the `local` profile (web-mock/README.adoc). */
export const LOCAL_ACCOUNT = { username: 'alex', password: 'local-password' };

/**
 * Logs in at the page of local test accounts (UC-ACC-1) and waits for the shell at the returned address. The start
 * of the login (`/api/v1/auth/login`) sends the browser to the page `/login`.
 *
 * @param page the page
 * @param address the canonical address to return to
 */
export async function loginLocal(page, address = '/') {
  await page.goto(`/login?return=${encodeURIComponent(address)}`);
  await page.getByTestId('login-username').fill(LOCAL_ACCOUNT.username);
  await page.getByTestId('login-password').fill(LOCAL_ACCOUNT.password);
  await page.getByTestId('login-submit').click();
  await expectShell(page);
  await expect(page).toHaveURL(address);
}
