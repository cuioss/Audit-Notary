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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.jspecify.annotations.Nullable;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The built-in handler {@code risk-draft}: the answer of {@code GET /api/v1/isms/risks/draft?origin=} built from what the
 * scenario already answers (doc/specification/rest-api.adoc, <em>Risks from a Gap or a Threat</em>, the draft of a risk from an origin).
 * <ul>
 * <li>No {@code origin} is {@code 422 VALIDATION} with the pointer {@code /origin} and the code {@code REQUIRED}; a value
 * that is neither {@code samm/scope/<scope>/assessment/<assessment>/practice/<practice>} nor
 * {@code threat-models/service/<service>/model/<model>/threat/<threat>} the code {@code PATTERN}.</li>
 * <li>A gap is looked up by its {@code practice} among the gap answers of the state and the scenario
 * ({@code GET /api/v1/samm/<scope>/gaps}), in the answer whose {@code scope} and whose assessment, by its {@code id},
 * are the ones the origin names; a gap with a {@code risk} is {@code 409 ORIGIN_HAS_RISK} with that risk.
 * Otherwise the draft names the assessment and the practice (its name from the model the answer names,
 * {@code GET /api/v1/samm/models/<version>}), the owner is the team of the scope's subject, or the owning team of the
 * service a scope is about ({@code GET /api/v1/catalogs/service/<id>}), and the treatment is {@code mitigate}. The title
 * and the description are written in the content language, which the handler learns from the member {@code language}
 * of that model answer: German for {@code de} (the state {@code content-language-de} of {@code workshop} answers the
 * German model variant), English for any other language or when no model is answered.</li>
 * <li>A threat is looked up by its id in the read of the threat model
 * ({@code GET /api/v1/documents/threat-models/<document>}), whose document the read of the model names by its
 * {@code id} ({@code GET /api/v1/threat-models/<service>/<model>}): a transferred one is {@code 409 ORIGIN_HAS_RISK},
 * one that is neither {@code accepted} nor {@code open} without a countermeasure
 * {@code 409 ORIGIN_NOT_TRANSFERABLE}. Otherwise the draft carries the threat's name and description, the owning team
 * of the model's service, and the treatment {@code accept} for an accepted threat, none for an open one.</li>
 * <li>An origin the answers do not hold, or that the user may not read, is {@code 404 NOT_FOUND}.</li>
 * </ul>
 * {@code ORIGIN_NOT_RELEASED} and {@code ORIGIN_NOT_A_GAP} are not derived: a gap answer cannot tell them apart from an
 * origin that does not exist, so a scenario answers them by a route whose key lists the origin, which is more specific than
 * the route of this handler, but only at the same level: a route of the current state is matched before any route of the
 * scenario whatever their keys, so the refusal and the {@code risk-draft} row both belong to the state, or both to the
 * scenario. The rating is never prefilled.
 */
final class RiskDraft {

    /**
     * The part of the origin inside its document, the practice or the threat id, as the query value {@code origin} of
     * {@code canonical-addresses.json} allows it.
     */
    private static final String FRAGMENT = "([A-Za-z0-9][A-Za-z0-9._-]{0,63})";

    /**
     * An address segment of a scope, an assessment, a service or a model in an origin, as the query value
     * {@code origin} of {@code canonical-addresses.json} allows it: the ids are ULIDs, upper case, or readable
     * segments, so both cases are allowed, and at most 64 characters, so that the longest origin fits the longest
     * query of an address.
     */
    private static final String SEGMENT = "([0-9A-Za-z][0-9A-Za-z._-]{0,63})";

    /**
     * A gap origin: the address of the practice sheet without the leading slash, its scope, its assessment and the
     * practice.
     */
    private static final Pattern GAP = Pattern.compile("samm/scope/" + SEGMENT + "/assessment/" + SEGMENT
            + "/practice/" + FRAGMENT);

    /**
     * A threat origin: the address of the threat model without the leading slash, its service and its model, then the
     * id of the threat.
     */
    private static final Pattern THREAT = Pattern.compile("threat-models/service/" + SEGMENT + "/model/" + SEGMENT
            + "/threat/" + FRAGMENT);

    /** The reads of the threat models by service and model, which name the document of a model. */
    private static final String THREAT_MODELS = "/api/v1/threat-models/";

