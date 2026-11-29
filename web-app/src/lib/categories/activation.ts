/**
 * What the review of an activation knows (UC-KND-4, rest-api.adoc, The Compatibility Report, The Activation): the counts of
 * the report, and the refusals of the activation sorted into the ones the page tells in words.
 */
import { ApiError } from '../api/errors';
import type { ActiveVersion, Compatibility, DefinitionProblem } from '../api/types';

/** The most documents the report lists of each part; the totals say how many there are. */
export const MAX_LISTED = 200;

/** How many saved documents of the changed document types would fail the new form. */
export interface ReportTotals {
  /** The documents that are not released: their next save asks for the fields the new form needs. */
  failing: number;
  /** The released documents: they are never changed. */
  released: number;
}

/**
 * @param report the compatibility report
 * @returns the counts over every changed document type
 */
export function reportTotals(report: Compatibility | null): ReportTotals {
  return {
    failing: report?.kinds.reduce((sum, kind) => sum + kind.failingTotal, 0) ?? 0,
    released: report?.kinds.reduce((sum, kind) => sum + kind.releasedTotal, 0) ?? 0,
  };
}

/** What a refused activation asks the page to tell. */
export type Refusal =
  | { kind: 'confirm'; failing: number; released: number }
  | { kind: 'overtaken'; active: ActiveVersion | null }
  | { kind: 'invalid'; problems: DefinitionProblem[] }
  | { kind: 'changed' }
  | { kind: 'no-draft' }
  | { kind: 'no-changes' }
  | { kind: 'delivered' }
  | { kind: 'git' }
  | { kind: 'other'; error: ApiError };

/**
 * @param value any value
 * @returns it as a count, `0` when it is none
 */
function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

/**
 * Sorts a refusal of the activation.
 *
 * @param error the refusal the step-up handler handed back
 * @returns what the page tells; the confirmation of the failing documents is a question, every other kind a notice
 */
export function sortRefusal(error: ApiError): Refusal {
  switch (error.outcome) {
    case 'DOCUMENTS_WOULD_FAIL':
      return {
        kind: 'confirm',
        failing: count(error.details.failing),
        released: count(error.details.released),
      };
    case 'OVERTAKEN': {
      const active = error.details.active as ActiveVersion | undefined;
      return { kind: 'overtaken', active: active?.by ? active : null };
    }
    case 'CATEGORY_INVALID':
      return {
        kind: 'invalid',
        problems: Array.isArray(error.details.problems)
          ? (error.details.problems as DefinitionProblem[])
          : [],
      };
    case 'CHANGED_SINCE_REVIEW':
      return { kind: 'changed' };
    case 'NO_DRAFT':
      return { kind: 'no-draft' };
    case 'NO_CHANGES':
      return { kind: 'no-changes' };
    case 'DELIVERED':
      return { kind: 'delivered' };
    case 'GIT_UNAVAILABLE':
      return { kind: 'git' };
    default:
      return { kind: 'other', error };
  }
}

/** The key under which the acknowledgement of the failing documents is kept across the step-up's detour. */
const ACK_PREFIX = 'audit_notary_activation_ack:';

/**
 * Keeps the acknowledgement of the documents that would fail while the app leaves for the identity provider, which keeps
 * nothing of the page (PROVISIONAL, as `StepUpHandler`: to be replaced by the pending action of Token Sheriff, SESSION-8), so
 * that the person who confirmed before the confirmation of their identity is not asked a second time after it.
 *
 * @param category the category id
 * @param draft the identity of the draft that was reviewed: a draft kept later is another review
 */
export function rememberAcknowledgement(category: string, draft: string): void {
  try {
    window.sessionStorage.setItem(`${ACK_PREFIX}${category}`, draft);
  } catch {
    // Storage refused: the person is asked again after the return.
  }
}

/**
 * @param category the category id
 * @param draft the identity of the draft that is reviewed, `null` when there is none (the note is used up all the same)
 * @returns whether the failing documents of exactly this draft were acknowledged before the detour; the note is used up
 */
export function takeAcknowledgement(category: string, draft: string | null): boolean {
  try {
    const kept = window.sessionStorage.getItem(`${ACK_PREFIX}${category}`);
    window.sessionStorage.removeItem(`${ACK_PREFIX}${category}`);
    return draft !== null && kept === draft;
  } catch {
    return false;
  }
}
