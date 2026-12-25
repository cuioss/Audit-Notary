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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("ModuleRegistry: what the modules of the release declare (configurable-content.adoc, Per Module)")
class ModuleRegistryTest {

    private static List<String> relations(String module) {
        return ModuleRegistry.find(module).orElseThrow().parts().stream()
                .map(part -> part.id() + part.relies().stream().sorted().toList()
                        + part.elsewhere().stream().map(other -> " " + other.module() + ":" + other.part())
                                .collect(Collectors.joining()))
                .toList();
    }

    @Test
    @DisplayName("holds the parts in their order with what each relies on")
    void parts() {
        assertEquals(List.of("scope[]", "assessment[scope]", "targets[scope]", "gaps[assessment, targets]",
                "risk-bridge[gaps] isms:risk", "comparison[assessment]", "evidence[assessment]"), relations("samm"));
        assertEquals(List.of("threat-model[]", "recipes[threat-model]", "risk-transfer[threat-model] isms:risk"),
                relations("threat-models"));
        assertEquals(List.of("incident[]"), relations("incident-reports"));
        assertEquals(List.of("policy[]", "isms-scope[]", "audit-report[]", "management-review[]", "risk[]"),
                relations("isms"));
        assertTrue(ModuleRegistry.find("other").isEmpty());
    }

    @Test
    @DisplayName("tells a document type from a function")
    void documentTypes() {
        assertEquals(Set.of("scope", "assessment", "threat-model", "incident", "policy", "isms-scope", "audit-report",
                "management-review", "risk"),
                ModuleRegistry.MODULES.stream().flatMap(module -> module.parts().stream())
                        .filter(ModulePart::documentType).map(ModulePart::id).collect(Collectors.toSet()));
    }
}