    /** The schema of the category threat models, whose enum names the statuses of a threat the application knows. */
    private static final String THREAT_MODEL_SCHEMA = "/api/v1/categories/threat-models/schema";

    /** The path of the enum of a threat's status in the schema of the document type {@code threat-model}. */
    private static final String STATUS_ENUM = "/properties/model/properties/threats/items/properties/attributes/properties"
            + "/status/enum";

    /** The status a threat whose status the schema does not know reads as, as {@code treatmentOf} does. */
    private static final String OPEN = "open";

    private static final Pattern GAP_ANSWERS = Pattern.compile("/api/v1/samm/[^/?{}]+/gaps");
    private static final String SCOPE = "scope";
    private static final String ASSESSMENT = "assessment";
    private static final String OUTCOME = "outcome";
    private static final String TEAM = "team";
    private static final String TITLE = "title";
    private static final String ADDRESS = "address";
    private static final String OWNER = "/owner";
    private static final String TREATMENT = "/treatment";
    private static final String TITLE_POINTER = "/title";
    private static final String DESCRIPTION_POINTER = "/description";
    /** The language of a model answer whose gap prefill is written in German; every other language reads English. */
    private static final String GERMAN = "de";

    /** What the handler may read of the answers of the current state and the scenario. */
    interface Answers {

        /**
         * The body of {@code GET path} when a route of the state or the scenario answers it with {@code 200} and the user
         * may read it; for a route of the handler {@code catalog-entry}, the entry of its data file the path names.
         *
         * @param path the path, without query
         * @return the body, or empty
         */
        Optional<JsonNode> read(String path);

        /**
         * The paths of the {@code GET} routes of the state and the scenario that match a pattern, sorted.
         *
         * @param pattern the pattern of the whole path
         * @return the paths
         */
        List<String> paths(Pattern pattern);
    }

    /**
     * The answer of the handler.
     *
     * @param status the HTTP status
     * @param body   the JSON body
     */
    record Answer(int status, JsonNode body) {
    }

    private RiskDraft() {
    }

    /**
     * Answers the draft request.
     *
     * @param origin  the decoded value of the query {@code origin}, or {@code null} when the request has none or only
     *                blanks: the engine decides that with the blanks of the web app (not {@link String#isBlank()}, which
     *                leaves U+00A0), so that this handler and its twin {@code scenarioFetch.ts} answer the same
     * @param answers what the scenario answers in the current state
     * @return the answer
     */
    static Answer draft(@Nullable String origin, Answers answers) {
        if (origin == null || origin.isEmpty()) {
            return invalid("REQUIRED");
        }
        Matcher gap = GAP.matcher(origin);
        if (gap.matches()) {
            return gapDraft(origin, gap.group(1), gap.group(2), gap.group(3), answers);
        }
        Matcher threat = THREAT.matcher(origin);
        if (threat.matches()) {
            return threatDraft(origin, threat.group(1), threat.group(2), threat.group(3), answers);
        }
        return invalid("PATTERN");
    }

    /**
     * The draft of a gap: the gap answer of the scope and the assessment holds the gap of the practice.
     */
    private static Answer gapDraft(String origin, String scope, String assessment, String practice, Answers answers) {
        for (String path : answers.paths(GAP_ANSWERS)) {
            var answer = answers.read(path);
            if (answer.isEmpty() || !scope.equals(answer.get().path(SCOPE).asText())
                    || !assessment.equals(answer.get().path(ASSESSMENT).path("id").asText())) {
                continue;
            }
            for (var gap : answer.get().path("gaps")) {
                if (practice.equals(gap.path("practice").asText())) {
                    return gapFound(origin, practice, answer.get(), gap, answers);
                }
            }
        }
        return notFound();
    }

