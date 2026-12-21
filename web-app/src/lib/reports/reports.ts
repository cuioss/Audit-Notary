/**
 * What the pages of the lens Reports know: their addresses, the words of a status, the typed date or tag of the risk
 * register and the order of the threat evaluation (rest-api.adoc, Reports Requests).
 */
import type {
  LabelsAnswer,
  RiskRating,
  ThreatEvaluationModel,
  ThreatStatus,
  ValueDescriptor,
} from '../api/types';
import { PROTECTION_DIMENSIONS } from '../api/types';
import { labelsOf } from '../choices/choices';
import type { StatusTone } from '../components/StatusLabel.svelte';
import { checkReturn, formatAddress, isQueryValue } from '../routes';

/** The dashboard of the lens. */
export const REPORTS_ADDRESS = '/reports';

/** The trend of every scope. */
export const SAMM_TREND_ADDRESS = '/reports/samm-trend';

/** The comparison of two assessments of one scope. */
export const SAMM_COMPARE_ADDRESS = '/reports/samm-compare';

/** The threat models evaluated across the services. */
export const THREAT_EVALUATION_ADDRESS = '/reports/threat-evaluation';

/** The risk register as of a date or tag. */
export const RISK_REGISTER_ADDRESS = '/reports/risk-register';

/**
 * @param scope the scope to draw by business function; every scope without it
 * @returns the address of the trend report
 */
export function trendAddress(scope?: string): string {
  return formatAddress({
    route: 'reports.samm-trend',
    params: {},
    ...(scope ? { query: { scope } } : {}),
  });
}

/**
 * @param scope the scope
 * @param from the earlier assessment
 * @param to the later assessment
 * @returns the address of the comparison; without `from` and `to` the page offers the pairs of the scope
 */
export function compareAddress(scope?: string, from?: string, to?: string): string {
  const query: Record<string, string> = {};
  if (scope) query.scope = scope;
  if (scope && from && to) {
    query.from = from;
    query.to = to;
  }
  return formatAddress({ route: 'reports.samm-compare', params: {}, query });
}

/**
 * @param asOf the date or tag; the register as of now without it
 * @returns the address of the risk register
 */
export function riskRegisterAddress(asOf?: string): string {
  return formatAddress({
    route: 'reports.risk-register',
    params: {},
    ...(asOf ? { query: { 'as-of': asOf } } : {}),
  });
}

/**
 * The address a report row links to is the server's text: it is drawn as a link only when it is an address of the app
 * (the canonical-address check of the command palette and the login return), otherwise the row shows the name alone.
 *
 * @param address the `address` of a row as served
 * @returns the address when the app has it, `null` otherwise
 */
export function linkTarget(address: string | null | undefined): string | null {
  return address && checkReturn(address) === address ? address : null;
}

/**
 * @param text what the person typed into the date-or-tag field
 * @returns whether the address admits it (the pattern of the query `as-of` in `canonical-addresses.json`); the server
 * decides whether it is a date or tag that exists
 */
export function isAsOfText(text: string): boolean {
  return isQueryValue('as-of', text);
}

/** A calendar date as the server reads it. */
const DATE_TEXT = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @param text a value of `as-of`
 * @returns whether the server reads it as a calendar date and not as the name of a tag
 */
export function isDateText(text: string): boolean {
  return DATE_TEXT.test(text);
}

/**
 * @param instant an ISO 8601 date-time
 * @returns its calendar day in UTC, `YYYY-MM-DD`, whatever the zone of the reader (the day the server dates a commit
 * by); the value itself when it is no date-time
 */
export function utcDay(instant: string): string {
  const date = new Date(instant);
  return Number.isNaN(date.getTime()) ? instant : date.toISOString().slice(0, 10);
}

/**
 * The catalogue key of the sentence for a refusal of `as-of`.
 *
 * @param code the code of the `422` with the pointer `/as-of`
 * @returns the message key
 */
