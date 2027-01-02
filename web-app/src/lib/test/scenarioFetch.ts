import fs from 'node:fs';
import path from 'node:path';
import { catalogReference } from '../catalogs/reference';
import { foldedKey } from '../directory/directory';
import { loadMessages, loadPropertiesFile } from '../../test/catalogue-fixture';

/**
 * An in-memory `fetch` over the scenario files of `web-mock` (AUN-TEST-1, "Shared fixtures"): unit tests,
 * end-to-end tests and manual runs see the same data. It answers the routes and links of the current
 * state and the session; login, CSRF and the event stream are the mock server's business and are not
 * emulated here.
 */

/** The directory of the scenario files. */
export const SCENARIO_DIR = path.resolve(
  __dirname,
  '../../../../web-mock/src/main/resources/scenarios',
);

interface RouteDefinition {
  status?: number;
  /** A built-in handler of the mock that computes the answer from the request instead of a body. */
  handler?: string;
  body?: unknown;
  /** A data file below `scenarios/data/` whose JSON is the body, as the mock's `body_file`. */
  body_file?: string;
  /** The data file a handler reads (the search index, the entries of a catalog), as the mock's `data_file`. */
  data_file?: string;
  /** The right the user must hold for the route or link to answer, as the mock's `requires`: else `403 FORBIDDEN`. */
  requires?: { repository: string; action: string };
}

/**
 * A pseudonym in the short form of the files: `p-` and six hexadecimal digits, and not a part of a longer name, as of
 * the data file `directory-person-p-2b7f10-former.json`.
 */
const SHORT_PSEUDONYM = /(?<![0-9A-Za-z-])p-([0-9a-f]{6})(?![0-9A-Za-z])/g;

/**
 * Writes every pseudonym of a scenario or data file in the form of the library, by the rule of the mock's `Pseudonyms`.
 *
 * @param text the text of the file
 * @returns the text with every short pseudonym expanded
 */
export function expandPseudonyms(text: string): string {
  return text.replace(
    SHORT_PSEUDONYM,
    (_, digits: string) => `p-01JZP000000000000000${digits.toUpperCase()}`,
  );
}

/** The most bytes of source the preview handler renders, as the mock's. */
const RENDER_LIMIT_BYTES = 65_536;

/** The name pattern of a data file, the same as the mock's. */
const DATA_FILE = /^[a-z0-9][a-z0-9.-]*\.json$/;

interface LinkDefinition extends RouteDefinition {
  method: string;
  path: string;
  next: string;
}

interface StateDefinition {
  first_login_required?: boolean;
  /** The override of the scenario's `directory_confirmation_due`, as the mock's. */
  directory_confirmation_due?: boolean;
  /** On entering: the session gets a new anti-CSRF token (a new login in the same browser replaced it). */
  session_replaced?: boolean;
  /** On entering: every session is dropped; the next request answers `UNAUTHENTICATED`. */
  session_ended?: boolean;
  routes?: Record<string, RouteDefinition>;
  links?: Record<string, LinkDefinition>;
}

/** The login of a scenario: the provider and, with `local`, the accounts the form login accepts. */
export interface LoginDefinition {
  provider: 'oidc' | 'local';
  users?: { username: string; password: string }[];
}

/** A scenario file. */
export interface ScenarioFile {
  name: string;
  login?: LoginDefinition;
  user: { pseudonym: string | null; name: string };
  rights: unknown[];
  first_login_required: boolean;
  /** Whether the session says the own directory entry is to be confirmed again (default `false`). */
  directory_confirmation_due?: boolean;
  start: string;
  routes: Record<string, RouteDefinition>;
  states: Record<string, StateDefinition>;
}

/** @returns the names of the primary profiles (`primary.txt`) */
export function primaryScenarios(): string[] {
  return fs
    .readFileSync(path.join(SCENARIO_DIR, 'primary.txt'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));
}

/**
 * @param name the profile
 * @returns the scenario file
 */
export function loadScenario(name: string): ScenarioFile {
  return JSON.parse(
    expandPseudonyms(fs.readFileSync(path.join(SCENARIO_DIR, `${name}.json`), 'utf8')),
  ) as ScenarioFile;
}

/**
 * The JSON of a data file as the mock reads it, for a test that takes the data of a scenario by itself.
 *
 * @param name the file name below `scenarios/data/`
 * @returns its value
 */
export function readData<T>(name: string): T {
  return JSON.parse(dataText(name)) as T;
}

function dataText(name: string): string {
  return expandPseudonyms(fs.readFileSync(path.join(SCENARIO_DIR, 'data', name), 'utf8'));
}

/**
 * The body of a route or link, by the rules of the mock's `ScenarioLoader`: inline, or the JSON of its data file; both
 * at once, a name outside the pattern, a missing file or a file that is no JSON value are refused.
 *
 * @param route a route or link
 * @returns its body
 */
export function bodyOf(route: RouteDefinition): unknown {
  if (route.body_file === undefined) return route.body ?? {};
  if (route.body !== undefined) throw new Error('an answer has either body or body_file');
  if (!DATA_FILE.test(route.body_file)) throw new Error(`refused data file: ${route.body_file}`);
  const text = dataText(route.body_file);
  if (text.trim() === '') throw new Error(`data file ${route.body_file} holds no JSON value`);
  return JSON.parse(text);
}

/**
 * @param text a text
 * @returns it with `& < > " '` escaped, as the mock's `escapeHtml`
 */
function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * @param text one escaped line or block
 * @returns it with `*x*`, `_x_` and `` `x` `` turned into strong, emphasis and code, non-greedy and not nested
 */
