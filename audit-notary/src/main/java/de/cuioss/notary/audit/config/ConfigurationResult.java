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

import org.jspecify.annotations.Nullable;

import java.util.List;

/**
 * The result of loading the configuration directory: the configuration, or every violation, and the warnings.
 *
 * @param configuration the configuration; {@code null} when there is a violation
 * @param violations    the violations of severity {@code error}, empty for a valid configuration
 * @param warnings      the violations of severity {@code warning}, which a valid configuration may have
 */
public record ConfigurationResult(@Nullable AuditNotaryConfiguration configuration, List<Violation> violations,
List<Violation> warnings) {

    /**
     * Copies the lists.
     *
     * @param configuration the configuration
     * @param violations    the violations
     * @param warnings      the warnings
     */
    public ConfigurationResult {
        violations = List.copyOf(violations);
        warnings = List.copyOf(warnings);
    }

    /**
     * @return whether the configuration is valid
     */
    public boolean isValid() {
        return configuration != null && violations.isEmpty();
    }
}