export function asOfErrorKey(code: string): string {
  switch (code) {
    case 'FUTURE':
      return 'reports.risk.asof.future';
    case 'UNKNOWN_TAG':
      return 'reports.risk.asof.unknown-tag';
    default:
      return 'reports.risk.asof.pattern';
  }
}

/**
 * @param status the review state of a threat model
 * @returns the tone of its dot; the two states that need the person are drawn as a box instead
 */
export function statusTone(status: ThreatStatus): StatusTone {
  return status === 'ok' ? 'success' : 'neutral';
}

/**
 * @param rating the rating of a risk
 * @returns the tone of its dot; the word always says it
 */
export function ratingTone(rating: RiskRating): StatusTone {
  return rating === 'critical' ? 'danger' : rating === 'high' ? 'attention' : 'neutral';
}

/**
 * @param interval an ISO 8601 period of whole months, such as `P6M`
 * @returns the months, or `null` for any other period
 */
export function intervalMonths(interval: string): number | null {
  const match = /^P(\d{1,3})M$/.exec(interval);
  return match ? Number(match[1]) : null;
}

/**
 * @param dimension a dimension of a protection need (`confidentiality`)
 * @returns the JSON Pointer, into the schema of the catalog `service`, of the field whose `enum` names its levels
 */
export function protectionLevelPointer(dimension: string): string {
  return `/properties/protection-needs/properties/${dimension}`;
}

/**
 * @param dimension a dimension of a protection need
 * @returns the key of the served `directory` labels of its levels (`service.protection-needs.confidentiality`)
 */
export function protectionLevelLabels(dimension: string): string {
  return `service.protection-needs.${dimension}`;
}

/**
 * The words of a protection need that no single dimension holds (the need of a service, the highest of its dimensions):
 * the served descriptors of the levels of every dimension, the first that names a level being its words.
 *
 * @param labels the served `directory` labels, or nothing while they are not read
 * @returns the descriptors of the levels, dimension after dimension
 */
export function protectionNeedLabels(labels: LabelsAnswer | null | undefined): ValueDescriptor[] {
  return PROTECTION_DIMENSIONS.flatMap((dimension) =>
    labelsOf(labels, protectionLevelLabels(dimension)),
  );
}

/**
 * @param level a protection need
 * @param levels the levels of a protection need in rising order: the `enum` of the service schema
 * @returns its place in a list that starts with the highest; a level the schema does not declare comes last
 */
export function needRank(level: string, levels: readonly string[]): number {
  const index = levels.indexOf(level);
  return index < 0 ? levels.length : levels.length - 1 - index;
}

/** The orders the threat evaluation offers. */
export const THREAT_SORTS = ['due', 'service', 'open', 'untreated'] as const;

/** One order of the threat evaluation. */
export type ThreatSort = (typeof THREAT_SORTS)[number];

/**
 * Orders the rows of the threat evaluation on the page. `due` is the order of the server (the review due first, a model
 * without one last) and is not changed; the others break ties by the name of the service.
 *
 * @param models the rows as served
 * @param sort the order
 * @param locale the language, for the names
 * @returns a new list
 */
export function sortModels(
  models: ThreatEvaluationModel[],
  sort: ThreatSort,
  locale: string,
): ThreatEvaluationModel[] {
  const byName = (a: ThreatEvaluationModel, b: ThreatEvaluationModel) =>
    a.service.name.localeCompare(b.service.name, locale, { sensitivity: 'base' }) ||
    a.model.localeCompare(b.model);
  switch (sort) {
    case 'service':
      return models.toSorted(byName);
    case 'open':
      return models.toSorted((a, b) => b.threats.open - a.threats.open || byName(a, b));
    case 'untreated':
      return models.toSorted((a, b) => b.threats.untreated - a.threats.untreated || byName(a, b));
    default:
      return [...models];
  }
}
