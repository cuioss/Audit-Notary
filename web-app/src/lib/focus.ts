import { tick } from 'svelte';

/** An element that may take the focus, or a getter that finds it once the page has been drawn again. */
export type FocusTarget = HTMLElement | null | undefined | (() => HTMLElement | null | undefined);

/**
 * Moves the focus after an act that removes or replaces the element that has it (doc/concepts/visual-design.adoc, Focus):
 * waits until the page is drawn again, then focuses the first of the given elements that still stands in the page and
 * takes the focus, else the fallback. An element that cannot take the focus (disabled, hidden or inert) does not end the
 * search: the next one is tried. A getter is called only after the page was drawn, so it finds what now stands in the
 * place of the old element. When none takes the focus, nothing else happens: the focus never falls back to the page by
 * force.
 *
 * @param next the elements that should take the focus, in order of preference
 * @param fallback the element that takes the focus when none of them can
 * @returns the element that holds the focus, or `null`
 */
export async function focusAfter(
  next: FocusTarget | FocusTarget[],
  fallback?: FocusTarget,
): Promise<HTMLElement | null> {
  await tick();
  for (const target of [...[next].flat(), fallback]) {
    const element = typeof target === 'function' ? target() : target;
    if (!element?.isConnected) continue;
    element.focus();
    if (element.ownerDocument.activeElement === element) return element;
  }
  return null;
}

/** The addresses a page opens by itself and has not shown yet. */
const openedByPage = new Set<string>();

/**
 * Says that the page opens `address` by itself, not for an act of the person: a lens that opens its first object on a visit
 * (the first catalog, the only category). The template of columns then leaves the focus where it is, so that on a fresh page
 * the Tab key still starts at the skip link, and says nothing: nobody asked for the change
 * (doc/concepts/visual-design.adoc, Focus and Announcements). Call it right before the navigation to `address`.
 *
 * @param address the address the page is about to open, as the chain of the template names it
 */
export function openingByPage(address: string): void {
  openedByPage.add(address);
}

/**
 * Whether the page opened `address` by itself. The first object that is shown after the mark either is that address or has
 * replaced it (the person went elsewhere before the page's own navigation ended), so the answer is given once and every
 * mark is gone after it: a later visit of the person to the same address takes the focus.
 *
 * @param address the address of the object that is now shown
 * @returns `true` when `openingByPage(address)` was called and has not been taken yet
 */
export function takeOpeningByPage(address: string): boolean {
  const byPage = openedByPage.has(address);
  openedByPage.clear();
  return byPage;
}
