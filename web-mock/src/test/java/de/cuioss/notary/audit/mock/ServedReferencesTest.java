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
import de.cuioss.notary.audit.mock.scenario.ScenarioState;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Walks every answer the mock serves and fails for a reference to a catalog entry in the form {@code <catalog>:<id>}
 * and for a link to a document in the form {@code <alias>:<kind>/<id>}. A reference to a catalog entry and a tag are
 * {@code catalogs/<catalog>/<id>}, a link to a document is {@code <element>/<type>/<id>}
 * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28 and
 * https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-forms.adoc#GDR-FORMS-10).
 * <p>
 * The walk reads every text and every member name of an answer, which holds the fields of the format
 * {@code gdr-link}, the fields of the format {@code gdr-tag} and the members the register of the requests calls a
 * reference, and the examples of the schemas as well. It takes the answers twice, as the scenario files hold them and
 * as the mock sends them ({@link ServedAnswers}). The catalogs are the ones the scenarios serve.
 */
@DisplayName("The references to catalog entries and the links to documents in every served answer")
class ServedReferencesTest {

    /** The route that serves one catalog; its last segment is the id of the catalog. */
    private static final Pattern CATALOG_ROUTE = Pattern.compile("GET /api/v1/catalogs/([a-z0-9][a-z0-9-]*)");
    /** How many findings a failure names; the count names the rest. */
    private static final int SHOWN = 25;
    /** A colon, plain or encoded for a web address. */
    private static final String COLON = "(?::|%3[Aa])";
    /**
     * A link to a document with a colon: an alias, a colon, a kind, a slash and an id, the colon and the slash plain
     * or encoded for a web address. Two texts of the scenarios have that shape and are no link to a document: an entity
     * of the import answers of the service catalog, {@code <kind>:<namespace>/<name>} with the kinds
     * {@code component}, {@code resource} and {@code api}, and the media type of a {@code data:} address.
     */
    private static final Pattern COLON_LINK = Pattern.compile("(?<![A-Za-z0-9_/.@-])(?!(?:component|resource|api|data)"
            + COLON + ")[a-z][a-z0-9-]*" + COLON + "[a-z][a-z0-9-]*(?:/|%2[Ff])[A-Za-z0-9._-]+");

    private static List<Scenario> scenarios = List.of();
    private static Pattern oldForm = Pattern.compile("(?!)");

    @BeforeAll
    static void loadScenarios() {
        scenarios = ServedAnswers.scenarios();
        oldForm = oldForm(servedCatalogs());
    }

    /**
     * The ids of the catalogs any scenario serves, read from the routes.
     *
     * @return the ids, sorted
     */
    private static SortedSet<String> servedCatalogs() {
        SortedSet<String> catalogs = new TreeSet<>();
        for (Scenario scenario : scenarios) {
            Stream.concat(Stream.of(scenario.routes()), scenario.states().values().stream().map(ScenarioState::routes))
                    .flatMap(routes -> routes.keySet().stream()).map(CATALOG_ROUTE::matcher).filter(Matcher::matches)
                    .forEach(matcher -> catalogs.add(matcher.group(1)));
        }
        return catalogs;
    }

    /**
     * The old form of a reference to an entry of one of the catalogs: the id of the catalog, a colon, plain or encoded
     * for a web address, and an id. A name that runs on before the catalog and a path that follows the id make it
     * another text, as in a link to a document whose alias is the name of a catalog ({@code service:note/N-1}), which
     * {@link #COLON_LINK} finds.
     *
     * @param catalogs the ids of the catalogs
     * @return the pattern, to be found anywhere in a text
     */
    private static Pattern oldForm(SortedSet<String> catalogs) {
        String names = catalogs.stream().map(Pattern::quote).collect(Collectors.joining("|"));
        return Pattern.compile(
                "(?<![A-Za-z0-9_/-])(?:" + names + ")" + COLON + "[A-Za-z0-9_-]+(?![A-Za-z0-9_/#-])(?!%2[Ff])");
    }

    private static boolean hasOldForm(String text) {
        return oldForm.matcher(text).find() || COLON_LINK.matcher(text).find();
    }

