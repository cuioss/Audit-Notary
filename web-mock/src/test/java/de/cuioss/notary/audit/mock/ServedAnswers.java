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

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Every answer the mock serves, for a test that walks them all. The answers are taken twice: as the scenario files hold
 * them, for every route, link and event of every state, and as the mock sends them: in every state the session, the
 * {@code GET} routes without a placeholder the state declares and those of the scenario a handler computes, and once,
 * in the start state, the other {@code GET} routes of the scenario, whose answer is the stored text in every state. A
 * route with a placeholder and the answer to a change are read as the file holds them.
 */
final class ServedAnswers {

    private static final ClassLoader CLASS_LOADER = ServedAnswers.class.getClassLoader();
    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.FOLDER);
    private static final ScenarioRegistry REGISTRY = new ScenarioRegistry(
            new ScenarioLoader(MockClient.MAPPER, name -> ScenarioRegistry.readDataFile(CLASS_LOADER, name)), CLASS_LOADER);
    private static final String GET = "GET ";
    /** The session of the person, which the mock answers in every scenario and which is no route of a file. */
    private static final String SESSION = "GET /api/v1/session";
    private static final int UNAUTHENTICATED = 401;

    private ServedAnswers() {
    }

    /** What a walk does with what it reads. */
    interface Reader {

        /**
         * @param where the scenario, the state and the request the answer belongs to
         * @param body  the answer as JSON
         */
        void answer(String where, JsonNode body);

        /**
         * @param where the scenario and the state
         * @param what  what the text is: the key of a route, the address of a link, or an answer that is no JSON
         * @param text  the text
         */
        void text(String where, String what, String text);

        /**
         * A route answered that the session is missing where the scenario states no such answer: the walk reads nothing
         * behind it.
         *
         * @param where the scenario, the state and the request
         */
        void withoutSession(String where);
    }

    /**
     * @return every scenario of the mock, by the name of its file
     */
    static List<Scenario> scenarios() {
        try (Stream<Path> files = Files.list(SCENARIO_DIRECTORY)) {
            return files.map(path -> path.getFileName().toString()).filter(name -> name.endsWith(".json")).sorted()
                    .map(name -> name.substring(0, name.length() - ".json".length()))
                    .map(name -> REGISTRY.resolve(name).orElseThrow(() -> new IllegalStateException(name)).scenario())
                    .toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void readRoutes(String where, Map<String, Route> routes, Reader reader) {
        routes.forEach((key, route) -> {
            reader.text(where, "the route " + key, key);
            reader.answer(where + " " + key, route.body());
        });
    }

    /**
     * Reads every route, link and event of every state of every scenario as the files hold them.
     *
     * @param scenarios the scenarios
     * @param reader    what reads them
     * @return the number of answers read
     */
    static int inFiles(List<Scenario> scenarios, Reader reader) {
        int answers = 0;
        for (Scenario scenario : scenarios) {
            readRoutes(scenario.name(), scenario.routes(), reader);
            answers += scenario.routes().size();
            for (ScenarioState state : scenario.states().values()) {
                String where = scenario.name() + "#" + state.id();
                readRoutes(where, state.routes(), reader);
                state.links().values().forEach(link -> {
                    reader.text(where, "the link " + link.name(), link.path());
                    link.query().values().forEach(value -> reader.text(where, "the link " + link.name(), value));
                    reader.answer(where + " link " + link.name() + " " + link.method() + " " + link.path(), link.body());
                });
                state.events().forEach(event -> reader.answer(where + " event " + event.event(), event.data()));
                answers += state.routes().size() + state.links().size() + state.events().size();
            }
        }
        return answers;
    }

    private static void readServed(MockClient client, String where, String key, int expected, Reader reader) {
        var response = client.get(key.substring(GET.length()));
        if (response.statusCode() == UNAUTHENTICATED && expected != UNAUTHENTICATED) {
            reader.withoutSession(where + " " + key);
        }
        String body = response.body();
        try {
            reader.answer(where + " " + key, MockClient.MAPPER.readTree(body));
        } catch (JsonProcessingException _) {
            reader.text(where + " " + key, "the text of the answer", body);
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

    /**
     * Requests the {@code GET} routes of every state of every scenario from a running mock.
     *
     * @param scenarios the scenarios
     * @param reader    what reads the answers
     * @return the number of requests made
     */
    static int served(List<Scenario> scenarios, Reader reader) {
        int answers = 0;
        String login = scenarios.getFirst().name();
        try (var client = MockClient.start(login).login()) {
            for (Scenario scenario : scenarios) {
                for (ScenarioState state : scenario.states().values()) {
                    String where = scenario.name() + "#" + state.id();
                    enter(client, where);
                    var requests = requests(scenario, state);
                    requests.forEach((key, expected) -> readServed(client, where, key, expected, reader));
                    answers += requests.size();
                    if (state.sessionEnded()) {
                        enter(client, login);
                        client.login();
                    }
                }
            }
        }
        return answers;
    }

    private static void enter(MockClient client, String reference) {
        client.send("POST", "/mock/scenario", "{\"scenario\":\"" + reference + "\"}", Map.of());
        assertTrue(client.mock().current().startsWith(reference), "the mock did not enter " + reference);
    }
}
