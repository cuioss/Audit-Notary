/**
 * The address model of the web app (AUN-WEB-3): one canonical address per object kind, and reloading an
 * address restores the same view.
 *
 * The addresses of the fixed lenses and the one form of every other address, `/<element>/<type>/<id>`, are data,
 * `META-INF/audit-notary/canonical-addresses.json`, shared with the server's check of the login's `return` (AUN-AUTH-1)
 * and with the mock server. One parser reads every address: it knows no types, finds the content element by the first
 * segment and hands the rest to the element's grammar, a module's of the module registry (`modules/grammar.ts`) or the
 * generic one of a document category.
 */
import canonical from '../main/resources/META-INF/audit-notary/canonical-addresses.json';
import { CATEGORY_GRAMMAR, MODULE_GRAMMARS, type ElementAddress } from './modules/grammar';

export { CATEGORY_GRAMMAR };

/**
 * The fixed lenses, which every installation has, in rail order; the {@link Lens} type derives from it. The modules and the
 * document categories are content elements of the configuration (`stores/rail.ts`).
 */
export const LENSES = ['due', 'catalogs', 'reports', 'settings'] as const;

/** A fixed lens (AUN-WEB-3). */
export type Lens = (typeof LENSES)[number];

/**
 * An address: the route id of `canonical-addresses.json`, the values of its placeholders and, when the address
 * carries any, the values of the query names it admits (doc/specification/rest-api.adoc, Allowed Queries of an
 * Address). `query` is absent for an address without a query value.
 */
export interface Address {
  route: string;
  params: Record<string, string>;
  query?: Record<string, string>;
}

interface CompiledAddress {
  route: string;
  pattern: string;
  names: string[];
  regex: RegExp;
  /** The query names the address admits, in the order they are written. */
  query: readonly string[];
}

/** The one form of an address that is no address of a fixed lens (`rule` of `canonical-addresses.json`). */
interface CanonicalRule {
  /** The pattern of a type, the first segment of a pair. */
  type: string;
  /** The pattern of an id, the second segment of a pair. */
  id: string;
  /** The most pairs an address nests. */
  nesting: number;
  /** The first segments that are no content element, beside those of the listed addresses. */
  reserved: string[];
  /** The query names an address of the form admits. */
  query: readonly string[];
}

interface CanonicalFile {
  /** The longest `return` of a login. */
  maxLength?: number;
  rule?: CanonicalRule;
  segment: string;
  params: Record<string, string>;
  /** The value pattern of every query name an address may admit. */
  queries?: Record<string, string>;
  addresses: { route: string; pattern: string; query?: string[] }[];
  /**
   * The addresses shown without the shell: routed by the web app, never a valid `return` of a login
   * (doc/specification/rest-api.adoc, Addresses Outside the Shell).
   */
  outsideShell?: { route: string; pattern: string; query?: string[] }[];
}

const PLACEHOLDER = /\{([a-z][a-z0-9]*)\}/g;

/**
 * Compiles the address patterns of one section of the file.
 *
 * @param file the content of `canonical-addresses.json`
 * @param section the section: `addresses`, the canonical addresses, or `outsideShell`
 * @returns the addresses in file order, each with an anchored expression
 */
export function compileAddresses(
  file: CanonicalFile,
  section: 'addresses' | 'outsideShell' = 'addresses',
): CompiledAddress[] {
  return (file[section] ?? []).map(({ route, pattern, query }) => {
    const names: string[] = [];
    const source = pattern.replace(PLACEHOLDER, (_, name: string) => {
      names.push(name);
      return `(${file.params[name] ?? file.segment})`;
    });
    // The patterns come from the bundled file, not from input.
    // eslint-disable-next-line security/detect-non-literal-regexp
    return { route, pattern, names, regex: new RegExp(`^${source}$`), query: query ?? [] };
  });
}

/**
 * Compiles the value patterns of the query names, each matched against the whole value.
 *
 * @param file the content of `canonical-addresses.json`
 * @returns the name to its anchored expression
 */
export function compileQueries(file: CanonicalFile): Map<string, RegExp> {
  return new Map(
    Object.entries(file.queries ?? {}).map(([name, pattern]) => [
      name,
      // The patterns come from the bundled file, not from input.
      // eslint-disable-next-line security/detect-non-literal-regexp
      new RegExp(`^(?:${pattern})$`),
    ]),
  );
}

