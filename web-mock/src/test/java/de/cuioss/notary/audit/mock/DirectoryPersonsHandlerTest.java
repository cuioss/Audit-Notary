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
package de.cuioss.notary.audit.mock;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The handler {@code directory-persons} over the person list of the state {@code large-directory} of
 * {@code workshop} (doc/specification/rest-api.adoc, the row of {@code GET /api/v1/directory/persons}), and its tag
 * filter over the tagged persons of the state {@code ready} of {@code workshop}.
 */
@DisplayName("The directory-persons handler, over the large directory")
class DirectoryPersonsHandlerTest {

    private static final String PERSONS = "/api/v1/directory/persons";

    private MockClient client;

    @BeforeEach
    void startMock() {
        client = MockClient.start("workshop#large-directory").login();
    }

    @AfterEach
    void stopMock() {
        client.close();
    }

    private JsonNode persons(String query) {
        var response = client.get(PERSONS + query);
        assertEquals(200, response.statusCode(), query);
        return json(response);
    }

    private List<String> names(String query) {
        List<String> names = new ArrayList<>();
        persons(query).path("persons").forEach(person -> names.add(person.path("name").asText()));
        return names;
    }

    @Test
    @DisplayName("keeps the persons whose name contains q, in any case and regardless of diacritics")
    void shouldMatchByNamePart() {
        assertAll(
                () -> assertEquals(List.of("Mira Haas"), names("?q=haas")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=HAAS")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=%20haas%20")),
                () -> assertEquals(List.of("Zoë Müller"), names("?q=muller")),
                () -> assertEquals(List.of("Zoë Müller"), names("?q=ZO%C3%8B")),
                () -> assertEquals(List.of("José Álvarez"), names("?q=alvarez")));
    }

    @Test
    @DisplayName("reads every run of blanks in q as one space, the no-break space, the em space and the byte-order mark included")
    void shouldMatchAcrossBlanks() {
        assertAll(
                () -> assertEquals(List.of("Jordan Weber"), names("?q=jordan%20%20weber")),
                () -> assertEquals(List.of("Jordan Weber"), names("?q=jordan%C2%A0weber")),
                () -> assertEquals(List.of("Jordan Weber"), names("?q=jordan%E2%80%83weber")),
                () -> assertEquals(List.of("Jordan Weber"), names("?q=jordan%EF%BB%BFweber")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=%C2%A0haas%C2%A0")));
    }

    @Test
    @DisplayName("keeps the control characters U+001C to U+001F in q and in team: they are no blanks of the web app")
    void shouldKeepControlCharactersAtTheEnds() {
        var payments = names("?team=payments");
        assertAll(
                () -> assertEquals(List.of(), names("?q=%1Chaas%1C")),
                () -> assertEquals(List.of(), names("?q=%1Chaas")),
                () -> assertEquals(List.of(), names("?q=haas%1F")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=%20haas%20")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=%C2%A0haas%C2%A0")),
                () -> assertEquals(List.of(), names("?team=%1Cpayments%1C")),
                () -> assertEquals(payments, names("?team=%20payments%20")),
                () -> assertEquals(payments, names("?team=%C2%A0payments%C2%A0")));
    }

    @Test
    @DisplayName("trims the blanks of team at both ends however long the runs are and keeps the inner ones")
    void shouldTrimLongRunsOfBlanksInTeam() {
        String blanks = "%20".repeat(2_000);
        var payments = names("?team=payments");
        assertAll(
                () -> assertEquals(payments, names("?team=" + blanks + "payments" + blanks)),
                () -> assertEquals(List.of(), names("?team=pay" + blanks + "ments")),
                () -> assertEquals(List.of(), names("?team=pay" + blanks + "ments" + blanks)),
                () -> assertEquals(names(""), names("?team=" + blanks)));
    }

    @Test
    @DisplayName("keeps the persons whose initials, as their row carries them, contain q, in any case")
    void shouldMatchByInitials() {
        assertAll(
                () -> assertEquals(List.of("Zara Meyer", "Zoë Müller"), names("?q=zm")),
                () -> assertEquals(List.of("Zara Meyer", "Zoë Müller"), names("?q=Zm")),
                () -> assertEquals(List.of("Zara Meyer"), names("?q=zmr")),
                () -> assertEquals(List.of("José Álvarez"), names("?q=lz")));
    }

    @Test
    @DisplayName("reads a letter without a decomposition as the library does, the Ø as an o and the ß as two s")
    void shouldFoldTheLettersWithoutADecomposition() {
        var mateo = names("?q=mateo");
        assertAll(
                () -> assertTrue(mateo.contains("Mateo Horvath"), mateo.toString()),
                () -> assertEquals(mateo, names("?q=mate%C3%98")),
                () -> assertEquals(List.of("Mira Haas"), names("?q=%C4%B1ra%20haas")),
                () -> assertEquals(List.of(), names("?q=haa%C3%9F")));
    }

    @Test
    @DisplayName("refuses a q of more than 128 characters with MAX_LENGTH, the blanks at its ends not counted")
    void shouldRefuseAnOverLongText() {
        var refused = client.get(PERSONS + "?q=" + "a".repeat(129));
        var error = json(refused).path("errors").path(0);
        assertAll(
                () -> assertEquals(422, refused.statusCode()),
                () -> assertEquals("VALIDATION", json(refused).path("outcome").asText()),
                () -> assertEquals("/q", error.path("pointer").asText()),
                () -> assertEquals("MAX_LENGTH", error.path("code").asText()),
                () -> assertEquals(List.of(), names("?q=" + "a".repeat(128))),
                () -> assertEquals(List.of(), names("?q=%20" + "a".repeat(128) + "%20")));
    }

    @Test
    @DisplayName("orders the answer by the name, regardless of diacritics")
    void shouldOrderByName() {
        assertEquals(List.of("Jonas Albrecht", "Jonas Becker", "Jonas Costa", "Jonas Dimitrov", "Jonas Engel",
                "Jonas Fischer", "Jonas García", "Jonas Horvath", "Jonas Iversen", "Jonas Jansen", "Jordan Weber",
                "José Álvarez"), names("?q=jo"));
    }

    @Test
    @DisplayName("keeps the members of a team and of every team below it")
    void shouldFollowTheSubTeams() {
        var platform = persons("?team=platform");
        var members = names("?team=platform");
        var payments = names("?team=payments");
        assertAll(
                () -> assertEquals(86, members.size()),
                () -> assertFalse(platform.path("truncated").asBoolean(true)),
                () -> assertTrue(members.containsAll(List.of("Felix Albrecht", "Alex Example", "Aaron Albrecht",
                        "Bea Albrecht", "Lea Brandt", "José Álvarez")), members.toString()),
                () -> assertFalse(members.contains("Mira Haas")),
                () -> assertFalse(members.contains("Greta Albrecht")),
                () -> assertFalse(members.contains("Jonas Albrecht")),
                () -> assertEquals(44, payments.size()),
                () -> assertFalse(payments.contains("Felix Albrecht")),
                () -> assertEquals(21, names("?team=checkout").size()));
    }

    @Test
    @DisplayName("narrows by q and team together")
    void shouldNarrowByBoth() {
        assertEquals(List.of("Aaron Jansen", "Bea Jansen", "Carla Jansen", "Kaito Jansen"),
                names("?q=jansen&team=payments"));
    }

    @Test
    @DisplayName("answers an empty list for an unknown or a retired team")
    void shouldAnswerNothingForAnUnknownTeam() {
        for (String query : List.of("?team=nope", "?team=legacy-billing", "?q=aaron&team=nope")) {
            var answer = persons(query);
            assertAll(query,
                    () -> assertEquals(0, answer.path("persons").size()),
                    () -> assertFalse(answer.path("truncated").asBoolean(true)));
        }
    }

    /** The names the persons of {@code workshop} answer, whose rows carry tags of company and skill. */
    private static List<String> tagged(MockClient workshop, String query) {
        var response = workshop.get(PERSONS + query);
        assertEquals(200, response.statusCode(), query);
        List<String> names = new ArrayList<>();
        json(response).path("persons").forEach(person -> names.add(person.path("name").asText()));
        return names;
    }

    @Test
    @DisplayName("keeps by tagAll, tagAny and tagNone alone, each given once or repeated")
    void shouldFilterByEachTagParameter() {
        try (var workshop = MockClient.start("workshop").login()) {
            assertAll(
                    () -> assertEquals(List.of("Alex Example", "Jordan Weber", "Lea Brandt"),
                            tagged(workshop, "?tagAll=catalogs%2Fcompany%2Fgip")),
                    () -> assertEquals(List.of("Jordan Weber"),
                            tagged(workshop, "?tagAll=catalogs%2Fcompany%2Fgip&tagAll=catalogs%2Fskill%2Fsecure-coding")),
                    () -> assertEquals(List.of("Alex Example"), tagged(workshop, "?tagAny=catalogs%2Fskill%2Fthreat-modelling")),
                    () -> assertEquals(List.of("Alex Example", "Mira Haas"),
                            tagged(workshop, "?tagAny=catalogs%2Fskill%2Fthreat-modelling&tagAny=catalogs%2Fcompany%2Fgoogle")),
                    () -> assertEquals(List.of("Mira Haas", "Sam Okafor"), tagged(workshop, "?tagNone=catalogs%2Fcompany%2Fgip")),
                    () -> assertEquals(List.of("Sam Okafor"),
                            tagged(workshop, "?tagNone=catalogs%2Fcompany%2Fgip&tagNone=catalogs%2Fcompany%2Fgoogle")));
        }
    }

    @Test
    @DisplayName("narrows by tagAll, tagAny, tagNone, q and team together")
    void shouldNarrowByTheTagParametersTogether() {
        try (var workshop = MockClient.start("workshop").login()) {
            assertAll(
                    () -> assertEquals(List.of("Alex Example", "Lea Brandt"), tagged(workshop,
                            "?tagAll=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fskill%2Fthreat-modelling&tagAny=catalogs%2Fskill%2Fincident-response"
                                    + "&tagNone=catalogs%2Fskill%2Fsecure-coding")),
                    () -> assertEquals(List.of("Alex Example"),
                            tagged(workshop, "?tagAll=catalogs%2Fcompany%2Fgip&team=payments&tagNone=catalogs%2Fskill%2Fsecure-coding")),
                    () -> assertEquals(List.of("Lea Brandt"), tagged(workshop, "?q=lea&tagAll=catalogs%2Fcompany%2Fgip")));
        }
    }

    @Test
    @DisplayName("counts an empty or blank tag value as absent, and accepts a retired tag")
    void shouldTakeEmptyValuesAndRetiredTags() {
        try (var workshop = MockClient.start("workshop").login()) {
            var everybody = tagged(workshop, "");
            assertAll(
                    () -> assertEquals(5, everybody.size()),
                    () -> assertEquals(everybody, tagged(workshop, "?tagAll=&tagAny=&tagNone=")),
                    () -> assertEquals(everybody, tagged(workshop, "?tagAll=%20&tagAny")),
                    () -> assertEquals(List.of("Jordan Weber"),
                            tagged(workshop, "?tagAll=&tagAll=catalogs%2Fskill%2Fsecure-coding")),
                    () -> assertEquals(List.of("Lea Brandt"), tagged(workshop, "?tagAll=catalogs%2Fskill%2Ftrainee")));
        }
    }

    @Test
    @DisplayName("refuses an unknown tag and a tag of a catalog that does not apply to persons with REFERENCE_NOT_FOUND at the pointer of the value")
    void shouldRefuseAnUnknownTag() {
        try (var workshop = MockClient.start("workshop").login()) {
            for (var refusal : List.of(
                    new String[]{"?tagAll=catalogs%2Fcompany%2Fnope", "/tagAll/0"},
                    new String[]{"?tagAny=catalogs%2Fcompany%2Fgip&tagAny=catalogs%2Fteam%2Fpayments", "/tagAny/1"},
                    new String[]{"?tagNone=&tagNone=catalogs%2Fservice%2Fpayment-api", "/tagNone/1"},
                    new String[]{"?tagAll=catalogs%2Fcompany%2Fgip&tagNone=nope", "/tagNone/0"})) {
                var response = workshop.get(PERSONS + refusal[0]);
                var answer = json(response);
                assertAll(refusal[0],
                        () -> assertEquals(422, response.statusCode()),
                        () -> assertEquals("VALIDATION", answer.path("outcome").asText()),
                        () -> assertEquals(refusal[1], answer.path("errors").get(0).path("pointer").asText()),
                        () -> assertEquals("REFERENCE_NOT_FOUND", answer.path("errors").get(0).path("code").asText()),
                        () -> assertFalse(answer.has("persons"), "a refusal answers no list"));
            }
        }
    }

    @Test
    @DisplayName("refuses every unknown tag of the filter at its own pointer, as the document lists do")
    void shouldRefuseEveryUnknownTag() {
        try (var workshop = MockClient.start("workshop").login()) {
            var response = workshop.get(PERSONS
                    + "?tagAll=catalogs%2Fcompany%2Fgip&tagAll=catalogs%2Fcompany%2Fnope&tagNone=%20&tagNone=catalogs%2Ftopic%2Fretention");
            var errors = json(response).path("errors");
            assertAll(
                    () -> assertEquals(422, response.statusCode()),
                    () -> assertEquals(List.of("/tagAll/1", "/tagNone/1"),
                            errors.findValuesAsText("pointer")),
                    () -> assertEquals(List.of("REFERENCE_NOT_FOUND", "REFERENCE_NOT_FOUND"),
                            errors.findValuesAsText("code")));
        }
    }

    @Test
    @DisplayName("answers at most 100 persons and sets truncated; an empty value counts as absent")
    void shouldTruncateAtOneHundred() {
        for (String query : List.of("", "?q=&team=", "?q=%20")) {
            var answer = persons(query);
            var list = answer.path("persons");
            assertAll(query,
                    () -> assertEquals(100, list.size()),
                    () -> assertTrue(answer.path("truncated").asBoolean()),
                    () -> assertEquals("Aaron Albrecht", list.get(0).path("name").asText()),
                    () -> assertEquals("Jonas Iversen", list.get(99).path("name").asText()));
        }
    }
}