    private static Answer gapFound(String origin, String practice, JsonNode answer, JsonNode gap, Answers answers) {
        var risk = gap.path("risk");
        if (risk.isObject()) {
            ObjectNode body = object().put(OUTCOME, "ORIGIN_HAS_RISK");
            body.set("risk", risk);
            return new Answer(409, body);
        }
        String scopeId = answer.path(SCOPE).asText();
        var assessment = answer.path(ASSESSMENT);
        String assessmentTitle = assessment.path(TITLE).asText();
        var model = answers.read("/api/v1/samm/models/" + assessment.path("modelVersion").asText())
                .orElseGet(JsonNodeFactory.instance::missingNode);
        String practiceName = practiceName(model, practice);
        boolean german = GERMAN.equals(model.path("language").asText());
        var scope = answers.read("/api/v1/samm/scopes/" + scopeId).orElseGet(() -> scopeOfList(scopeId, answers));
        String scopeTitle = scope.path(TITLE).asText(scopeId);
        String score = number(gap.path("score"), german);
        String target = number(gap.path("target"), german);

        ObjectNode body = object();
        body.putObject("origin").put("ref", origin).put("kind", "samm-gap")
                .put(TITLE, assessmentTitle + ", " + practiceName)
                .put(ADDRESS, "/samm/scope/" + scopeId + "/assessment/" + assessment.path("id").asText() + "/practice/" + practice);
        ObjectNode fields = body.putObject("fields");
        if (german) {
            fields.put(TITLE_POINTER, practiceName + " im Bereich " + scopeTitle + " liegt unter dem Ziel");
            fields.put(DESCRIPTION_POINTER, "Die freigegebene Bewertung " + assessmentTitle + " erreicht " + score + " für "
                    + practiceName + "; das Ziel des Bereichs ist " + target + ".");
        } else {
            fields.put(TITLE_POINTER, practiceName + " of the " + scopeTitle + " scope is below its target");
            fields.put(DESCRIPTION_POINTER, "The released assessment " + assessmentTitle + " scores " + score + " for "
                    + practiceName + "; the target of the scope is " + target + ".");
        }
        scopeOwner(scope.path("subject"), answers).ifPresent(owner -> fields.put(OWNER, owner));
        fields.put(TREATMENT, "mitigate");
        return new Answer(200, body);
    }

    /** The name of a practice in the model the scenario answers, else its id. */
    private static String practiceName(JsonNode model, String practice) {
        for (var function : model.path("functions")) {
            for (var candidate : function.path("practices")) {
                if (practice.equals(candidate.path("id").asText())) {
                    return candidate.path("name").asText(practice);
                }
            }
        }
        return practice;
    }

    /** The scope of the list of the scopes, when the scenario answers no read of the scope. */
    private static JsonNode scopeOfList(String scopeId, Answers answers) {
        var list = answers.read("/api/v1/samm/scopes");
        if (list.isPresent()) {
            for (var scope : list.get().path("scopes")) {
                if (scopeId.equals(scope.path("id").asText())) {
                    return scope;
                }
            }
        }
        return JsonNodeFactory.instance.missingNode();
    }

    /** The owning team: the subject when it is a team, the owning team of the service otherwise. */
    private static Optional<String> scopeOwner(JsonNode subject, Answers answers) {
        String kind = subject.path("kind").asText();
        String id = subject.path("id").asText();
        if (TEAM.equals(kind) && !id.isEmpty()) {
            return Optional.of(MockEngine.catalogReference(TEAM, id));
        }
        if ("service".equals(kind) && !id.isEmpty()) {
            return serviceOwner(id, answers);
        }
        return Optional.empty();
    }

    private static Optional<String> serviceOwner(String service, Answers answers) {
        return answers.read("/api/v1/catalogs/service/" + service)
                .map(entry -> entry.path("value").path("owner").path(TEAM).asText())
                .filter(team -> !team.isEmpty());
    }

    /**
     * The draft of a threat: the read of the model names its document, the read of the document holds the threat.
     */
    private static Answer threatDraft(String origin, String service, String segment, String id, Answers answers) {
        String document = answers.read(THREAT_MODELS + service + "/" + segment).map(model -> model.path("id").asText(""))
                .orElse("");
        if (document.isEmpty()) {
            return notFound();
        }
        var read = answers.read("/api/v1/documents/threat-models/" + document);
        if (read.isEmpty()) {
            return notFound();
        }
        var model = read.get().path("parts").path("model").path("value");
        for (var threat : model.path("threats")) {
            if (id.equals(threat.path("id").asText())) {
                return threatFound(origin, id, read.get(), model, threat, answers);
            }
        }
        return notFound();
    }

