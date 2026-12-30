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
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestReporter;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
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
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Every origin a scenario answer offers as the start of a risk is one the mock answers with a draft
 * (doc/specification/rest-api.adoc, <em>Risks from a Gap or a Threat</em>): the test walks every scenario file and every state, collects
 * the origins the web app turns into an "add risk" link, and asks {@code GET /api/v1/isms/risks/draft?origin=…} for each
 * in the same scenario and state.
 * <p>
 * The origins are those the app offers:
 * <ul>
 * <li>the {@code reference} of every gap with {@code risk: null} of a {@code GET /api/v1/samm/{scope}/gaps} answer (the
 * gaps section of a scope);</li>
 * <li>{@code threat-models/service/{service}/model/{model}/threat/{threat}} of every transferable threat of a
 * {@code GET /api/v1/documents/threat-models/{document}} read: not transferred, and accepted or open without a
 * countermeasure, the rule of {@code isTransferable} in {@code web-app/src/lib/threats/model.ts}, where a status the
 * application does not know reads as {@code open}. The statuses the application knows are the {@code enum} of a threat's
 * status in the schema of the document type {@code threat-model} the scenario serves in the state
 * ({@code GET /api/v1/categories/threat-models/schema}), as {@code RiskDraft} reads them; a state that serves no such
 * schema to the user knows no status.</li>
 * </ul>
 * An origin is answered when the draft is {@code 200} with the origin's reference and its title (the assessment's title for
 * a gap, {@code <model title>: <threat id>} for a threat) in {@code origin.title}, {@code 403 FORBIDDEN}, or, only for an
 * origin that a route of the scenario lists in its key (a keyed row such as the {@code ORIGIN_NOT_RELEASED} of an assessment
 * that is a draft), one of the refusals {@code 409 ORIGIN_HAS_RISK}, {@code ORIGIN_NOT_RELEASED},
 * {@code ORIGIN_NOT_A_GAP}, {@code ORIGIN_NOT_TRANSFERABLE}. Every offered origin without such a row has to answer its
 * draft, so a flow that refuses everything fails; the walk also needs a draft for a gap and for a threat at least.
 * Every other answer ({@code 404}, {@code 422}, {@code MOCK_NO_ROUTE}) is a link the app draws that leads nowhere.
 * <p>
 * A state that ends the session ({@code session-ended}) is walked after a new login; a scenario whose login cannot be
 * repeated in the state is listed in the population as not walkable, and its answers are not silently dropped.
 * <p>
 * The same walk checks the other links the app draws from a mock answer whose target the mock answers only from fixed
 * rows. A link is answered when the read its view makes first is {@code 200}, or {@code 403 FORBIDDEN} for a person
 * without the right. The surveyed link classes, each with its outcome:
 * <ul>
 * <li>the risk of a gap ({@code gaps[].risk.address}, {@code web-app/src/lib/views/samm/GapsSection.svelte}): checked;</li>
 * <li>the risk an {@code ORIGIN_HAS_RISK} refusal names ({@code risk.address},
 * {@code web-app/src/lib/views/isms/RisksView.svelte}): checked;</li>
 * <li>the links of the Due lens ({@code items[].address}, {@code web-app/src/lib/views/DueView.svelte}): checked for
 * risks, SAMM practices and threat models; the links to incidents, ISMS documents and categories are counted in the
 * population and not checked, because they open views outside the risk register that this walk does not map to a
 * read;</li>
 * <li>the rows of the risk register as of a day or a tag ({@code risks[].address}, {@code risks[].reference.address},
 * {@code web-app/src/lib/views/reports/RiskRegisterView.svelte}): checked;</li>
 * <li>the rows of the threat evaluation ({@code models[].address}, {@code withoutModel[].address},
 * {@code web-app/src/lib/views/reports/ThreatEvaluationTable.svelte}): checked;</li>
 * <li>the risk a transferred threat became ({@code riskOf} in {@code web-app/src/lib/threats/model.ts},
 * {@code web-app/src/lib/views/threats/ThreatTable.svelte}): checked.</li>
 * </ul>
 * The population, with the links not mapped to a read, is published as a report entry of the test.
 */
