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

import de.cuioss.git.document.forms.FormsOutcome;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The definition of the ISMS (AUN-ISMS-1, AUN-ISMS-2)")
class IsmsDefinitionTest {

    private static final String DRAFT_ID = "01JZF2A4C6E8G0J2M4P6R8T0V2";

    private static final ModuleDefinition ISMS = ModuleDefinition.of("isms");

    @TempDir
    private Path temp;

    /** One line per document type: a mandatory field left out, and the id its first document is stored under. */
    @ParameterizedTest
    @CsvSource({
            "policy, policies, statements, " + DRAFT_ID,
            "isms-scope, scope, boundaries, " + DRAFT_ID,
            "audit-report, audits, conclusion, " + DRAFT_ID,
            "management-review, management-reviews, held-at, " + DRAFT_ID,
            "risk, risks, rating, R-001"})
    @DisplayName("a document is refused into review without a mandatory field, released with step-up, and reopened")
    void releasedMoreThanOnce(String kind, String collection, String mandatory, String id) {
        try (var store = ModuleStore.open("isms", temp)) {
            var complete = ISMS.example(kind);
            var incomplete = new LinkedHashMap<>(complete);
            incomplete.remove(mandatory);

            var key = Steps.performed(store.perform(kind, store.key(kind, DRAFT_ID), "save", incomplete, Map.of()))
                    .key();
            var refused = store.perform(kind, key, "submit");
            Steps.performed(store.perform(kind, key, "submit", complete, Map.of()));
            store.verified(false);
            var unverified = store.perform(kind, key, "release");
            store.verified(true);
            var first = Steps.performed(store.perform(kind, key, "release"));
            Steps.performed(store.perform(kind, key, "save", complete, Map.of()));
            Steps.performed(store.perform(kind, key, "submit"));
            var second = Steps.performed(store.perform(kind, key, "release"));

            assertAll(
                    () -> assertEquals(collection, key.collection().name()),
                    () -> assertEquals(id, key.id()),
                    () -> assertEquals(Steps.missing("/" + mandatory), refused),
                    () -> assertEquals(FormsOutcome.IDENTITY_NOT_VERIFIED, unverified.outcome()),
                    () -> assertEquals(1, first.version().number()),
                    () -> assertEquals(2, second.version().number()),
                    () -> assertEquals(ISMS.exampleOutput(kind).replace("State:: draft", "State:: released"),
                            store.output(kind, first)),
                    () -> assertEquals(List.of(
                            "draft -save-> draft, right edit",
                            "draft -submit-> in-review, right edit",
                            "in-review -save-> in-review, right edit",
                            "in-review -release-> released, right approve, step-up",
                            "released -save-> draft, right edit"), Steps.of(ISMS.document(kind).units())));
        }
    }
}