    private static Answer threatFound(String origin, String id, JsonNode read, JsonNode model, JsonNode threat,
            Answers answers) {
        var attributes = threat.path("attributes");
        var transferred = attributes.path("transferred");
        if (transferred.isObject() || transferred.isTextual() && !transferred.asText().isEmpty()) {
            ObjectNode body = object().put(OUTCOME, "ORIGIN_HAS_RISK");
            body.set("risk", transferred.isObject() ? transferred : riskOf(transferred.asText(), answers));
            return new Answer(409, body);
        }
        Set<String> countered = new HashSet<>();
        model.path("mitigations").forEach(mitigation -> countered.add(mitigation.path("attributes").path("threat")
                .asText()));
        String raw = attributes.path("status").asText(OPEN);
        String status = threatStatuses(answers).contains(raw) ? raw : OPEN;
        boolean accepted = "accepted".equals(status);
        if (!accepted && !(OPEN.equals(status) && !countered.contains(id))) {
            return new Answer(409, object().put(OUTCOME, "ORIGIN_NOT_TRANSFERABLE"));
        }
        String service = read.path("service").path("id").asText();
        ObjectNode body = object();
        body.putObject("origin").put("ref", origin).put("kind", "threat")
                .put(TITLE, read.path(TITLE).asText() + ": " + id)
                .put(ADDRESS, read.path(ADDRESS).asText("/threat-models/service/" + service + "/model/" + read.path("model")
                        .asText()));
        ObjectNode fields = body.putObject("fields");
        fields.put(TITLE_POINTER, threat.path("name").asText());
        fields.put(DESCRIPTION_POINTER, threat.path("description").asText());
        if (!service.isEmpty()) {
            serviceOwner(service, answers).ifPresent(owner -> fields.put(OWNER, owner));
        }
        if (accepted) {
            fields.put(TREATMENT, "accept");
        }
        return new Answer(200, body);
    }

    /**
     * The statuses of a threat the application knows: the enum of the status in the schema of the document type
     * {@code threat-model} the scenario serves ({@code GET /api/v1/categories/threat-models/schema}). When the scenario
     * serves no such schema, no status is known and every threat reads as {@code open}.
     */
    private static Set<String> threatStatuses(Answers answers) {
        Set<String> statuses = new HashSet<>();
        answers.read(THREAT_MODEL_SCHEMA).ifPresent(schema -> {
            for (var kind : schema.path("kinds")) {
                if ("threat-model".equals(kind.path("id").asText())) {
                    kind.path("schema").at(STATUS_ENUM).forEach(value -> statuses.add(value.asText()));
                }
            }
        });
        return statuses;
    }

    /**
     * The risk a reference {@code isms/risk/<id>} names, as {@code {id, entry, title, address}}. The register
     * is read with the id as the reference writes it, upper case ({@code R-009}), which is the key of its documents and
     * the request of the web app; the {@code entry} takes the lower case, the address the number.
     */
    private static JsonNode riskOf(String reference, Answers answers) {
        String id = reference.substring(reference.lastIndexOf('/') + 1);
        String entry = id.toLowerCase(Locale.ROOT);
        String title = answers.read("/api/v1/documents/isms-register/" + id).map(read -> read.path(TITLE).asText(id))
                .orElse(id);
        return object().put("id", id).put("entry", entry).put(TITLE, title).put(ADDRESS, "/isms/risk/" + id);
    }

    /**
     * A number as the description writes it: no trailing zeros, no exponent ({@code 1.0} is {@code 1}), and in German a
     * decimal comma ({@code 1,5}).
     */
    private static String number(JsonNode value, boolean german) {
        String plain = value.decimalValue().stripTrailingZeros().toPlainString();
        return german ? plain.replace('.', ',') : plain;
    }

    private static Answer invalid(String code) {
        ObjectNode body = object().put(OUTCOME, "VALIDATION");
        body.putArray("errors").addObject().put("pointer", "/origin").put("code", code);
        return new Answer(422, body);
    }

    private static Answer notFound() {
        return new Answer(404, object().put(OUTCOME, "NOT_FOUND"));
    }

    private static ObjectNode object() {
        return JsonNodeFactory.instance.objectNode();
    }
}
