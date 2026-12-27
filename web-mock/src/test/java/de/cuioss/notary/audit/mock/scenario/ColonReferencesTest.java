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
package de.cuioss.notary.audit.mock.scenario;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * The reading of a reference to a catalog entry a file holds as {@code <catalog>:<id>}. The forms are the contract and
 * therefore literals.
 */
@DisplayName("ColonReferences")
class ColonReferencesTest {

    private static final ClassLoader CLASS_LOADER = ColonReferencesTest.class.getClassLoader();

    @ParameterizedTest(name = "{0}")
    @CsvSource({
            "team:payments, catalogs/team/payments",
            "company:gip, catalogs/company/gip",
            "external:psp-provider, catalogs/external/psp-provider",
            "external-party-type:provider, catalogs/external-party-type/provider",
            "data-class:Secret_1, catalogs/data-class/Secret_1",
            "role:1st-responder, catalogs/role/1st-responder",
            "skill:-x, catalogs/skill/-x"})
    @DisplayName("writes a reference to a catalog entry in the form of the library")
    void shouldWriteThePathForm(String colonForm, String pathForm) {
        assertEquals(pathForm, ColonReferences.inPathForm(colonForm));
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"catalogs/team/payments", "isms-register:risk/R-042",
            "samm-assessments:assessment/payments-2026-q4#sm", "the role: a developer", "team:", "\"team\":\"x\"",
            "my-team:payments", "a/team:payments", "steam:payments", "sub_team:payments", "09:30:00",
            "service:note/N-1", "service:note/N-1#part", "team:payments/", "role:ciso#lead"})
    @DisplayName("leaves a text that names no catalog entry with a colon as it is")
    void shouldLeaveOtherTexts(String text) {
        assertEquals(text, ColonReferences.inPathForm(text));
    }

    @Test
    @DisplayName("writes every reference of a JSON text, a value and a reference inside a longer text alike")
    void shouldWriteEveryReferenceOfAText() {
        String text = """
                {"team":"team:payments","tags":["company:gip","topic:retention"],"report":"|Service |service:shop"}""";

        assertEquals("""
                {"team":"catalogs/team/payments","tags":["catalogs/company/gip","catalogs/topic/retention"],\
                "report":"|Service |catalogs/service/shop"}""", ColonReferences.inPathForm(text));
    }

    @Test
    @DisplayName("the loader and the registry serve a file of either form in the form of the library")
    void shouldServeEitherFormAsOne() {
        var loader = new ScenarioLoader(new ObjectMapper(), name -> ScenarioRegistry.readDataFile(CLASS_LOADER, name));

        var scenario = loader.parse("either-form.json", """
                {"format_version": 1, "name": "either-form", "description": "A file of either form",
                 "user": {"pseudonym": "p-1", "name": "Alex", "groups": ["g"]},
                 "rights": [{"repository": "samm-assessments", "actions": ["read"]}],
                 "start": "ready",
                 "routes": {"GET /api/v1/one": {"body": {"team": "team:platform", "role": "catalogs/role/developer"}},
                            "GET /api/v1/two": {"body_file": "either-form.json"}},
                 "states": {"ready": {}}}""");

        var ready = scenario.state("ready").orElseThrow();
        var one = scenario.route(ready, "GET /api/v1/one").orElseThrow().body();
        var two = scenario.route(ready, "GET /api/v1/two").orElseThrow().body();
        assertAll(
                () -> assertEquals("catalogs/team/platform", one.path("team").asText(), "an inline body"),
                () -> assertEquals("catalogs/role/developer", one.path("role").asText(), "the form of the library stays"),
                () -> assertEquals("catalogs/team/payments", two.path("owner").asText(), "a data file"),
                () -> assertEquals("catalogs/role/ciso", two.path("lead").asText(), "the form of the library stays"));
    }
}