@DisplayName("Every offered risk origin answers with a draft or a documented refusal")
class RiskOriginsTest {

    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources/scenarios");
    private static final String DRAFT = "/api/v1/isms/risks/draft?origin=";
    private static final Pattern GAPS = Pattern.compile("/api/v1/samm/[^/?{}]+/gaps");
    private static final Pattern THREAT_MODEL = Pattern.compile("/api/v1/documents/threat-models/([^/?{}]+)");
    /** The schema of the category threat models, whose {@code enum} names the statuses of a threat the application knows. */
    private static final String THREAT_MODEL_SCHEMA = "/api/v1/categories/threat-models/schema";
    /** The {@code enum} of a threat's status in the schema of the document type {@code threat-model}. */
    private static final String STATUS_ENUM = "/properties/model/properties/threats/items/properties/attributes/properties"
            + "/status/enum";
    private static final String OPEN = "open";
    private static final Set<String> REFUSALS = Set.of("ORIGIN_HAS_RISK", "ORIGIN_NOT_RELEASED", "ORIGIN_NOT_A_GAP", "ORIGIN_NOT_TRANSFERABLE");
    /** The answers whose links are checked: the Due lens, the register as of a day or a tag, the threat evaluation. */
    private static final Pattern LINK_ANSWERS = Pattern.compile("/api/v1/due|/api/v1/isms/risks(\\?as-of=[^&{}]+)?|/api/v1/reports/threat-evaluation");
    /** The reference of a threat that became a risk, as {@code RISK_REFERENCE} in {@code web-app/src/lib/threats/model.ts}. */
    private static final Pattern TRANSFERRED = Pattern.compile("isms/risk/([A-Za-z0-9][A-Za-z0-9._-]{0,63})");
    private static final Pattern RISK_ADDRESS = Pattern.compile("/isms/risk/(R-[A-Za-z0-9._-]+)");
    private static final Pattern SERVICE_ADDRESS = Pattern.compile("/threat-models/service/([^/]+)");
    private static final Pattern MODEL_ADDRESS = Pattern.compile("/threat-models/service/([^/]+)/model/([^/]+)");
    private static final String ASSESSMENTS = "/api/v1/documents/samm-assessments/";
    private static final String SCOPE_LIST = "/api/v1/samm/scopes";
    private static final String SCOPES = SCOPE_LIST + "/";
    /** The documents of the assessments the workshop lists, for a scenario that answers no read of a scope. */
    private static final Map<String, String> WORKSHOP_DOCUMENTS = workshopDocuments();
    private static final Pattern PRACTICE_ADDRESS = Pattern
            .compile("/samm/scope/([^/]+)/assessment/([^/]+)(?:/practice/[^/]+|/release)?");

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
        private int gapDrafts;
        private int threatDrafts;
        private int linkAnswers;
        private int linksChecked;
        private final List<String> withoutSession = new ArrayList<>();
        private final List<String> notWalkable = new ArrayList<>();
        private final Set<String> unmapped = new TreeSet<>();

