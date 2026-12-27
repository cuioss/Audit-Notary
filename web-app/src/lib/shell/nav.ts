/**
 * What the shell keeps of the navigation: how many entries the phone's bar holds and whether this browser collapsed the
 * rail. The entries are those of the configuration (`stores/rail.ts`).
 */

/** The number of entries of the phone's bottom bar; the others are behind "More" (AUN-WEB-3). */
export const BOTTOM_COUNT = 4;

/** The storage key of the rail's collapsed state. */
export const RAIL_COLLAPSED_KEY = 'audit_notary_rail_collapsed';

/** @returns whether this browser collapsed the rail */
export function readRailCollapsed(): boolean {
  try {
    return (
      typeof window !== 'undefined' && window.localStorage.getItem(RAIL_COLLAPSED_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

/** @param collapsed whether the rail shows icons only */
export function writeRailCollapsed(collapsed: boolean): void {
  try {
    window.localStorage.setItem(RAIL_COLLAPSED_KEY, String(collapsed));
  } catch {
    // Storage refused: the choice holds for this visit.
  }
}
