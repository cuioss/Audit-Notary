/**
 * The notices of a view, found by their tone. A notice is no live region of its own (the shell's announcer says it), so it
 * has no role to ask for: a refusal is a notice of the tone `danger`, any other notice one of the other tones.
 */

/** A notice of the tone `danger`. */
export const DANGER_NOTICE = '[data-testid="notice"][data-tone="danger"]';

/** A notice of another tone than `danger`. */
export const STATUS_NOTICE = '[data-testid="notice"]:not([data-tone="danger"])';

/**
 * A text of a notice, found inside the notices of a scope. A live notice's text is repeated by the shell's announcer
 * (`LiveRegions.svelte`) about 50 ms after it appears, so an unscoped `getByText` of it finds two elements and fails
 * Playwright's strict mode as soon as the announcer has spoken.
 *
 * @param {import('@playwright/test').Page | import('@playwright/test').Locator} scope the page or a part of it
 * @param {string | RegExp} text the text, as `getByText` takes it
 * @param {{ exact?: boolean }} [options] the options of `getByText`
 * @returns {import('@playwright/test').Locator} the text inside a notice of the scope
 */
export function noticeText(scope, text, options) {
  return scope.getByTestId('notice').getByText(text, options);
}
