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
package de.cuioss.notary.audit.testserver;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.mock.scenario.Scenario;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import de.cuioss.notary.audit.mock.scenario.ScenarioState;
import de.cuioss.notary.audit.web.Cookies;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.response.Response;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.Map;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Requests what the test server answers in every state of every primary profile, and fails for a pseudonym that has not
 * the form of the library (GDR-DIR-2). In the start state it requests every {@code GET} route of the profile without a
 * placeholder, in every other state the routes the state answers by itself and those a handler computes, and in each the
 * session, which the application answers. The answers to a change are walked in {@code web-mock} ({@code ServedPseudonymsTest}).
 */
@QuarkusTest
@DisplayName("The pseudonyms in the answers of the test server have the form of the library")
class PseudonymsTest {

    private static final String GET = "GET ";
    private static final String SESSION = "/api/v1/session";
    private static final int UNAUTHENTICATED = 401;
    private static final Pattern SHORT_FORM = Pattern.compile("p-[0-9a-f]{6}(?![0-9A-Za-z])");
    private static final Pattern CANDIDATE = Pattern.compile("(?<![0-9A-Za-z-])p-(?=[A-Za-z]*[0-9])[0-9A-Za-z]+");
    private static final Pattern MEMBER = Pattern.compile("\"pseudonym\"\\s*:\\s*\"([^\"]*)\"");
    /** A member whose value is neither a text nor {@code null}, which says that the person has none. */
    private static final Pattern NO_TEXT = Pattern.compile("\"pseudonym\"\\s*+:\\s*+(?!\"|null\\b)");
    /** The member of the session whose value is random: it can read like a pseudonym and names no person. */
    private static final Pattern CSRF_TOKEN = Pattern.compile("\"csrfToken\"\\s*+:\\s*+\"[^\"]*\"");
    private static final Pattern FORM = Pattern.compile("p-[0-9A-HJKMNP-TV-Z]{26}");

    @Inject
    LiveSessions sessions;

    private static ScenarioRegistry registry() {
        ClassLoader classLoader = MockEngine.class.getClassLoader();
        return new ScenarioRegistry(
                new ScenarioLoader(new ObjectMapper(), name -> ScenarioRegistry.readDataFile(classLoader, name)), classLoader);
    }

    static List<String> primaryProfiles() {
        return registry().primaryNames();
    }

    @AfterEach
    void defaultAgain() {
        enter("workshop");
        given().post("/mock/sessions/clear").then().statusCode(200);
    }

    private static void enter(String reference) {
        given().contentType("application/json").body(Map.of("scenario", reference)).post("/mock/scenario").then()
                .statusCode(200);
    }

    private static SortedSet<String> paths(Scenario scenario, ScenarioState state) {
        var keys = new TreeSet<>(state.routes().keySet());
        boolean start = state.id().equals(scenario.start());
        scenario.routes().forEach((key, route) -> {
            if (start || route.handler() != null) {
                keys.add(key);
            }
        });
        var paths = new TreeSet<String>();
        keys.stream().filter(key -> key.startsWith(GET) && !key.contains("{")).map(key -> key.substring(GET.length()))
                .forEach(paths::add);
        paths.add(SESSION);
        return paths;
    }

    private Response answer(Scenario scenario, String path) {
        var cookie = sessions.open(scenario.user());
        var id = cookie.substring((Cookies.SESSION + "=").length(), cookie.indexOf(';'));
        return given().urlEncodingEnabled(false).cookie(Cookies.SESSION, id).get(path);
    }

    /** Whether the scenario itself answers a request of the state with {@code 401}. */
    private static boolean scriptsMissingSession(Scenario scenario, ScenarioState state, String path) {
        return state.sessionEnded() || scenario.route(state, GET + path).filter(route -> route.status() == UNAUTHENTICATED).isPresent();
    }

    private static void read(String where, String body, SortedSet<String> findings, SortedSet<String> named) {
        String answer = CSRF_TOKEN.matcher(body).replaceAll("");
        SHORT_FORM.matcher(answer).results().forEach(found -> findings.add(where + ": " + found.group()));
        if (NO_TEXT.matcher(answer).find()) {
            findings.add(where + ": a pseudonym that is no text");
        }
        Stream.concat(MEMBER.matcher(answer).results().map(found -> found.group(1)),
                CANDIDATE.matcher(answer).results().map(MatchResult::group)).forEach(pseudonym -> {
            named.add(pseudonym);
            if (!FORM.matcher(pseudonym).matches()) {
                findings.add(where + ": " + pseudonym);
            }
        });
    }

    @Test
    @DisplayName("there are primary profiles to walk")
    void shouldKnowTheProfiles() {
        assertFalse(primaryProfiles().isEmpty());
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"{\"pseudonym\": \"p-4c1a9e\"}", "{\"pseudonym\":\"alex\"}", "{\"pseudonym\": 123}", "{\"pseudonym\":{}}",
            "{\"who\": \"p-01JZP0000000000000004C1A9\"}", "{\"csrfToken\": \"a\", \"who\": \"p-4c1a9e\"}"})
    @DisplayName("a pseudonym of another form is found")
    void shouldFindAnotherForm(String answer) {
        var findings = new TreeSet<String>();

        read("here", answer, findings, new TreeSet<>());

        assertFalse(findings.isEmpty(), answer);
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"{\"pseudonym\": \"p-01JZP0000000000000004C1A9E\"}", "{\"pseudonym\": null}", "{\"pseudonym\":null}",
            "{\"csrfToken\": \"p-CwcnvM3SYjPNCKzObIIuC7teZHf7UmUdqab5eLD3w\"}"})
    @DisplayName("the form of the library and a person without a pseudonym pass")
    void shouldPassTheForm(String answer) {
        var findings = new TreeSet<String>();

        read("here", answer, findings, new TreeSet<>());

        assertEquals(0, findings.size(), findings::toString);
    }

    @ParameterizedTest
    @MethodSource("primaryProfiles")
    @DisplayName("in every state of a primary profile")
    void shouldServeTheForm(String profile) {
        var scenario = registry().resolve(profile).orElseThrow().scenario();
        var findings = new TreeSet<String>();
        var named = new TreeSet<String>();

        for (ScenarioState state : scenario.states().values()) {
            enter(profile + "#" + state.id());
            for (String path : paths(scenario, state)) {
                var where = profile + "#" + state.id() + " " + path;
                var answer = answer(scenario, path);
                if (answer.statusCode() == UNAUTHENTICATED && !scriptsMissingSession(scenario, state, path)) {
                    findings.add(where + " answers that the session is missing");
                }
                read(where, answer.asString(), findings, named);
            }
        }

        var user = scenario.user().pseudonym();
        assertAll(() -> assertEquals(0, findings.size(), findings::toString),
                () -> assertFalse(named.isEmpty(), "no pseudonym was read"),
                () -> assertTrue(user == null || named.contains(user), () -> "the pseudonyms read: " + named));
    }
}
