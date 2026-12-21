/**
 * What the lens ISMS knows of the risk register (rest-api.adoc, ISMS Requests): the repository and the document type of a
 * risk, the addresses of its pages, the number the first save assigns and the address segment it becomes, the filters of the
 * register, the origin of a risk and the words that sort what a refusal of an origin means.
 *
 * Nothing here touches the network or a component.
 */
import type { ApiError } from '../api/errors';
import type {
  Category,
  RegisterRisk,
  RiskLink,
  RiskRating,
  RiskTreatment,
  WorkflowState,
} from '../api/types';
import { isOffered } from '../choices/choices';
import type { SelectOption } from '../components/Select.svelte';
import { formatAddress, routesUnder } from '../routes';
import { ISMS_CATEGORY, REGISTER_REPOSITORY } from './model';

/** The document type of a risk, the only one of `isms-register`. */
export const RISK_KIND = 'risk';

/**
 * The JSON Pointers, into the schema of a risk, of the fields whose values are an `enum`, and the keys of their served
 * labels (`GET /api/v1/labels/isms`, `<document type>.<path>`).
 */
export const RISK_RATING_POINTER = '/properties/rating';
export const RISK_TREATMENT_POINTER = '/properties/treatment';
export const RISK_RATING_LABELS = 'risk.rating';
export const RISK_TREATMENT_LABELS = 'risk.treatment';

/** The transition that submits a risk for review. */
export const RISK_SUBMIT = 'isms.submit';

/**
 * The ISMS as the pages of the risk register need the category: not a generic one, so it is known here, with the one document
 * type of `isms-register`.
 */
export const ISMS_RISKS: Category = {
  id: ISMS_CATEGORY,
  generic: false,
  kinds: [{ id: RISK_KIND, repository: REGISTER_REPOSITORY }],
};

/**
 * The routes of the register this lens draws as columns: the register, a new risk, a risk. The release and the comparison of a
 * risk are pages of their own.
 */
export const RISK_ROUTES: readonly string[] = routesUnder('isms').filter(
  (route) =>
    route.startsWith('isms.risk') && route !== 'isms.risk.release' && route !== 'isms.risk.compare',
);

/** The part of a risk that holds its file. */
export const RISK_PART = 'data';

/**
 * @param origin the reference of the gap or the threat a risk is made from; a risk of no origin without one
 * @returns the address of the form of a new risk
 */
export function newRiskAddress(origin?: string | null): string {
  return formatAddress({
    route: 'isms.risks.new',
    params: {},
    ...(origin ? { query: { origin } } : {}),
  });
}

/**
 * @param origin a reference the server named (the `reference` of a gap), which is its text and not the app's
 * @returns the address of the form of a new risk made from it; `null` for a reference the address does not admit, so that
 * what the server wrote never makes the page fail
 */
export function tryNewRiskAddress(origin: string): string | null {
  try {
    return newRiskAddress(origin);
  } catch {
    return null;
  }
}

/**
 * @param id the number of a risk, `R-<n>`; the address segment (`r-<n>`) is taken as it is
 * @param at a release (`v<n>`) or a commit id for the risk as it was then; the current state without one
 * @returns the address of the risk
 */
export function riskAddress(id: string, at?: string | null): string {
  return formatAddress({
    route: 'isms.risk',
    params: { entry: entryOf(id) },
    ...(at ? { query: { at } } : {}),
  });
}

/**
 * @param id the number of a risk
 * @returns the address of its review and release
 */
export function riskReleaseAddress(id: string): string {
  return formatAddress({ route: 'isms.risk.release', params: { entry: entryOf(id) } });
}

/**
 * @param id the number of a risk
 * @param from the earlier release; none offers the pairs of neighbouring releases
 * @param to the later release; none is the current state
 * @returns the address of the comparison of two releases of the risk
 */
export function riskCompareAddress(id: string, from?: string | null, to?: string | null): string {
  const query: Record<string, string> = {};
  if (from) query.from = from;
  if (to) query.to = to;
  return formatAddress({
    route: 'isms.risk.compare',
    params: { entry: entryOf(id) },
    ...(Object.keys(query).length > 0 ? { query } : {}),
  });
}

/**
 * @param id the number of a risk, `R-018`, or the address segment `r-018`
 * @returns the address segment: the number in lower case
 */