/** An address split by the one form: its content element, its pairs of a type and an id, and a last single segment. */
export interface FormParts {
  element: string;
  pairs: { type: string; id: string }[];
  /** The segment after the last pair: a list of a type or an act, as the element reads it; `null` for none. */
  tail: string | null;
}

/** The reader of the one form: it knows no types. */
export interface FormReader {
  /**
   * @param path a path without a query
   * @returns its parts, or `null` for a path that has not the form or whose first segment is no content element
   */
  split(path: string): FormParts | null;
  /** The query names an address of the form admits. */
  query: readonly string[];
}

/** @returns the first segment of an address pattern, `''` for the start page */
function firstSegment(pattern: string): string {
  return pattern.split('/')[1] ?? '';
}

/**
 * Compiles the one form of the file.
 *
 * @param file the content of `canonical-addresses.json`
 * @returns the reader; one that reads nothing for a file without `rule`
 */
/**
 * @param file the content of `canonical-addresses.json`
 * @returns the first segments that are no content element: the names the rule reserves and the first segment of every
 * listed address
 */
function takenSegments(file: CanonicalFile): Set<string> {
  return new Set([
    ...(file.rule?.reserved ?? []),
    ...[...file.addresses, ...(file.outsideShell ?? [])].map(({ pattern }) =>
      firstSegment(pattern),
    ),
  ]);
}

/**
 * @param word a word of a grammar
 * @returns the source of the expression that matches it as it stands
 */
