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
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import static de.cuioss.notary.audit.mock.IsmsTest.data;
import static de.cuioss.notary.audit.mock.IsmsTest.endpoints;
import static de.cuioss.notary.audit.mock.IsmsTest.fieldNames;
import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The request {@code GET /api/v1/labels/{element}} (doc/specification/rest-api.adoc, the {@code PROVISIONAL} row of the
 * labels): it answers the labels of the kept {@code enum} values of a module, and the module's catalogs, from one
 * fixture per module in the module-file format of doc/concepts/configurable-content.adoc (<em>The Complete Module
 * Configuration</em>), and the labels of the application's own catalog fields for the element {@code directory}.
 * <p>
 * The route exists in the scenarios whose user reads a content element or the directory; the scenarios {@code no-rights},
 * {@code local}, {@code login-trouble}, {@code config-admin} and {@code new-installation} have none on purpose (no
 * right, the login flow only, or {@code administer-configuration} only).
 */
@DisplayName("GET /api/v1/labels/{element}")
class LabelsTest {

    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources/scenarios");
    private static final String LABELS = "/api/v1/labels/";
    private static final String FIRST_LOGIN_ENTRY = "{\"name\":\"Robin Newcomer\",\"team\":\"payments\",\"role\":\"developer\"}";

    /** The scenarios with the labels route. */
    private static final List<String> WITH_LABELS = List.of("workshop", "first-login", "read-only", "degraded", "empty",
            "release", "catalog-admin", "category-admin");

    /** The scenarios deliberately without the labels route. */
    private static final List<String> WITHOUT_LABELS = List.of("no-rights", "local", "login-trouble", "config-admin",
            "new-installation");

    /** The module elements, with the fixture each answers. */
    private static final Map<String, String> MODULE_FIXTURES = new LinkedHashMap<>();

    /** The modules whose document category of the same id serves a schema with kept enums; SAMM serves none. */
    private static final List<String> MODULES_WITH_SCHEMA = List.of("threat-models", "incident-reports", "isms");

    static {
        MODULE_FIXTURES.put("samm", "module-samm.json");
        MODULE_FIXTURES.put("threat-models", "module-threat-models.json");
        MODULE_FIXTURES.put("incident-reports", "module-incident-reports.json");
        MODULE_FIXTURES.put("isms", "module-isms.json");
    }

    static List<String> scenariosWithLabels() {
        return WITH_LABELS;
    }

