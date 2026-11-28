/**
 * The risks whose transfer into their threat model is not written yet (rest-api.adoc, Decided Provisionally, points 68 and
 * 76): the first save of a risk made from a threat answered `origin.recorded: false`. The address of the new risk replaces the
 * form, so the answer cannot travel with the page; this store keeps the numbers for the sheet that opens next, which says it in
 * the margin. It lives in the page's memory only: a reload forgets it, and the refusal of the release (`TRANSFER_PENDING`)
 * remains the authority.
 */
import { writable } from 'svelte/store';

const pending = writable<ReadonlySet<string>>(new Set());

/** The numbers of the risks whose transfer is pending. */
export const unrecorded = { subscribe: pending.subscribe };

/**
 * @param id the number of a risk, `R-<n>`
 */
export function markUnrecorded(id: string): void {
  pending.update((set) => new Set(set).add(id));
}

/**
 * @param id the number of a risk, `R-<n>`
 */
export function clearUnrecorded(id: string): void {
  pending.update((set) => {
    const next = new Set(set);
    next.delete(id);
    return next;
  });
}
