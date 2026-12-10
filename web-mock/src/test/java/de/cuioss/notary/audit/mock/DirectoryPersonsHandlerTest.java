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
 * {@code workshop} (doc/specification/rest-api.adoc, the row of {@code GET /api/v1/directory/persons}).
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
    @DisplayName("keeps the persons whose initials start with q, in any case")
    void shouldMatchByInitials() {
        assertAll(
                () -> assertEquals(List.of("Zara Meyer", "Zoë Müller"), names("?q=zm")),
                () -> assertEquals(List.of("Zara Meyer", "Zoë Müller"), names("?q=Zm")));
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
