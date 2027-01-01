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
import de.cuioss.notary.audit.mock.scenario.Scenario;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Walks every answer the mock serves, as the scenarios hold them and as the mock sends them ({@link ServedAnswers}), and
 * fails for a pseudonym that has not the form of the library, {@code p-} and 26 characters of Crockford base32
 * (https://github.com/cuioss/git-document-repository/blob/main/git-directory/src/main/java/de/cuioss/git/document/directory/Pseudonyms.java,
 * {@code FORM}).
 */
@DisplayName("The pseudonyms in every served answer have the form of the library")
class ServedPseudonymsTest {

    /** How many findings a failure names; the count names the rest. */
    private static final int SHOWN = 25;
    private static final Pattern FORM = Pattern.compile("p-[0-9A-HJKMNP-TV-Z]{26}");
    /** The short form of the scenario files, also where it is a part of a longer name. */
    private static final Pattern SHORT_FORM = Pattern.compile("p-[0-9a-f]{6}(?![0-9A-Za-z])");
    /** The member that holds a pseudonym in every answer. */
    private static final String PSEUDONYM = "pseudonym";

    private static List<Scenario> scenarios = List.of();

    @BeforeAll
    static void loadScenarios() {
        scenarios = ServedAnswers.scenarios();
    }

    /** Reads the answers, and collects what has not the form and the pseudonyms that have it. */
    private record Walk(SortedSet<String> findings, SortedSet<String> named) implements ServedAnswers.Reader {

        Walk() {
            this(new TreeSet<>(), new TreeSet<>());
        }

        @Override
        public void answer(String where, JsonNode body) {
            if (body.isTextual()) {
                text(where, "a text", body.asText());
            }
            body.properties().forEach(member -> {
                text(where, "a member name", member.getKey());
                if (PSEUDONYM.equals(member.getKey()) && member.getValue().isTextual()) {
                    pseudonym(where, member.getValue().asText());
                }
                answer(where, member.getValue());
            });
            if (body.isArray()) {
                body.forEach(element -> answer(where, element));
            }
        }

        private void pseudonym(String where, String value) {
            if (!FORM.matcher(value).matches()) {
                findings.add(where + ": the pseudonym " + value);
            }
        }

        @Override
        public void text(String where, String what, String text) {
            if (SHORT_FORM.matcher(text).find()) {
                findings.add(where + ": " + what + ": " + text);
            }
            var matcher = FORM.matcher(text);
            while (matcher.find()) {
                named.add(matcher.group());
            }
        }

        @Override
        public void withoutSession(String where) {
            findings.add(where + " answers that the session is missing");
        }

        String report() {
            return findings.size() + " findings, the first:\n"
                    + findings.stream().limit(SHOWN).collect(Collectors.joining("\n"));
        }
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds a pseudonym of another form in a member, in a text and in the name of a member")
    @ValueSource(strings = {"{\"pseudonym\": \"p-4c1a9e\"}", "{\"pseudonym\": \"alex\"}",
            "{\"pseudonym\": \"p-01JZP0000000000000004C1A9\"}", "{\"who\": [\"p-4c1a9e\"]}",
            "{\"link\": \"/persons/person/p-4c1a9e\"}", "{\"link\": \"%2Fp-4c1a9e%2F\"}", "{\"p-4c1a9e\": 1}"})
    void shouldFindAnotherForm(String answer) throws Exception {
        var walk = new Walk();

        walk.answer("here", MockClient.MAPPER.readTree(answer));

        assertFalse(walk.findings().isEmpty(), answer);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes the form of the library, a person without a pseudonym and a text that only looks alike")
    @ValueSource(strings = {"{\"pseudonym\": \"" + PersonIds.ALEX_EXAMPLE + "\"}", "{\"pseudonym\": null}",
            "{\"address\": \"/persons/person/" + PersonIds.ALEX_EXAMPLE + "\"}", "{\"text\": \"step-by-step\"}"})
    void shouldPassTheForm(String answer) throws Exception {
        var walk = new Walk();

        walk.answer("here", MockClient.MAPPER.readTree(answer));

        assertEquals(0, walk.findings().size(), walk::report);
    }

    private static void assertForm(Walk walk, int answers) {
        assertAll(() -> assertTrue(answers > scenarios.size(), "fewer answers than scenarios: " + answers),
                () -> assertTrue(walk.named().containsAll(List.of(PersonIds.ALEX_EXAMPLE, PersonIds.JORDAN_WEBER, PersonIds.NOOR_HADDAD,
                        PersonIds.ROBIN_NEWCOMER)), () -> "the pseudonyms read: " + walk.named()),
                () -> assertEquals(0, walk.findings().size(), walk::report));
    }

    @Test
    @DisplayName("in every route, link and event of every state of every scenario")
    void shouldHoldTheFormInEveryScenario() {
        var walk = new Walk();

        int answers = ServedAnswers.inFiles(scenarios, walk);

        assertForm(walk, answers);
    }

    @Test
    @DisplayName("in every answer the mock sends to the GET requests of every state of every scenario")
    void shouldServeTheForm() {
        var walk = new Walk();

        int answers = ServedAnswers.served(scenarios, walk);

        assertForm(walk, answers);
    }
}
