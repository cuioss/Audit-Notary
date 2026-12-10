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
import de.cuioss.notary.audit.mock.IsmsTest.Endpoint;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URLEncoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static de.cuioss.notary.audit.mock.IsmsTest.endpoints;
import static de.cuioss.notary.audit.mock.IsmsTest.fieldNames;
import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Every origin a scenario answer offers as the start of a risk is one the mock answers with a draft
 * (doc/specification/rest-api.adoc, <em>ISMS Origin</em>): the test walks every scenario file and every state, collects
 * the origins the web app turns into an "add risk" link, and asks {@code GET /api/v1/isms/risks/draft?origin=…} for each
 * in the same scenario and state.
 * <p>
 * The origins are those the app offers:
 * <ul>
 * <li>the {@code reference} of every gap with {@code risk: null} of a {@code GET /api/v1/samm/{scope}/gaps} answer (the
 * gaps section of a scope);</li>
 * <li>{@code threat-models:threat-model/{document}#{threat}} of every transferable threat of a
 * {@code GET /api/v1/documents/threat-models/{document}} read: not transferred, and accepted or open without a
 * countermeasure, the rule of {@code isTransferable} in {@code web-app/src/lib/threats/model.ts}.</li>
 * </ul>
 * An origin is answered when the draft is {@code 200} with the origin's reference and its title (the assessment's title for
 * a gap, {@code <model title>: <threat id>} for a threat) in {@code origin.title}, {@code 403 FORBIDDEN}, or one of the refusals
 * {@code 409 ORIGIN_HAS_RISK}, {@code ORIGIN_NOT_RELEASED}, {@code ORIGIN_NOT_A_GAP}, {@code ORIGIN_NOT_TRANSFERABLE}.
 * Every other answer ({@code 404}, {@code 422}, {@code MOCK_NO_ROUTE}) is a link the app draws that leads nowhere.
 */
@DisplayName("Every offered risk origin answers with a draft or a documented refusal")
class RiskOriginsTest {

    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources/scenarios");
    private static final String DRAFT = "/api/v1/isms/risks/draft?origin=";
    private static final Pattern GAPS = Pattern.compile("/api/v1/samm/[^/?{}]+/gaps");
    private static final Pattern THREAT_MODEL = Pattern.compile("/api/v1/documents/threat-models/([^/?{}]+)");
    private static final Set<String> REFUSALS = Set.of("ORIGIN_HAS_RISK", "ORIGIN_NOT_RELEASED", "ORIGIN_NOT_A_GAP", "ORIGIN_NOT_TRANSFERABLE");

    /** An origin an answer offers, with the text its draft must carry in {@code origin.title}. */
    private record Origin(String reference, String title) {
    }

    /** What the walk counted: the population of the check. */
    private static final class Population {
        private int scenarios;
        private int states;
        private int gapAnswers;
        private int threatAnswers;
        private int originsChecked;
        private final List<String> withoutSession = new ArrayList<>();

        @Override
        public String toString() {
            return "population: " + scenarios + " scenarios, " + states + " states, " + gapAnswers + " gap answers, "
                    + threatAnswers + " threat-model answers, " + originsChecked + " origins checked; scenarios whose login starts no session: "
                    + withoutSession;
        }
    }

    @Test
    @DisplayName("every gap without a risk and every transferable threat an answer offers answers its draft request")
    void shouldAnswerEveryOfferedOrigin() {
        var population = new Population();
        List<String> unanswered = new ArrayList<>();
        for (String name : scenarioNames()) {
            population.scenarios++;
            walk(name, IsmsTest.scenario(name), population, unanswered);
        }
        assertTrue(unanswered.isEmpty(), unanswered.size() + " offered origin(s) without a draft or a documented refusal ("
                + population + "):\n" + String.join("\n", unanswered));
        assertTrue(population.originsChecked > 0, "the walk found no origin at all (" + population + ")");
    }