export function entryOf(id: string): string {
  return id.toLowerCase();
}

/**
 * @param entry the address segment of a risk, `r-018`
 * @returns the number of the risk, which every request names: the segment in upper case
 */
export function idOf(entry: string): string {
  return entry.toUpperCase();
}

/** The filters of the register; an empty value lets everything pass. */
export interface RiskFilter {
  rating: RiskRating | '';
  treatment: RiskTreatment | '';
  state: WorkflowState | '';
}

/** The filter that lets every entry pass. */
export const NO_FILTER: RiskFilter = { rating: '', treatment: '', state: '' };

/** The options a filter offers: the served options, or their values. */
type Offered = readonly (SelectOption | string)[];

/**
 * @param value a value of the rating select
 * @param offered the ratings it offered: the `enum` of the risk schema
 * @returns it when it is one of them, else the empty choice
 */
export function ratingChoice(value: string, offered: Offered): RiskFilter['rating'] {
  return isOffered(value, offered) ? (value as RiskRating) : '';
}

/**
 * @param value a value of the treatment select
 * @param offered the treatments it offered: the `enum` of the risk schema
 * @returns it when it is one of them, else the empty choice
 */
export function treatmentChoice(value: string, offered: Offered): RiskFilter['treatment'] {
  return isOffered(value, offered) ? (value as RiskTreatment) : '';
}

/**
 * @param value a value of the state select
 * @param offered the states it offered: the workflow states the server serves for the document type `risk`
 * @returns it when it is one of them, else the empty choice
 */
export function stateChoice(value: string, offered: Offered): RiskFilter['state'] {
  return isOffered(value, offered) ? (value as WorkflowState) : '';
}

/**
 * @param filter the filters set
 * @returns whether any filter is set
 */
export function isFiltered(filter: RiskFilter): boolean {
  return filter.rating !== '' || filter.treatment !== '' || filter.state !== '';
}

/**
 * @param risks the entries of the register, ordered by number
 * @param filter the filters
 * @returns the entries that pass every filter set, in the same order
 */
export function filterRisks(risks: readonly RegisterRisk[], filter: RiskFilter): RegisterRisk[] {
  return risks.filter(
    (risk) =>
      (filter.rating === '' || risk.rating === filter.rating) &&
      (filter.treatment === '' || risk.treatment === filter.treatment) &&
      (filter.state === '' || risk.state === filter.state),
  );
}

/**
 * @param risks the entries of the register
 * @returns how many are in review: the ones an approver is to look at
 */
export function inReviewCount(risks: readonly RegisterRisk[]): number {
  return risks.filter((risk) => risk.state === 'in-review').length;
}

/**
 * The risk that a refusal of an origin names (`ORIGIN_HAS_RISK`), as the server's text: only an address of the app is a
 * link, so a server's text never opens anything the app does not know.
 *
 * @param error a refusal of the draft or of the create
 * @returns the risk the refusal names, or `null`
 */
export function riskOfRefusal(error: ApiError): RiskLink | null {
  const risk = error.details.risk;
  if (typeof risk !== 'object' || risk === null) return null;
  const { id, entry, title, address } = risk as Record<string, unknown>;
  if (
    typeof id !== 'string' ||
    typeof entry !== 'string' ||
    typeof title !== 'string' ||
    typeof address !== 'string'
  ) {
    return null;
  }
  return { id, entry, title, address };
}

/**
 * Whether a refusal of the draft is one the page tells itself, in place of the form: the origin is no gap, no threat that can
 * be transferred, not released, or already a risk.
 *
 * @param error a refusal of the draft
 * @returns the catalogue key of what the page says, or `null` for a refusal it does not tell by an origin
 */
export function originRefusalKey(error: ApiError): string | null {
  switch (error.outcome) {
    case 'ORIGIN_HAS_RISK':
      return 'isms.new.origin.has-risk';
    case 'ORIGIN_NOT_RELEASED':
      return 'isms.new.origin.not-released';
    case 'ORIGIN_NOT_A_GAP':
      return 'isms.new.origin.not-a-gap';
    case 'ORIGIN_NOT_TRANSFERABLE':
      return 'isms.new.origin.not-transferable';
    default:
      return null;
  }
}
