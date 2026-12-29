/**
 * Where an address stands in the shell: the entry of the rail it belongs to, the title of the page and the first step of
 * the breadcrumb, and whether the address answers at all. A module that is switched off, or that the user may not read,
 * has no entry, and its addresses answer as an unknown address does
 * (doc/specification/web-app.adoc, AUN-WEB-3), so an address reveals nothing about content the user cannot see.
 */
import { derived, writable, type Readable } from 'svelte/store';
import { hasNoRights } from '../access/access';
import { t } from '../i18n';
import { MODULES, moduleOfRoute } from '../modules/registry';
import {
  CATEGORY_ROUTES,
  isLens,
  lensAddress,
  lensOf,
  parseHref,
  routeTitleKey,
  routesUnder,
  type Address,
} from '../routes';
import { session } from '../stores/app';
import { elementName, railRead } from '../stores/rail';

/**
 * How an address answers: with its view, with nothing yet while the first read of the list says whether its module is
 * there, or as an unknown address.
 */
export type PlaceAnswer = 'view' | 'pending' | 'unknown';

/** The place of an address. */
export interface Place {
  answer: PlaceAnswer;
  /** The id of the entry the address belongs to, a lens or a content element; `null` for none. */
  entry: string | null;
  /** The title of the page. */
  title: string;
  /** The first step of the breadcrumb: its name and its address; `null` where the title stands for itself. */
  root: { name: string; href: string } | null;
}

/**
 * The first segment of the address that the documents view found to name no content element the person can see: one that
 * does not exist, one that is switched off and holds no documents, or one the person may not read. The parser knows no
 * content element, so the view says it once it has read the categories; the address then answers as an unknown one, in
 * the title and the rail as well, and the three cases cannot be told apart. `null` for none.
 */
export const unseenElement = writable<string | null>(null);

/** The start address of the document categories. */
const CATEGORIES_ADDRESS = '/categories';

/**
 * How an address answers. A list that could not be read hides nothing: the view is drawn, and the server decides about
 * its requests. A session without a right is told so by the view in place of every other.
 */
export const answerOf: Readable<(route: string) => PlaceAnswer> = derived(
  [railRead, session],
  ([{ state, list }, current]) =>
    (route: string) => {
      const module = moduleOfRoute(route);
      if (module === null || hasNoRights(current)) return 'view';
      if (list === null) return state === 'failed' ? 'view' : 'pending';
      const offered = list.groups.some((group) =>
        group.entries.some((entry) => entry.source === 'module' && entry.element === module.id),
      );
      return offered ? 'view' : 'unknown';
    },
);

/** The place of an address, in the language of the page; `null` is an address that names no view. */
export const placeOf: Readable<(address: Address | null) => Place> = derived(
  [answerOf, elementName, session, t, unseenElement],
  ([answer, nameOf, current, translate, unseen]) =>
    (address: Address | null) => {
      const unknown: Place = {
        answer: 'unknown',
        entry: null,
        title: translate('error.not-found.title'),
        root: null,
      };
      if (address === null) return unknown;
      const { route, params } = address;
      const module = moduleOfRoute(route);
      const how = answer(route);
      if (how === 'unknown') return unknown;
      if (module !== null) {
        if (how === 'pending') {
          return { answer: how, entry: module.id, title: translate('common.loading'), root: null };
        }
        // The list names no module to a session without a right, so the page is named by what it says.
        if (hasNoRights(current)) {
          return {
            answer: how,
            entry: null,
            title: translate('access.no-rights.page'),
            root: null,
          };
        }
        const name = nameOf(module.id);
        const title = route.endsWith('.release') ? translate(routeTitleKey(route)) : name;
        return { answer: how, entry: module.id, title, root: { name, href: module.address } };
      }
      const title = translate(routeTitleKey(route));
      if (CATEGORY_ROUTES.includes(route)) {
        // The definitions under `/categories` name a category as well, and keep their place.
        const element = !routesUnder('categories').includes(route);
        if (element && params.category !== undefined && params.category === unseen) return unknown;
        const root = { name: translate('lens.categories'), href: CATEGORIES_ADDRESS };
        return { answer: how, entry: params.category ?? null, title, root };
      }
      const lens = lensOf(route);
      const root =
        lens === null ? null : { name: translate(`lens.${lens}`), href: lensAddress(lens) };
      return { answer: how, entry: lens, title, root };
    },
);

/**
 * The name of what the Due list calls the lens of an item: a fixed lens, the document category that the address of the item
 * names, or a module by the word of its addresses.
 */
export const lensName: Readable<(lens: string, address: string | null) => string> = derived(
  [elementName, t],
  ([nameOf, translate]) =>
    (lens: string, address: string | null) => {
      if (isLens(lens)) return translate(`lens.${lens}`);
      if (lens === 'categories') {
        const category = address === null ? null : parseHref(address)?.params.category;
        return category ? nameOf(category) : translate('lens.categories');
      }
      return nameOf(MODULES.find((module) => module.lens === lens)?.id ?? lens);
    },
);
