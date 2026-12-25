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

import java.util.Set;

/**
 * One part a module declares.
 *
 * @param id           the id of the part
 * @param documentType whether the part is a document type of the module; otherwise it is a function
 * @param relies       the ids of the parts of the same module it relies on; none of them can be off while it is not
 * @param elsewhere    the parts of other modules it relies on; it is not offered while one of them is off, and the
 *                     configuration stays valid
 */
public record ModulePart(String id, boolean documentType, Set<String> relies, Set<Elsewhere> elsewhere) {

    /**
     * A part of another module.
     *
     * @param module the id of the module
     * @param part   the id of its part
     */
    public record Elsewhere(String module, String part) {
    }

    /**
     * Copies the sets.
     *
     * @param id           the id
     * @param documentType whether it is a document type
     * @param relies       the parts of the same module
     * @param elsewhere    the parts of other modules
     */
    public ModulePart {
        relies = Set.copyOf(relies);
        elsewhere = Set.copyOf(elsewhere);
    }

    static ModulePart documentType(String id, String... relies) {
        return new ModulePart(id, true, Set.of(relies), Set.of());
    }

    static ModulePart function(String id, String... relies) {
        return new ModulePart(id, false, Set.of(relies), Set.of());
    }

    ModulePart relyingOn(String module, String part) {
        return new ModulePart(id, documentType, relies, Set.of(new Elsewhere(module, part)));
    }
}
