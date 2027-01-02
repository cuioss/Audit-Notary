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
package de.cuioss.notary.audit.config;

import java.time.Duration;
import java.time.Period;

/**
 * What {@code audit-notary.yaml} says about saving, drafts, anchoring and the person directory (AUN-CONF-1): the
 * sections {@code save}, {@code drafts}, {@code anchor} and {@code directory}.
 *
 * @param maxAttempts          the attempts of a save whose lease is refused, {@code save.max-attempts}
 * @param draftExpiry          the period after which an unchanged draft is deleted, {@code drafts.expiry}
 * @param anchoring            how releases and checkpoints are anchored, {@code anchor.provider}
 * @param checkpointInterval   the interval of the checkpoints, {@code anchor.checkpoint-interval}
 * @param confirmationInterval the interval in which a person confirms their entry,
 *                             {@code directory.confirmation-interval}
 */
public record StoreSettings(int maxAttempts, Period draftExpiry, Anchoring anchoring, Duration checkpointInterval,
Period confirmationInterval) {

    /** The settings of a file without the four sections. */
    public static final StoreSettings DEFAULTS = new StoreSettings(3, Period.ofDays(30), Anchoring.SIGNED,
            Duration.ofDays(1), Period.ofMonths(12));

    /** The providers of the anchor the application has. */
    public enum Anchoring {
        /** The application signs its own timestamps with the anchor key. */
        SIGNED,
        /** Nothing is anchored. */
        NONE
    }
}
