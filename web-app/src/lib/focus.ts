import { tick } from 'svelte';

/** An element that may take the focus, or a getter that finds it once the page has been drawn again. */
export type FocusTarget =
  | HTMLElement
  | null
  | undefined
  | (() => HTMLElement | null | undefined);

/**
 * Moves the focus after an act that removes or replaces the element that has it (doc/concepts/visual-design.adoc, Focus):
 * waits until the page is drawn again, then focuses the first of the given elements that still stands in the page, else
 * the fallback. A getter is called only after the page was drawn, so it finds what now stands in the place of the old
 * element. When neither is in the page, nothing happens: the focus never falls back to the page by force.
 *
 * @param next the elements that should take the focus, in order of preference
 * @param fallback the element that takes the focus when none of them stands in the page any more
 * @returns the element that took the focus, or `null`
 */
export async function focusAfter(
  next: FocusTarget | FocusTarget[],
  fallback?: FocusTarget,
): Promise<HTMLElement | null> {
  await tick();
  for (const target of [...[next].flat(), fallback]) {
    const element = typeof target === 'function' ? target() : target;
    if (element?.isConnected) {
      element.focus();
      return element;
    }
  }
  return null;
}
