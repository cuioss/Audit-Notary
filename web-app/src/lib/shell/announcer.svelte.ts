/**
 * The one place where announcements live (doc/concepts/visual-design.adoc, Focus): a polite and an assertive live
 * region that the shell draws from its first render, so that what is written into them later is read out. Only an end
 * state is announced: a save that was kept, a refusal, a count of what a search found; never a state in between.
 *
 * While a modal dialog is open, the page under it is inert and its regions are not read out. A `Dialog` therefore
 * draws regions of its own and enters them as the current scope while it is open (`enterAnnouncementScope`), and leaves
 * the scope when it closes; what is announced meanwhile is said in the regions of the dialog on top. Callers of
 * `announce` need not know where they stand. A text written into a dialog's regions shortly before it closes may not
 * have been read yet when the regions go: it is said again in the scope under it ({@link READ_WINDOW_MS}).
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

/**
 * How long a screen reader is given to read what was written into a region. A scope that is left within this time after
 * a text was written into it has its text said again in the scope under it, because the regions that held it go with the
 * dialog before they may have been read; a text written earlier counts as read and is not said twice.
 */
export const READ_WINDOW_MS = 2000;

/** The scopes, the root first; the last one is where an announcement is said. */
const scopes: AnnouncementRegions[] = [announcements];

/** What is accepted and not yet written, per region: every part is kept until it is written. */
const pending: Record<Region, string[]> = { polite: [], assertive: [] };

/**
 * Who waits for each part that is not yet written, per region: every call of {@link announce} is an owner of its own.
 * A part two producers announced is kept until the last of them took it back.
 */
const owners: Record<Region, Map<string, Set<symbol>>> = {
  polite: new Map(),
  assertive: new Map(),
};

const timers: Record<Region, ReturnType<typeof setTimeout> | undefined> = {
  polite: undefined,
  assertive: undefined,
};

/** The last text written per region: into which scope, and when. */
interface Written {
  scope: AnnouncementRegions;
  parts: string[];
  at: number;
}

const written: Record<Region, Written | undefined> = { polite: undefined, assertive: undefined };

function current(): AnnouncementRegions {
  return scopes.at(-1) ?? announcements;
}

function write(region: Region): void {
  timers[region] = undefined;
  const scope = current();
  scope[region] = pending[region];
  written[region] = { scope, parts: pending[region], at: Date.now() };
  pending[region] = [];
  owners[region].clear();
}

/** Accepts parts of an owner for a region, each text once, and starts the pause when none is running. */
function queue(region: Region, parts: readonly string[], owner: symbol): void {
  for (const part of parts) {
    if (!pending[region].includes(part)) pending[region].push(part);
    const waiting = owners[region].get(part) ?? new Set();
    waiting.add(owner);
    owners[region].set(part, waiting);
  }
  timers[region] ??= setTimeout(() => write(region), ANNOUNCE_DELAY_MS);
}

/** Ends the pause of a region that holds nothing to write. */
function restIfEmpty(region: Region): void {
  if (pending[region].length > 0) return;
  clearTimeout(timers[region]);
  timers[region] = undefined;
}

/** Accepts an announcement and returns its owner, or nothing for an announcement of nothing. */
function accept(text: Announcement, assertive: boolean): { owner: symbol; parts: string[] } | null {
  const region: Region = assertive ? 'assertive' : 'polite';
  const parts = [text].flat().filter((part) => part.trim() !== '');
  current()[region] = [];
  if (parts.length === 0) {
    clearTimeout(timers[region]);
    timers[region] = undefined;
    pending[region] = [];
    owners[region].clear();
    written[region] = undefined;
    return null;
  }
  const owner = Symbol('announcement');
  queue(region, parts, owner);
  return { owner, parts };
}

/**
 * Says an end state through the live regions of the current scope.
 *
 * What another producer announced to the same region within the pause is not dropped: the parts that are still
 * waiting are said together with the new ones, each text once, after the pause that began with the first of them.
 *
 * @param text what is said: a sentence, or several sentences read in order; empty parts are left out. An announcement
 * of nothing empties the region and drops what is still waiting for it, so nothing is said there after the pause
 * @param options `assertive` for what interrupts, such as a refusal; polite otherwise
 */
export function announce(text: Announcement, options: { assertive?: boolean } = {}): void {
  accept(text, options.assertive === true);
}

/**
 * Says an end state as {@link announce} does, for a producer that may leave the page before the pause ends, such as a
 * notice: the act it returns takes back this producer's own parts that still wait. A part another producer announced
 * as well stays for that one, and a part that is written already stays, as it is being read.
 *
 * @param text what is said, as for `announce`
 * @param options `assertive` for what interrupts
 * @returns the act that takes back what still waits of this announcement; taking it twice changes nothing
 */
export function announceOwned(
  text: Announcement,
  options: { assertive?: boolean } = {},
): () => void {
  const region: Region = options.assertive ? 'assertive' : 'polite';
  const accepted = accept(text, options.assertive === true);
  return () => {
    if (!accepted) return;
    for (const part of accepted.parts) {
      const waiting = owners[region].get(part);
      if (!waiting?.delete(accepted.owner) || waiting.size > 0) continue;
      owners[region].delete(part);
      const index = pending[region].indexOf(part);
      if (index >= 0) pending[region].splice(index, 1);
    }
    restIfEmpty(region);
  };
}

/**
 * Takes back a sentence that was accepted and is not yet written, whoever announced it, such as the count of a list
 * that is gone before the pause ends. Other sentences are kept; a sentence that is already written stays, as it is
 * being read. A producer whose sentence another one may share takes back its own part with {@link announceOwned}.
 *
 * @param text the sentence that was announced
 * @param options `assertive` when it was announced as an interruption
 */
export function retract(text: string, options: { assertive?: boolean } = {}): void {
  const region: Region = options.assertive ? 'assertive' : 'polite';
  const index = pending[region].indexOf(text);
  if (index < 0) return;
  pending[region].splice(index, 1);
  owners[region].delete(text);
  restIfEmpty(region);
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
 * says what is still waiting, after what was written into the left scope within the last {@link READ_WINDOW_MS}. The
 * root scope is never left.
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
    const last = written[region];
    if (last?.scope === regions) written[region] = undefined;
    if (!wasCurrent) continue;
    // What the scope under it still says is old: emptied, so that the next text written there is read even when it
    // is the same.
    current()[region] = [];
    if (last?.scope === regions && Date.now() - last.at < READ_WINDOW_MS)
      sayAgain(region, last.parts);
  }
}

/**
 * Says again what a scope held too briefly to be read: it is said first, and what still waits keeps its place after
 * it, with its owners.
 */
function sayAgain(region: Region, parts: readonly string[]): void {
  const later = pending[region];
  pending[region] = [];
  queue(region, parts, Symbol('said again'));
  for (const part of later) {
    if (!pending[region].includes(part)) pending[region].push(part);
  }
}

/** Empties every region and drops what is still waiting to be said: for a new session and for the tests. */
export function clearAnnouncements(): void {
  for (const region of REGIONS) {
    clearTimeout(timers[region]);
    timers[region] = undefined;
    pending[region] = [];
    owners[region].clear();
    written[region] = undefined;
    for (const scope of scopes) scope[region] = [];
  }
}
