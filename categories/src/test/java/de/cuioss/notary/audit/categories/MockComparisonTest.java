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
package de.cuioss.notary.audit.categories;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Compares every schema and every list of states with the one the mock serves. A wanted difference is listed with its
 * reason; any other one fails, and so does a listed one that is gone.
 */
@DisplayName("The definitions compared with the schemas the mock serves")
class MockComparisonTest {

    private static final String COMPLETION = "the library records the completion of a stage under its reserved key gdr";
    private static final String NARRATIVE = "a fragment narrative/<name>.adoc of the document (AUN-IR-1)";
    private static final String SAMM_TITLE = "the limits of a title in the REST API register (1 to 200)";
    private static final String NO_FIELD = "AUN-SAMM-1 names no such field";
    private static final String SAMM_FIELD = "a field AUN-SAMM-1 names and the mock's schema lacks";
    private static final String SUBJECT = "a team, a service or the literal organisation (AUN-SAMM-2)";
    private static final String MODEL_VERSION = "AUN-SAMM-1 names the field model-version";
    private static final String ASSESSORS = "the user who creates the assessment and 30 further ones, each once "
            + "(REST API register)";
    private static final String PRACTICE = "the answers and the evidence of one practice, saved apart (AUN-SAMM-3)";

    private static Map<String, String> differences(String module, String kind) {
        return switch (module + "/" + kind) {
            case "samm/scope" -> Map.of(
                    "/title minLength: 1, in the mock null", SAMM_TITLE,
                    "/title maxLength: 200, in the mock 120", SAMM_TITLE,
                    "/subject: mandatory only in the definition", SUBJECT,
                    "/subject type: null, in the mock string", SUBJECT,
                    "/subject format: null, in the mock gdr-link", SUBJECT,
                    "/subject oneOf: [{type=string, format=gdr-link, gdr-catalogs=[team, service], "
                            + "pattern=^catalogs/(team|service)/[A-Za-z0-9_-]+$}, {const=organisation}], "
                            + "in the mock null", SUBJECT,
                    "/targets: only in the definition", SAMM_FIELD,
                    "/model-version: only in the definition", "the modelVersion of a scope in the REST API register",
                    "/description: only in the mock", NO_FIELD);
            case "samm/assessment" -> assessment();
            case "incident-reports/incident" -> Map.of(
                    "/triage/completion: only in the mock", COMPLETION,
                    "/privacy-assessment/completion: only in the mock", COMPLETION,
                    "/response/completion: only in the mock", COMPLETION,
                    "/notifications/completion: only in the mock", COMPLETION,
                    "/review/completion: only in the mock", COMPLETION,
                    "/review/course: only in the mock", NARRATIVE,
                    "/review/root-cause-analysis: only in the mock", NARRATIVE,
                    "/review/lessons: only in the mock", NARRATIVE);
            default -> Map.of();
        };
    }

    private static Map<String, String> assessment() {
        Map<String, String> differences = new TreeMap<>(Map.of(
                "/title minLength: 1, in the mock null", SAMM_TITLE,
                "/title maxLength: 200, in the mock 120", SAMM_TITLE,
                "/scope: only in the definition", SAMM_FIELD,
                "/tailoring: only in the definition", SAMM_FIELD,
                "/model-version: only in the definition", MODEL_VERSION,
                "/modelVersion: only in the mock", MODEL_VERSION,
                "/assessors maxItems: 31, in the mock 20", ASSESSORS,
                "/assessors uniqueItems: true, in the mock null", ASSESSORS));
        for (Object practice : MockData.practices().stream().map(entry -> entry.get("id")).toList()) {
            differences.put("/" + practice + ": only in the definition", PRACTICE);
        }
        return differences;
    }

    static Stream<Arguments> kinds() {
        return CategoryDefinitionsTest.kinds();
    }

    @ParameterizedTest
    @MethodSource("kinds")
    @DisplayName("fields, mandatory fields and value sets differ only where a reason is listed")
    void schemas(String module, String kind) {
        var definition = ModuleDefinition.of(module);
        var schema = ModuleDefinition.tree(definition.directory().resolve(definition.kind(kind).schema()));

        assertEquals(new TreeMap<>(differences(module, kind)).keySet(),
                SchemaDifferences.between(schema, MockData.schema(module, kind)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"isms", "incident-reports"})
    @DisplayName("the states are those the mock serves, in their order")
    void states(String module) {
        for (String kind : ModuleDefinition.MODULES.get(module)) {
            assertEquals(MockData.states(module, kind), ModuleDefinition.of(module).document(kind).units().states(),
                    kind);
        }
    }

    /**
     * The mock shows the workflow of SAMM only as text in the settings, one of two states for both kinds. The definition
     * follows the specification: a scope has no release, an assessment passes a review (AUN-SAMM-4).
     */
    @Test
    @DisplayName("the states of SAMM differ from the text the mock shows, as AUN-SAMM-4 asks")
    void statesOfSamm() {
        var definition = ModuleDefinition.of("samm");

        assertAll(
                () -> assertEquals(List.of("draft", "released"), MockData.sammStates("scope")),
                () -> assertEquals(List.of("new", "current"), definition.document("scope").units().states()),
                () -> assertEquals(List.of("draft", "released"), MockData.sammStates("assessment")),
                () -> assertEquals(List.of("draft", "in-review", "released"),
                        definition.document("assessment").units().states()));
    }

    @Test
    @DisplayName("the comparison names each kind of difference, a mandatory name without a field included")
    void comparisonFindsDifferences() {
        var definition = Map.<String, Object>of("required", List.of("a", "b", "absent"), "properties", Map.of(
                "a", Map.of("enum", List.of("x")),
                "b", Map.of(),
                "open", Map.of("items", Map.of()),
                "list", Map.of("items", Map.of("properties", Map.of("c", Map.of("type", "string"))))));
        var mock = Map.<String, Object>of("properties", Map.of(
                "a", Map.of("enum", List.of("x", "y")),
                "d", Map.of(),
                "open", Map.of(),
                "list", Map.of("items", Map.of("properties", Map.of("c", Map.of("type", "number"))))));

        assertEquals(Set.of(
                "/a: mandatory only in the definition",
                "/absent: mandatory only in the definition",
                "/open/*: only in the definition",
                "/a enum: [x], in the mock [x, y]",
                "/b: only in the definition",
                "/d: only in the mock",
                "/list/*/c type: string, in the mock number"), SchemaDifferences.between(definition, mock));
    }
}
