import { waitFor } from '@testing-library/svelte';

/**
 * The notices a view shows, found by their tone. A notice is no live region of its own (the shell's announcer says it),
 * so it has no role a test could ask for: a refusal is a notice of the tone `danger`, any other notice one of the other
 * tones.
 */

const DANGER = '[data-testid="notice"][data-tone="danger"]';
const OTHER = '[data-testid="notice"]:not([data-tone="danger"])';

function all(selector: string, container: ParentNode = document.body): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(selector)];
}

function one(selector: string, container: ParentNode | undefined, what: string): HTMLElement {
  const found = all(selector, container);
  if (found.length !== 1) {
    throw new Error(`Expected one ${what}, found ${found.length}.`);
  }
  return found[0];
}

function atMostOne(
  selector: string,
  container: ParentNode | undefined,
  what: string,
): HTMLElement | null {
  const found = all(selector, container);
  if (found.length > 1) {
    throw new Error(`Expected at most one ${what}, found ${found.length}.`);
  }
  return found[0] ?? null;
}

/** @returns every notice of the tone `danger` in the container */
export function getAllAlerts(container?: ParentNode): HTMLElement[] {
  const found = all(DANGER, container);
  if (found.length === 0) throw new Error('Expected a notice of the tone danger, found none.');
  return found;
}

/** @returns the one notice of the tone `danger` in the container */
export function getAlert(container?: ParentNode): HTMLElement {
  return one(DANGER, container, 'notice of the tone danger');
}

/** @returns the one notice of the tone `danger` in the container, or `null` where there is none */
export function queryAlert(container?: ParentNode): HTMLElement | null {
  return atMostOne(DANGER, container, 'notice of the tone danger');
}

/** @returns the one notice of the tone `danger` in the container, once it is there */
export function findAlert(container?: ParentNode): Promise<HTMLElement> {
  return waitFor(() => getAlert(container));
}

/** @returns the one notice of another tone than `danger` in the container */
export function getStatusNotice(container?: ParentNode): HTMLElement {
  return one(OTHER, container, 'notice of a tone other than danger');
}

/** @returns the one notice of another tone than `danger` in the container, or `null` where there is none */
export function queryStatusNotice(container?: ParentNode): HTMLElement | null {
  return atMostOne(OTHER, container, 'notice of a tone other than danger');
}

/** @returns the one notice of another tone than `danger` in the container, once it is there */
export function findStatusNotice(container?: ParentNode): Promise<HTMLElement> {
  return waitFor(() => getStatusNotice(container));
}
