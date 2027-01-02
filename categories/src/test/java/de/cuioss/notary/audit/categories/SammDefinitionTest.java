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

import de.cuioss.git.document.forms.DocumentTransitions.Result;
import de.cuioss.git.document.forms.FormsOutcome;
import de.cuioss.git.document.forms.SchemaValidator;
import de.cuioss.git.document.forms.ValidationResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static de.cuioss.notary.audit.categories.MockData.map;
import static de.cuioss.notary.audit.categories.MockData.maps;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

@DisplayName("The definition of SAMM (AUN-SAMM-1 to AUN-SAMM-4)")
class SammDefinitionTest {

    private static final String SCOPE = "scope";
    private static final String ASSESSMENT = "assessment";
    private static final String SCOPE_ID = "01JZC1D3F5H7K9N1Q3S5V7X9Z2";
    private static final String ASSESSMENT_ID = "01JZD3G5J7M9P1R3T5W7Y9B1D4";

    private static final ModuleDefinition SAMM = ModuleDefinition.of("samm");
    private static final SchemaValidator VALIDATOR = new SchemaValidator();

    @TempDir
    private Path temp;

    @Test
    @DisplayName("a scope is created by one step that asks for the mandatory fields, and is never released")
    void scopeWorkflow() {
        assertEquals(List.of(
                        "new -save-> new, right edit",
                        "new -create-> current, right edit",
                        "current -save-> current, right edit"),
                Steps.of(SAMM.document(SCOPE).units()));
    }

    @Test
    @DisplayName("an assessment goes from draft to in-review to released, once, and its release needs the step-up")
    void assessmentWorkflow() {
        assertEquals(Steps.RELEASED_ONCE, Steps.of(SAMM.document(ASSESSMENT).units()));
    }

    @Test
    @DisplayName("the parts saved apart are the targets of a scope and one part per practice of an assessment")
    void parts() {
        assertAll(
                () -> assertEquals(List.of("targets"), SAMM.document(SCOPE).schema().splitProperties()),
                () -> assertEquals(MockData.practices().stream().map(practice -> practice.get("id")).toList(),
                        SAMM.document(ASSESSMENT).schema().splitProperties()));
    }

    @ParameterizedTest
    @ValueSource(strings = {"catalogs/team/payments", "catalogs/service/web-shop", "organisation"})
    @DisplayName("AUN-SAMM-2: the subject of a scope is a team, a service or the organisation")
    void subjectIsAccepted(String subject) {
        assertInstanceOf(ValidationResult.Valid.class, validateSubject(subject));
    }

    @ParameterizedTest
    @ValueSource(strings = {"catalogs/role/developer", "catalogs/organisation", "payments", "samm/scope/" + SCOPE_ID, ""})
    @DisplayName("AUN-SAMM-2: any other subject is refused")
    void subjectIsRefused(String subject) {
        assertInstanceOf(ValidationResult.Invalid.class, validateSubject(subject));
    }

    private static ValidationResult validateSubject(String subject) {
        return VALIDATOR.validate(SAMM.document(SCOPE).schema(), Map.of("title", "Payments", "subject", subject));
    }

    @Test
    @DisplayName("AUN-SAMM-1: the mandatory fields of a scope and of an assessment")
    void mandatoryFields() {
        assertAll(
                () -> assertEquals(List.of("title", "subject"), required(SCOPE)),
                () -> assertEquals(List.of("scope", "title", "date", "model-version"), required(ASSESSMENT)));
    }

    private static Object required(String kind) {
        return ModuleDefinition.tree(SAMM.directory().resolve(SAMM.kind(kind).schema())).get("required");
    }

    @Test
    @DisplayName("the targets of a scope, in its schema and in its template, are the practices of the model")
    void targetsAreThePractices() {
        var schema = ModuleDefinition.tree(SAMM.directory().resolve("scope/schema.json"));
        var targets = map(map(map(schema.get("properties")).get("targets")).get("properties"));
        var template = new String(ModuleDefinition.read(SAMM.directory().resolve("scope/template.adoc")),
                StandardCharsets.UTF_8);
        var practices = MockData.practices();

        assertAll(
                () -> assertEquals(practices.stream().map(practice -> practice.get("id")).toList(),
                        List.copyOf(targets.keySet())),
                () -> assertEquals(List.of(), practices.stream().filter(practice -> !template.contains(
                        "{{#%s}}\n%s:: ".formatted(practice.get("id"), practice.get("name")))).toList(), "missing"));
    }

