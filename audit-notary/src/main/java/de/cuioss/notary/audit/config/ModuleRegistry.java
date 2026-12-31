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

import lombok.experimental.UtilityClass;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * The modules this release knows, with their parts, settings, catalogs and label fields
 * ({@code doc/concepts/configurable-content.adoc}, Per Module and The Module Registry). It is the one place of the
 * server that lists them; the validation of the configuration reads it.
 */
@UtilityClass
public class ModuleRegistry {

    /** The id of the SAMM module. */
    public static final String SAMM = "samm";
    /** The id of the module of the threat models. */
    public static final String THREAT_MODELS = "threat-models";
    /** The id of the module of the incident reports. */
    public static final String INCIDENT_REPORTS = "incident-reports";
    /** The id of the ISMS module. */
    public static final String ISMS = "isms";

    /** The setting of SAMM that pins the model versions. */
    static final String MODELS = "models";
    /** The setting of SAMM that lists the business functions and security practices. */
    static final String TAILORING = "tailoring";

    private static final String SCOPE = "scope";
    private static final String ASSESSMENT = "assessment";
    private static final String TARGETS = "targets";
    private static final String GAPS = "gaps";
    private static final String THREAT_MODEL = "threat-model";
    private static final String RISK = "risk";
    private static final String OTHER = "other";

    /** The modules in the order of the concept. */
    public static final List<ModuleDeclaration> MODULES = List.of(
            new ModuleDeclaration(SAMM, List.of(
                            ModulePart.documentType(SCOPE),
                            ModulePart.documentType(ASSESSMENT, SCOPE),
                            ModulePart.function(TARGETS, SCOPE),
                            ModulePart.function(GAPS, ASSESSMENT, TARGETS),
                            ModulePart.function("risk-bridge", GAPS).relyingOn(ISMS, RISK),
                            ModulePart.function("comparison", ASSESSMENT),
                            ModulePart.function("evidence", ASSESSMENT)),
                    Set.of(MODELS, TAILORING), Map.of(),
                    Map.of("scope.subject", List.of("team", "service", "organisation"))),
            new ModuleDeclaration(THREAT_MODELS, List.of(
                            ModulePart.documentType(THREAT_MODEL),
                            ModulePart.function("recipes", THREAT_MODEL),
                            ModulePart.function("risk-transfer", THREAT_MODEL).relyingOn(ISMS, RISK)),
                    Set.of(), Map.of(), Map.of(
                            "threat-model.model.threats.categories", List.of("Spoofing", "Tampering", "Repudiation",
                                    "Information Disclosure", "Denial of Service", "Elevation of Privilege"),
                            "threat-model.model.threats.attributes.status", List.of("open", "mitigated", "accepted"),
                            "threat-model.model.mitigations.attributes.status", List.of("planned", "implemented"),
                            "threat-model.model.components.type", List.of("external-entity", "process", "data-store"))),
            new ModuleDeclaration(INCIDENT_REPORTS, List.of(ModulePart.documentType("incident")), Set.of(), Map.of(
                    "incident-severity", List.of("low", "medium", "high", "critical"),
                    "response-action", List.of("containment", "recovery", OTHER),
                    "notification-channel", List.of("reporting-portal", "email", "phone", "post", OTHER),
                    "root-cause-category", List.of("configuration", "software-defect", "process", "access-control",
                            "third-party", OTHER)), Map.of(
                    "incident.triage.categories", List.of("security-incident", "personal-data-breach"),
                    "incident.privacy-assessment.risk", List.of("unlikely", RISK, "high-risk"))),
            new ModuleDeclaration(ISMS, List.of(
                            ModulePart.documentType("policy"),
                            ModulePart.documentType("isms-scope"),
                            ModulePart.documentType("audit-report"),
                            ModulePart.documentType("management-review"),
                            ModulePart.documentType(RISK)),
                    Set.of(), Map.of(), Map.of(
                            "risk.rating", List.of("low", "medium", "high", "critical"),
                            "risk.treatment", List.of("mitigate", "accept", "transfer", "avoid"),
                            "audit-report.findings.severity", List.of("major", "minor", "observation"))));

    /**
     * The security practices of each business function by the short ids of the module. Both model versions have the
     * same ones: https://github.com/owaspsamm/core/tree/v2.1.0/model and
     * https://github.com/owaspsamm/core/tree/v2.2.0/model, directories {@code business_functions} and
     * {@code security_practices}.
     */
    private static final Map<String, List<String>> SAMM_FUNCTIONS = Map.of(
            "governance", List.of("sm", "pc", "eg"),
            "design", List.of("ta", "sr", "sa"),
            "implementation", List.of("sb", "sd", "dm"),
            "verification", List.of("aa", "rt", "st"),
            "operations", List.of("im", "em", "om"));

    /** The SAMM model versions the module knows, each with the security practices of its business functions. */
    static final Map<String, Map<String, List<String>>> SAMM_VERSIONS = Map.of("v2.1.0", SAMM_FUNCTIONS, "v2.2.0",
            SAMM_FUNCTIONS);

    /**
     * The first segments of a link or an address that no document category can have as its id
     * ({@code doc/concepts/configurable-content.adoc}, The Document Category's Entry). The addresses
     * outside the shell are reserved as well, {@link SharedNames#outsideShell()}.
     */
    static final Set<String> RESERVED_IDS = Stream.concat(MODULES.stream().map(ModuleDeclaration::id),
            Stream.of("catalogs", "persons", "due", "reports", "settings", "categories", "directory", "welcome", "api", "q", "mcp"))
            .collect(Collectors.toUnmodifiableSet());

    /**
     * @param id the id of a content element
     * @return the declaration of the module, or empty when the release knows no module of this id
     */
    public static Optional<ModuleDeclaration> find(String id) {
        return MODULES.stream().filter(module -> module.id().equals(id)).findFirst();
    }
}