function renderInline(text: string): string {
  return text.replace(/\*([^*]+?)\*|_([^_]+?)_|`([^`]+?)`/g, (_, strong, emphasis, code) => {
    if (strong !== undefined) return `<strong>${strong}</strong>`;
    if (emphasis !== undefined) return `<em>${emphasis}</em>`;
    return `<code>${code}</code>`;
  });
}

/** A list item line, as the mock's `ITEM`. */
const ITEM = '* ';

/** An ordered list item line, as the mock's `ORDERED_ITEM`. */
const ORDERED_ITEM = '. ';

/** The opening and closing line of a table, as the mock's `TABLE_DELIMITER`. */
const TABLE_DELIMITER = '|===';

/** A block attribute line; the source is escaped, so its quotes are `&quot;`. */
const ATTRIBUTES = /^\[.*\]$/;
const COLS = /(?:^|[[,])[ \t]*cols=(?:&quot;([^&]*)&quot;|(\d+))/;
const OPTIONS = /(?:^|[[,])[ \t]*(?:options|opts)=&quot;([^&]*)&quot;/;
/** The mock's own bound on a column count, a column multiplier and their sum, as the mock's `MAX_COLUMNS`. */
const MAX_COLUMNS = 1000;
const HEADER_SHORTHAND = /%header(?![\w-])/;
const COLUMN_COUNT = /^\d+$/;
const COLUMN_MULTIPLIER = /^(\d+)\*.*$/;

/** A description list term, a text followed by `::` and a space or the line end, as the mock's `TERM`. */
const TERM = /^(\S.*?)::(?:[ \t]+(.*))?$/;

/**
 * @param line a line
 * @returns whether it holds only blanks
 */
function isBlank(line: string): boolean {
  return line.trim() === '';
}

/**
 * @param line a line
 * @returns whether it is the delimiter of a table
 */
function isTableDelimiter(line: string): boolean {
  return line.trim() === TABLE_DELIMITER;
}

/**
 * @param lines the lines of the source
 * @param index a line
 * @returns the index of the opening delimiter of a table that starts at `index`, or -1 when none starts there
 */
function tableOpening(lines: string[], index: number): number {
  if (isTableDelimiter(lines[index])) return index;
  if (
    ATTRIBUTES.test(lines[index].trim()) &&
    index + 1 < lines.length &&
    isTableDelimiter(lines[index + 1])
  ) {
    return index + 1;
  }
  return -1;
}

/**
 * @param attributes the attribute line of a table, or `''`
 * @param firstLineCells the number of cells on the first line of the table
 * @returns the number of columns: from `cols` (a number, or a list whose entries count one column each or `n*` for n
 *   columns), else the cells of the first line; empty entries at the end of the list are dropped, as the mock's
 *   `split(",")` drops them, while an empty entry in the middle counts as one column; a count, a multiplier, their sum
 *   or the cells of the first line above `MAX_COLUMNS` count as it
 */
function columnsOf(attributes: string, firstLineCells: number): number {
  const cols = COLS.exec(attributes);
  if (cols === null) return Math.min(MAX_COLUMNS, firstLineCells);
  const spec = cols[1] !== undefined ? cols[1].trim() : cols[2];
  if (COLUMN_COUNT.test(spec)) return bounded(spec);
  const entries = spec.split(',');
  while (entries.length > 0 && entries[entries.length - 1] === '') entries.pop();
  return entries.reduce((count, entry) => {
    const multiplier = COLUMN_MULTIPLIER.exec(entry.trim());
    return Math.min(MAX_COLUMNS, count + (multiplier ? bounded(multiplier[1]) : 1));
  }, 0);
}

/**
 * @param digits a number of digits
 * @returns it, at most `MAX_COLUMNS`, as the mock's `bounded`: exact however many digits it has
 */
function bounded(digits: string): number {
  const significant = digits.replace(/^0+/, '');
  if (significant.length > String(MAX_COLUMNS).length) return MAX_COLUMNS;
  return significant === '' ? 0 : Math.min(MAX_COLUMNS, Number.parseInt(significant, 10));
}

/**
 * @param attributes the attribute line of a table, or `''`
 * @returns whether it sets the option `header`, as `options="header"` or `%header`
 */
function hasHeaderOption(attributes: string): boolean {
  if (HEADER_SHORTHAND.test(attributes)) return true;
  const options = OPTIONS.exec(attributes);
  return options !== null && options[1].split(',').some((option) => option.trim() === 'header');
}

/**
 * @param content the lines between the delimiters of a table
 * @param firstLineCells the number of cells on the first line
 * @param columns the number of columns
 * @returns whether the first line holds every cell of the first row and a blank line follows it
 */
function hasImplicitHeaderRow(content: string[], firstLineCells: number, columns: number): boolean {
  return (
    content.length > 1 && !isBlank(content[0]) && firstLineCells === columns && isBlank(content[1])
  );
}

/**
 * @param cells the cells of one row
 * @param tag `th` or `td`
 * @returns the row
 */
function renderRow(cells: string[], tag: 'th' | 'td'): string {
  return `<tr>${cells.map((cell) => `<${tag}>${renderInline(cell)}</${tag}>`).join('')}</tr>`;
}

/**
 * @param attributes the attribute line of the table, or `''`
 * @param content the lines between its delimiters
 * @returns the table
 */
function renderTable(attributes: string, content: string[]): string {
  const cells: string[] = [];
  let firstLineCells = -1;
  for (const line of content) {
    if (isBlank(line)) continue;
    const parts = line.split('|');
    if (!isBlank(parts[0]) && cells.length > 0) {
      cells[cells.length - 1] = `${cells[cells.length - 1]} ${parts[0].trim()}`.trim();
    }
    for (const part of parts.slice(1)) cells.push(part.trim());
    if (firstLineCells < 0) firstLineCells = parts.length - 1;
  }
  const columns = Math.max(1, columnsOf(attributes, firstLineCells));
  const header =
    hasHeaderOption(attributes) || hasImplicitHeaderRow(content, firstLineCells, columns);

  let table = '<table>';
  let start = 0;
  if (header && cells.length > 0) {
    start = Math.min(columns, cells.length);
    table += `<thead>${renderRow(cells.slice(0, start), 'th')}</thead>`;
  }
  if (start < cells.length) {
    table += '<tbody>';
    const span = Math.min(columns, cells.length);
    for (let first = start; first < cells.length; first += span) {
      table += renderRow(cells.slice(first, first + span), 'td');
    }
    table += '</tbody>';
  }
  return `${table}</table>`;
}

/**
 * @param lines the lines of a block whose first line is a term
 * @returns the description list
 */
function renderDescriptionList(lines: string[]): string {
  const entries: { term: string; value: string[]; items: string[] }[] = [];
  for (const line of lines) {
    const term = TERM.exec(line);
    if (term) {
      const value = term[2] !== undefined && !isBlank(term[2]) ? [term[2].trim()] : [];
      entries.push({ term: term[1].trim(), value, items: [] });
    } else if (line.startsWith(ITEM)) {
      entries[entries.length - 1].items.push(line.slice(ITEM.length));
    } else {
      const { items, value } = entries[entries.length - 1];
      if (items.length === 0) value.push(line.trim());
      else items[items.length - 1] = `${items[items.length - 1]} ${line.trim()}`;
    }
  }
  const rendered = entries.map((entry) => {
    const list =
      entry.items.length === 0
        ? ''
        : `<ul>${entry.items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ul>`;
    return `<dt>${renderInline(entry.term)}</dt><dd>${renderInline(entry.value.join(' '))}${list}</dd>`;
  });
  return `<dl>${rendered.join('')}</dl>`;
}

/**
 * @param tag `ul` or `ol`
 * @param marker the marker every line starts with
 * @param lines the lines of the block
 * @returns the list, one item per line, each line without its marker, as the mock's `list`
 */
function renderList(tag: 'ul' | 'ol', marker: string, lines: string[]): string {
  return `<${tag}>${lines.map((line) => `<li>${renderInline(line.slice(marker.length))}</li>`).join('')}</${tag}>`;
}

/**
 * @param lines the lines of a block outside a table
 * @returns the block: a list, an ordered list, a heading, a description list or a paragraph
 */
function renderBlock(lines: string[]): string {
  if (lines.every((line) => line.startsWith(ITEM))) return renderList('ul', ITEM, lines);
  if (lines.every((line) => line.startsWith(ORDERED_ITEM))) {
    return renderList('ol', ORDERED_ITEM, lines);
  }
  const heading = lines.length === 1 ? /^(={2,6}) (.*)$/.exec(lines[0]) : null;
  if (heading) {
    const level = heading[1].length;
    return `<h${level}>${renderInline(heading[2])}</h${level}>`;
  }
  if (TERM.test(lines[0])) return renderDescriptionList(lines);
  return `<div><p>${lines.map(renderInline).join('<br>')}</p></div>`;
}

/**
 * The deliberately tiny, deterministic renderer of the mock's `render-asciidoc` handler (`AsciiDocPreview.java`), with
 * the same rules in the same order. The whole source is HTML-escaped first, so a script in the source cannot survive.
 *
 * - A table is a line `|===`, optionally preceded by an attribute line such as `[cols="1,3"]`, up to the next line
 *   `|===` or the end of the source; it may hold blank lines. Each `|` starts a cell, the cell's text is trimmed, and a
 *   line that does not start with `|` continues the last cell. The number of columns comes from `cols` (a list whose
 *   entries count one column each or `n*` for n columns; the mock also accepts a bare number, which the Asciidoctor
 *   pages do not describe), else from the cells on the first line; the cells fill the rows in that order. By the mock's
 *   own rule, empty entries at the end of the `cols` list are dropped, so a trailing comma adds no column, while an
 *   empty entry in the middle counts as one column. A column count or multiplier above `MAX_COLUMNS` (1000), the
 *   mock's own bound, counts as `MAX_COLUMNS`, and so do the sum of the entries and the count inferred from the cells
 *   on the first line; a row never holds more columns than the table has cells. The first row is the header row
 *   (`thead`, `th`) when the attribute line sets `options="header"` or `%header`, or when the first line holds every
 *   cell of the first row and a blank line follows it; every other row is a `tbody` row of `td`. In the attribute
 *   line, spaces or tabs may follow the comma before a named attribute, as in `[cols="1,1", options="header"]`.
 *   Checked against https://docs.asciidoctor.org/asciidoc/latest/tables/build-a-basic-table/ (cells, implicit header
 *   row), https://docs.asciidoctor.org/asciidoc/latest/tables/add-header-row/ (header row),
 *   https://docs.asciidoctor.org/asciidoc/latest/tables/add-columns/ (column count, column multiplier) and
 *   https://docs.asciidoctor.org/asciidoc/latest/attributes/element-attributes/ (the space after the comma of an
 *   attribute list is optional).
 * - Outside a table, blocks are separated by blank lines.
 * - A block whose every line starts with `* ` is a list, one item per line.
 * - A block whose every line starts with `. ` is an ordered list (`ol`), one item per line. Checked against
 *   https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/.
 * - A block of one line that starts with `== ` to `====== ` is the heading `h2` to `h6`.
 * - A block whose first line is a term, a text followed by `::` and a space or the line end, is a description list
 *   (`dl`, `dt`, `dd`): each term line starts an entry, the text after `::` is its value, the `* ` lines below a term
 *   are a list inside its value, and any other line continues the value or the last item. Checked against
 *   https://docs.asciidoctor.org/asciidoc/latest/lists/description/.
 * - Every other block is `<div><p>` with its lines joined by `<br>`.
 * - Inside a block or a cell, `*x*` is strong, `_x_` emphasis and `` `x` `` code; non-greedy, not nested.
 *
 * Not supported: nested tables, cell and row spans, cell specifiers and styles, the `noheader` and `footer` options,
 * the CSV and DSV table formats and other cell separators, the description list markers `:::`, `::::` and `;;`, nested
 * description lists and horizontal description lists. Listing, literal and other delimited blocks are not recognised as
 * such, so a line `|===` inside one still opens a table. Two limits of the tables are silent: the text before the first
 * `|` of a row line is dropped on the first line of a table (on a later line it joins the last cell), and an escaped
 * pipe `\|` still splits the cell. Nested and numbered ordered lists (`..`, `1.`) are not recognised. The only elements
 * the renderer emits are `h2` to `h6`, `div`, `p`, `br`, `strong`, `em`, `code`, `ul`, `ol`, `li`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `dl`, `dt` and `dd`,
 * none with an attribute.
 *
 * @param source the AsciiDoc source
 * @returns the HTML; empty for an empty source
 */
export function renderAsciiDocLikeTheMock(source: string): string {
  const text = escapeHtml(source).replaceAll('\r\n', '\n').replaceAll('\r', '\n').trim();
  const lines = text.split('\n');
  let html = '';
  let block: string[] = [];
  const flush = (): void => {
    if (block.length > 0) html += renderBlock(block);
    block = [];
  };
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const opening = tableOpening(lines, index);
    if (opening >= 0) {
      flush();
      let closing = opening + 1;
      while (closing < lines.length && !isTableDelimiter(lines[closing])) closing += 1;
      html += renderTable(opening > index ? line : '', lines.slice(opening + 1, closing));
      index = closing + 1;
    } else {
      if (isBlank(line)) flush();
      else block.push(line);
      index += 1;
    }
  }
  flush();
  return html;
}

/**
 * The answer of `POST /api/v1/render/asciidoc` (rest-api.adoc, Form Kit Requests), by the rules of the mock's engine:
 * no `source` is `422 REQUIRED`, one that is no string `422 TYPE`, one above 65,536 bytes `413 TOO_LARGE`, else `200`.
 *
 * @param bodyText the text of the request body
 * @returns the answer
 */
function renderAnswer(bodyText: string): Response {
  let body: unknown = null;
  try {
    body = JSON.parse(bodyText);
  } catch {
    // Not JSON: it has no `source`.
  }
  const record = body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  const source = record ? (record as Record<string, unknown>).source : undefined;
  if (source === undefined) {
    return answer({
      status: 422,
      body: { outcome: 'VALIDATION', errors: [{ pointer: '/source', code: 'REQUIRED' }] },
    });
  }
  if (typeof source !== 'string') {
    return answer({
      status: 422,
      body: { outcome: 'VALIDATION', errors: [{ pointer: '/source', code: 'TYPE' }] },
    });
  }
  if (new TextEncoder().encode(source).length > RENDER_LIMIT_BYTES) {
    return answer({ status: 413, body: { outcome: 'TOO_LARGE', limit: RENDER_LIMIT_BYTES } });
  }
  return answer({ body: { html: renderAsciiDocLikeTheMock(source) } });
}

/**
 * What a built-in handler sees of a request: its method, its body text, its URL, the data file of its route, the path
 * segments the template of the route key stood for and the rights.
 */
interface HandlerContext {
  method: string;
  bodyText: string;
  url: URL;
  data: unknown;
  captures: Record<string, string>;
  rights: { repository: string; actions: string[] }[];
  /** The answers of the current state and the scenario, for a handler that builds on them. */
  answers: Answers;
}

/** What a handler may read of the answers of the current state and the scenario, as the mock's `RiskDraft.Answers`. */
interface Answers {
  /**
   * The body of `GET address` when a route answers it with `200` and the rights let it answer; for a route of the
   * handler `catalog-entry`, the entry of its data file the address names.
   */
  read: (address: string) => unknown;
  /** The paths of the `GET` routes of the state and the scenario that match a pattern of the whole path, sorted. */
  paths: (pattern: RegExp) => string[];
}

/** A gap origin and a threat origin, the same as the mock's `RiskDraft.GAP` and `RiskDraft.THREAT`. */
const GAP_ORIGIN =
  /^samm\/scope\/([0-9A-Za-z][0-9A-Za-z._-]{0,63})\/assessment\/([0-9A-Za-z][0-9A-Za-z._-]{0,63})\/practice\/([A-Za-z0-9][A-Za-z0-9._-]{0,63})$/;
const THREAT_ORIGIN =
  /^threat-models\/service\/([0-9A-Za-z][0-9A-Za-z._-]{0,63})\/model\/([0-9A-Za-z][0-9A-Za-z._-]{0,63})\/threat\/([A-Za-z0-9][A-Za-z0-9._-]{0,63})$/;
const GAP_ANSWERS = /^\/api\/v1\/samm\/[^/?{}]+\/gaps$/;

/** A JSON object as the handler reads it. */
type Json = Record<string, unknown>;

/**
 * @param value a value of an answer
 * @returns it as an object, or an empty one
 */
function asObject(value: unknown): Json {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Json)
    : {};
}

/**
 * @param value a value of an answer
 * @returns it as a list, or an empty one
 */
function asList(value: unknown): Json[] {
  return Array.isArray(value) ? value.map(asObject) : [];
}

/**
 * @param value a value of an answer
 * @param fallback the text for no text
 * @returns it as text
 */
function asText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

/**
 * @param answers the answers
 * @param service the id of a service
 * @returns the owning team of the service's catalog entry, or `undefined`
 */
function serviceOwner(answers: Answers, service: string): string | undefined {
  const entry = asObject(answers.read(`/api/v1/catalogs/service/${service}`));
  const team = asText(asObject(asObject(entry.value).owner).team);
  return team === '' ? undefined : team;
}

/** The schema of the category threat models, whose `enum` names the statuses of a threat, as the mock's. */
const THREAT_MODEL_SCHEMA = '/api/v1/categories/threat-models/schema';

/** The path to the status of a threat in the schema of the document type `threat-model`, as the mock's `STATUS_ENUM`. */
const STATUS_PATH = [
  'properties',
  'model',
  'properties',
  'threats',
  'items',
  'properties',
  'attributes',
  'properties',
  'status',
];

/**
 * The statuses of a threat the application knows, as the mock's `RiskDraft.threatStatuses`: the `enum` of the status in
 * the schema of the document type `threat-model` the scenario serves. A scenario that serves no such schema knows no
 * status, and every threat reads as `open`.
 *
 * @param answers the answers
 * @returns the statuses the served schema declares
 */
function threatStatuses(answers: Answers): string[] {
  const kinds = asList(asObject(answers.read(THREAT_MODEL_SCHEMA)).kinds);
  const kind = kinds.find((candidate) => candidate.id === 'threat-model');
  const status = STATUS_PATH.reduce<Json>(
    (node, token) => asObject(node[token]),
    asObject(kind?.schema),
  );
  return Array.isArray(status.enum)
    ? status.enum.filter((value): value is string => typeof value === 'string')
    : [];
}

/** The language of a model answer whose gap prefill is written in German, as the mock's `RiskDraft.GERMAN`. */
const GERMAN = 'de';

/**
 * @param value a number of a gap answer
 * @param german whether the prefill is German
 * @returns the number as the mock's `RiskDraft.number` writes it: no trailing zeros, no exponent, and in German a
 *   decimal comma
 */
function draftNumber(value: unknown, german: boolean): string {
  const plain = asText(value);
  return german ? plain.replace('.', ',') : plain;
}

/**
 * The answer of `GET /api/v1/isms/risks/draft?origin=` by the rules of the mock's `risk-draft` handler
 * (`RiskDraft.java`; rest-api.adoc, Risks from a Gap or a Threat): no `origin` is `422 REQUIRED`, one of neither form `422 PATTERN`; a gap
 * is looked up by its practice in the gap answer of its scope and its assessment, a threat by its id in the read of
 * the document that the read of its model names; a gap with a risk or a transferred threat is `409 ORIGIN_HAS_RISK`,
 * a threat neither accepted nor open without a countermeasure `409 ORIGIN_NOT_TRANSFERABLE`, an origin not held
 * `404 NOT_FOUND`; else `200` with the draft. The title and the description of a gap draft are in the content
 * language, learnt from the member `language` of the model answer: German for `de` (the state `content-language-de`
 * of `workshop` answers the German model variant), English otherwise.
 *
 * @param context the request
 * @returns the answer
 */
function riskDraftAnswer(context: HandlerContext): Response {
  const origin = context.url.searchParams.get('origin');
  const invalid = (code: string): Response =>
    answer({
      status: 422,
      body: { outcome: 'VALIDATION', errors: [{ pointer: '/origin', code }] },
    });
  const notFound = answer({ status: 404, body: { outcome: 'NOT_FOUND' } });
  if (origin === null || origin.trim() === '') return invalid('REQUIRED');
  const { answers } = context;
  const gap = GAP_ORIGIN.exec(origin);
  if (gap) {
    const [, scopeSegment, assessmentSegment, practice] = gap;
    for (const address of answers.paths(GAP_ANSWERS)) {
      const read = answers.read(address);
      if (read === undefined) continue;
      const gapAnswer = asObject(read);
      // The gap answer of the scope and the assessment holds the gap, as the mock's `RiskDraft.gapDraft` reads it.
      if (
        asText(gapAnswer.scope) !== scopeSegment ||
        asText(asObject(gapAnswer.assessment).id) !== assessmentSegment
      ) {
        continue;
      }
      const found = asList(gapAnswer.gaps).find((candidate) => candidate.practice === practice);
      if (found === undefined) continue;
      if (found.risk !== null && typeof found.risk === 'object') {
        return answer({ status: 409, body: { outcome: 'ORIGIN_HAS_RISK', risk: found.risk } });
      }
      const scopeId = asText(gapAnswer.scope);
      const assessment = asObject(gapAnswer.assessment);
      const assessmentTitle = asText(assessment.title);
      const model = asObject(
        answers.read(`/api/v1/samm/models/${asText(assessment.modelVersion)}`),
      );
      const practiceEntry = asList(model.functions)
        .flatMap((fn) => asList(fn.practices))
        .find((candidate) => candidate.id === practice);
      const practiceName = practiceEntry ? asText(practiceEntry.name, practice) : practice;
      const scope =
        answers.read(`/api/v1/samm/scopes/${scopeId}`) ??
        asList(asObject(answers.read('/api/v1/samm/scopes')).scopes).find(
          (candidate) => candidate.id === scopeId,
        );
      const scopeTitle = asText(asObject(scope).title, scopeId);
      const subject = asObject(asObject(scope).subject);
      const subjectId = asText(subject.id);
      let owner: string | undefined;
      if (subject.kind === 'team' && subjectId !== '') owner = catalogReference('team', subjectId);
      else if (subject.kind === 'service' && subjectId !== '')
        owner = serviceOwner(answers, subjectId);
      const german = model.language === GERMAN;
      const score = draftNumber(found.score, german);
      const target = draftNumber(found.target, german);
      return answer({
        body: {
          origin: {
            ref: origin,
            kind: 'samm-gap',
            title: `${assessmentTitle}, ${practiceName}`,
            address: `/samm/scope/${scopeId}/assessment/${asText(assessment.id)}/practice/${practice}`,
          },
          fields: {
            ...(german
              ? {
                  '/title': `${practiceName} im Bereich ${scopeTitle} liegt unter dem Ziel`,
                  '/description': `Die freigegebene Bewertung ${assessmentTitle} erreicht ${score} für ${practiceName}; das Ziel des Bereichs ist ${target}.`,
                }
              : {
                  '/title': `${practiceName} of the ${scopeTitle} scope is below its target`,
                  '/description': `The released assessment ${assessmentTitle} scores ${score} for ${practiceName}; the target of the scope is ${target}.`,
                }),
            ...(owner === undefined ? {} : { '/owner': owner }),
            '/treatment': 'mitigate',
          },
        },
      });
    }
    return notFound;
  }
  const threat = THREAT_ORIGIN.exec(origin);
  if (!threat) return invalid('PATTERN');
  const [, serviceSegment, modelSegment, id] = threat;
  // The read of the model names its document, as the mock's `RiskDraft.threatDraft` reads it.
  const document = asText(
    asObject(answers.read(`/api/v1/threat-models/${serviceSegment}/${modelSegment}`)).id,
  );
  if (document === '') return notFound;
  const read = answers.read(`/api/v1/documents/threat-models/${document}`);
  if (read === undefined) return notFound;
  const modelRead = asObject(read);
  const model = asObject(asObject(asObject(modelRead.parts).model).value);
  const found = asList(model.threats).find((candidate) => candidate.id === id);
  if (found === undefined) return notFound;
  const attributes = asObject(found.attributes);
  const transferred = attributes.transferred;
  if ((transferred !== null && typeof transferred === 'object') || asText(transferred) !== '') {
    let risk: unknown = transferred;
    if (typeof transferred === 'string') {
      const riskId = transferred.slice(transferred.lastIndexOf('/') + 1);
      const entry = riskId.toLowerCase();
      // The register is read with the id as the reference writes it, upper case, as the mock's `RiskDraft.riskOf`.
      const riskRead = answers.read(`/api/v1/documents/isms-register/${riskId}`);
      const title = riskRead === undefined ? riskId : asText(asObject(riskRead).title, riskId);
      risk = { id: riskId, entry, title, address: `/isms/risk/${riskId}` };
    }
    return answer({ status: 409, body: { outcome: 'ORIGIN_HAS_RISK', risk } });
  }
  const countered = new Set(
    asList(model.mitigations).map((mitigation) => asText(asObject(mitigation.attributes).threat)),
  );
  // A status the served schema does not declare reads as `open`, as `treatmentOf` of `threats/model.ts` does.
  const rawStatus = asText(attributes.status, 'open');
  const status = threatStatuses(answers).includes(rawStatus) ? rawStatus : 'open';
  const accepted = status === 'accepted';
  if (!accepted && !(status === 'open' && !countered.has(id))) {
    return answer({ status: 409, body: { outcome: 'ORIGIN_NOT_TRANSFERABLE' } });
  }
  const service = asText(asObject(modelRead.service).id);
  const owner = service === '' ? undefined : serviceOwner(answers, service);
  return answer({
    body: {
      origin: {
        ref: origin,
        kind: 'threat',
        title: `${asText(modelRead.title)}: ${id}`,
        address: asText(
          modelRead.address,
          `/threat-models/service/${service}/model/${asText(modelRead.model)}`,
        ),
      },
      fields: {
        '/title': asText(found.name),
        '/description': asText(found.description),
        ...(owner === undefined ? {} : { '/owner': owner }),
        ...(accepted ? { '/treatment': 'accept' } : {}),
      },
    },
  });
}

/** The parameters of the tag filter, in the order the mock reports their pointers (`TagFilter`). */
const TAG_PARAMETERS = ['tagAll', 'tagAny', 'tagNone'] as const;

/**
 * The tag filter of a request, the one of the persons, the document lists and the search: the values of each parameter,
 * in the order sent and without the blanks at their ends, as the mock's `TagFilter`. An empty value stays at its place, so
 * that a pointer names the position in the request; it counts as absent for matching.
 */
type TagFilterValues = Record<(typeof TAG_PARAMETERS)[number], string[]>;

/**
 * @param url the request URL
 * @returns the tag filter it names; each parameter may be repeated once per tag
 */
function tagFilterOf(url: URL): TagFilterValues {
  return Object.fromEntries(
    TAG_PARAMETERS.map((name) => [
      name,
      url.searchParams.getAll(name).map((value) => value.trim()),
    ]),
  ) as TagFilterValues;
}

/**
 * @param values the values of one tag parameter
 * @returns the ones that name a tag: an empty value counts as absent
 */
function named(values: string[]): string[] {
  return values.filter((value) => value !== '');
}

/**
 * @param filter a tag filter
 * @returns whether it names no tag at all, as the mock's `TagFilter.isEmpty`
 */
function isEmptyFilter(filter: TagFilterValues): boolean {
  return TAG_PARAMETERS.every((name) => named(filter[name]).length === 0);
}

/**
 * Whether a row or an entry that carries these tags passes the filter, as the mock's `TagFilter.keeps`: every tag of
 * `tagAll`, at least one of `tagAny` (or no `tagAny`) and none of `tagNone`.
 *
 * @param filter the tag filter
 * @param tags the member `tags` of the row or entry; a missing member carries no tag
 * @returns whether it is kept
 */
function keeps(filter: TagFilterValues, tags: unknown): boolean {
  const carried = new Set(Array.isArray(tags) ? tags.map((tag) => asText(tag)) : []);
  const any = named(filter.tagAny);
  return (
    named(filter.tagAll).every((tag) => carried.has(tag)) &&
    (any.length === 0 || any.some((tag) => carried.has(tag))) &&
    !named(filter.tagNone).some((tag) => carried.has(tag))
  );
}

/**
 * The tag references documents may carry and a filter may name, as the mock's `documentTags`: every entry, retired ones
 * included, of each declared catalog whose `tag.appliesTo` names `documents`, as `catalogs/<catalog>/<id>`, read from the
 * answers of the current state and the scenario.
 *
 * @param answers the answers
 * @returns the references
 */
function documentTags(answers: Answers): Set<string> {
  const known = new Set<string>();
  for (const catalog of asList(asObject(answers.read('/api/v1/catalogs')).catalogs)) {
    const appliesTo = asObject(catalog.tag).appliesTo;
    if (!Array.isArray(appliesTo) || !appliesTo.includes('documents')) continue;
    const id = asText(catalog.id);
    for (const entry of asList(asObject(answers.read(`/api/v1/catalogs/${id}`)).entries)) {
      known.add(catalogReference(id, asText(entry.id)));
    }
  }
  return known;
}

/**
 * The refusal of a tag filter that names tags the list cannot be filtered by, as the mock's `referencesNotFound`: one
 * `REFERENCE_NOT_FOUND` per such value at its pointer (`/tagAll/0`, the position in the request; an empty value is
 * skipped), in the order of the parameters; a retired tag is
 * known. A filter that names no tag reads no catalog.
 *
 * @param filter the tag filter
 * @param knownTags reads the tag references the list may be filtered by
 * @returns the `422 VALIDATION` answer, or `undefined` when every value is known
 */
function unknownTags(filter: TagFilterValues, knownTags: () => Set<string>): Response | undefined {
  if (isEmptyFilter(filter)) return undefined;
  const known = knownTags();
  const errors = TAG_PARAMETERS.flatMap((name) =>
    filter[name].flatMap((reference, index) =>
      reference === '' || known.has(reference)
        ? []
        : [{ pointer: `/${name}/${index}`, code: 'REFERENCE_NOT_FOUND' }],
    ),
  );
  return errors.length > 0
    ? answer({ status: 422, body: { outcome: 'VALIDATION', errors } })
    : undefined;
}

/** The most hits of the search, as the mock's. */
const SEARCH_LIMIT = 20;

/**
 * The answer of `GET /api/v1/search?q=&tagAll=&tagAny=&tagNone=` by the rules of the mock's `search-documents` handler
 * (`MockEngine.searchDocuments`; rest-api.adoc, The Document Lifecycle Requests and The Tag Filter): no `q` and no tag
 * filter is `422 REQUIRED`; a `q` of fewer than two characters after trimming is `MIN_LENGTH`, one of more than 200
 * `MAX_LENGTH`; a tag that is in no catalog that applies to documents is `422 VALIDATION` with `REFERENCE_NOT_FOUND` at
 * the pointer of each such value; else the entries of the index of the repositories the rights grant `read` on whose
 * title or id contains the text, in any case, and whose tags pass the filter, by title, at most 20. With a tag filter
 * `q` may be left out, and the text never matches a tag.
 *
 * @param context the request
 * @returns the answer
 */
function searchAnswer(context: HandlerContext): Response {
  const refuse = (code: string): Response =>
    answer({
      status: 422,
      body: { outcome: 'VALIDATION', errors: [{ pointer: '/q', code }] },
    });
  const filter = tagFilterOf(context.url);
  const parameter = context.url.searchParams.get('q');
  if (parameter === null && isEmptyFilter(filter)) return refuse('REQUIRED');
  const text = parameter === null ? '' : parameter.trim();
  if (parameter !== null && text.length < 2) return refuse('MIN_LENGTH');
  if (text.length > 200) return refuse('MAX_LENGTH');
  const refused = unknownTags(filter, () => documentTags(context.answers));
  if (refused !== undefined) return refused;
  const needle = text.toLowerCase();
  const readable = new Set(
    context.rights
      .filter((right) => right.actions.includes('read'))
      .map((right) => right.repository),
  );
  const index = asList(asObject(context.data).entries);
  const hits = index
    .filter(
      (entry) =>
        readable.has(asText(entry.repository)) &&
        (asText(entry.title).toLowerCase().includes(needle) ||
          asText(entry.id).toLowerCase().includes(needle)) &&
        keeps(filter, entry.tags),
    )
    .sort((a, b) => {
      const [first, second] = [asText(a.title).toLowerCase(), asText(b.title).toLowerCase()];
      return first < second ? -1 : first > second ? 1 : 0;
    });
  return answer({
    body: {
      query: text,
      results: hits.slice(0, SEARCH_LIMIT),
      truncated: hits.length > SEARCH_LIMIT,
    },
  });
}

/** When the mock says an entry was saved, and when retired (its "now" is 2026-11-26). */
const CATALOG_SAVED_AT = '2026-11-26T09:30:00Z';
const CATALOG_RETIRED_AT = '2026-11-26T09:35:00Z';

/**
 * The answer of the entry requests of one catalog by the rules of the mock's `catalog-entry` handler (rest-api.adoc, The
 * Entries): `GET` reads the entry as the data file holds it, `PUT` answers `SAVED` (a retired entry `409 RETIRED`),
 * `POST .../retirement` answers `RETIRED`; an unknown id is `404 NOT_FOUND`.
 *
 * @param context the request
 * @returns the answer
 */
function catalogEntryAnswer(context: HandlerContext): Response {
  const data = context.data as { catalog: string; entries: Record<string, unknown>[] };
  const id = context.captures.id ?? '';
  const found = data.entries.find((entry) => entry.id === id);
  if (found === undefined) return answer({ status: 404, body: { outcome: 'NOT_FOUND' } });
  if (context.method === 'GET') {
    return answer({
      body: {
        catalog: data.catalog,
        id,
        name: found.name,
        retired: found.retired ?? false,
        value: found.value,
        effective: found.effective,
        at: found.at,
        history: found.history,
      },
    });
  }
  if (context.method === 'PUT') {
    return found.retired === true
      ? answer({ status: 409, body: { outcome: 'RETIRED' } })
      : answer({
          body: { outcome: 'SAVED', catalog: data.catalog, id, at: CATALOG_SAVED_AT },
        });
  }
  if (context.method === 'POST' && context.url.pathname.endsWith('/retirement')) {
    return answer({
      body: { outcome: 'RETIRED', catalog: data.catalog, id, at: CATALOG_RETIRED_AT },
    });
  }
  return answer({
    status: 404,
    body: { outcome: 'MOCK_NO_ROUTE', method: context.method, path: context.url.pathname },
  });
}

/** The most persons the person list answers, as the mock's. */
const PERSONS_LIMIT = 100;

/** The most characters `q` of the person list may hold, as the mock's. */
const PERSONS_QUERY_MAX = 128;

/** The prefix of the catalog reference of a team, as the mock's. */
const TEAM_PREFIX = 'catalogs/team/';

/**
 * @param teams the team list of the data file
 * @param id the id of a team
 * @returns the catalog references of the team and of every team below it, following `parent`, as the mock's
 * `teamAndBelow`; empty for an unknown or retired team
 */
function teamAndBelow(
  teams: { id: string; parent?: string; retired?: boolean }[],
  id: string,
): Set<string> {
  const parents = new Map(teams.map((team) => [TEAM_PREFIX + team.id, team.parent ?? '']));
  const retired = new Set(
    teams.filter((team) => team.retired === true).map((team) => TEAM_PREFIX + team.id),
  );
  const root = TEAM_PREFIX + id;
  if (!parents.has(root) || retired.has(root)) return new Set();
  const found = new Set([root]);
  let grown = true;
  while (grown) {
    grown = false;
    for (const [reference, parent] of parents) {
      if (found.has(parent) && !found.has(reference)) {
        found.add(reference);
        grown = true;
      }
    }
  }
  return found;
}

/**
 * @param catalogs the tag catalogs of the data file
 * @returns the tag references `catalogs/<catalog>/<entry>` of every tag catalog whose `appliesTo` names `persons`, retired
 * entries included, as the mock's `personTags`
 */
function personTags(
  catalogs: { id: string; appliesTo?: string[]; entries?: { id: string }[] }[],
): Set<string> {
  return new Set(
    catalogs
      .filter((catalog) => (catalog.appliesTo ?? []).includes('persons'))
      .flatMap((catalog) =>
        (catalog.entries ?? []).map((entry) => catalogReference(catalog.id, entry.id)),
      ),
  );
}

/**
 * The answer of `GET /api/v1/directory/persons?q=&team=&tagAll=&tagAny=&tagNone=` by the rules of the mock's
 * `directory-persons` handler (`MockEngine.directoryPersons`, rest-api.adoc, the row of the request and its section The
 * Tag Filter), over its data file `{"teams": [{"id", "parent", "retired"}], "tagCatalogs": [{"id", "appliesTo",
 * "entries": [{"id", "retired"}]}], "persons": [...]}`: `q` keeps the persons whose name or initials contain the text,
 * compared folded, and is refused with `422 VALIDATION` and `MAX_LENGTH` above 128 characters; `team` keeps the persons
 * with a membership in that team or in a team below it, and an unknown or retired team answers an empty list. `tagAll`,
 * `tagAny` and `tagNone` are read as often as they are given and keep the persons whose `tags` hold every, at least one
 * or none of the tags named. All filters narrow together, and an empty value counts as absent. A tag that is in no tag
 * catalog of the data, or in one whose `appliesTo` does not name `persons`, answers `422 VALIDATION` with
 * `REFERENCE_NOT_FOUND` at the pointer of each such value (`/tagAny/1`); a retired tag is accepted. The filter is the
 * one of the document lists and the search. The answer is ordered by the folded name, then by the name, holds at most
 * 100 persons and says with `truncated` whether more matched.
 *
 * @param context the request
 * @returns the answer
 */
function directoryPersonsAnswer(context: HandlerContext): Response {
  const data = context.data as {
    teams?: { id: string; parent?: string; retired?: boolean }[];
    tagCatalogs?: { id: string; appliesTo?: string[]; entries?: { id: string }[] }[];
    persons?: {
      name: string;
      initials?: string;
      memberships?: { team: string }[];
      tags?: string[];
    }[];
  };
  const present = (name: string): string | null => {
    const value = context.url.searchParams.get(name)?.trim() ?? '';
    return value === '' ? null : value;
  };
  const query = present('q') ?? '';
  if (query.length > PERSONS_QUERY_MAX) {
    return answer({
      status: 422,
      body: { outcome: 'VALIDATION', errors: [{ pointer: '/q', code: 'MAX_LENGTH' }] },
    });
  }
  const text = foldedKey(query);
  const tagFilter = tagFilterOf(context.url);
  const refusal = unknownTags(tagFilter, () => personTags(data.tagCatalogs ?? []));
  if (refusal) return refusal;
  const team = present('team');
  const teams = team === null ? new Set<string>() : teamAndBelow(data.teams ?? [], team);
  const hits = (data.persons ?? []).filter((person) => {
    const textMatches =
      foldedKey(person.name).includes(text) || foldedKey(person.initials ?? '').includes(text);
    const teamMatches =
      team === null || (person.memberships ?? []).some((membership) => teams.has(membership.team));
    return textMatches && teamMatches && keeps(tagFilter, person.tags);
  });
  const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  hits.sort((a, b) => compare(foldedKey(a.name), foldedKey(b.name)) || compare(a.name, b.name));
  return answer({
    body: { persons: hits.slice(0, PERSONS_LIMIT), truncated: hits.length > PERSONS_LIMIT },
  });
}

/**
 * The answer of `GET /api/v1/documents/{repository}?kind=&state=&tagAll=&tagAny=&tagNone=` by the rules of the mock's
 * `document-list` handler (`MockEngine.documentList`; rest-api.adoc, The Tag Filter), over the list body of its data
 * file: `kind` and `state` keep the rows of that kind and state; `tagAll` keeps the rows that carry every tag named,
 * `tagAny` those that carry at least one, `tagNone` those that carry none, combined with and; each tag parameter may be
 * repeated, and an empty value counts as absent. A tag that is in no catalog that applies to documents answers
 * `422 VALIDATION` with `REFERENCE_NOT_FOUND` at the pointer of each such value (`/tagAll/0`); a retired tag is known.
 *
 * @param context the request
 * @returns the answer
 */
function documentListAnswer(context: HandlerContext): Response {
  const filter = tagFilterOf(context.url);
  const refused = unknownTags(filter, () => documentTags(context.answers));
  if (refused !== undefined) return refused;
  const present = (name: string): string | null => {
    const value = context.url.searchParams.get(name) ?? '';
    return value === '' ? null : value;
  };
  const kind = present('kind');
  const state = present('state');
  const data = asObject(context.data);
  const documents = asList(data.documents).filter(
    (row) =>
      (kind === null || kind === asText(row.kind)) &&
      (state === null || state === asText(row.state)) &&
      keeps(filter, row.tags),
  );
  return answer({ body: { ...data, documents } });
}

/** The directory of the recorded answers: what the test server answers for the rows the application answers. */
const RECORDED_DIR = path.resolve(__dirname, '../../test/recorded');

/**
 * The rows the application answers (`test-server/src/main/resources/answers.txt`), each with the file of its recorded
 * answers: no scenario scripts them, so the answer is the one the test server gave, written by `RecordedAnswersTest`
 * of `test-server`, which fails when a file differs from what the server answers (testing.adoc, AUN-TEST-1).
 */
const RECORDED: ReadonlyMap<string, string> = new Map([['GET /api/v1/rail', 'rail.json']]);

/** A file of recorded answers: the answers by configuration and profile. */
type Recorded = Record<string, Record<string, unknown>>;

/** The files of recorded answers that were read, by their name. */
const RECORDED_FILES = new Map<string, Recorded>();

/** The configuration of the test server a scenario starts in. */
export const DEFAULT_CONFIGURATION = 'default';

/**
 * The states that script a list of the categories of their own, each with the configuration that list belongs to
 * (`src/test/state-configurations.json`): a test that starts in one of them reads the rows the application answers
 * under that configuration, as an end-to-end test chooses it beside the state. `RecordedAnswersTest` of `test-server`
 * reads the same file and holds each pair against the scripted list of the categories.
 */
export const CONFIGURATION_OF_A_STATE: ReadonlyMap<string, string> = new Map(
  Object.entries(
    JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../../test/state-configurations.json'), 'utf8'),
    ) as Record<string, string>,
  ),
);

/**
 * The recorded answer of a row the application answers, for the user of a profile under a configuration of the test
 * server.
 *
 * @param file the file of the row below `src/test/recorded/`
 * @param configuration the name of the configuration (`test-server/configurations.yaml`, or `default`)
 * @param profile the profile whose user asks
 * @returns the answer
 * @throws when no answer is recorded for the two: `RecordedAnswersTest` decides which are
 */
export function recordedAnswer(file: string, configuration: string, profile: string): unknown {
  let recorded = RECORDED_FILES.get(file);
  if (recorded === undefined) {
    recorded = JSON.parse(fs.readFileSync(path.join(RECORDED_DIR, file), 'utf8')) as Recorded;
    RECORDED_FILES.set(file, recorded);
  }
  const answers = recorded[configuration];
  if (answers === undefined || !Object.hasOwn(answers, profile)) {
    throw new Error(`${file} records no answer for ${profile} under ${configuration}`);
  }
  // A copy, so that a test that changes an answer leaves the next one what was recorded.
  return structuredClone(answers[profile]);
}

/**
 * The built-in handlers of the mock's engine, each name with its own answer. The names are those of the `web-mock`
 * `Handler` enum; `scenarioFetch.test.ts` fails when the two differ.
 */
export const HANDLERS: ReadonlyMap<string, (context: HandlerContext) => Response> = new Map([
  ['render-asciidoc', (context: HandlerContext) => renderAnswer(context.bodyText)],
  ['search-documents', searchAnswer],
  ['document-list', documentListAnswer],
  ['catalog-entry', catalogEntryAnswer],
  ['directory-persons', directoryPersonsAnswer],
  ['risk-draft', riskDraftAnswer],
]);

/**
 * The catalogue the mock serves for `GET /api/v1/messages?lang=`: the web app's, with the labels of the fixture
 * categories of `scenarios/messages/` on top; a fixture key that the web app holds too is refused, as the mock refuses
 * to start (`MessageCatalogue`).
 *
 * @param lang `en` or `de`
 * @returns the catalogue
 */
export function mockMessages(lang: 'en' | 'de'): Record<string, string> {
  const base = loadMessages(lang);
  const fixtures = loadPropertiesFile(
    path.join(SCENARIO_DIR, 'messages', `messages_${lang}.properties`),
  );
  for (const key of Object.keys(fixtures)) {
    if (Object.hasOwn(base, key)) throw new Error(`fixture message ${key} exists in the web app`);
  }
  return { ...base, ...fixtures };
}

function answer(route: RouteDefinition): Response {
  // The body is read first, so a refused data file fails the request before it changes anything.
  return new Response(JSON.stringify(bodyOf(route)), {
    status: route.status ?? 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * The requests a session without a right still makes: the shell's own (rest-api.adoc, A Session Without Rights).
 * Every other `/api/v1` request is refused `FORBIDDEN` before any route is looked at.
 */
export const SHELL_REQUESTS: ReadonlySet<string> = new Set([
  'GET /api/v1/status',
  'GET /api/v1/messages',
  'GET /api/v1/session',
  'GET /api/v1/rail',
  'GET /api/v1/due',
  'GET /api/v1/events',
  'POST /api/v1/auth/logout',
  'GET /api/v1/directory/me',
  'PUT /api/v1/directory/me',
  'POST /api/v1/directory/me/confirmation',
  'GET /api/v1/catalogs/team',
  'GET /api/v1/catalogs/role',
]);

/** The requests answered before the own entry is saved, as the mock's `FIRST_LOGIN_ALLOWED` (AUN-DIR-2). */
export const FIRST_LOGIN_REQUESTS: ReadonlySet<string> = new Set([
  'GET /api/v1/directory/me',
  'PUT /api/v1/directory/me',
  'GET /api/v1/catalogs/team',
  'GET /api/v1/catalogs/role',
  'GET /api/v1/session',
  'GET /api/v1/messages',
  'GET /api/v1/status',
  'POST /api/v1/auth/logout',
  'GET /api/v1/events',
  'GET /api/v1/auth/login',
]);

/** A request about one document, as the mock's `DOCUMENT_REQUEST`. */
const DOCUMENT_REQUEST = /^\/api\/v1\/(?:documents|drafts|releases)\/([^/]+)\/[^/]+(?:\/|$)/;

/** The requests that need no session. */
const PUBLIC_REQUESTS = new Set(['GET /api/v1/status', 'GET /api/v1/messages']);

/** The name pattern of a `{name}` segment of a key, the same as the mock's. */
const TEMPLATE_SEGMENT = /^\{([a-z][a-z0-9]*)\}$/;

/**
 * The key of a route or link with its parts: `METHOD /path` or `METHOD /path?name=value[&name=value]` (the mock's
 * `RouteKey`); the path may hold `{name}` segments that stand for one non-empty segment each.
 *
 * @param key a route key
 * @returns method, path and the required query
 */
function parseKey(key: string): { method: string; path: string; query: URLSearchParams } {
  const space = key.indexOf(' ');
  const target = key.slice(space + 1);
  const mark = target.indexOf('?');
  return {
    method: key.slice(0, space),
    path: mark < 0 ? target : target.slice(0, mark),
    query: new URLSearchParams(mark < 0 ? '' : target.slice(mark + 1)),
  };
}

/**
 * Matches a path against the path of a key, as the mock's `RouteKey.capture`: an exact path is equal; a template has as
 * many segments as the request and each `{name}` takes one non-empty segment.
 *
 * @param pattern the path of the key
 * @param actual the path of the request
 * @returns the captured segments by name, or `undefined` when the path does not match
 */
function matchPath(pattern: string, actual: string): Record<string, string> | undefined {
  if (!pattern.includes('{')) return pattern === actual ? {} : undefined;
  const own = pattern.split('/');
  const given = actual.split('/');
  if (own.length !== given.length) return undefined;
  const captured: Record<string, string> = {};
  for (let i = 0; i < own.length; i += 1) {
    const name = TEMPLATE_SEGMENT.exec(own[i])?.[1];
    if (name !== undefined) {
      if (given[i] === '') return undefined;
      captured[name] = given[i];
    } else if (own[i] !== given[i]) {
      return undefined;
    }
  }
  return captured;
}

/** What `mostSpecific` found: the entry and the path segments the template of its key stood for. */
interface Found<T> {
  entry: T;
  captures: Record<string, string>;
}

/**
 * The most specific match of a request among keyed entries, by the rule of the mock: the key must have the request's
 * method and path (a `{name}` segment matches any one segment) and every listed query name with exactly the listed value
 * (further parameters do not hinder it); a key without query matches any query. Of several matches an exact path wins
 * over a templated one, then the key with more literal segments, then the one with more listed parameters. Equal
 * matches of routes are told apart by their key text (`ties: 'text'`, so that the answer never depends on the order of a
 * map); equal links keep the first in the order of the state (`ties: 'order'`), as `ScenarioState.linkFor` does.
 *
 * @param entries the entries as key and value, in their order
 * @param method the request method
 * @param url the request URL
 * @param ties how equal matches are told apart
 * @returns the entry with its captures, or `undefined`
 */
function mostSpecific<T>(
  entries: ReadonlyArray<readonly [string, T]>,
  method: string,
  url: URL,
  ties: 'text' | 'order',
): Found<T> | undefined {
  let best: { rank: [number, number, number]; key: string; found: Found<T> } | undefined;
  for (const [key, entry] of entries) {
    const parsed = parseKey(key);
    if (parsed.method !== method) continue;
    const captures = matchPath(parsed.path, url.pathname);
    if (captures === undefined) continue;
    if (![...parsed.query].every(([name, value]) => url.searchParams.get(name) === value)) continue;
    const literal = parsed.path
      .split('/')
      .filter((segment) => segment !== '' && !TEMPLATE_SEGMENT.test(segment));
    const rank: [number, number, number] = [
      parsed.path.includes('{') ? 1 : 0,
      -literal.length,
      -[...parsed.query].length,
    ];
    const order = best ? compareRank(rank, best.rank) : -1;
    if (order < 0 || (ties === 'text' && order === 0 && best !== undefined && key < best.key)) {
      best = { rank, key, found: { entry, captures } };
    }
  }
  return best?.found;
}

/**
 * @param a a rank: templated (0 or 1), minus the literal segments, minus the listed parameters
 * @param b another rank
 * @returns a negative number when `a` is the more specific
 */
function compareRank(a: [number, number, number], b: [number, number, number]): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/**
 * @param requires what a route or link demands, or `undefined`
 * @param rights the rights of the scenario
 * @returns whether they hold it; no requirement is always held (the mock's `Requirement.heldBy`)
 */
function holds(
  requires: RouteDefinition['requires'],
  rights: { repository: string; actions: string[] }[],
): boolean {
  return (
    requires === undefined ||
    rights.some((r) => r.repository === requires.repository && r.actions.includes(requires.action))
  );
}

/**
 * What the handler `risk-draft` reads, as the mock's `CurrentAnswers`: the `GET` answers of the current state and the
 * scenario, chosen as a request without query would choose them, and only those the rights let answer.
 *
 * @param scenario the scenario
 * @param current the current state
 * @param rights the rights of the scenario
 * @returns the answers
 */
function currentAnswers(
  scenario: ScenarioFile,
  current: StateDefinition,
  rights: { repository: string; actions: string[] }[],
): Answers {
  return {
    read: (address: string) => {
      const url = new URL(address, 'http://localhost');
      const found =
        mostSpecific(Object.entries(current.routes ?? {}), 'GET', url, 'text') ??
        mostSpecific(Object.entries(scenario.routes), 'GET', url, 'text');
      if (found === undefined || !holds(found.entry.requires, rights)) return undefined;
      const route = found.entry;
      if (route.handler === undefined) {
        return (route.status ?? 200) === 200 ? bodyOf(route) : undefined;
      }
      if (route.handler === 'catalog-entry' && route.data_file !== undefined) {
        const data = bodyOf({ body_file: route.data_file }) as { entries: { id: string }[] };
        return data.entries.find((entry) => entry.id === (found.captures.id ?? ''));
      }
      return undefined;
    },
    paths: (pattern: RegExp) => {
      const keys = [...Object.keys(current.routes ?? {}), ...Object.keys(scenario.routes)];
      const paths = keys
        .filter((key) => key.startsWith('GET '))
        .map((key) => key.slice('GET '.length))
        .filter((candidate) => pattern.test(candidate));
      return [...new Set(paths)].sort();
    },
  };
}

/** What `scenarioFetch` returns. */
export interface ScenarioFetch {
  /** The fetch over the scenario. */
  fetch: typeof fetch;
  /** The current state. */
  state: () => string;
  /**
   * Moves to a state as `POST /mock/goto/{state}` does, with the flags of the state: a replaced session gets a new
   * `csrfToken`, an ended session answers `UNAUTHENTICATED`.
   */
  goto: (next: string) => void;
}

/**
 * @param reference `name` or `name#state`
 * @param configuration the configuration of the test server the rows the application answers are read under: by
 * default the one the start state scripts the answers of, else the default one
 * @returns a fetch over the scenario, and the current state
 */
export function scenarioFetch(
  reference: string,
  configuration = CONFIGURATION_OF_A_STATE.get(reference) ?? DEFAULT_CONFIGURATION,
): ScenarioFetch {
  const [name, startState] = reference.split('#');
  const scenario = loadScenario(name);
  let state = startState ?? scenario.start;
  let generation = 0;
  let ended = false;
  const provider = scenario.login?.provider ?? 'oidc';

  const enter = (next: string): void => {
    state = next;
    const entered = scenario.states[next];
    if (entered?.session_replaced) generation += 1;
    if (entered?.session_ended) ended = true;
  };

  // The mock enters its start state the same way, so the flags of a state that is selected by `name#state` hold from
  // the first request.
  enter(state);

  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request ? request.url : String(input), 'http://localhost');
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    const current = scenario.states[state] ?? {};
    const key = `${method} ${url.pathname}`;
    if (key === 'POST /j_security_check') {
      // The credentials are in the init's body, or in the body of a `Request` passed instead.
      const text =
        init?.body !== undefined && init.body !== null
          ? String(init.body)
          : request
            ? await request.clone().text()
            : '';
      const form = new URLSearchParams(text);
      const known = scenario.login?.users?.some(
        (user) =>
          user.username === form.get('j_username') && user.password === form.get('j_password'),
      );
      if (provider !== 'local') return answer({ status: 404, body: { outcome: 'MOCK_NO_ROUTE' } });
      if (known) ended = false;
      return new Response('', { status: known ? 200 : 401 });
    }
    if (url.pathname.startsWith('/api/v1/') && !PUBLIC_REQUESTS.has(key)) {
      if (ended) {
        return answer({
          status: 401,
          body: {
            outcome: 'UNAUTHENTICATED',
            login: provider === 'local' ? '/login' : '/api/v1/auth/login',
          },
        });
      }
      // A row the application answers is not behind the gates of the mock: the test server asks the application, which
      // has the session check alone before it.
      const recorded = RECORDED.get(key);
      if (recorded !== undefined) {
        return answer({ body: recordedAnswer(recorded, configuration, name) });
      }
      const firstLogin = current.first_login_required ?? scenario.first_login_required;
      if (firstLogin && !FIRST_LOGIN_REQUESTS.has(key)) {
        return answer({ status: 403, body: { outcome: 'FIRST_LOGIN_REQUIRED' } });
      }
      if (scenario.rights.length === 0 && !firstLogin && !SHELL_REQUESTS.has(key)) {
        return answer({ status: 403, body: { outcome: 'FORBIDDEN' } });
      }
    }
    if (key === 'GET /api/v1/messages') {
      return answer({ body: mockMessages(url.searchParams.get('lang') === 'de' ? 'de' : 'en') });
    }
    const rights = scenario.rights as { repository: string; actions: string[] }[];
    const forbidden = (): Response => answer({ status: 403, body: { outcome: 'FORBIDDEN' } });
    const link = mostSpecific(
      Object.values(current.links ?? {}).map((candidate) => [
        `${candidate.method} ${candidate.path}`,
        candidate,
      ]),
      method,
      url,
      'order',
    )?.entry;
    if (link) {
      if (!holds(link.requires, rights)) return forbidden();
      const response = answer(link);
      enter(link.next);
      return response;
    }
    if (key === 'GET /api/v1/session') {
      const firstLogin = current.first_login_required ?? scenario.first_login_required;
      return answer({
        body: {
          user: { ...scenario.user, pseudonym: firstLogin ? null : scenario.user.pseudonym },
          rights: scenario.rights,
          csrfToken: generation === 0 ? 'scenario-token' : `scenario-token-${generation}`,
          firstLoginRequired: firstLogin,
          directoryConfirmationDue:
            current.directory_confirmation_due ?? scenario.directory_confirmation_due ?? false,
        },
      });
    }
    const found =
      mostSpecific(Object.entries(current.routes ?? {}), method, url, 'text') ??
      mostSpecific(Object.entries(scenario.routes), method, url, 'text');
    const route = found?.entry;
    if (route !== undefined && !holds(route.requires, rights)) return forbidden();
    if (route?.handler !== undefined) {
      const handle = HANDLERS.get(route.handler);
      if (handle === undefined) throw new Error(`unknown handler: ${route.handler}`);
      const text =
        init?.body !== undefined && init.body !== null
          ? String(init.body)
          : request
            ? await request.clone().text()
            : '';
      const data =
        route.data_file === undefined ? undefined : bodyOf({ body_file: route.data_file });
      return handle({
        method,
        bodyText: text,
        url,
        data,
        captures: found?.captures ?? {},
        rights,
        answers: currentAnswers(scenario, current, rights),
      });
    }
    if (route) return answer(route);
    // As the mock's `unrouted`: a document, draft or release of a repository the rights name, but no route, is not there.
    const document = DOCUMENT_REQUEST.exec(url.pathname);
    if (document && rights.some((r) => r.repository === document[1])) {
      return answer({ status: 404, body: { outcome: 'NOT_FOUND' } });
    }
    return answer({ status: 404, body: { outcome: 'MOCK_NO_ROUTE', method, path: url.pathname } });
  };

  return { fetch: fetchImpl as typeof fetch, state: () => state, goto: enter };
}
