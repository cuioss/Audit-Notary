/**
 * The one place where announcements live (doc/concepts/visual-design.adoc, Focus): a polite and an assertive live
 * region that the shell draws from its first render, so that what is written into them later is read out. Only an end
 * state is announced: a save that was kept, a refusal, a count of what a search found; never a state in between.
 *
 * While a modal dialog is open, the page under it is inert and its regions are not read out. A `Dialog` therefore
 * draws regions of its own and enters them as the current scope while it is open (`enterAnnouncementScope`), and leaves
 * the scope when it closes; what is announced meanwhile is said in the regions of the dialog on top. Callers of
 * `announce` need not know where they stand.
 */

/** The parts of what an announcement says: one sentence, or several read one after the other. */
export type Announcement = string | readonly string[];

/** The two regions of one scope: what each of them says now. */
export interface AnnouncementRegions {
  polite: string[];
  assertive: string[];
}

type Region = keyof AnnouncementRegions;

const REGIONS: readonly Region[] = ['polite', 'assertive'];

/** What the two regions of the shell say now: the scope at the root of the app. */
export const announcements: AnnouncementRegions = $state({
  polite: [],
  assertive: [],
});

/** The pause between emptying a region and writing into it, so that the same text said twice is read twice. */
export const ANNOUNCE_DELAY_MS = 50;

/** The scopes, the root first; the last one is where an announcement is said. */
const scopes: AnnouncementRegions[] = [announcements];

/** What is accepted and not yet written, per region: every part is kept until it is written. */
const pending: Record<Region, string[]> = { polite: [], assertive: [] };

const timers: Record<Region, ReturnType<typeof setTimeout> | undefined> = {
  polite: undefined,
  assertive: undefined,
};

function current(): AnnouncementRegions {
  return scopes[scopes.length - 1];
}

function write(region: Region): void {
  timers[region] = undefined;
  current()[region] = pending[region];
  pending[region] = [];
}

/**
 * Says an end state through the live regions of the current scope.
 *
 * What another producer announced to the same region within the pause is not dropped: the parts that are still
 * waiting are said together with the new ones, each text once, after the pause that began with the first of them.
 *
 * @param text what is said: a sentence, or several sentences read in order; empty parts are left out, and an
 * announcement of nothing only empties the region
 * @param options `assertive` for what interrupts, such as a refusal; polite otherwise
 */
export function announce(text: Announcement, options: { assertive?: boolean } = {}): void {
  const region: Region = options.assertive ? 'assertive' : 'polite';
  const parts = [text].flat().filter((part) => part.trim() !== '');
  current()[region] = [];
  if (parts.length === 0) return;
  for (const part of parts) {
    if (!pending[region].includes(part)) pending[region].push(part);
  }
  timers[region] ??= setTimeout(() => write(region), ANNOUNCE_DELAY_MS);
}

/** @returns a pair of empty regions for a scope of its own, such as a modal dialog */
export function createAnnouncementRegions(): AnnouncementRegions {
  const regions: AnnouncementRegions = $state({ polite: [], assertive: [] });
  return regions;
}

/**
 * Makes the regions the current scope until they are left: what is announced from now on is said there.
 *
 * @param regions the regions of a modal dialog that has just opened; entering the current scope again changes nothing
 */
export function enterAnnouncementScope(regions: AnnouncementRegions): void {
  if (current() === regions) return;
  leaveAnnouncementScope(regions);
  scopes.push(regions);
}

/**
 * Leaves a scope: its regions are emptied, and when it was the current one, the scope under it is current again and
 * says what is still waiting. The root scope is never left.
 *
 * @param regions the regions of a dialog that closed; regions that are no scope are ignored
 */
export function leaveAnnouncementScope(regions: AnnouncementRegions): void {
  const index = scopes.indexOf(regions);
  if (index <= 0) return;
  const wasCurrent = index === scopes.length - 1;
  scopes.splice(index, 1);
  for (const region of REGIONS) {
    regions[region] = [];
    // What the scope under it still says is old: emptied, so that the next text written there is read even when it
    // is the same.
    if (wasCurrent) current()[region] = [];
  }
}

/** Empties every region and drops what is still waiting to be said: for a new session and for the tests. */
export function clearAnnouncements(): void {
  for (const region of REGIONS) {
    clearTimeout(timers[region]);
    timers[region] = undefined;
    pending[region] = [];
    for (const scope of scopes) scope[region] = [];
  }
}
