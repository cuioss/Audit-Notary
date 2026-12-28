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

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import de.cuioss.notary.audit.mock.scenario.Route;
import de.cuioss.notary.audit.mock.scenario.Scenario;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import de.cuioss.notary.audit.mock.scenario.ScenarioState;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.SortedMap;
import java.util.SortedSet;
import java.util.TreeMap;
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
 * Walks every answer the mock serves and fails for a reference to a catalog entry in the form {@code <catalog>:<id>}.
 * A reference to a catalog entry and a tag are {@code catalogs/<catalog>/<id>}
 * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28 and
 * https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-forms.adoc#GDR-FORMS-10).
 * <p>
 * The walk reads every text and every member name of an answer, which holds the fields of the format
 * {@code gdr-link}, the fields of the format {@code gdr-tag} and the members the register of the requests calls a
 * reference, and the examples of the schemas as well. It takes the answers twice: as the scenario files hold them, for
 * every route, link and event of every state, and as the mock sends them: in every state the session, the
 * {@code GET} routes without a placeholder the state declares and those of the scenario a handler computes, and once,
 * in the start state, the other {@code GET} routes of the scenario, whose answer is the stored text in every state. A
 * route with a placeholder and the answer to a change are read as the file holds them. The catalogs are the ones the
 * scenarios serve.
 */
@DisplayName("The references to catalog entries in every served answer")
class ServedReferencesTest {

