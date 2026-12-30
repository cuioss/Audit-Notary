/**
 * The ids of the scope Payments and of its assessments in the scenarios of the mock. An assessment is named in two
 * places: by the segment of its address under the scope, which is also its id in the scope's list of assessments and
 * in a report and in a link to it, and by the id of its document, which the document requests and a release tag
 * carry. Both are its ULID. The scope has one id, its ULID, which is the id of its document as well.
 */

/** The scope Payments: the segment of its address and the id of its document. */
export const PAYMENTS = '01JZC1D3F5H7K9N1Q3S5V7X9Z2';

/** The assessment Payments 2025 Q4, released: the segment of its address. */
export const PAYMENTS_2025_Q4 = '01JZD1E3G5J7M9P1R3T5W7Y9B2';

/** The assessment Payments 2025 Q4: the id of its document. */
export const PAYMENTS_2025_Q4_DOCUMENT = PAYMENTS_2025_Q4;

/** The assessment Payments 2026 Q2, released: the segment of its address. */
export const PAYMENTS_2026_Q2 = '01JZD2F4H6K8N0Q2S4V6X8Z0C3';

/** The assessment Payments 2026 Q2: the id of its document. */
export const PAYMENTS_2026_Q2_DOCUMENT = PAYMENTS_2026_Q2;

/** The assessment Payments 2026 Q4, the open one: the segment of its address. */
export const PAYMENTS_2026_Q4 = '01JZD3G5J7M9P1R3T5W7Y9B1D4';

/** The assessment Payments 2026 Q4: the id of its document. */
export const PAYMENTS_2026_Q4_DOCUMENT = PAYMENTS_2026_Q4;

/**
 * @param {string} assessment the segment of the address of an assessment of the scope Payments
 * @param {string} practice the id of a practice
 * @returns {string} the link to that practice of the assessment: the address of its sheet without the leading slash
 */
export function paymentsPractice(assessment, practice) {
  return `samm/scope/${PAYMENTS}/assessment/${assessment}/practice/${practice}`;
}
