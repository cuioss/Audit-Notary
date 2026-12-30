/**
 * The ids of the SAMM scopes and of their assessments in the scenarios of the mock. An assessment is named in two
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

/** The scope Identity Platform: the segment of its address and the id of its document. */
export const IDENTITY = '01JZC2E4G6J8M0P2R4T6W8Y0A3';

/** The scope Web shop: the segment of its address and the id of its document. */
export const SHOP = '01JZC3F5H7K9N1Q3S5V7X9Z1B4';

/** The scope Organisation: the segment of its address and the id of its document. */
export const ORGANISATION = '01JZC4G6J8M0P2R4T6W8Y0A2C5';

/** The scope Mobile Apps, which the scenarios create: the segment of its address and the id of its document. */
export const MOBILE = '01JZC5H7K9N1Q3S5V7X9Z1B3D6';

/** The assessment Identity Platform 2026 Q4, in review: the segment of its address and the id of its document. */
export const IDENTITY_2026_Q4 = '01JZD4H6K8N0Q2S4V6X8Z0C2E5';

/** The assessment Web shop 2026 Q3, released: the segment of its address and the id of its document. */
export const SHOP_2026_Q3 = '01JZD5J7M9P1R3T5W7Y9B1D3F6';

/** The assessment Web shop 2026 Q4, which the scenarios create: the segment of its address and the id of its document. */
export const SHOP_2026_Q4 = '01JZD6K8N0Q2S4V6X8Z0C2E4G7';

/** The assessment Organisation 2026 H1, released: the segment of its address and the id of its document. */
export const ORGANISATION_2026_H1 = '01JZD7M9P1R3T5W7Y9B1D3F5H8';

/** The assessment Organisation 2026 H2, which the scenarios create: the segment of its address and the id of its document. */
export const ORGANISATION_2026_H2 = '01JZD8N0Q2S4V6X8Z0C2E4G6J9';

/** The assessment Mobile Apps 2026 Q4, which the scenarios create: the segment of its address and the id of its document. */
export const MOBILE_2026_Q4 = '01JZD9P1R3T5W7Y9B1D3F5H7K0';

/**
 * @param {string} assessment the segment of the address of an assessment of the scope Payments
 * @param {string} practice the id of a practice
 * @returns {string} the link to that practice of the assessment: the address of its sheet without the leading slash
 */
export function paymentsPractice(assessment, practice) {
  return `samm/scope/${PAYMENTS}/assessment/${assessment}/practice/${practice}`;
}
