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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.UncheckedIOException;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The branches of {@link RiskDraft} over answers the test holds itself: the refusals and edge cases a scenario walk
 * ({@code RiskOriginsTest}) never reaches because no scenario offers them.
 */
@DisplayName("The risk-draft handler")
class RiskDraftTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String GAP_ORIGIN = "samm/scope/organisation/assessment/h1/practice/sm";
    private static final String THREAT_ORIGIN = "threat-models/service/payments/model/checkout/threat/T-01";
    private static final String GAPS = "/api/v1/samm/organisation/gaps";
    /** The read of the model the threat origin names, which names the document of the model. */
    private static final String MODEL_READ = "/api/v1/threat-models/payments/checkout";
    private static final String THREAT_MODEL = "/api/v1/documents/threat-models/payments-checkout";

    /** The answers of a state, by path; a path in {@code unreadable} is listed and answers nothing. */
    private static final class Fake implements RiskDraft.Answers {
        private final Map<String, JsonNode> bodies = new LinkedHashMap<>();
        private final Set<String> unreadable = new HashSet<>();

        Fake with(String path, String json) {
            try {
                bodies.put(path, MAPPER.readTree(json));
            } catch (JsonProcessingException e) {
                throw new UncheckedIOException(e);
            }
            return this;
        }

        Fake unreadable(String path) {
            unreadable.add(path);
            return this;
        }

        @Override
        public Optional<JsonNode> read(String path) {
            return unreadable.contains(path) ? Optional.empty() : Optional.ofNullable(bodies.get(path));
        }

        @Override
        public List<String> paths(Pattern pattern) {
            Set<String> all = new HashSet<>(bodies.keySet());
            all.addAll(unreadable);
            return all.stream().filter(path -> pattern.matcher(path).matches()).sorted().toList();
        }
    }

    private static String gapAnswer(String gap) {
        return "{\"scope\":\"organisation\",\"assessment\":{\"id\":\"h1\",\"title\":\"Assessment H1\","
                + "\"modelVersion\":\"v2\"},\"gaps\":[" + gap + "]}";
    }

    private static String openGap(String score, String target) {
        return "{\"practice\":\"sm\",\"score\":" + score + ",\"target\":" + target + ",\"risk\":null}";
    }

    private static String threatModel(String threat, String mitigations, String service) {
        return "{\"title\":\"Payments\",\"model\":\"v3\"," + service + "\"parts\":{\"model\":{\"value\":{\"threats\":["
                + threat + "],\"mitigations\":[" + mitigations + "]}}}}";
    }

    private static String threat(String attributes) {
        return "{\"id\":\"T-01\",\"name\":\"Tampering\",\"description\":\"Data is changed in transit\",\"attributes\":"
                + attributes + "}";
    }

    private static final String SERVICE = "\"service\":{\"id\":\"payments\"},";

    /** The schema of the category threat models, whose enum names the statuses of a threat the application knows. */
    private static final String THREAT_MODEL_SCHEMA = "/api/v1/categories/threat-models/schema";

    /** The statuses the threat-model schema of the scenarios declares. */
    private static final String SERVED_STATUSES = "\"open\",\"mitigated\",\"accepted\"";

    /** The JSON {@code leaf} nested in one object per key, the first key outermost. */
    private static String nested(String leaf, String... keys) {
        String json = leaf;
        for (int index = keys.length - 1; index >= 0; index--) {
            json = "{\"" + keys[index] + "\":" + json + "}";
        }
        return json;
    }

    /** A document type of the schema answer whose status of a threat is an enum of {@code statuses}. */
    private static String kind(String id, String statuses) {
        return "{\"id\":\"" + id + "\",\"schema\":" + nested("{\"enum\":[" + statuses + "]}", "properties", "model",
                "properties", "threats", "items", "properties", "attributes", "properties", "status") + "}";
    }

    /** The answer of {@code GET /api/v1/categories/threat-models/schema} with the given document types. */
    private static String schema(String... kinds) {
        return "{\"kinds\":[" + String.join(",", kinds) + "]}";
    }

    /** The answers of a state whose read of the model names the document of {@link #THREAT_MODEL}. */
    private static Fake named() {
        return new Fake().with(MODEL_READ, "{\"id\":\"payments-checkout\"}");
    }

    /** The answers of a state that serves the threat model and the schema of the scenarios. */
    private static Fake served(String model) {
        return named().with(THREAT_MODEL, model).with(THREAT_MODEL_SCHEMA, schema(kind("threat-model", SERVED_STATUSES)));
    }

    private static void assertRefused(RiskDraft.Answer answer, int status, String outcome) {
        assertEquals(status, answer.status());
        assertEquals(outcome, answer.body().path("outcome").asText());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @DisplayName("asks for the origin when there is none (the engine passes none for an origin of blanks)")
    void shouldRequireTheOrigin(String origin) {
        var answer = RiskDraft.draft(origin, new Fake());

        assertRefused(answer, 422, "VALIDATION");
        assertEquals("/origin", answer.body().at("/errors/0/pointer").asText());
        assertEquals("REQUIRED", answer.body().at("/errors/0/code").asText());
    }

    @Test
    @DisplayName("refuses an origin that is neither a gap nor a threat")
    void shouldRefuseAnOriginOfNoKnownShape() {
        var answer = RiskDraft.draft("test-note/note/N-1", new Fake());

        assertRefused(answer, 422, "VALIDATION");
        assertEquals("PATTERN", answer.body().at("/errors/0/code").asText());
    }

    @Test
    @DisplayName("answers 404 for a gap no gap answer holds, and skips an answer it may not read")
    void shouldNotFindAGapNobodyOffers() {
        var fake = new Fake().unreadable("/api/v1/samm/closed/gaps")
                .with(GAPS, gapAnswer("{\"practice\":\"st\",\"risk\":null}"));

        assertRefused(RiskDraft.draft(GAP_ORIGIN, fake), 404, "NOT_FOUND");
    }

    @ParameterizedTest
    @ValueSource(strings = {"samm/scope/shop/assessment/h1/practice/sm", "samm/scope/organisation/assessment/h2/practice/sm"})
    @DisplayName("answers 404 for the practice of a gap in another scope or another assessment than the gap answer's")
    void shouldNotFindAGapOfAnotherScopeOrAssessment(String origin) {
        var fake = new Fake().with(GAPS, gapAnswer(openGap("1.0", "2.5")));

        assertRefused(RiskDraft.draft(origin, fake), 404, "NOT_FOUND");
    }

    @Test
    @DisplayName("names the risk a gap already has")
    void shouldRefuseAGapWithARisk() {
        var fake = new Fake().with(GAPS, gapAnswer(
                "{\"practice\":\"sm\",\"risk\":{\"id\":\"R-004\",\"address\":\"/isms/risk/R-004\"}}"));

        var answer = RiskDraft.draft(GAP_ORIGIN, fake);

        assertRefused(answer, 409, "ORIGIN_HAS_RISK");
        assertEquals("R-004", answer.body().at("/risk/id").asText());
    }

    @Test
    @DisplayName("drafts a gap from the model, the scope and the team that owns the scope")
    void shouldDraftAGapOfATeamScope() {
        var fake = new Fake().with(GAPS, gapAnswer(openGap("1.0", "2.5")))
                .with("/api/v1/samm/models/v2", "{\"functions\":[{\"practices\":[{\"id\":\"xx\",\"name\":\"Other\"},"
                        + "{\"id\":\"sm\",\"name\":\"Strategy and Metrics\"}]}]}")
                .with("/api/v1/samm/scopes/organisation",
                        "{\"title\":\"Organisation\",\"subject\":{\"kind\":\"team\",\"id\":\"platform\"}}");

        var answer = RiskDraft.draft(GAP_ORIGIN, fake);

        assertEquals(200, answer.status());
        var body = answer.body();
        assertEquals(GAP_ORIGIN, body.at("/origin/ref").asText());
        assertEquals("samm-gap", body.at("/origin/kind").asText());
        assertEquals("Assessment H1, Strategy and Metrics", body.at("/origin/title").asText());
        assertEquals("/samm/scope/organisation/assessment/h1/practice/sm", body.at("/origin/address").asText());
        assertEquals("Strategy and Metrics of the Organisation scope is below its target",
                body.at("/fields/~1title").asText());
        assertEquals("The released assessment Assessment H1 scores 1 for Strategy and Metrics; the target of the scope"
                + " is 2.5.", body.at("/fields/~1description").asText());
        assertEquals("catalogs/team/platform", body.at("/fields/~1owner").asText());
        assertEquals("mitigate", body.at("/fields/~1treatment").asText());
    }

    /** The answers of a gap whose model answer names a language: the base state {@code en}, {@code content-language-de} {@code de}. */
    private static Fake gapOfALanguage(String language) {
        return new Fake().with(GAPS, gapAnswer(openGap("1.0", "2.5")))
                .with("/api/v1/samm/models/v2", "{\"language\":\"" + language + "\",\"functions\":[{\"practices\":"
                        + "[{\"id\":\"sm\",\"name\":\"Strategy and Metrics\"}]}]}")
                .with("/api/v1/samm/scopes/organisation",
                        "{\"title\":\"Organisation\",\"subject\":{\"kind\":\"team\",\"id\":\"platform\"}}");
    }

    @Test
    @DisplayName("writes the gap prefill in English when the model answer is English, as in the base state")
    void shouldDraftAGapInEnglish() {
        var answer = RiskDraft.draft(GAP_ORIGIN, gapOfALanguage("en"));

        assertEquals(200, answer.status());
        assertEquals("Strategy and Metrics of the Organisation scope is below its target",
                answer.body().at("/fields/~1title").asText());
        assertEquals("The released assessment Assessment H1 scores 1 for Strategy and Metrics; the target of the scope"
                + " is 2.5.", answer.body().at("/fields/~1description").asText());
    }

    @Test
    @DisplayName("writes the gap prefill in German, with a decimal comma, when the model answer is German, as in content-language-de")
    void shouldDraftAGapInGerman() {
        var answer = RiskDraft.draft(GAP_ORIGIN, gapOfALanguage("de"));

        assertEquals(200, answer.status());
        var body = answer.body();
        assertEquals("Strategy and Metrics im Bereich Organisation liegt unter dem Ziel", body.at("/fields/~1title").asText());
        assertEquals("Die freigegebene Bewertung Assessment H1 erreicht 1 für Strategy and Metrics; das Ziel des Bereichs"
                + " ist 2,5.", body.at("/fields/~1description").asText());
        assertEquals("Assessment H1, Strategy and Metrics", body.at("/origin/title").asText());
        assertEquals("catalogs/team/platform", body.at("/fields/~1owner").asText());
        assertEquals("mitigate", body.at("/fields/~1treatment").asText());
    }

    @Test
    @DisplayName("takes the owner of a service scope from the catalog and the scope from the list of scopes")
    void shouldDraftAGapOfAServiceScope() {
        var fake = new Fake().with(GAPS, gapAnswer(openGap("0", "1")))
                .with("/api/v1/samm/scopes", "{\"scopes\":[{\"id\":\"other\",\"title\":\"Other\"},{\"id\":\"organisation\","
                        + "\"title\":\"Payments\",\"subject\":{\"kind\":\"service\",\"id\":\"payments\"}}]}")
                .with("/api/v1/catalogs/service/payments", "{\"value\":{\"owner\":{\"team\":\"catalogs/team/billing\"}}}");

        var answer = RiskDraft.draft(GAP_ORIGIN, fake);

        assertEquals(200, answer.status());
        assertEquals("catalogs/team/billing", answer.body().at("/fields/~1owner").asText());
        assertEquals("sm of the Payments scope is below its target", answer.body().at("/fields/~1title").asText());
    }

    @Test
    @DisplayName("leaves the owner out when the service has none, the subject is of another kind or the scope is unknown")
    void shouldDraftAGapWithoutAnOwner() {
        var serviceWithoutOwner = new Fake().with(GAPS, gapAnswer(openGap("1", "2")))
                .with("/api/v1/samm/scopes/organisation", "{\"subject\":{\"kind\":\"service\",\"id\":\"payments\"}}")
                .with("/api/v1/catalogs/service/payments", "{\"value\":{}}");
        var otherSubject = new Fake().with(GAPS, gapAnswer(openGap("1", "2")))
                .with("/api/v1/samm/scopes/organisation", "{\"subject\":{\"kind\":\"person\",\"id\":\"a\"}}");
        var unknownScope = new Fake().with(GAPS, gapAnswer(openGap("1", "2")))
                .with("/api/v1/samm/scopes", "{\"scopes\":[{\"id\":\"other\"}]}");
        var noScopeAtAll = new Fake().with(GAPS, gapAnswer(openGap("1", "2")));

        for (var fake : List.of(serviceWithoutOwner, otherSubject, unknownScope, noScopeAtAll)) {
            var answer = RiskDraft.draft(GAP_ORIGIN, fake);

            assertEquals(200, answer.status());
            assertTrue(answer.body().at("/fields/~1owner").isMissingNode());
        }
        assertEquals("sm of the organisation scope is below its target",
                RiskDraft.draft(GAP_ORIGIN, noScopeAtAll).body().at("/fields/~1title").asText());
    }

    @Test
    @DisplayName("answers 404 for a threat whose model is unreadable, names no document or lacks the threat")
    void shouldNotFindAThreatNobodyOffers() {
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, new Fake()), 404, "NOT_FOUND");
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, named()), 404, "NOT_FOUND");
        var nameless = new Fake().with(MODEL_READ, "{}").with(THREAT_MODEL, threatModel(threat("{}"), "", SERVICE));
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, nameless), 404, "NOT_FOUND");
        var otherModel = named().with(THREAT_MODEL, threatModel(threat("{}"), "", SERVICE));
        assertRefused(RiskDraft.draft("threat-models/service/payments/model/refund/threat/T-01", otherModel), 404,
                "NOT_FOUND");
        var fake = named().with(THREAT_MODEL, threatModel(threat("{}").replace("T-01", "T-02"), "", SERVICE));

        assertRefused(RiskDraft.draft(THREAT_ORIGIN, fake), 404, "NOT_FOUND");
    }

    @Test
    @DisplayName("names the risk a transferred threat became, as the model holds it")
    void shouldRefuseAThreatTransferredAsAnObject() {
        var fake = named().with(THREAT_MODEL, threatModel(threat("{\"transferred\":{\"id\":\"R-009\"}}"), "", SERVICE));

        var answer = RiskDraft.draft(THREAT_ORIGIN, fake);

        assertRefused(answer, 409, "ORIGIN_HAS_RISK");
        assertEquals("R-009", answer.body().at("/risk/id").asText());
    }

    @Test
    @DisplayName("builds the risk of a threat transferred by reference, with the title of the register entry when there is one")
    void shouldRefuseAThreatTransferredByReference() {
        var model = threatModel(threat("{\"transferred\":\"isms/risk/R-010\"}"), "", SERVICE);
        var titled = named().with(THREAT_MODEL, model)
                .with("/api/v1/documents/isms-register/R-010", "{\"title\":\"Tampering of payments\"}");
        var lowerCaseKey = named().with(THREAT_MODEL, model)
                .with("/api/v1/documents/isms-register/r-010", "{\"title\":\"Not the key of the register\"}");
        var untitled = named().with(THREAT_MODEL, model);

        var answer = RiskDraft.draft(THREAT_ORIGIN, titled);

        assertRefused(answer, 409, "ORIGIN_HAS_RISK");
        assertEquals("R-010", answer.body().at("/risk/id").asText());
        assertEquals("r-010", answer.body().at("/risk/entry").asText());
        assertEquals("Tampering of payments", answer.body().at("/risk/title").asText());
        assertEquals("/isms/risk/R-010", answer.body().at("/risk/address").asText());
        assertEquals("R-010", RiskDraft.draft(THREAT_ORIGIN, untitled).body().at("/risk/title").asText());
        assertEquals("R-010", RiskDraft.draft(THREAT_ORIGIN, lowerCaseKey).body().at("/risk/title").asText());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"status\":\"mitigated\"}", "{\"status\":\"open\"}", "{\"status\":\"reviewed\"}",
            "{\"status\":\"\"}"})
    @DisplayName("refuses a threat that is not transferable, an unknown status reading as open")
    void shouldRefuseAThreatThatIsNotTransferable(String attributes) {
        var mitigations = "{\"attributes\":{\"threat\":\"T-01\"}}";
        var fake = served(threatModel(threat(attributes), mitigations, SERVICE));

        assertRefused(RiskDraft.draft(THREAT_ORIGIN, fake), 409, "ORIGIN_NOT_TRANSFERABLE");
    }

    @Test
    @DisplayName("reads the statuses of a threat from the threat-model schema the state serves")
    void shouldReadTheStatusesFromTheServedSchema() {
        var mitigations = "{\"attributes\":{\"threat\":\"T-01\"}}";
        var model = threatModel(threat("{\"status\":\"accepted\"}"), mitigations, SERVICE);
        var known = served(model);
        var otherKindOnly = named().with(THREAT_MODEL, model)
                .with(THREAT_MODEL_SCHEMA, schema(kind("other-model", SERVED_STATUSES)));
        var withoutAccepted = named().with(THREAT_MODEL, model)
                .with(THREAT_MODEL_SCHEMA, schema(kind("threat-model", "\"open\",\"mitigated\"")));

        var answer = RiskDraft.draft(THREAT_ORIGIN, known);

        assertEquals(200, answer.status());
        assertEquals("accept", answer.body().at("/fields/~1treatment").asText());
        // A status only another document type declares, or one the schema leaves out, reads as open: countered, so refused.
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, otherKindOnly), 409, "ORIGIN_NOT_TRANSFERABLE");
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, withoutAccepted), 409, "ORIGIN_NOT_TRANSFERABLE");
    }

    @Test
    @DisplayName("knows no status when the state serves no threat-model schema to the user, and reads every threat as open")
    void shouldReadEveryStatusAsOpenWithoutTheSchema() {
        var accepted = threatModel(threat("{\"status\":\"accepted\"}"), "{\"attributes\":{\"threat\":\"T-01\"}}", SERVICE);
        var withoutSchema = named().with(THREAT_MODEL, accepted);
        var unreadableSchema = named().with(THREAT_MODEL, accepted).unreadable(THREAT_MODEL_SCHEMA);
        var uncountered = named().with(THREAT_MODEL, threatModel(threat("{\"status\":\"accepted\"}"), "", SERVICE));

        assertRefused(RiskDraft.draft(THREAT_ORIGIN, withoutSchema), 409, "ORIGIN_NOT_TRANSFERABLE");
        assertRefused(RiskDraft.draft(THREAT_ORIGIN, unreadableSchema), 409, "ORIGIN_NOT_TRANSFERABLE");
        var answer = RiskDraft.draft(THREAT_ORIGIN, uncountered);
        assertEquals(200, answer.status());
        assertTrue(answer.body().at("/fields/~1treatment").isMissingNode());
    }

    @Test
    @DisplayName("drafts an open threat without a countermeasure, with no treatment and the owner of its service")
    void shouldDraftAnOpenThreat() {
        var fake = named().with(THREAT_MODEL, threatModel(threat("{}"), "{\"attributes\":{\"threat\":\"T-02\"}}", SERVICE))
                .with("/api/v1/catalogs/service/payments", "{\"value\":{\"owner\":{\"team\":\"catalogs/team/billing\"}}}");

        var answer = RiskDraft.draft(THREAT_ORIGIN, fake);

        assertEquals(200, answer.status());
        var body = answer.body();
        assertEquals("threat", body.at("/origin/kind").asText());
        assertEquals("Payments: T-01", body.at("/origin/title").asText());
        assertEquals("/threat-models/service/payments/model/v3", body.at("/origin/address").asText());
        assertEquals("Tampering", body.at("/fields/~1title").asText());
        assertEquals("Data is changed in transit", body.at("/fields/~1description").asText());
        assertEquals("catalogs/team/billing", body.at("/fields/~1owner").asText());
        assertTrue(body.at("/fields/~1treatment").isMissingNode());
    }

    @Test
    @DisplayName("drafts an accepted threat with the treatment accept, at the address the read names, and no owner without a service")
    void shouldDraftAnAcceptedThreat() {
        var model = threatModel(threat("{\"status\":\"accepted\"}"), "{\"attributes\":{\"threat\":\"T-01\"}}", "")
                .replace("\"model\":\"v3\"", "\"model\":\"v3\",\"address\":\"/threat-models/service/payments/model/v4\"");
        var fake = served(model);

        var answer = RiskDraft.draft(THREAT_ORIGIN, fake);

        assertEquals(200, answer.status());
        assertEquals("accept", answer.body().at("/fields/~1treatment").asText());
        assertEquals("/threat-models/service/payments/model/v4", answer.body().at("/origin/address").asText());
        assertTrue(answer.body().at("/fields/~1owner").isMissingNode());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"status\":\"reviewed\"}", "{\"status\":\"\"}", "{\"status\":\"ACCEPTED\"}"})
    @DisplayName("drafts a threat of a status the application does not know as an open one, without a treatment")
    void shouldReadAnUnknownStatusAsOpen(String attributes) {
        var fake = served(threatModel(threat(attributes), "", SERVICE));

        var answer = RiskDraft.draft(THREAT_ORIGIN, fake);

        assertEquals(200, answer.status());
        assertTrue(answer.body().at("/fields/~1treatment").isMissingNode());
    }

    @Test
    @DisplayName("accepts the upper-case ids of the documents and the segments and answers a gap and a threat of them")
    void shouldAcceptUpperCaseDocumentIds() {
        String document = "01JZB1C3E5G7J9M1P3R5T7W9Y2";
        String gapOrigin = "samm/scope/organisation/assessment/" + document + "/practice/sm";
        String threatOrigin = "threat-models/service/S-1/model/M.1_a/threat/T-01";
        var gaps = new Fake().with(GAPS, gapAnswer(openGap("1", "2")).replace("\"h1\"", "\"" + document + "\""));
        var threats = new Fake().with("/api/v1/threat-models/S-1/M.1_a", "{\"id\":\"" + document + "\"}")
                .with("/api/v1/documents/threat-models/" + document, threatModel(threat("{}"), "", SERVICE));

        assertEquals(200, RiskDraft.draft(gapOrigin, gaps).status());
        assertEquals(200, RiskDraft.draft(threatOrigin, threats).status());
    }

    @ParameterizedTest
    @ValueSource(strings = {"T.1", "T_1", "threat.v2_a-b", "1"})
    @DisplayName("accepts the dot and the underscore in the id of a threat, as the schema of the threat model does")
    void shouldAcceptTheCharactersOfAThreatId(String id) {
        String model = threatModel(threat("{}").replace("T-01", id), "", SERVICE);
        var fake = named().with(THREAT_MODEL, model);

        var answer = RiskDraft.draft("threat-models/service/payments/model/checkout/threat/" + id, fake);

        assertEquals(200, answer.status());
        assertEquals("Payments: " + id, answer.body().at("/origin/title").asText());
    }

    @ParameterizedTest
    @ValueSource(strings = {"threat-models/service/payments/model/checkout/threat/",
            "threat-models/service/payments/model/checkout/threat/_a",
            "threat-models/service/.payments/model/checkout/threat/T-01",
            "threat-models/service/payments/model/.checkout/threat/T-01",
            "threat-models/service/payments/model/checkout/threat/T 01",
            "threat-models/service/payments/model/checkout/threat/T-01/", "threat-models/service/payments/model/checkout",
            "threat-models/service/payments/model/checkout#T-01",
            "/threat-models/service/payments/model/checkout/threat/T-01", "threat-models:threat-model/payments#T-01",
            "threat-models/service/sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss/model/checkout/threat/T-01",
            "threat-models/service/payments/model/mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm/threat/T-01", "samm-assessments:assessment/x#sm",
            "samm/scope/x/assessment/y", "samm/scope/x/assessment/y/practice/", "samm/scope/x/assessment/y/practice/sm/",
            "/samm/scope/x/assessment/y/practice/sm",
            "samm/scope/sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss/assessment/y/practice/sm",
            "samm/scope/x/assessment/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/practice/sm"})
    @DisplayName("refuses an origin whose segments are not of the form of the specification")
    void shouldRefuseAnOriginOfAnotherForm(String origin) {
        var answer = RiskDraft.draft(origin, new Fake());

        assertRefused(answer, 422, "VALIDATION");
        assertEquals("PATTERN", answer.body().at("/errors/0/code").asText());
    }
}
