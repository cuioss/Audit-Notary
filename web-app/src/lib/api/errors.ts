/**
 * The refusals of `/api/v1` (AUN-WEB-9) and the client's own failures.
 */

/** The outcomes a refusal names. */
export const OUTCOMES = [
  'UNAUTHENTICATED',
  'CSRF_REJECTED',
  'FORBIDDEN',
  'FIRST_LOGIN_REQUIRED',
  'VALIDATION',
  'GIT_UNAVAILABLE',
  'CONFLICT',
  'DOCUMENT_RELEASED',
  'REJECTED',
  'STEP_UP_REQUIRED',
  'INVALID_CREDENTIALS',
  'MANDATORY_FIELDS_MISSING',
  'CHANGED_SINCE_REVIEW',
  'MODEL_VERSIONS_DIFFER',
  'ASSESSMENT_OPEN',
  'TOO_MANY_LOGINS',
  'NOT_FOUND',
  'TOO_LARGE',
  'RENDER_UNAVAILABLE',
  'NOT_BINDABLE',
  'BINDING_CANDIDATES',
  'MANAGED_BY_SOURCE',
  'ID_TAKEN',
  'RETIRED',
  'READ_ONLY',
  'SERVICE_RETIRED',
  'STAGE_NOT_COMPLETABLE',
  'STAGE_NOT_APPLICABLE',
  'STAGE_STATE',
  'STAGE_LOCKED',
  'STAGES_OPEN',
  'TRANSFER_PENDING',
  'ORIGIN_HAS_RISK',
  'ORIGIN_NOT_RELEASED',
  'ORIGIN_NOT_A_GAP',
  'ORIGIN_NOT_TRANSFERABLE',
  'DELIVERED',
  'NO_DRAFT',
  'NO_CHANGES',
  'OVERTAKEN',
  'CATEGORY_INVALID',
  'DOCUMENTS_WOULD_FAIL',
  'TEMPLATE_INVALID',
  'NOT_EXPIRED',
  'UNREADABLE',
] as const;

/** An outcome of a refusal of the server. */
export type Outcome = (typeof OUTCOMES)[number];

/** The client's own failures: no answer in time, no connection, an answer that names no outcome. */
export type ClientFailure = 'TIMEOUT' | 'NETWORK' | 'UNEXPECTED';

/**
 * One field error of a `VALIDATION` refusal. For a save, a draft or a create of a document `part` names the part the
 * pointer is into: the pointer is the one of the form (rest-api.adoc, Decided Provisionally, point 9).
 */
export interface FieldError {
  pointer: string;
  code: string;
  part?: string;
  /**
   * The values the text of the code needs (rest-api.adoc, The Codes of a Violation): the other pointer of a pair, the
   * document type a switch left out and the one that needs it, the repository a category names. Only the violations of
   * the configuration carry them.
   */
  detail?: Record<string, string>;
}

/**
 * A request that did not succeed.
 *
 * `outcome` is the server's outcome or one of the client's own failures; the views decide by it,
 * never by the status code alone.
 */
export class ApiError extends Error {
  /** The outcome. */
  readonly outcome: Outcome | ClientFailure;
  /** The HTTP status, 0 when no answer arrived. */
  readonly status: number;
  /** The field errors of a `VALIDATION` refusal. */
  readonly errors: FieldError[];
  /**
   * The whole body of the refusal, for the outcomes that carry more than a word: the conflicts of `CONFLICT`, the
   * step-up address of `STEP_UP_REQUIRED`, the missing fields of `MANDATORY_FIELDS_MISSING`.
   */
  readonly details: Record<string, unknown>;

  /**
   * @param outcome the outcome
   * @param status the HTTP status, 0 when no answer arrived
   * @param errors the field errors of a `VALIDATION` refusal
   * @param details the body of the refusal
   */
  constructor(
    outcome: Outcome | ClientFailure,
    status: number,
    errors: FieldError[] = [],
    details: Record<string, unknown> = {},
  ) {
    super(outcome);
    this.name = 'ApiError';
    this.outcome = outcome;
    this.status = status;
    this.errors = errors;
    this.details = details;
  }
}

/**
 * @param value any value
 * @returns whether it is an outcome of the server
 */
export function isOutcome(value: unknown): value is Outcome {
  return typeof value === 'string' && (OUTCOMES as readonly string[]).includes(value);
}

/**
 * @param value any value
 * @returns whether it is an {@link ApiError}
 */
export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

/**
 * The catalogue key of the text a view shows for a failure.
 *
 * @param error the failure
 * @returns the message key
 */