    private static List<String> scenarioNames() {
        try (var files = Files.list(SCENARIO_DIRECTORY)) {
            return files.map(file -> file.getFileName().toString()).filter(file -> file.endsWith(".json"))
                    .map(file -> file.substring(0, file.length() - ".json".length())).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void walk(String name, JsonNode scenario, Population population, List<String> unanswered) {
        Set<String> gapPaths = new TreeSet<>();
        Set<String> threatModelPaths = new TreeSet<>();
        for (Endpoint endpoint : endpoints(scenario)) {
            if ("GET".equals(endpoint.method()) && GAPS.matcher(endpoint.path()).matches()) {
                gapPaths.add(endpoint.path());
            } else if ("GET".equals(endpoint.method()) && THREAT_MODEL.matcher(endpoint.path()).matches()) {
                threatModelPaths.add(endpoint.path());
            }
        }
        try (var client = MockClient.start(name)) {
            if (!login(client, scenario)) {
                population.withoutSession.add(name);
                return;
            }
            for (String state : fieldNames(scenario.path("states"))) {
                population.states++;
                var moved = client.send("POST", "/mock/goto/" + state, null, Map.of());
                if (moved.statusCode() != 200) {
                    unanswered.add(name + "#" + state + ": the state cannot be reached (" + moved.statusCode() + ")");
                    continue;
                }
                Map<String, Origin> origins = new LinkedHashMap<>();
                for (String path : gapPaths) {
                    var answer = client.get(path);
                    if (answer.statusCode() == 200) {
                        population.gapAnswers++;
                        gapOrigins(json(answer), origins);
                    }
                }
                for (String path : threatModelPaths) {
                    var answer = client.get(path);
                    if (answer.statusCode() == 200) {
                        population.threatAnswers++;
                        var matcher = THREAT_MODEL.matcher(path);
                        assertTrue(matcher.matches(), path);
                        threatOrigins(matcher.group(1), json(answer), origins);
                    }
                }
                for (Origin origin : origins.values()) {
                    population.originsChecked++;
                    check(client, name + "#" + state, origin, unanswered);
                }
            }
        }
    }

    /**
     * Logs in the way the scenario's login provider asks for: the form of a local user, or the emulated login.
     *
     * @return whether the login started a session; a scenario whose login starts none offers no origin to anyone
     */
    private static boolean login(MockClient client, JsonNode scenario) {
        var login = scenario.path("login");
        HttpResponse<String> answer;
        if ("local".equals(login.path("provider").asText())) {
            var user = login.path("users").get(0);
            answer = client.sendForm(user.path("username").asText(), user.path("password").asText());
        } else {
            answer = client.get("/api/v1/auth/login?return=/");
        }
        if (answer.headers().firstValue("Set-Cookie").isEmpty()) {
            return false;
        }
        client.adopt(answer);
        return true;
    }

    /** The reference of every gap without a risk; its draft is titled after the assessment. */
    private static void gapOrigins(JsonNode answer, Map<String, Origin> origins) {
        String title = answer.path("assessment").path("title").asText();
        for (var gap : answer.path("gaps")) {
            var risk = gap.path("risk");
            if ((risk.isMissingNode() || risk.isNull()) && gap.hasNonNull("reference")) {
                String reference = gap.path("reference").asText();
                origins.putIfAbsent(reference, new Origin(reference, title));
            }
        }
    }

    /** {@code threat-models:threat-model/{document}#{threat}} of every transferable threat; its draft is titled {@code <model title>: <threat id>}. */
    private static void threatOrigins(String document, JsonNode read, Map<String, Origin> origins) {
        var model = read.path("parts").path("model").path("value");
        Set<String> countered = new HashSet<>();
        model.path("mitigations").forEach(mitigation -> countered.add(mitigation.path("attributes").path("threat").asText()));
        for (var threat : model.path("threats")) {
            var attributes = threat.path("attributes");
            String id = threat.path("id").asText();
            String status = attributes.path("status").asText("open");
            boolean transferred = attributes.hasNonNull("transferred") && !attributes.path("transferred").asText().isEmpty();
            boolean transferable = !transferred && ("accepted".equals(status) || "open".equals(status) && !countered.contains(id));
            if (transferable) {
                String reference = "threat-models:threat-model/" + document + "#" + id;
                origins.putIfAbsent(reference, new Origin(reference, read.path("title").asText() + ": " + id));
            }
        }
    }

    private static void check(MockClient client, String where, Origin origin, List<String> unanswered) {
        var answer = client.get(DRAFT + URLEncoder.encode(origin.reference(), StandardCharsets.UTF_8));
        int status = answer.statusCode();
        JsonNode body = answer.body().isBlank() ? MockClient.MAPPER.missingNode() : json(answer);
        String outcome = body.path("outcome").asText();
        if (status == 200) {
            var drafted = body.path("origin");
            if (origin.reference().equals(drafted.path("ref").asText()) && drafted.path("title").asText().contains(origin.title())) {
                return;
            }
            unanswered.add(where + " " + origin.reference() + ": 200 with origin " + drafted + ", expected the title \"" + origin.title() + "\"");
            return;
        }
        if (status == 403 && "FORBIDDEN".equals(outcome) || status == 409 && REFUSALS.contains(outcome)) {
            return;
        }
        unanswered.add(where + " " + origin.reference() + ": " + status + " " + outcome);
    }
}