    /**
     * Collects the texts and member names of an answer that hold the old form.
     *
     * @param where    the scenario, the state and the request the answer belongs to
     * @param node     the answer, or a part of it
     * @param findings the findings so far
     */
    private static void collect(String where, JsonNode node, SortedSet<String> findings) {
        if (node.isTextual()) {
            if (hasOldForm(node.asText())) {
                findings.add(where + ": " + node.asText());
            }
        } else if (node.isObject()) {
            node.properties().forEach(member -> {
                if (hasOldForm(member.getKey())) {
                    findings.add(where + ": the member " + member.getKey());
                }
                collect(where, member.getValue(), findings);
            });
        } else if (node.isArray()) {
            node.forEach(element -> collect(where, element, findings));
        }
    }

    /**
     * @param findings the findings so far
     * @return the reader of a walk that adds what holds the old form, and a route that answered without a session
     */
    private static ServedAnswers.Reader reader(SortedSet<String> findings) {
        return new ServedAnswers.Reader() {

            @Override
            public void answer(String where, JsonNode body) {
                collect(where, body, findings);
            }

            @Override
            public void text(String where, String what, String text) {
                if (hasOldForm(text)) {
                    findings.add(where + ": " + what);
                }
            }

            @Override
            public void withoutSession(String where) {
                findings.add(where + ": answered without a session");
            }
        };
    }

    private static String report(SortedSet<String> findings) {
        return findings.size() + " findings of the form <catalog>:<id> or <alias>:<kind>/<id>, or of a missing session,"
                + " the first:\n"
                + findings.stream().limit(SHOWN).collect(Collectors.joining("\n"));
    }

    @Test
    @DisplayName("the walk knows the catalogs the scenarios serve")
    void shouldKnowTheServedCatalogs() {
        SortedSet<String> catalogs = servedCatalogs();

        assertAll(() -> assertFalse(scenarios.isEmpty(), "no scenario was read"),
                () -> assertTrue(catalogs.containsAll(List.of("team", "role", "service", "company", "topic")),
                        "the catalogs of the routes: " + catalogs));
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds the old form")
    @ValueSource(strings = {"team:payments", "company:gip", "see team:payments, then service:ledger.",
            "/api/v1/documents?tagAll=company%3Agip", "/api/v1/references/resolve?ref=team%3apayments",
            "service:note/N-1", "test-notes:note/N-1", "samm-assessments:assessment/payments-2026-q2#sm",
            "see isms-register:risk/R-042.", "origin=service%3Anote%2FN-1",
            "/api/v1/isms/risks/draft?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23sm"})
    void shouldFindTheOldForm(String text) {
        assertTrue(hasOldForm(text), text);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes the form of the library, an entity of the service catalog and a text that only looks alike")
    @ValueSource(strings = {"catalogs/team/payments", "catalogs/company/gip", "isms/risk/R-042",
            "samm/scope/payments/assessment/2026-q2/practice/sm", "test-note/note/N-1", "subteam:payments",
            "team: payments", "/api/v1/references/resolve?ref=catalogs%2Fteam%2Fpayments",
            "origin=samm%2Fscope%2Fpayments%2Fassessment%2F2026-q2%2Fpractice%2Fsm", "component:default/billing-batch",
            "resource:default/payments-db", "api:default/payments-openapi", "data:image/svg+xml;base64,AAAA",
            "https://example.org/a:b/c", "assessments/shop-2026-q3/v1", "note: see/above"})
    void shouldPassEveryOtherForm(String text) {
        assertFalse(hasOldForm(text), text);
    }

    @Test
    @DisplayName("no route, link or event of any state of any scenario holds the old form")
    void shouldHoldNoOldFormInAnyScenario() {
        SortedSet<String> findings = new TreeSet<>();

        int answers = ServedAnswers.inFiles(scenarios, reader(findings));

        assertTrue(answers > 0, "no answer was read");
        assertEquals(0, findings.size(), () -> report(findings));
    }

    @Test
    @DisplayName("no answer the mock sends to the GET requests of any state of any scenario holds the old form")
    void shouldServeNoOldForm() {
        SortedSet<String> findings = new TreeSet<>();

        int answers = ServedAnswers.served(scenarios, reader(findings));

        assertTrue(answers > scenarios.size(), "fewer requests than scenarios: " + answers);
        assertEquals(0, findings.size(), () -> report(findings));
    }
}
