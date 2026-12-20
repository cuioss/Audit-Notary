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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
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

import static de.cuioss.notary.audit.mock.IsmsTest.data;
import static de.cuioss.notary.audit.mock.IsmsTest.endpoints;
import static de.cuioss.notary.audit.mock.IsmsTest.fieldNames;
import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The request {@code GET /api/v1/categories/{category}/states} (doc/specification/rest-api.adoc, the {@code PROVISIONAL}
 * row of the states): it answers the workflow states of every document type of a category, in the order of its workflow,
 * each with its display descriptor, from one fixture per category ({@code categories-<category>-states.json}).
 * <p>
 * The route mirrors the schema route of the same category: it exists in the scenarios that serve the category schemas,
 * with the same status and the same right, and in none of the others.
 */
@DisplayName("GET /api/v1/categories/{category}/states")
class StatesTest {

    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources/scenarios");
    private static final String CATEGORIES = "/api/v1/categories/";
    private static final String SCHEMA = "/schema";
    private static final String STATES = "/states";
    private static final String UNKNOWN_CATEGORY = "unknown-category";
    private static final String FIRST_LOGIN_ENTRY = "{\"name\":\"Robin Newcomer\",\"team\":\"payments\",\"role\":\"developer\"}";

    /** The scenarios with the states routes. */
    private static final List<String> WITH_STATES = List.of("local", "category-admin", "degraded", "empty", "read-only",
            "release", "workshop");

    /** The scenarios deliberately without the states routes: they serve no category schema either. */
    private static final List<String> WITHOUT_STATES = List.of("catalog-admin", "first-login", "config-admin",
            "login-trouble", "new-installation", "no-rights");

    /** The members a state may carry. */
    private static final Set<String> STATE_MEMBERS = Set.of("id", "name", "description", "icon", "color");

    /** The states a document type had before the states were served, and still has where no workflow fixture exists. */
    private static final List<String> BASE_STATES = List.of("draft", "in-review", "released");

    private static final Pattern WORKFLOW_STATES = Pattern.compile("(?m)^states:\\s*\\[([^\\]]*)]\\s*$");
    private static final Pattern WORKFLOW_INITIAL = Pattern.compile("(?m)^initial:\\s*(\\S+)\\s*$");

    static List<String> scenariosWithStates() {
        return WITH_STATES;
    }

