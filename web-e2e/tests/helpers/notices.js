/**
 * The notices of a view, found by their tone. A notice is no live region of its own (the shell's announcer says it), so it
 * has no role to ask for: a refusal is a notice of the tone `danger`, any other notice one of the other tones.
 */

/** A notice of the tone `danger`. */
export const DANGER_NOTICE = '[data-testid="notice"][data-tone="danger"]';

/** A notice of another tone than `danger`. */
export const STATUS_NOTICE = '[data-testid="notice"]:not([data-tone="danger"])';