export function errorMessageKey(error: unknown): string {
  if (!isApiError(error)) return 'error.unexpected';
  switch (error.outcome) {
    case 'FORBIDDEN':
      return 'error.forbidden';
    case 'GIT_UNAVAILABLE':
      return 'error.git-unavailable';
    case 'DOCUMENT_RELEASED':
      return 'error.document-released';
    case 'REJECTED':
      return 'error.rejected';
    case 'INVALID_CREDENTIALS':
      return 'error.invalid-credentials';
    case 'MANDATORY_FIELDS_MISSING':
      return 'error.mandatory-fields-missing';
    case 'CHANGED_SINCE_REVIEW':
      return 'error.changed-since-review';
    case 'TOO_MANY_LOGINS':
      return 'error.too-many-logins';
    case 'CONFLICT':
      return 'error.conflict';
    case 'ID_TAKEN':
      return 'error.id-taken';
    case 'RETIRED':
      return 'error.retired';
    case 'READ_ONLY':
      return 'error.read-only';
    case 'SERVICE_RETIRED':
      return 'error.service-retired';
    case 'MANAGED_BY_SOURCE':
      return 'error.managed-by-source';
    case 'NOT_BINDABLE':
      return 'error.not-bindable';
    case 'TOO_LARGE':
      return 'error.too-large';
    case 'ASSESSMENT_OPEN':
      return 'error.assessment-open';
    case 'MODEL_VERSIONS_DIFFER':
      return 'error.model-versions-differ';
    case 'STAGE_NOT_COMPLETABLE':
      return 'error.stage-not-completable';
    case 'STAGE_NOT_APPLICABLE':
      return 'error.stage-not-applicable';
    case 'STAGE_STATE':
      return 'error.stage-state';
    case 'STAGE_LOCKED':
      return 'error.stage-locked';
    case 'STAGES_OPEN':
      return 'error.stages-open';
    case 'TRANSFER_PENDING':
      return 'error.transfer-pending';
    case 'ORIGIN_HAS_RISK':
      return 'error.origin-has-risk';
    case 'ORIGIN_NOT_RELEASED':
      return 'error.origin-not-released';
    case 'ORIGIN_NOT_A_GAP':
      return 'error.origin-not-a-gap';
    case 'ORIGIN_NOT_TRANSFERABLE':
      return 'error.origin-not-transferable';
    case 'DELIVERED':
      return 'error.category-delivered';
    case 'NO_DRAFT':
      return 'error.category-no-draft';
    case 'NO_CHANGES':
      return 'error.category-no-changes';
    case 'CATEGORY_INVALID':
      return 'error.category-invalid';
    case 'NOT_EXPIRED':
      return 'error.not-expired';
    case 'UNREADABLE':
      return 'error.read.unreadable';
    case 'VALIDATION':
      return 'error.validation';
    case 'TIMEOUT':
    case 'NETWORK':
      return 'error.network';
    default:
      return 'error.unexpected';
  }
}

/**
 * @param error the failure
 * @returns the module whose configuration tailors the catalog of a `READ_ONLY` refusal (`details.tailoredIn`); `null`
 * for another failure and for a catalog that no configuration tailors
 */
export function readOnlyTailoredIn(error: unknown): string | null {
  if (!isApiError(error) || error.outcome !== 'READ_ONLY') return null;
  const tailoredIn = error.details.tailoredIn;
  return typeof tailoredIn === 'string' && tailoredIn !== '' ? tailoredIn : null;
}

/**
 * The catalogue key of the text a view shows when what it reads could not be read: the wording of a failed read, which keeps no
 * work and asks for nothing to be saved again (`errorMessageKey` speaks of a save).
 *
 * @param error the failure
 * @param subject what could not be read: a `list` (the default), or the `page` a person opened
 * @returns the message key
 */
export function readFailureKey(error: unknown, subject: 'list' | 'page' = 'list'): string {
  const prefix = subject === 'page' ? 'error.read.page' : 'error.read';
  if (!isApiError(error)) return `${prefix}.unexpected`;
  switch (error.outcome) {
    case 'GIT_UNAVAILABLE':
      return `${prefix}.git-unavailable`;
    case 'TIMEOUT':
    case 'NETWORK':
      return `${prefix}.network`;
    default:
      return `${prefix}.unexpected`;
  }
}

/**
 * The catalogue key of the reason a read failed for, as a sentence of its own: it stands after the sentence that names what
 * could not be read (`FailedReads`), so it names nothing itself.
 *
 * @param error the failure
 * @returns the message key
 */
export function readFailureReasonKey(error: unknown): string {
  if (!isApiError(error)) return 'read.failed.reason.unexpected';
  switch (error.outcome) {
    case 'GIT_UNAVAILABLE':
      return 'read.failed.reason.git-unavailable';
    case 'TIMEOUT':
    case 'NETWORK':
      return 'read.failed.reason.network';
    case 'FORBIDDEN':
      return 'read.failed.reason.forbidden';
    case 'NOT_FOUND':
      return 'read.failed.reason.not-found';
    default:
      return 'read.failed.reason.unexpected';
  }
}
