/**
 * The ids of the scope Payments and of its assessments in the scenarios of the mock. An assessment has two: the segment
 * of its address under the scope, which is also its id in the scope's list of assessments and in a report, and the id of
 * its document, which the document requests, a release tag and a reference to it carry. The scope has one id, which is
 * the id of its document as well.
 */

/** The scope Payments: the segment of its address and the id of its document. */
export const PAYMENTS = 'payments';

/** The assessment Payments 2025 Q4, released: the segment of its address. */
export const PAYMENTS_2025_Q4 = '2025-q4';

/** The assessment Payments 2025 Q4: the id of its document. */
export const PAYMENTS_2025_Q4_DOCUMENT = 'payments-2025-q4';

/** The assessment Payments 2026 Q2, released: the segment of its address. */
export const PAYMENTS_2026_Q2 = '2026-q2';

/** The assessment Payments 2026 Q2: the id of its document. */
export const PAYMENTS_2026_Q2_DOCUMENT = 'payments-2026-q2';

/** The assessment Payments 2026 Q4, the open one: the segment of its address. */
export const PAYMENTS_2026_Q4 = '2026-q4';

/** The assessment Payments 2026 Q4: the id of its document. */
export const PAYMENTS_2026_Q4_DOCUMENT = 'payments-2026-q4';