    @Test
    @DisplayName("exists in the scenarios whose user reads content, and in none of the five without it on purpose")
    void shouldServeTheRouteInTheScenariosThatReadContent() {
        Set<String> all = new TreeSet<>();
        try (var files = Files.list(SCENARIO_DIRECTORY)) {
            files.map(file -> file.getFileName().toString()).filter(file -> file.endsWith(".json"))
                    .forEach(file -> all.add(file.substring(0, file.length() - ".json".length())));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        Set<String> decided = new TreeSet<>(WITH_LABELS);
        decided.addAll(WITHOUT_LABELS);
        Set<String> expected = new TreeSet<>(MODULE_FIXTURES.keySet());
        expected.add("directory");
        expected.add("{element}");
        assertEquals(all, decided, "every scenario is decided: with the labels route or deliberately without it");
        for (String name : WITH_LABELS) {
            assertEquals(expected, labelElements(IsmsTest.scenario(name)), name);
        }
        for (String name : WITHOUT_LABELS) {
            assertTrue(labelElements(IsmsTest.scenario(name)).isEmpty(), name);
        }
    }

    @ParameterizedTest
    @MethodSource("scenariosWithLabels")
    @DisplayName("answers each module fixture to a user who may read the element, and refuses one who may not")
    void shouldAnswerTheFixtureOfAReadableElement(String name) {
        var scenario = IsmsTest.scenario(name);
        Map<String, JsonNode> routes = new LinkedHashMap<>();
        for (Endpoint endpoint : endpoints(scenario)) {
            if (endpoint.state().isEmpty() && "GET".equals(endpoint.method()) && endpoint.path().startsWith(LABELS)) {
                routes.put(endpoint.path().substring(LABELS.length()), endpoint.answer());
            }
        }
        try (var client = MockClient.start(name).login()) {
            if (scenario.path("first_login_required").asBoolean()) {
                assertEquals(200, client.change("PUT", "/api/v1/directory/me", FIRST_LOGIN_ENTRY).statusCode(), name);
            }
            for (var element : MODULE_FIXTURES.entrySet()) {
                var route = routes.get(element.getKey());
                String repository = route.path("requires").path("repository").asText();
                assertFalse(repository.isEmpty(), name + ": the labels of " + element.getKey() + " require a right");
                assertEquals(element.getValue(), route.path("body_file").asText(), name);
                var answer = client.get(LABELS + element.getKey());
                if (mayRead(scenario, repository)) {
                    assertEquals(200, answer.statusCode(), name + " " + element.getKey());
                    assertEquals(projection(element.getKey(), data(element.getValue())), json(answer),
                            name + " " + element.getKey());
                } else {
                    assertEquals(403, answer.statusCode(), name + " " + element.getKey());
                    assertEquals("FORBIDDEN", json(answer).path("outcome").asText(), name + " " + element.getKey());
                }
            }
            var directory = client.get(LABELS + "directory");
            assertEquals(200, directory.statusCode(), name);
            assertEquals(data("labels-directory.json"), json(directory), name);
        }
    }

    @Test
    @DisplayName("refuses the labels of a module whose repository the user may not read (release reads no threat model)")
    void shouldRefuseAnElementWithoutTheRight() {
        try (var client = MockClient.start("release").login()) {
            var refused = client.get(LABELS + "threat-models");
            var answered = client.get(LABELS + "samm");
            assertAll(
                    () -> assertEquals(403, refused.statusCode()),
                    () -> assertEquals("FORBIDDEN", json(refused).path("outcome").asText()),
                    () -> assertEquals(200, answered.statusCode()),
                    () -> assertEquals(List.of("element", "labels"), fieldNames(json(answered))),
                    () -> assertEquals("samm", json(answered).path("element").asText()));
        }
    }

    /** The documented answer {@code {"element", "labels"}}: the {@code labels} of the module file of the element. */
    private static JsonNode projection(String element, JsonNode moduleFile) {
        var answer = JsonNodeFactory.instance.objectNode();
        answer.put("element", element);
        answer.set("labels", moduleFile.path("labels"));
        return answer;
    }

    @ParameterizedTest
    @ValueSource(strings = {"unknown", "threat-model", "catalogs", "SAMM"})
    @DisplayName("refuses an element it does not know with 404")
    void shouldRefuseAnUnknownElement(String element) {
        try (var client = MockClient.start("workshop").login()) {
            var answer = client.get(LABELS + element);
            assertAll(
                    () -> assertEquals(404, answer.statusCode()),
                    () -> assertEquals("NOT_FOUND", json(answer).path("outcome").asText()));
        }
    }

    @Test
    @DisplayName("holds each module fixture in the module-file format, with its element's id")
    void shouldHoldTheModuleFileFormat() {
        for (var element : MODULE_FIXTURES.entrySet()) {
            var fixture = data(element.getValue());
            assertEquals(List.of("module", "display", "parts", "settings", "catalogs", "labels"), fieldNames(fixture),
                    element.getValue());
            assertEquals(element.getKey(), fixture.path("module").asText(), element.getValue());
            assertTranslated(fixture.path("display").path("name"), element.getValue() + " display");
        }
        assertEquals("directory", data("labels-directory.json").path("element").asText());
    }

    @Test
    @DisplayName("labels every kept enum of the served module schemas in declared order, in en and de")
    void shouldLabelEveryKeptEnum() {
        int checked = 0;
        for (String module : MODULES_WITH_SCHEMA) {
            var labels = data(MODULE_FIXTURES.get(module)).path("labels");
            Map<String, List<String>> enums = new LinkedHashMap<>();
            for (var kind : data("categories-" + module + "-schema.json").path("kinds")) {
                collectEnums(kind.path("schema"), kind.path("id").asText(), enums);
            }
            assertFalse(enums.isEmpty(), module);
            assertEquals(new TreeSet<>(enums.keySet()), new TreeSet<>(fieldNames(labels)),
                    module + ": the labelled fields are the enums of the schema");
            checked += assertLabelled(enums, labels, module);
        }
        Map<String, List<String>> directory = new LinkedHashMap<>();
        collectEnums(data("catalog-schema-service.json").path("schema"), "service", directory);
        checked += assertLabelled(directory, data("labels-directory.json").path("labels"), "directory");
        assertTrue(checked > 0, "no enum was checked");
    }

    @Test
    @DisplayName("labels the subject of a SAMM scope, which no schema enum declares, in en and de")
    void shouldLabelTheSubjectOfAScope() {
        var subject = data("module-samm.json").path("labels").path("scope.subject");
        assertEquals(List.of("team", "service", "organisation"), ids(subject));
        subject.forEach(entry -> assertTranslated(entry.path("name"), "scope.subject " + entry.path("id").asText()));
    }

    @Test
    @DisplayName("holds the four tailorable catalogs of the incident reports with the entries the catalogs serve")
    void shouldHoldTheCatalogsOfTheIncidentReports() {
        var catalogs = data("module-incident-reports.json").path("catalogs");
        assertEquals(List.of("incident-severity", "response-action", "notification-channel", "root-cause-category"),
                fieldNames(catalogs));
        for (String catalog : fieldNames(catalogs)) {
            assertEquals(ids(data("catalogs-" + catalog + ".json").path("entries")), ids(catalogs.path(catalog)), catalog);
            catalogs.path(catalog).forEach(entry -> assertTranslated(entry.path("name"), catalog + " " + entry.path("id").asText()));
        }
    }

    /** The elements of the labels routes of a scenario's own routes; the states add none. */
    private static Set<String> labelElements(JsonNode scenario) {
        Set<String> elements = new TreeSet<>();
        for (Endpoint endpoint : endpoints(scenario)) {
            if ("GET".equals(endpoint.method()) && endpoint.path().startsWith(LABELS)) {
                assertTrue(endpoint.state().isEmpty(), "a labels route of a state: " + endpoint.path());
                elements.add(endpoint.path().substring(LABELS.length()));
            }
        }
        return elements;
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

    /**
     * Collects every {@code enum} of a schema under its label key: the document type's id followed by the names of the
     * properties on the way, the {@code properties} and {@code items} levels left out
     * ({@code threat-model.model.threats.attributes.status}).
     */
    private static void collectEnums(JsonNode schema, String key, Map<String, List<String>> enums) {
        if (schema.has("enum")) {
            enums.put(key, ids(schema.path("enum")));
        }
        for (String property : fieldNames(schema.path("properties"))) {
            collectEnums(schema.path("properties").path(property), key + "." + property, enums);
        }
        if (schema.path("items").isObject()) {
            collectEnums(schema.path("items"), key, enums);
        }
    }

    /** Asserts that each enum has a label per value, in the declared order, named in en and de; returns the count. */
    private static int assertLabelled(Map<String, List<String>> enums, JsonNode labels, String where) {
        for (var entry : enums.entrySet()) {
            var list = labels.path(entry.getKey());
            assertEquals(entry.getValue(), ids(list), where + " " + entry.getKey());
            list.forEach(label -> assertTranslated(label.path("name"), where + " " + entry.getKey() + "=" + label.path("id").asText()));
        }
        return enums.size();
    }

    private static void assertTranslated(JsonNode name, String where) {
        assertFalse(name.path("en").asText().isBlank(), where + ": no English name");
        assertFalse(name.path("de").asText().isBlank(), where + ": no German name");
    }

    /** The ids of a list of entries, or the texts of a list of values. */
    private static List<String> ids(JsonNode array) {
        List<String> result = new ArrayList<>();
        array.forEach(item -> result.add(item.isObject() ? item.path("id").asText() : item.asText()));
        return result;
    }
}
