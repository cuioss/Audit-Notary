/**
 * Lets the read of the rail fail. The view of a module without an entry for the person is reached only while the list is
 * not known: with it, the address answers as an unknown one (AUN-WEB-3).
 *
 * @param {import('@playwright/test').Page} page the page, before it is opened
 */
export async function withoutRail(page) {
  await page.route('**/api/v1/rail', (route) => route.abort());
}
