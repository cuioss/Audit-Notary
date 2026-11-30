/**
 * The one place where announcements live (doc/concepts/visual-design.adoc, Focus): a polite and an assertive live
 * region that the shell draws from its first render, so that what is written into them later is read out. Only an end
 * state is announced: a save that was kept, a refusal, a count of what a search found; never a state in between.
 *
 * A modal dialog keeps a region of its own (the command palette), because the page under an open modal is inert.
 */

/** The parts of what an announcement says: one sentence, or several read one after the other. */
export type Announcement = string | readonly string[];

/** What the two regions of the shell say now. */
export const announcements: { polite: string[]; assertive: string[] } = $state({
  polite: [],
  assertive: [],
});

/** The pause between emptying a region and writing into it, so that the same text said twice is read twice. */
export const ANNOUNCE_DELAY_MS = 50;

const timers: Record<'polite' | 'assertive', ReturnType<typeof setTimeout> | undefined> = {
  polite: undefined,
  assertive: undefined,
};

/**
 * Says an end state through the shell's live regions.
 *
 * @param text what is said: a sentence, or several sentences read in order; empty parts are left out
 * @param options `assertive` for what interrupts, such as a refusal; polite otherwise
 */
export function announce(text: Announcement, options: { assertive?: boolean } = {}): void {
  const region = options.assertive ? 'assertive' : 'polite';
  const parts = [text].flat().filter((part) => part.trim() !== '');
  clearTimeout(timers[region]);
  announcements[region] = [];
  if (parts.length === 0) return;
  timers[region] = setTimeout(() => {
    announcements[region] = parts;
    timers[region] = undefined;
  }, ANNOUNCE_DELAY_MS);
}

/** Empties both regions and drops what is still waiting to be said: for a new session and for the tests. */
export function clearAnnouncements(): void {
  for (const region of ['polite', 'assertive'] as const) {
    clearTimeout(timers[region]);
    timers[region] = undefined;
    announcements[region] = [];
  }
}