    /**
     * The route exists in exactly the scenarios and for exactly the categories that serve the schema route, with the same
     * status and the same right. Catches: a scenario that serves a schema route of a category but no states route of it;
     * a states route without the schema route; a states route whose status or requires differs from the schema route; a
     * states route of a state; a 200 answer that does not name {@code categories-<category>-states.json}; a 404 answer
     * that is not {@code NOT_FOUND}; a new scenario that is neither with nor deliberately without the route.
     */
    @Test
    @DisplayName("exists beside every schema route of a category, with its status and its right, and nowhere else")
    void shouldMirrorTheSchemaRoutes() {
        Set<String> all = new TreeSet<>();
        try (var files = Files.list(SCENARIO_DIRECTORY)) {
            files.map(file -> file.getFileName().toString()).filter(file -> file.endsWith(".json"))
                    .forEach(file -> all.add(file.substring(0, file.length() - ".json".length())));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Set<String> decided = new TreeSet<>(WITH_STATES);
        decided.addAll(WITHOUT_STATES);
        assertEquals(all, decided, "every scenario is decided: with the states routes or deliberately without them");
        for (String name : all) {
            var scenario = IsmsTest.scenario(name);
            Map<String, JsonNode> schemas = categoryRoutes(scenario, SCHEMA);
            Map<String, JsonNode> states = categoryRoutes(scenario, STATES);
            assertEquals(schemas.keySet(), states.keySet(), name + ": the categories with a states route");
            assertEquals(WITH_STATES.contains(name), !states.isEmpty(), name + ": has states routes");
            for (var entry : states.entrySet()) {
                String where = name + " " + entry.getKey();
                var schema = schemas.get(entry.getKey());
                var route = entry.getValue();
                assertEquals(schema.path("status").asInt(), route.path("status").asInt(), where + ": status");
                assertEquals(schema.path("requires"), route.path("requires"), where + ": requires");
                if (route.path("status").asInt() == 200) {
                    assertEquals("categories-" + entry.getKey() + "-states.json", route.path("body_file").asText(), where);
                } else {
                    assertEquals(404, route.path("status").asInt(), where);
                    assertEquals(notFound(), route.path("body"), where);
                }
            }
        }
    }

    /**
     * The request answers the fixture to a user who may read the category and refuses one who may not. Catches: a states
     * route that answers another file than its fixture, a right that is not enforced, and a right that refuses a user who
     * holds it. The scenario {@code local} logs in through the form login of local users, the others through the
     * emulated login.
     */
    @ParameterizedTest
    @MethodSource("scenariosWithStates")
    @DisplayName("answers the fixture to a user who may read the category, and refuses one who may not")
    void shouldAnswerTheFixtureOfAReadableCategory(String name) {
        var scenario = IsmsTest.scenario(name);
        Map<String, JsonNode> routes = categoryRoutes(scenario, STATES);
        int answered = 0;
        try (var client = "local".equals(name) ? MockClient.start(name).loginLocal("alex", "local-password")
                     : MockClient.start(name).login()) {
            if (scenario.path("first_login_required").asBoolean()) {
                assertEquals(200, client.change("PUT", "/api/v1/directory/me", FIRST_LOGIN_ENTRY).statusCode(), name);
            }
            for (var entry : routes.entrySet()) {
                if (entry.getValue().path("status").asInt() != 200) {
                    continue;
                }
                String where = name + " " + entry.getKey();
                var answer = client.get(CATEGORIES + entry.getKey() + STATES);
                var requires = entry.getValue().path("requires");
                if (requires.isMissingNode() || requires.isNull()
                        || mayRead(scenario, requires.path("repository").asText())) {
                    assertEquals(200, answer.statusCode(), where);
                    assertEquals(data("categories-" + entry.getKey() + "-states.json"), json(answer), where);
                } else {
                    assertEquals(403, answer.statusCode(), where);
                    assertEquals("FORBIDDEN", json(answer).path("outcome").asText(), where);
                }
                answered++;
            }
        }
        assertTrue(answered > 0, name + ": no states route was requested");
    }

    /** Catches a scenario that answers an unknown category with anything but 404 {@code NOT_FOUND}. */
    @ParameterizedTest
    @ValueSource(strings = {"read-only", "workshop"})
    @DisplayName("refuses an unknown category with 404")
    void shouldRefuseAnUnknownCategory(String name) {
        try (var client = MockClient.start(name).login()) {
            var answer = client.get(CATEGORIES + UNKNOWN_CATEGORY + STATES);
            assertAll(name,
                    () -> assertEquals(404, answer.statusCode()),
                    () -> assertEquals("NOT_FOUND", json(answer).path("outcome").asText()));
        }
    }

    /**
     * The shape of every states fixture. Catches: a member too many or too few on the file or a document type, a category
     * that is not the one of the file name, a state without an English or a German name or with a blank description,
     * icon or colour, a member a state may not carry, a state id twice in one document type, a document type twice in
     * one file.
     */
    @Test
    @DisplayName("holds the category and its document types, each state with an id and a name in en and de")
    void shouldHoldTheShapeOfEveryStatesFile() {
        Set<String> categories = servedCategories();
        assertTrue(categories.size() >= 7, "the categories with a states fixture: " + categories);
        for (String category : categories) {
            String file = statesFile(category);
            var states = data(file);
            assertEquals(List.of("category", "kinds"), fieldNames(states), file);
            assertEquals(category, states.path("category").asText(), file);
            Set<String> kinds = new HashSet<>();
            for (var kind : states.path("kinds")) {
                String kindId = kind.path("id").asText();
                assertEquals(List.of("id", "states"), fieldNames(kind), file + " " + kindId);
                assertTrue(kinds.add(kindId), file + ": the document type " + kindId + " twice");
                Set<String> ids = new HashSet<>();
                for (var state : kind.path("states")) {
                    String where = file + " " + kindId + "=" + state.path("id").asText();
                    assertTrue(STATE_MEMBERS.containsAll(fieldNames(state)), where + ": members " + fieldNames(state));
                    assertTrue(state.path("id").isTextual() && !state.path("id").asText().isBlank(), where + ": no id");
                    assertTrue(ids.add(state.path("id").asText()), where + ": the state twice");
                    assertTranslated(state.path("name"), where + " name");
                    if (state.has("description")) {
                        assertTranslated(state.path("description"), where + " description");
                    }
                    for (String member : List.of("icon", "color")) {
                        if (state.has(member)) {
                            assertTrue(state.path(member).isTextual() && !state.path(member).asText().isBlank(),
                                    where + ": blank " + member);
                        }
                    }
                }
            }
        }
    }

    /**
     * The states agree with the category schemas and the workflows. Catches: a states file that names a document type
     * the schema of the category does not, lacks one, or orders them differently; a state that is missing, extra or in
     * another order than the workflow of the category declares (or, without a workflow fixture, than the base states
     * {@code draft, in-review, released}); a first state that is not the initial state of the workflow; and a walk that
     * checked nothing.
     */
    @Test
    @DisplayName("names the document types of the schema and the states of each workflow, in their order")
    void shouldAgreeWithTheSchemasAndTheWorkflows() {
        Set<String> categories = servedCategories();
        Set<String> withWorkflow = new TreeSet<>();
        Set<String> withoutWorkflow = new TreeSet<>();
        List<String> checkedKinds = new ArrayList<>();
        for (String category : categories) {
            var kinds = data(statesFile(category)).path("kinds");
            assertEquals(ids(data("categories-" + category + "-schema.json").path("kinds")), ids(kinds),
                    category + ": the document types of the schema, in order");
            String fixture = "admin-category-" + category + ".json";
            Map<String, String> workflows = IsmsTest.exists(fixture) ? workflows(data(fixture)) : Map.of();
            (workflows.isEmpty() ? withoutWorkflow : withWorkflow).add(category);
            for (var kind : kinds) {
                String kindId = kind.path("id").asText();
                String where = category + " " + kindId;
                List<String> states = ids(kind.path("states"));
                assertTrue(states.size() >= 3, where + ": at least three states");
                if (workflows.isEmpty()) {
                    assertEquals(BASE_STATES, states, where + ": the base states");
                } else {
                    String workflow = workflows.get(kindId);
                    assertTrue(workflow != null, where + ": no workflow file in " + fixture);
                    assertEquals(workflowStates(workflow, where), states, where + ": the states of the workflow, in order");
                    assertEquals(workflowInitial(workflow, where), states.getFirst(), where + ": the first state is the initial one");
                }
                checkedKinds.add(kindId);
            }
        }
        assertEquals(Set.of("threat-models", "incident-reports", "isms", "test-note", "meeting-minutes"), withWorkflow);
        assertEquals(Set.of("form-sections", "form-validation"), withoutWorkflow);
        assertTrue(checkedKinds.size() >= 11, "the document types checked: " + checkedKinds);
        assertTrue(checkedKinds.containsAll(List.of("threat-model", "incident", "policy", "isms-scope", "audit-report",
                "management-review", "risk", "note", "sections", "validation", "minutes")), "checked: " + checkedKinds);
    }

    /** The categories whose states route answers 200 in some scenario: the categories with a states fixture. */
    private static Set<String> servedCategories() {
        Set<String> categories = new TreeSet<>();
        for (String name : WITH_STATES) {
            categoryRoutes(IsmsTest.scenario(name), STATES).forEach((category, route) -> {
                if (route.path("status").asInt() == 200) {
                    categories.add(category);
                }
            });
        }
        assertFalse(categories.isEmpty(), "no category serves states");
        return categories;
    }

    private static String statesFile(String category) {
        return "categories-" + category + "-states.json";
    }

    /**
     * The scenario's own {@code GET} routes of one kind under {@code /api/v1/categories/{category}}, by category. A states
     * route of a state is refused: the states are routes of the scenario itself.
     */
    private static Map<String, JsonNode> categoryRoutes(JsonNode scenario, String suffix) {
        Map<String, JsonNode> routes = new LinkedHashMap<>();
        for (Endpoint endpoint : endpoints(scenario)) {
            String path = endpoint.path();
            if (!"GET".equals(endpoint.method()) || !path.startsWith(CATEGORIES) || !path.endsWith(suffix)) {
                continue;
            }
            String category = path.substring(CATEGORIES.length(), path.length() - suffix.length());
            if (category.isEmpty() || category.contains("/")) {
                continue;
            }
            if (STATES.equals(suffix)) {
                assertTrue(endpoint.state().isEmpty(), "a states route of a state: " + path);
            }
            if (endpoint.state().isEmpty()) {
                routes.put(category, endpoint.answer());
            }
        }
        return routes;
    }

    /** The content of the workflow files of a category fixture, by document type. */
    private static Map<String, String> workflows(JsonNode fixture) {
        Map<String, String> result = new LinkedHashMap<>();
        for (var file : fixture.path("files")) {
            if ("workflow".equals(file.path("type").asText())) {
                result.put(file.path("kind").asText(), file.path("content").asText());
            }
        }
        return result;
    }

    private static List<String> workflowStates(String workflow, String where) {
        var matcher = WORKFLOW_STATES.matcher(workflow);
        assertTrue(matcher.find(), where + ": the workflow names no states");
        List<String> states = new ArrayList<>();
        for (String state : matcher.group(1).split(",")) {
            states.add(state.trim());
        }
        return states;
    }

    private static String workflowInitial(String workflow, String where) {
        var matcher = WORKFLOW_INITIAL.matcher(workflow);
        assertTrue(matcher.find(), where + ": the workflow names no initial state");
        return matcher.group(1);
    }

    /** Whether the scenario's user may read the repository. */
    private static boolean mayRead(JsonNode scenario, String repository) {
        for (var right : scenario.path("rights")) {
            if (repository.equals(right.path("repository").asText())) {
                for (var action : right.path("actions")) {
                    if ("read".equals(action.asText())) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    private static JsonNode notFound() {
        return MockClient.MAPPER.createObjectNode().put("outcome", "NOT_FOUND");
    }

    private static void assertTranslated(JsonNode text, String where) {
        assertFalse(text.path("en").asText().isBlank(), where + ": no English text");
        assertFalse(text.path("de").asText().isBlank(), where + ": no German text");
    }

    /** The ids of a list of entries. */
    private static List<String> ids(JsonNode array) {
        List<String> result = new ArrayList<>();
        array.forEach(item -> result.add(item.path("id").asText()));
        return result;
    }
}