    private static final ClassLoader CLASS_LOADER = ServedReferencesTest.class.getClassLoader();
    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.FOLDER);
    private static final ScenarioRegistry REGISTRY = new ScenarioRegistry(
            new ScenarioLoader(MockClient.MAPPER, name -> ScenarioRegistry.readDataFile(CLASS_LOADER, name)), CLASS_LOADER);
    /** The route that serves one catalog; its last segment is the id of the catalog. */
    private static final Pattern CATALOG_ROUTE = Pattern.compile("GET /api/v1/catalogs/([a-z0-9][a-z0-9-]*)");
    private static final String GET = "GET ";
    /** The session of the person, which the mock answers in every scenario and which is no route of a file. */
    private static final String SESSION = "GET /api/v1/session";
    private static final int UNAUTHENTICATED = 401;
    /** How many findings a failure names; the count names the rest. */
    private static final int SHOWN = 25;

    private static List<Scenario> scenarios = List.of();
    private static Pattern oldForm = Pattern.compile("(?!)");

    @BeforeAll
    static void loadScenarios() {
        try (Stream<Path> files = Files.list(SCENARIO_DIRECTORY)) {
            scenarios = files.map(path -> path.getFileName().toString()).filter(name -> name.endsWith(".json")).sorted()
                    .map(name -> name.substring(0, name.length() - ".json".length()))
                    .map(name -> REGISTRY.resolve(name).orElseThrow(() -> new IllegalStateException(name)).scenario())
                    .toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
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
     * another text, as in a link to a document whose alias is the name of a catalog ({@code service:note/N-1}).
     *
     * @param catalogs the ids of the catalogs
     * @return the pattern, to be found anywhere in a text
     */
    private static Pattern oldForm(SortedSet<String> catalogs) {
        String names = catalogs.stream().map(Pattern::quote).collect(Collectors.joining("|"));
        return Pattern.compile(
                "(?<![A-Za-z0-9_/-])(?:" + names + ")(?::|%3[Aa])[A-Za-z0-9_-]+(?![A-Za-z0-9_/#-])(?!%2[Ff])");
    }

    private static boolean hasOldForm(String text) {
        return oldForm.matcher(text).find();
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

    private static void collectRoutes(String where, Map<String, Route> routes, SortedSet<String> findings) {
        routes.forEach((key, route) -> {
            if (hasOldForm(key)) {
                findings.add(where + ": the route " + key);
            }
            collect(where + " " + key, route.body(), findings);
        });
    }

    private static String report(SortedSet<String> findings) {
        return findings.size() + " findings of the old form <catalog>:<id> or of a missing session, the first:\n"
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
            "/api/v1/documents?tagAll=company%3Agip", "/api/v1/references/resolve?ref=team%3apayments"})
    void shouldFindTheOldForm(String text) {
        assertTrue(hasOldForm(text), text);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes the form of the library, a link to a document and a text that only looks alike")
    @ValueSource(strings = {"catalogs/team/payments", "catalogs/company/gip", "isms-register:risk/R-042",
            "service:note/N-1", "samm-assessments:assessment/payments-2026-q2#sm", "subteam:payments", "team: payments",
            "/api/v1/references/resolve?ref=catalogs%2Fteam%2Fpayments", "origin=service%3Anote%2FN-1"})
    void shouldPassEveryOtherForm(String text) {
        assertFalse(hasOldForm(text), text);
    }

    @Test
    @DisplayName("no route, link or event of any state of any scenario holds the old form")
    void shouldHoldNoOldFormInAnyScenario() {
        SortedSet<String> findings = new TreeSet<>();
        int answers = 0;

        for (Scenario scenario : scenarios) {
            collectRoutes(scenario.name(), scenario.routes(), findings);
            answers += scenario.routes().size();
            for (ScenarioState state : scenario.states().values()) {
                String where = scenario.name() + "#" + state.id();
                collectRoutes(where, state.routes(), findings);
                state.links().values().forEach(link -> {
                    if (hasOldForm(link.path())
                            || link.query().values().stream().anyMatch(ServedReferencesTest::hasOldForm)) {
                        findings.add(where + ": the link " + link.name());
                    }
                    collect(where + " link " + link.name(), link.body(), findings);
                });
                state.events().forEach(event -> collect(where + " event " + event.event(), event.data(), findings));
                answers += state.routes().size() + state.links().size() + state.events().size();
            }
        }

        assertTrue(answers > 0, "no answer was read");
        assertEquals(0, findings.size(), () -> report(findings));
    }

    /**
     * Requests one route of the entered state and collects what its answer holds in the old form. An answer that says
     * the session is missing, where the route states no such answer, is a finding of its own: the walk would read
     * nothing behind it.
     *
     * @param client   the client, logged in
     * @param where    the scenario and the state
     * @param key      the route, {@code GET} and its address
     * @param expected the status the scenario states for the route, or 0 for a request that is no route of a file
     * @param findings the findings so far
     */
    private static void collectServed(MockClient client, String where, String key, int expected,
            SortedSet<String> findings) {
        var response = client.get(key.substring(GET.length()));
        if (response.statusCode() == UNAUTHENTICATED && expected != UNAUTHENTICATED) {
            findings.add(where + " " + key + ": answered without a session");
        }
        String body = response.body();
        try {
            collect(where + " " + key, MockClient.MAPPER.readTree(body), findings);
        } catch (JsonProcessingException _) {
            if (hasOldForm(body)) {
                findings.add(where + " " + key + ": the text of the answer");
            }
        }
    }

    /**
     * The requests of one state: its own {@code GET} routes without a placeholder, the routes of the scenario a handler
     * computes, which a state inherits and may answer differently, in the start state every other route of the scenario
     * as well, whose answer is the same text in every state, and the session, which is no route of a file.
     *
     * @param scenario the scenario
     * @param state    the state
     * @return the routes by their key, each with the status the scenario states, 0 for the session; in a state that
     *         ends the session every route may answer that the session is missing
     */
    private static SortedMap<String, Integer> requests(Scenario scenario, ScenarioState state) {
        SortedMap<String, Integer> requests = new TreeMap<>();
        if (!state.sessionEnded()) {
            requests.put(SESSION, 0);
        }
        boolean start = state.id().equals(scenario.start());
        scenario.routes().forEach((key, route) -> {
            if (start || route.handler() != null) {
                requests.put(key, route.status());
            }
        });
        state.routes().forEach((key, route) -> requests.put(key, route.status()));
        requests.keySet().removeIf(key -> !key.startsWith(GET) || key.contains("{"));
        if (state.sessionEnded()) {
            requests.replaceAll((_, _) -> UNAUTHENTICATED);
        }
        return requests;
    }

    @Test
    @DisplayName("no answer the mock sends to the GET requests of any state of any scenario holds the old form")
    void shouldServeNoOldForm() {
        SortedSet<String> findings = new TreeSet<>();
        int answers = 0;
        String login = scenarios.getFirst().name();

        try (var client = MockClient.start(login).login()) {
            for (Scenario scenario : scenarios) {
                for (ScenarioState state : scenario.states().values()) {
                    String where = scenario.name() + "#" + state.id();
                    enter(client, where);
                    var requests = requests(scenario, state);
                    requests.forEach((key, expected) -> collectServed(client, where, key, expected, findings));
                    answers += requests.size();
                    if (state.sessionEnded()) {
                        enter(client, login);
                        client.login();
                    }
                }
            }
        }

        assertTrue(answers > scenarios.size(), "fewer requests than scenarios: " + answers);
        assertEquals(0, findings.size(), () -> report(findings));
    }

    private static void enter(MockClient client, String reference) {
        client.send("POST", "/mock/scenario", "{\"scenario\":\"" + reference + "\"}", Map.of());
        assertTrue(client.mock().current().startsWith(reference), "the mock did not enter " + reference);
    }
}
