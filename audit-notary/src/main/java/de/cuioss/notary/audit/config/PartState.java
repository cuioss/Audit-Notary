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

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/**
 * The state of a module part ({@code doc/concepts/configurable-content.adoc}, Common to Every Module).
 */
public enum PartState {

    /** In use: asked, computed and shown. */
    USED,

    /** Kept and shown, but nothing new is asked. */
    SHOWN,

    /** Left out: neither asked nor shown. */
    OFF;

    /**
     * @param wireName the state as a module file writes it, e.g. {@code used}
     * @return the state, or empty for an unknown name
     */
    public static Optional<PartState> fromWireName(String wireName) {
        return Arrays.stream(values()).filter(state -> state.name().toLowerCase(Locale.ROOT).equals(wireName))
                .findFirst();
    }
}