        @Override
        public String toString() {
            return "population: " + scenarios + " scenarios, " + states + " states, " + gapAnswers + " gap answers, "
                    + threatAnswers + " threat-model answers, " + linkAnswers + " due, register and evaluation answers, "
                    + originsChecked + " origins checked (" + gapDrafts + " gap drafts, " + threatDrafts + " threat drafts), "
                    + linksChecked + " links checked; scenarios whose login starts no session: " + withoutSession
                    + "; states without a session after a new login: " + notWalkable + "; links not mapped to a read: " + unmapped;
        }
    }

    @Test
    @DisplayName("every offered gap and transferable threat answers its draft request, and every surveyed link its read")
    void shouldAnswerEveryOfferedOrigin(TestReporter reporter) {
        var population = new Population();
        List<String> unanswered = new ArrayList<>();
        for (String name : scenarioNames()) {
            population.scenarios++;
            walk(name, IsmsTest.scenario(name), population, unanswered);
        }
        reporter.publishEntry("population", population.toString());
        assertTrue(unanswered.isEmpty(), unanswered.size() + " offered origin(s) or link(s) without an answer ("
                + population + "):\n" + String.join("\n", unanswered));
        assertTrue(population.originsChecked > 0, "the walk found no origin at all (" + population + ")");
        assertTrue(population.linksChecked > 0, "the walk found no link at all (" + population + ")");
        assertTrue(population.unmapped.stream().noneMatch(address -> address.startsWith("/samm/")),
                "a link into an assessment is mapped to no read (" + population + ")");
        assertTrue(population.gapDrafts > 0, "no gap origin was answered with a draft (" + population + ")");
        assertTrue(population.threatDrafts > 0, "no threat origin was answered with a draft (" + population + ")");
    }

    @Test
    @DisplayName("asks for the origin when it is missing or only blanks, as the trim() of the web app's fake does")
    void shouldRequireTheOrigin() {
        var scenario = IsmsTest.scenario("workshop");
        try (var client = MockClient.start("workshop")) {
            assertTrue(login(client, scenario), "the login of the workshop starts a session");
            for (String query : List.of("", "?origin=", "?origin=%20%20", "?origin=%C2%A0", "?origin=%E3%80%80")) {
                var answer = client.get("/api/v1/isms/risks/draft" + query);
                assertEquals(422, answer.statusCode(), query);
                var body = json(answer);
                assertEquals("/origin", body.at("/errors/0/pointer").asText(), query);
                assertEquals("REQUIRED", body.at("/errors/0/code").asText(), query);
            }
        }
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
        Set<String> linkPaths = new TreeSet<>();
        Map<String, Set<String>> keyedOrigins = new LinkedHashMap<>();
        for (Endpoint endpoint : endpoints(scenario)) {
            if ("GET".equals(endpoint.method()) && endpoint.path().startsWith(DRAFT)) {
                keyedOrigins.computeIfAbsent(endpoint.state(), key -> new HashSet<>())
                        .add(URLDecoder.decode(endpoint.path().substring(DRAFT.length()), StandardCharsets.UTF_8));
            } else if ("GET".equals(endpoint.method()) && GAPS.matcher(endpoint.path()).matches()) {
                gapPaths.add(endpoint.path());
            } else if ("GET".equals(endpoint.method()) && THREAT_MODEL.matcher(endpoint.path()).matches()) {
                threatModelPaths.add(endpoint.path());
            } else if ("GET".equals(endpoint.method()) && LINK_ANSWERS.matcher(endpoint.path()).matches()) {
                linkPaths.add(endpoint.path());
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
                if (!hasSession(client, scenario)) {
                    population.notWalkable.add(name + "#" + state);
                    continue;
                }
                Map<String, Origin> origins = new LinkedHashMap<>();
                Map<String, String> links = new LinkedHashMap<>();
                for (String path : gapPaths) {
                    var answer = client.get(path);
                    if (answer.statusCode() == 200) {
                        population.gapAnswers++;
                        var gaps = json(answer);
                        gapOrigins(gaps, origins);
                        gaps.path("gaps").forEach(gap -> link(gap.path("risk").path("address"), path, links));
                    }
                }
                Set<String> statuses = threatModelPaths.isEmpty() ? Set.of() : threatStatuses(client);
                for (String path : threatModelPaths) {
                    var answer = client.get(path);
                    if (answer.statusCode() == 200) {
                        population.threatAnswers++;
                        assertTrue(THREAT_MODEL.matcher(path).matches(), path);
                        var read = json(answer);
                        threatOrigins(read, statuses, origins);
                        transferredRisks(read, path, links);
                    }
                }
                for (String path : linkPaths) {
                    var answer = client.get(path);
                    if (answer.statusCode() == 200) {
                        population.linkAnswers++;
                        answerLinks(json(answer), path, links);
                    }
                }
                Set<String> keyed = new HashSet<>(keyedOrigins.getOrDefault("", Set.of()));
                keyed.addAll(keyedOrigins.getOrDefault(state, Set.of()));
                for (Origin origin : origins.values()) {
                    population.originsChecked++;
                    check(client, name + "#" + state, origin, keyed, links, population, unanswered);
                }
                for (var entry : links.entrySet()) {
                    open(client, name + "#" + state, entry.getKey(), entry.getValue(), population, unanswered);
                }
            }
        }
    }

    /**
     * Whether the client has a session in the state it just entered. A state that ends the session clears every session,
     * and the reads that keep only a {@code 200} would then drop their answers without a word, so the walk logs in again;
     * a login only starts a session and never leaves the state ({@code MockEngine.login} does not enter a state).
     */
    private static boolean hasSession(MockClient client, JsonNode scenario) {
        if (client.get("/api/v1/session").statusCode() == 200) {
            return true;
        }
        return login(client, scenario) && client.get("/api/v1/session").statusCode() == 200;
    }

    /** Adds an address an answer links to, with the answer it came from. */
    private static void link(JsonNode address, String source, Map<String, String> links) {
        if (address.isTextual() && !address.asText().isEmpty()) {
            links.putIfAbsent(address.asText(), source);
        }
    }

    /**
     * The risk of every transferred threat: {@code riskOf} in {@code web-app/src/lib/threats/model.ts} links
     * {@code isms/risk/R-009} to {@code /isms/risk/R-009}.
     */
    private static void transferredRisks(JsonNode read, String source, Map<String, String> links) {
        for (var threat : read.path("parts").path("model").path("value").path("threats")) {
            var matcher = TRANSFERRED.matcher(threat.path("attributes").path("transferred").asText());
            if (matcher.matches()) {
                links.putIfAbsent("/isms/risk/" + matcher.group(1), source);
            }
        }
    }

    /**
     * The links of the Due lens ({@code items[].address}), of the register as of a day or a tag ({@code risks[].address}
     * and {@code risks[].reference.address}) and of the threat evaluation ({@code models[].address},
     * {@code withoutModel[].address}).
     */
    private static void answerLinks(JsonNode answer, String source, Map<String, String> links) {
        answer.path("items").forEach(item -> link(item.path("address"), source, links));
        answer.path("risks").forEach(risk -> {
            link(risk.path("address"), source, links);
            link(risk.path("reference").path("address"), source, links);
        });
        answer.path("models").forEach(model -> link(model.path("address"), source, links));
        answer.path("withoutModel").forEach(entry -> link(entry.path("address"), source, links));
    }

    /**
     * Asks for the read the view of a linked address makes, and records the link when it is not answered: {@code 200}, or
     * {@code 403 FORBIDDEN} for a person without the right, is an answer. An address whose view this test does not map
     * is counted, not checked.
     */
    private static void open(MockClient client, String where, String address, String source, Population population,
            List<String> unanswered) {
        String read = readOf(client, address);
        if (read == null) {
            population.unmapped.add(address);
            return;
        }
        population.linksChecked++;
        var answer = client.get(read);
        int status = answer.statusCode();
        if (status == 200) {
            return;
        }
        String outcome = answer.body().isBlank() ? "" : json(answer).path("outcome").asText();
        if (status == 403 && "FORBIDDEN".equals(outcome)) {
            return;
        }
        unanswered.add(where + " the link " + address + " of " + source + ": " + read + " answers " + status + " " + outcome);
    }

    /**
     * The read the view of an address makes first: a risk reads its document
     * ({@code web-app/src/lib/views/isms/RisksView.svelte}), a service and a threat model read
     * {@code /api/v1/threat-models/…} ({@code web-app/src/lib/api/client.ts}), a practice reads its assessment.
     *
     * @param client  the client that reads the scope of a practice
     * @param address the address
     * @return the request, or {@code null} for an address this test does not map
     */
    private static @Nullable String readOf(MockClient client, String address) {
        int mark = address.indexOf('?');
        String path = mark < 0 ? address : address.substring(0, mark);
        String query = mark < 0 ? "" : address.substring(mark);
        var risk = RISK_ADDRESS.matcher(path);
        if (risk.matches() && (query.isEmpty() || query.startsWith("?at="))) {
            return "/api/v1/documents/isms-register/" + risk.group(1) + query;
        }
        var service = SERVICE_ADDRESS.matcher(path);
        if (service.matches() && query.isEmpty()) {
            return "/api/v1/threat-models/" + service.group(1);
        }
        var model = MODEL_ADDRESS.matcher(path);
        if (model.matches() && !"new".equals(model.group(2)) && (query.isEmpty() || query.startsWith("?at="))) {
            return "/api/v1/threat-models/" + model.group(1) + "/" + model.group(2) + query;
        }
        var practice = PRACTICE_ADDRESS.matcher(path);
        if (practice.matches() && query.isEmpty()) {
            return assessmentRead(client, practice.group(1), practice.group(2));
        }
        return null;
    }

    /**
     * The read of the assessment of a practice: the document the scope lists for the assessment. Where the scenario
     * answers no read of the scope, the document is the one the workshop lists for the assessment; an assessment that
     * neither lists is asked for by its id.
     */
    private static String assessmentRead(MockClient client, String scope, String assessment) {
        var answer = client.get(SCOPES + scope);
        if (answer.statusCode() == 200) {
            for (var listed : json(answer).path("assessments")) {
                if (assessment.equals(listed.path("id").asText())) {
                    return ASSESSMENTS + listed.path("document").asText();
                }
            }
        }
        return ASSESSMENTS + WORKSHOP_DOCUMENTS.getOrDefault(scope + "/" + assessment, assessment);
    }

    /** @return the documents of the assessments the workshop lists, by the id of the scope, a slash and the id of the assessment */
    private static Map<String, String> workshopDocuments() {
        Map<String, String> documents = new HashMap<>();
        try (var client = MockClient.start("workshop").login()) {
            for (var scope : json(client.get(SCOPE_LIST)).path("scopes")) {
                String id = scope.path("id").asText();
                for (var listed : json(client.get(SCOPES + id)).path("assessments")) {
                    documents.put(id + "/" + listed.path("id").asText(), listed.path("document").asText());
                }
            }
        }
        return Map.copyOf(documents);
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

    /**
     * The statuses of a threat the application knows in the current state: the {@code enum} of the status in the schema
     * of the document type {@code threat-model} the state serves to the user; none when it serves no such schema.
     */
    private static Set<String> threatStatuses(MockClient client) {
        var answer = client.get(THREAT_MODEL_SCHEMA);
        Set<String> statuses = new HashSet<>();
        if (answer.statusCode() == 200) {
            for (var kind : json(answer).path("kinds")) {
                if ("threat-model".equals(kind.path("id").asText())) {
                    kind.path("schema").at(STATUS_ENUM).forEach(value -> statuses.add(value.asText()));
                }
            }
        }
        return statuses;
    }

    /**
     * The address of the model the read names, without the leading slash, and {@code /threat/{threat}} of every
     * transferable threat; its draft is titled {@code <model title>: <threat id>}.
     */
    private static void threatOrigins(JsonNode read, Set<String> statuses, Map<String, Origin> origins) {
        var model = read.path("parts").path("model").path("value");
        Set<String> countered = new HashSet<>();
        model.path("mitigations").forEach(mitigation -> countered.add(mitigation.path("attributes").path("threat").asText()));
        for (var threat : model.path("threats")) {
            var attributes = threat.path("attributes");
            String id = threat.path("id").asText();
            // A status the served schema does not know counts as open (treatmentOf in web-app/src/lib/threats/model.ts).
            String raw = attributes.path("status").asText(OPEN);
            String status = statuses.contains(raw) ? raw : OPEN;
            var mark = attributes.path("transferred");
            boolean transferred = mark.isObject() || mark.isTextual() && !mark.asText().isEmpty();
            boolean transferable = !transferred && ("accepted".equals(status) || OPEN.equals(status) && !countered.contains(id));
            if (transferable) {
                String reference = read.path("address").asText().substring(1) + "/threat/" + id;
                origins.putIfAbsent(reference, new Origin(reference, read.path("title").asText() + ": " + id));
            }
        }
    }

    private static void check(MockClient client, String where, Origin origin, Set<String> keyed, Map<String, String> links,
            Population population, List<String> unanswered) {
        String request = DRAFT + URLEncoder.encode(origin.reference(), StandardCharsets.UTF_8);
        var answer = client.get(request);
        int status = answer.statusCode();
        JsonNode body = answer.body().isBlank() ? MockClient.MAPPER.missingNode() : json(answer);
        String outcome = body.path("outcome").asText();
        // The refusal of an origin that is a risk already links to that risk (RisksView.svelte, origin-open-risk).
        link(body.path("risk").path("address"), request, links);
        if (status == 200) {
            var drafted = body.path("origin");
            if (origin.reference().equals(drafted.path("ref").asText()) && drafted.path("title").asText().contains(origin.title())) {
                if (origin.reference().startsWith("samm/")) {
                    population.gapDrafts++;
                } else {
                    population.threatDrafts++;
                }
                return;
            }
            unanswered.add(where + " " + origin.reference() + ": 200 with origin " + drafted + ", expected the title \"" + origin.title() + "\"");
            return;
        }
        if (status == 403 && "FORBIDDEN".equals(outcome)
                || status == 409 && REFUSALS.contains(outcome) && keyed.contains(origin.reference())) {
            return;
        }
        unanswered.add(where + " " + origin.reference() + ": " + status + " " + outcome);
    }
}
