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
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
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
    @DisplayName("holds every entry the release offers in a catalog, in its order")
    void catalogs() {
        assertEquals(Map.of(
                "samm", Map.of(),
                "threat-models", Map.of(),
                "incident-reports", Map.of(
                        "incident-severity", List.of("low", "medium", "high", "critical"),
                        "response-action", List.of("containment", "recovery", "other"),
                        "notification-channel", List.of("reporting-portal", "email", "phone", "post", "other"),
                        "root-cause-category", List.of("configuration", "software-defect", "process", "access-control",
                                "third-party", "other")),
                "isms", Map.of()), byModule(ModuleDeclaration::catalogs));
    }

    @Test
    @DisplayName("holds every label field with its values, in their order")
    void labels() {
        assertEquals(Map.of(
                        "samm", Map.of("scope.subject", List.of("team", "service", "organisation")),
                        "threat-models", Map.of(
                                "threat-model.model.threats.categories", List.of("Spoofing", "Tampering", "Repudiation",
                                        "Information Disclosure", "Denial of Service", "Elevation of Privilege"),
                                "threat-model.model.threats.attributes.status", List.of("open", "mitigated", "accepted"),
                                "threat-model.model.mitigations.attributes.status", List.of("planned", "implemented"),
                                "threat-model.model.components.type", List.of("external-entity", "process", "data-store")),
                        "incident-reports", Map.of(
                                "incident.triage.categories", List.of("security-incident", "personal-data-breach"),
                                "incident.privacy-assessment.risk", List.of("unlikely", "risk", "high-risk")),
                        "isms", Map.of(
                                "risk.rating", List.of("low", "medium", "high", "critical"),
                                "risk.treatment", List.of("mitigate", "accept", "transfer", "avoid"),
                                "audit-report.findings.severity", List.of("major", "minor", "observation"))),
                byModule(ModuleDeclaration::labels));
    }

    private static Map<String, Map<String, List<String>>> byModule(
            Function<ModuleDeclaration, Map<String, List<String>>> lists) {
        return ModuleRegistry.MODULES.stream().collect(Collectors.toMap(ModuleDeclaration::id, lists));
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
