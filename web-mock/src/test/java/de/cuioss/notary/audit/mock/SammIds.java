/*
 * Copyright © 2026-present Oliver Wolff
 *
 * SPDX-License-Identifier: FSL-1.1-ALv2
 *
 * Licensed under the Functional Source License, Version 1.1, ALv2 Future License
 * (the "License"); you may not use this file except in compliance with the License.
 * The License is in the file LICENSE.md at the root of this repository and at
 * https://github.com/cuioss/Audit-Notary/blob/main/LICENSE.md.
 */
package de.cuioss.notary.audit.mock;

/**
 * The ids of the scope Payments and of its assessments in the scenarios. An assessment has two: the segment of its
 * address under the scope, which is also its id in the scope's list of assessments and in a report, and the id of its
 * document, which the document requests, a release tag and a reference to it carry. The scope has one id, which is the id
 * of its document as well.
 */
public final class SammIds {

    /** The scope Payments: the segment of its address and the id of its document. */
    public static final String PAYMENTS = "payments";

    /** The assessment Payments 2025 Q4, released: the segment of its address. */
    public static final String PAYMENTS_2025_Q4 = "2025-q4";

    /** The assessment Payments 2025 Q4: the id of its document. */
    public static final String PAYMENTS_2025_Q4_DOCUMENT = "payments-2025-q4";

    /** The assessment Payments 2026 Q2, released: the segment of its address. */
    public static final String PAYMENTS_2026_Q2 = "2026-q2";

    /** The assessment Payments 2026 Q2: the id of its document. */
    public static final String PAYMENTS_2026_Q2_DOCUMENT = "payments-2026-q2";

    /** The assessment Payments 2026 Q4, the open one: the segment of its address. */
    public static final String PAYMENTS_2026_Q4 = "2026-q4";

    /** The assessment Payments 2026 Q4: the id of its document. */
    public static final String PAYMENTS_2026_Q4_DOCUMENT = "payments-2026-q4";

    private SammIds() {
    }
}
