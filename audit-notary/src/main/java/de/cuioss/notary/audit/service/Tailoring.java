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
package de.cuioss.notary.audit.service;

import java.util.Set;

/**
 * The business functions and security practices of a SAMM model version an installation leaves out, by their ids as the
 * header of a released assessment records them (AUN-SAMM-8). A security practice keeps its own entry when its business
 * function is left out as well, so switching the function on again restores it.
 *
 * @param off the ids left out
 */
public record Tailoring(Set<String> off) {

    /** The tailoring that leaves nothing out. */
    public static final Tailoring NONE = new Tailoring(Set.of());

    /**
     * Copies the set.
     *
     * @param off the ids left out
     */
    public Tailoring {
        off = Set.copyOf(off);
    }

    /**
     * @param function the id of a business function
     * @param practice the id of one of its security practices
     * @return whether the practice is left out, alone or with its function
     */
    public boolean leavesOut(String function, String practice) {
        return off.contains(function) || off.contains(practice);
    }
}