    @Test
    @DisplayName("a question is answered in the part of its own practice only")
    void questionsBelongToTheirPractice() {
        var answers = Map.of("sm-a-1", Map.of("answer", 1));
        var evidence = List.of(Map.of("question", "sm-a-1", "title", "Plan", "url", "https://ci.example/a"));
        var schema = SAMM.document(ASSESSMENT).schema();

        assertAll(
                () -> assertInstanceOf(ValidationResult.Valid.class, VALIDATOR.validate(schema,
                        Map.of("sm", Map.of("answers", answers, "evidence", evidence)))),
                () -> assertInstanceOf(ValidationResult.Invalid.class, VALIDATOR.validate(schema,
                        Map.of("sb", Map.of("answers", answers)))),
                () -> assertInstanceOf(ValidationResult.Invalid.class, VALIDATOR.validate(schema,
                        Map.of("sb", Map.of("evidence", evidence)))));
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://ci.example/", "https://", "https://ci.example/a b", "https://ci.example/\n= Title",
            "https://ci.example/\n"})
    @DisplayName("AUN-SAMM-7: evidence is an absolute https address in one line")
    void evidenceAddressIsRefused(String url) {
        assertAll(
                () -> assertInstanceOf(ValidationResult.Valid.class, validateEvidence("https://ci.example/a")),
                () -> assertInstanceOf(ValidationResult.Invalid.class, validateEvidence(url)));
    }

    private static ValidationResult validateEvidence(String url) {
        return VALIDATOR.validate(SAMM.document(ASSESSMENT).schema(),
                Map.of("sb", Map.of("evidence", List.of(Map.of("title", "Pipeline", "url", url)))));
    }

    @Test
    @DisplayName("the template of an assessment prints every question of the model")
    void templateHoldsEveryQuestion() {
        var template = new String(ModuleDefinition.read(SAMM.directory().resolve("assessment/template.adoc")),
                StandardCharsets.UTF_8);
        List<String> questions = MockData.practices().stream().flatMap(practice -> maps(practice.get("streams")).stream())
                .flatMap(stream -> maps(stream.get("questions")).stream())
                .map(question -> (String) question.get("id")).toList();

        assertAll(
                () -> assertEquals(90, questions.size(), "the questions of SAMM 2.2.0"),
                () -> assertEquals(List.of(), questions.stream()
                        .filter(question -> !template.contains("{{#" + question + "}}")).toList(), "missing"));
    }

    @Test
    @DisplayName("a scope without its subject is refused when it is created")
    void scopeWithoutSubjectIsRefused() {
        try (var store = ModuleStore.open("samm", temp)) {
            var key = store.key(SCOPE, SCOPE_ID);
            var example = new LinkedHashMap<>(SAMM.example(SCOPE));
            example.remove("subject");

            var refused = store.perform(SCOPE, key, "create", example, Map.of());
            var created = store.perform(SCOPE, key, "create", SAMM.example(SCOPE), Map.of());

            assertAll(
                    () -> assertEquals(Steps.missing("/subject"), refused),
                    () -> assertInstanceOf(Result.Performed.class, created));
        }
    }

    @Test
    @DisplayName("an assessment is saved without its date, submitted and released with it, and then frozen")
    void assessmentIsReleasedOnce() {
        try (var store = ModuleStore.open("samm", temp)) {
            Steps.performed(store.perform(SCOPE, store.key(SCOPE, SCOPE_ID), "create", SAMM.example(SCOPE), Map.of()));
            var key = store.key(ASSESSMENT, ASSESSMENT_ID);
            var complete = SAMM.example(ASSESSMENT);
            var incomplete = new LinkedHashMap<>(complete);
            incomplete.remove("date");

            Steps.performed(store.perform(ASSESSMENT, key, "save", incomplete, Map.of()));
            var refused = store.perform(ASSESSMENT, key, "submit");
            Steps.performed(store.perform(ASSESSMENT, key, "submit", complete, Map.of()));
            store.verified(false);
            var unverified = store.perform(ASSESSMENT, key, "release");
            store.verified(true);
            var released = Steps.performed(store.perform(ASSESSMENT, key, "release"));
            var afterwards = store.perform(ASSESSMENT, key, "save", incomplete, Map.of());

            assertAll(
                    () -> assertEquals(Steps.missing("/date"), refused),
                    () -> assertEquals(FormsOutcome.IDENTITY_NOT_VERIFIED, unverified.outcome()),
                    () -> assertEquals(1, released.version().number()),
                    () -> assertEquals(SAMM.exampleOutput(ASSESSMENT).replace("State:: draft", "State:: released"),
                            store.output(ASSESSMENT, released)),
                    () -> assertInstanceOf(Result.NotPerformed.class, afterwards));
        }
    }
}
