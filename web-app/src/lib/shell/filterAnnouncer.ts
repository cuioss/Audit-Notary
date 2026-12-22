/**
 * What a list says of its filters (doc/concepts/visual-design.adoc, Focus): once the person stops changing a filter, the
 * announcer says politely how many rows match, or that none does; a word typed letter by letter is said once, at its end.
 * While the list is read again for the filter (a tag filter of a list the server cut at its limit), nothing is said: the
 * count is said once the answer is in, never a count of the list the filter has already left.
 */
import { announce, retract } from './announcer.svelte';

/** How long the filters rest before the count is said. */
export const FILTER_ANNOUNCE_DELAY_MS = 500;

/** The announcement of one list's filters. */
export interface FilterAnnouncer {
  /** The person changed a filter: the count is said once the filters rest. */
  changed(): void;
  /** The read for the filter came to its end: a count held back meanwhile is said now. */
  settled(): void;
  /** Drops what is still to be said: the list is gone. */
  stop(): void;
}

/**
 * @param text the sentence of the count the list shows now, read when it is said
 * @param pending whether the list is being read again for the filter; never by default
 * @returns the announcement of the list's filters
 */
export function filterAnnouncer(
  text: () => string,
  pending: () => boolean = () => false,
): FilterAnnouncer {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let owed = false;
  /** The count handed to the announcer, which writes it after its own pause: taken back when the list is gone first. */
  let said: string | undefined;
  function say() {
    said = text();
    announce(said);
  }
  return {
    changed() {
      clearTimeout(timer);
      owed = false;
      timer = setTimeout(() => {
        if (pending()) owed = true;
        else say();
      }, FILTER_ANNOUNCE_DELAY_MS);
    },
    settled() {
      if (!owed || pending()) return;
      owed = false;
      say();
    },
    stop() {
      clearTimeout(timer);
      owed = false;
      if (said !== undefined) retract(said);
      said = undefined;
    },
  };
}
