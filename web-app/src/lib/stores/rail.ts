/**
 * The one list of the rail, the bottom bar, the command palette and the go-to keys (AUN-WEB-3, AUN-WEB-9): the fixed
 * lenses, the switched-on modules and the switched-on document categories the user may read, in the order of the
 * configuration, as `GET /api/v1/rail` answers them. The list is navigation only: the server checks every request for
 * itself.
 */
import { derived, get, writable, type Readable } from 'svelte/store';
import { apiClient, type ApiClient } from '../api/client';
import type { LocalText, RailAnswer, RailEntry, RailSource } from '../api/types';
import { categoryName } from '../documents/categories';
import { currentLocale, humanizeKey, messagesStore, t } from '../i18n';
import { ReadFailures } from '../reads/failures.svelte';
import { checkReturn, LENSES, lensAddress, type Lens } from '../routes';

/** The lens at the foot of the rail. */
const FOOT: Lens = 'settings';

/** One entry of the list, in the language of the page. */
export interface NavItem {
  /** The id of the lens or the content element. */
  id: string;
  source: RailSource;
  /** The address the entry opens. */
  href: string;
  name: string;
  /** The description of the display descriptor; `null` where it has none. */
  description: string | null;
  /** The name of the icon in the app's set; a name outside the set draws none. */
  icon: string | null;
  testId: string;
}

/** One group of the rail. */
export interface NavGroup {
  id: string;
  /** The heading; `null` for the group of the start list, whose name is not known before the first read. */
  name: string | null;
  items: NavItem[];
}

/** The list as the four places read it. */
export interface Nav {
  /** The groups of the rail, without the entry at its foot. */
  groups: NavGroup[];
  /** The entry at the foot of the rail. */
  foot: NavItem | null;
  /** Every entry in rail order, the foot last. */
  items: NavItem[];
}

/** Where the first read of the list is: under way, answered, or failed. */
export type RailState = 'loading' | 'ready' | 'failed';

/** What was read; `list` is `null` until a read answered. */
export interface RailRead {
  state: RailState;
  list: RailAnswer | null;
}

/** The list as last read. */
export const railRead = writable<RailRead>({ state: 'loading', list: null });

/** The number of the latest read, and of the read whose answer the list holds. */
let latest = 0;
let held = 0;

/** The failure of the first read, which the shell says once (`FailedReads`). */
export const railFailures = new ReadFailures<'rail'>({
  rail: { text: 'read.failed.rail', again: () => refreshRail() },
});

/**
 * Reads the list again. An older answer never replaces a newer one. A read that fails while a list is held leaves it as
 * it is, so that no entry vanishes for a moment without connection; the next read of the session asks again.
 *
 * @param client the client
 */
export async function refreshRail(client: ApiClient = apiClient): Promise<void> {
  const read = ++latest;
  try {
    const list = await client.getRail();
    if (read < held) return;
    held = read;
    railRead.set({ state: 'ready', list });
    railFailures.succeed('rail');
  } catch (error) {
    if (read !== latest || get(railRead).list !== null) return;
    railRead.set({ state: 'failed', list: null });
    railFailures.fail('rail', error);
  }
}

/** Forgets the list and every read that is under way: the session may not ask for it (the first login). */
export function clearRail(): void {
  latest += 1;
  held = latest;
  railRead.set({ state: 'loading', list: null });
  railFailures.succeed('rail');
}

/**
 * The list while none is read: the fixed lenses, *Due* and then the last group. The groups carry the ids they have in the
 * delivered configuration and in the server's answer, so that an entry that stays is not drawn anew by the first answer
 * and keeps the focus.
 */
const START_LIST: RailAnswer = {
  groups: [
    { id: 'work', name: '', entries: LENSES.filter((lens) => lens === 'due').map(fixedEntry) },
    {
      id: 'registers',
      name: 'shell.group.registers',
      entries: LENSES.filter((lens) => lens !== 'due').map(fixedEntry),
    },
  ],
};

/** @returns the entry of a fixed lens, as the server answers it */
function fixedEntry(lens: Lens): RailEntry {
  return {
    element: lens,
    source: 'lens',
    display: {
      name: `lens.${lens}`,
      description: `lens.${lens}.description`,
      icon: `lens-${lens}`,
    },
    address: lensAddress(lens),
  };
}

/**
 * @param text a text per language, or the catalogue key of a text of the shell
 * @param locale the language of the page
 * @param translate the catalogue
 * @returns the text, `null` for none
 */
function textOf(
  text: LocalText | string | undefined,
  locale: 'en' | 'de',
  translate: (key: string) => string,
): string | null {
  if (typeof text === 'string') return text === '' ? null : translate(text);
  return text?.[locale] ?? text?.en ?? text?.de ?? null;
}

/** The list the rail, the bottom bar, the command palette and the go-to keys read. */
export const railNav: Readable<Nav> = derived(
  [railRead, currentLocale, t],
  ([{ list }, locale, translate]) => {
    const itemOf = (entry: RailEntry): NavItem => ({
      id: entry.element,
      source: entry.source,
      href: entry.address,
      name: textOf(entry.display.name, locale, translate) ?? humanizeKey(entry.element),
      description: textOf(entry.display.description, locale, translate),
      // The served names are written with `-`, the names of the set with a dot after the family (`uiIcons.ts`).
      icon: entry.display.icon?.replace('-', '.') ?? null,
      testId: `nav-${entry.element}`,
    });
    // An address is the server's and no more than data until it has passed the canonical-address check.
    const groups = (list ?? START_LIST).groups.map((group) => ({
      id: group.id,
      name: textOf(group.name, locale, translate),
      items: group.entries
        .filter((entry) => checkReturn(entry.address) === entry.address)
        .map(itemOf),
    }));
    const items = groups.flatMap((group) => group.items);
    const isFoot = (item: NavItem) => item.source === 'lens' && item.id === FOOT;
    const foot = items.find(isFoot) ?? null;
    const drawn = groups
      .map((group) => ({ ...group, items: group.items.filter((item) => !isFoot(item)) }))
      .filter((group) => group.items.length > 0);
    return {
      groups: drawn,
      foot,
      items: [...drawn.flatMap((group) => group.items), ...(foot ? [foot] : [])],
    };
  },
);

/**
 * The name of a module or a document category: the one of its display descriptor, or, while the list does not hold it (it
 * is read, or could not be read), the one the catalogue has for the category, else the id in words.
 */
export const elementName: Readable<(id: string) => string> = derived(
  [railNav, messagesStore],
  ([{ items }, messages]) =>
    (id: string) =>
      items.find((item) => item.source !== 'lens' && item.id === id)?.name ??
      categoryName(messages, id),
);