function escapeWord(word: string): string {
  return word.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

export function compileForm(file: CanonicalFile): FormReader {
  const rule = file.rule;
  if (!rule) return { split: () => null, query: [] };
  // The patterns come from the bundled file, not from input.
  /* eslint-disable security/detect-non-literal-regexp */
  const element = new RegExp(`^(?:${file.segment})$`);
  const type = new RegExp(`^(?:${rule.type})$`);
  const id = new RegExp(`^(?:${rule.id})$`);
  /* eslint-enable security/detect-non-literal-regexp */
  const taken = takenSegments(file);
  return {
    query: rule.query,
    split(path: string): FormParts | null {
      const segments = path.split('/');
      if (segments[0] !== '' || segments.length < 2 || segments.length > 3 + 2 * rule.nesting) {
        return null;
      }
      const head = segments[1];
      if (!element.test(head) || taken.has(head)) return null;
      const pairs: { type: string; id: string }[] = [];
      let at = 2;
      for (; at + 1 < segments.length; at += 2) {
        if (!type.test(segments[at]) || !id.test(segments[at + 1])) return null;
        pairs.push({ type: segments[at], id: segments[at + 1] });
      }
      const tail = at < segments.length ? segments[at] : null;
      if (tail !== null && !type.test(tail)) return null;
      return { element: head, pairs, tail };
    },
  };
}

/**
 * @param file the content of `canonical-addresses.json`
 * @param index the place of a segment of a grammar's pattern, the element at 0
 * @param typed whether a type stands at that place
 * @returns the pattern a placeholder matches there
 */
function placeOf(file: CanonicalFile, index: number, typed: boolean): string {
  if (index === 0) return file.segment;
  return (typed ? file.rule?.type : file.rule?.id) ?? file.segment;
}

/**
 * Compiles the grammar of a content element: every segment of a pattern is a word of the grammar or a placeholder. The
 * first segment is the id of the module in a module's grammar and, in the generic grammar of a document category, the
 * placeholder of the element, matched by the segment pattern; after it the places alternate as the
 * form does, so `{type}` or a word of the type pattern stands at a place of a type, where the last single segment
 * stands as well, and every other placeholder or a word of the id pattern at a place of an id. A grammar the parser of
 * the form could never reach is refused when it is compiled.
 *
 * @param file the content of `canonical-addresses.json`
 * @param grammar the addresses of the element, in the order they are read
 * @param element the id of the module whose grammar this is: the first segment of each of its patterns is then that id
 * and not a placeholder; absent for the generic grammar of a document category
 * @returns the addresses, each with an anchored expression
 * @throws Error for a pattern that nests deeper than the form, for a segment that is neither a whole placeholder nor a
 * word of its place, for a placeholder name that stands twice, for a pattern of a module that does not start with the
 * module's id, for a pattern without its leading slash, and for a module whose id is no element of the form
 */
export function compileGrammar(
  file: CanonicalFile,
  grammar: readonly ElementAddress[],
  element?: string,
): CompiledAddress[] {
  // The patterns come from the bundled file, not from input.
  // eslint-disable-next-line security/detect-non-literal-regexp
  const whole = (source: string | undefined) => new RegExp(`^(?:${source ?? '(?!)'})$`);
  const words = { type: whole(file.rule?.type), id: whole(file.rule?.id) };
  // The element, then the pairs of the rule, then one last single segment: a longer pattern is one no path of the form has.
  const longest = 2 * (file.rule?.nesting ?? 0) + 2;
  // A module whose id the form does not read as an element has a grammar no path reaches.
  if (
    element !== undefined &&
    (!whole(file.segment).test(element) || takenSegments(file).has(element))
  ) {
    throw new Error(`the module ${element} is no element of the form`);
  }
  return grammar.map(({ route, pattern, query }) => {
    const names: string[] = [];
    if (!pattern.startsWith('/')) {
      throw new Error(`pattern of ${route} does not start with a slash: ${pattern}`);
    }
    const segments = pattern.split('/').slice(1);
    if (segments.length > longest) {
      throw new Error(`pattern of ${route} nests deeper than the form: ${pattern}`);
    }
    try {
      const source = segments
        .map((segment, index) => `/${segmentSource(file, words, segment, index, names, element)}`)
        .join('');
      // The patterns come from the bundled file and from the grammars of the release, not from input.
      // eslint-disable-next-line security/detect-non-literal-regexp
      return { route, pattern, names, regex: new RegExp(`^${source}$`), query: query ?? [] };
    } catch (error) {
      throw new Error(`pattern of ${route}, ${pattern}: ${(error as Error).message}`, {
        cause: error,
      });
    }
  });
}

/**
 * @param file the content of `canonical-addresses.json`
 * @param words the anchored patterns of a type and of an id
 * @param segment a segment of a grammar's pattern
 * @param index its place, the element at 0
 * @param names the placeholder names read so far, to which the name of a placeholder is added
 * @param element the id of the module whose grammar this is, or nothing for the generic grammar
 * @returns the source of the expression that matches the segment
 * @throws Error for a segment that is neither a whole placeholder nor a word of its place, and for a name read twice
 */
function segmentSource(
  file: CanonicalFile,
  words: { type: RegExp; id: RegExp },
  segment: string,
  index: number,
  names: string[],
  element?: string,
): string {
  // A module's grammar starts with the module's id and with nothing else: the parser hands it the paths of that element.
  if (index === 0 && element !== undefined) {
    if (segment !== element) {
      throw new Error(`the first segment "${segment}" is not the element ${element}`);
    }
    return escapeWord(segment);
  }
  const name = /^\{([a-z][a-z0-9]*)\}$/.exec(segment)?.[1];
  // The segments after the element alternate: a type, or the last single segment, stands at an odd place.
  const typed = index % 2 === 1;
  if (name === undefined) {
    if (index === 0 || !(typed ? words.type : words.id).test(segment)) {
      throw new Error(`segment "${segment}" is no word of its place`);
    }
    return escapeWord(segment);
  }
  if (index > 0 && typed !== (name === 'type')) {
    throw new Error(`placeholder {${name}} stands at the wrong place`);
  }
  // A name read twice would keep the last value only, and the address written from it would be another one.
  if (names.includes(name)) {
    throw new Error(`placeholder {${name}} stands twice`);
  }
  names.push(name);
  return `(${placeOf(file, index, typed)})`;
}

const ADDRESSES = compileAddresses(canonical as CanonicalFile);
const OUTSIDE = compileAddresses(canonical as CanonicalFile, 'outsideShell');
const QUERIES = compileQueries(canonical as CanonicalFile);
const FORM = compileForm(canonical as CanonicalFile);
const CATEGORY = compileGrammar(canonical as CanonicalFile, CATEGORY_GRAMMAR);
/** The compiled grammar of every module that has one, by the module's id, which is its first segment. */
const MODULES = new Map(
  Object.entries(MODULE_GRAMMARS).map(([id, grammar]) => [
    id,
    compileGrammar(canonical as CanonicalFile, grammar, id),
  ]),
);
/**
 * Every address that is written by its route id: those of the grammars and the listed ones. A route id that a grammar
 * and a listed address both name is written by the grammar's pattern and read by both.
 */
const WRITTEN = [...[...MODULES.values()].flat(), ...ADDRESSES, ...OUTSIDE, ...CATEGORY];

/** The longest `return` of a login (rest-api.adoc, Allowed Queries of an Address). */
export const MAX_RETURN_LENGTH = (canonical as CanonicalFile).maxLength ?? 512;

/**
 * @param path a path without a query
 * @returns its parts by the one form `/<element>/<type>/<id>`, or `null` for a path outside the form
 */
export function splitForm(path: string): FormParts | null {
  return FORM.split(path);
}

/**
 * @param name a query name of `canonical-addresses.json`
 * @param value a value to check
 * @returns whether the file admits the value for the name; `false` for a name the file does not have
 */
export function isQueryValue(name: string, value: string): boolean {
  return QUERIES.get(name)?.test(value) ?? false;
}

/** The longest query string a `return` may carry (rest-api.adoc, Allowed Queries of an Address). */
export const MAX_QUERY_LENGTH = 256;

/**
 * The route ids of every canonical address: those of the fixed lenses, of the modules' grammars and of a document
 * category; the addresses outside the shell are not among them.
 */
export const ROUTES: readonly string[] = [
  ...new Set(
    WRITTEN.filter((address) => !OUTSIDE.includes(address)).map((address) => address.route),
  ),
];

/**
 * @param segment the first segment of an address path, such as `catalogs`
 * @returns the route ids of the addresses whose path starts with that segment, in the order they are read: the listed
 * ones, or those of the grammar of the module of that id; the pages of the same lens under another segment
 * (`/directory/...`) are not among them
 */
export function routesUnder(segment: string): readonly string[] {
  return [
    ...ADDRESSES.filter(
      ({ pattern }) => pattern === `/${segment}` || pattern.startsWith(`/${segment}/`),
    ),
    ...(MODULES.get(segment) ?? []),
  ].map((address) => address.route);
}

/**
 * The route ids of the document categories: the list and the definitions under `/categories`, and the addresses of a
 * category's documents under its own id.
 */
export const CATEGORY_ROUTES: readonly string[] = [
  ...routesUnder('categories'),
  ...CATEGORY.map((address) => address.route),
];

/** The route ids of the addresses shown without the shell: `login`, `signed-out`, `login-problem`. */
export const OUTSIDE_ROUTES: readonly string[] = OUTSIDE.map((address) => address.route);

/**
 * @param route a route id
 * @returns whether the route is shown without the shell, and without a session
 */
export function isOutsideShell(route: string | null): boolean {
  return route !== null && OUTSIDE_ROUTES.includes(route);
}

/**
 * Percent-decodes a name or a value once; a `+` stays a plus.
 *
 * @param text the text between two separators of a query string
 * @returns the decoded text, or `null` for a malformed escape (a `%` without two hexadecimal digits, or one that is no
 * UTF-8)
 */
function decodeOnce(text: string): string | null {
  try {
    return decodeURIComponent(text.replaceAll('+', '%2B'));
  } catch {
    return null;
  }
}

/**
 * Reads the pairs of a query string the way both sides of the `return` check do: split at `&`, each half decoded once.
 *
 * @param search the query string, with or without its `?`
 * @returns the pairs in order; a half that cannot be decoded is `null`, a pair without `=` has the value `''`
 */
function queryPairs(search: string): { name: string | null; value: string | null }[] {
  const text = search.startsWith('?') ? search.slice(1) : search;
  if (text === '') return [];
  return text.split('&').map((pair) => {
    const equals = pair.indexOf('=');
    const name = equals < 0 ? pair : pair.slice(0, equals);
    const value = equals < 0 ? '' : pair.slice(equals + 1);
    return { name: decodeOnce(name), value: decodeOnce(value) };
  });
}

/**
 * Reads the admitted query of an address.
 *
 * A name the address does not admit is ignored, so a tracking parameter breaks no link. A name it admits whose value
 * does not match its pattern, that cannot be decoded, or that appears twice makes the address not found.
 *
 * @param candidate the compiled address the path matched
 * @param search the query string
 * @returns the admitted parameters (empty for none), or `null` for an address that is not found
 */
function readQuery(candidate: CompiledAddress, search: string): Record<string, string> | null {
  const found: Record<string, string> = {};
  for (const { name, value } of queryPairs(search)) {
    if (name === null || !candidate.query.includes(name)) continue;
    const allowed = QUERIES.get(name);
    if (value === null || !allowed?.test(value) || Object.hasOwn(found, name)) return null;
    found[name] = value;
  }
  return found;
}

/**
 * Reads the address of a location.
 *
 * The path is matched first, a trailing slash is the same address; anything that matches no pattern is `null`, the
 * "address not found" view. The query is read against the names the address admits (`readQuery`).
 *
 * @param pathname the path of the location
 * @param search the query string of the location, with or without its `?`
 * @returns the address, or `null`
 */
export function parseAddress(pathname: string, search = ''): Address | null {
  let path = pathname;
  while (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }
  const listed = readFrom([...ADDRESSES, ...OUTSIDE], path, search);
  if (listed !== undefined) return listed;
  const parts = FORM.split(path);
  if (parts === null) return null;
  return readFrom(MODULES.get(parts.element) ?? CATEGORY, path, search) ?? null;
}

/**
 * @param candidates the addresses to read by, in order
 * @param path the path, without a trailing slash
 * @param search the query string
 * @returns the address of the first candidate the path matches, `null` when its query is refused, `undefined` when no
 * candidate matches the path
 */
function readFrom(
  candidates: readonly CompiledAddress[],
  path: string,
  search: string,
): Address | null | undefined {
  for (const candidate of candidates) {
    const match = candidate.regex.exec(path);
    if (match) {
      const params: Record<string, string> = {};
      candidate.names.forEach((name, index) => {
        params[name] = match[index + 1];
      });
      const query = readQuery(candidate, search);
      if (query === null) return null;
      return Object.keys(query).length > 0
        ? { route: candidate.route, params, query }
        : { route: candidate.route, params };
    }
  }
  return undefined;
}

/**
 * Reads an address given as one string, the way a link or an item of the Due list names it.
 *
 * @param href the path, optionally with a query and a fragment (the fragment is no part of an address)
 * @returns the address, or `null`
 */
export function parseHref(href: string): Address | null {
  const hash = href.indexOf('#');
  const text = hash < 0 ? href : href.slice(0, hash);
  const mark = text.indexOf('?');
  return mark < 0 ? parseAddress(text) : parseAddress(text.slice(0, mark), text.slice(mark));
}

/**
 * An address of a grammar must be one the parser reads as that address: a reserved first segment is another address,
 * the id of a module as the element of a document category is read by the module's grammar, and a value that is a word
 * of the grammar (`new` as an id) is read by the address of that word, which stands before.
 *
 * @param candidate the compiled address a path was written by
 * @param path the written path
 * @returns whether the parser reads the path as that address
 */
function isWritable(candidate: CompiledAddress, path: string): boolean {
  if (ADDRESSES.includes(candidate) || OUTSIDE.includes(candidate)) return true;
  const parts = FORM.split(path);
  if (parts === null) return false;
  const grammar = MODULES.get(parts.element) ?? CATEGORY;
  return grammar.find((entry) => entry.regex.test(path)) === candidate;
}

/**
 * Writes the canonical address of an address: the path, then the admitted names that have a value, in the order of
 * the file.
 *
 * @param address the address
 * @returns the path with its query
 * @throws Error for an unknown route, a missing value or a value the pattern does not admit
 */
export function formatAddress(address: Address): string {
  const candidate = WRITTEN.find((entry) => entry.route === address.route);
  if (!candidate) {
    throw new Error(`unknown route: ${address.route}`);
  }
  const path = candidate.pattern.replace(PLACEHOLDER, (_, name: string) => {
    const value = address.params[name];
    if (value === undefined) {
      throw new Error(`missing value of ${name} for ${address.route}`);
    }
    return value;
  });
  if (!candidate.regex.test(path) || !isWritable(candidate, path)) {
    throw new Error(`value refused by ${address.route}: ${path}`);
  }
  const pairs: string[] = [];
  for (const name of candidate.query) {
    const value = address.query?.[name];
    if (value === undefined) continue;
    if (!QUERIES.get(name)?.test(value)) {
      throw new Error(`query value refused by ${address.route}: ${name}`);
    }
    pairs.push(`${encodeURIComponent(name)}=${encodeURIComponent(value)}`);
  }
  return pairs.length > 0 ? `${path}?${pairs.join('&')}` : path;
}

/**
 * @param id an id
 * @returns whether it is the one of a fixed lens
 */
export function isLens(id: string): id is Lens {
  return (LENSES as readonly string[]).includes(id);
}

/**
 * @param route a route id
 * @returns the fixed lens the route belongs to: its first segment, `due` for the start page; `null` for the addresses of
 * the modules (`modules/registry.ts`) and of the document categories, and for the welcome page
 */
export function lensOf(route: string): Lens | null {
  const head = route.split('.')[0];
  return isLens(head) ? head : null;
}

/**
 * @param lens a lens
 * @returns the canonical address of the lens's start view
 */
export function lensAddress(lens: Lens): string {
  return formatAddress({ route: lens, params: {} });
}

/**
 * @param route a route id
 * @returns the catalogue key of the view's title; a view of a module has none but for its release, because its display
 * descriptor names it (`shell/place.ts`)
 */
export function routeTitleKey(route: string): string {
  if (isOutsideShell(route)) return `${route}.title`;
  if (route === 'welcome') return 'lens.welcome';
  if (route.endsWith('.release') || route === 'release') return 'lens.release';
  // A page of the settings that is no part of the page of the settings itself names itself (the way back is the breadcrumb).
  if (route === 'settings.configuration') return 'configuration.title';
  if (route === 'categories' || route.startsWith('categories.')) return 'lens.categories';
  const lens = lensOf(route);
  return lens ? `lens.${lens}` : 'error.not-found.title';
}

/** The address a refused `return` is replaced by: the start page. */
export const RETURN_FALLBACK = '/';

/**
 * Checks the `return` of a login on the client, as the server does (AUN-AUTH-1): a same-origin path that starts
 * with a single `/`, holds no backslash and no control character, is at most {@link MAX_RETURN_LENGTH} characters long
 * and is an address of a fixed lens or has the one form `/<element>/<type>/<id>`, optionally followed by a query of at
 * most {@link MAX_QUERY_LENGTH} characters whose every name is one the address admits, with a value that matches its
 * pattern, each once. A fragment, a name the address does not admit, a bad or repeated value, or a malformed escape falls
 * back. The check is one of the form and not of the configuration: it knows no content element and no type, so an address
 * of the form that names none of them passes and shows the not-found view. The addresses outside the shell are no
 * canonical addresses, so a login never returns to the page that started it.
 *
 * @param candidate the requested value, if any
 * @returns the value when it passes, `/` otherwise
 */
export function checkReturn(candidate: string | null | undefined): string {
  if (
    !candidate ||
    candidate.length > MAX_RETURN_LENGTH ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    // eslint-disable-next-line no-control-regex -- control characters are exactly what is refused
    /[\u0000-\u001f\u007f-\u009f]/.test(candidate)
  ) {
    return RETURN_FALLBACK;
  }
  const mark = candidate.indexOf('?');
  const admitted = admittedQuery(mark < 0 ? candidate : candidate.slice(0, mark));
  if (admitted === null) return RETURN_FALLBACK;
  if (mark < 0) return candidate;
  const search = candidate.slice(mark + 1);
  if (search === '' || search.length > MAX_QUERY_LENGTH || search.includes('#')) {
    return RETURN_FALLBACK;
  }
  return queryPasses(admitted, search) ? candidate : RETURN_FALLBACK;
}

/**
 * The routes that read every path below a lens no other address reads: the router shows the not-found view for them,
 * and a served address of one is no address the app offers.
 */
export const VIEWLESS: ReadonlySet<string> = new Set(['reports.report']);

/**
 * Whether a served address is one the app has a view for. An address is the server's and no more than data until it has
 * passed this check: the check of a `return` says that it is a plain same-origin path of the form, and the parser that a
 * grammar reads it, which the check of the form alone does not say.
 *
 * @param address an address as served
 * @returns whether the app may offer it as a link
 */
export function isAppAddress(address: string | null | undefined): address is string {
  if (!address || checkReturn(address) !== address) return false;
  const read = parseHref(address);
  return read !== null && !VIEWLESS.has(read.route);
}

/**
 * @param path a path without a query
 * @returns the query names the path admits as a `return`: those of the address of a fixed lens it is, or those of the
 * one form it has; `null` for a path that is neither
 */
function admittedQuery(path: string): readonly string[] | null {
  const listed = ADDRESSES.find((entry) => entry.regex.test(path));
  if (listed) return listed.query;
  return FORM.split(path) === null ? null : FORM.query;
}

/**
 * @param admitted the query names the address admits
 * @param search the query string, without its `?`
 * @returns whether every pair is `name=value` with an admitted name and a value of its pattern, each name once
 */
function queryPasses(admitted: readonly string[], search: string): boolean {
  const seen = new Set<string>();
  for (const pair of search.split('&')) {
    const equals = pair.indexOf('=');
    if (equals <= 0) return false;
    const name = decodeOnce(pair.slice(0, equals));
    const value = decodeOnce(pair.slice(equals + 1));
    if (name === null || value === null || !admitted.includes(name)) return false;
    if (!QUERIES.get(name)?.test(value) || seen.has(name)) return false;
    seen.add(name);
  }
  return true;
}
