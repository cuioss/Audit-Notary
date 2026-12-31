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

import com.fasterxml.jackson.core.util.DefaultIndenter;
import com.fasterxml.jackson.core.util.DefaultPrettyPrinter;
import com.fasterxml.jackson.core.util.Separators;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.web.Cookies;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The answers the unit tests of the web app read for the rows the application answers
 * ({@code doc/specification/testing.adoc}, AUN-TEST-1, The Recorded Answers): one file per row below
 * {@code web-app/src/test/recorded/}. Each test fails when its file differs from what the test server answers, and
 * writes the file instead when the system property {@value #RECORD} is {@code true}.
 */
@QuarkusTest
@DisplayName("The recorded answers: the files the unit tests of the web app read are what the test server answers (AUN-TEST-1)")
class RecordedAnswersTest {

    /** The system property that makes the tests write the files. */
    static final String RECORD = "audit-notary.record";

    private static final Path RECORDED = Path.of("../web-app/src/test/recorded");
    private static final Path STATE_CONFIGURATIONS = Path.of("../web-app/src/test/state-configurations.json");
    private static final Path SCENARIOS = Path.of("../web-mock/src/main/resources/scenarios");
    private static final String RAIL = "/api/v1/rail";
    private static final String REGISTERS = "registers: catalogs reports settings";
    private static final String WORKSHOP = "workshop";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Inject
    LiveSessions sessions;

    @Inject
    ScriptedAnswers scripted;

    @Inject
    ChosenContent content;

    @AfterEach
    void defaultAgain() {
        useScenario(WORKSHOP);
        given().post("/mock/sessions/clear").then().statusCode(200);
    }

    private static List<String> scenarios() {
        try (var files = Files.list(SCENARIOS)) {
            return files.map(path -> path.getFileName().toString()).filter(name -> name.endsWith(".json"))
                    .map(name -> name.substring(0, name.length() - ".json".length())).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Switches the scenario, which chooses the default configuration again. */
    private static void useScenario(String scenario) {
        given().contentType("application/json").body(Map.of("scenario", scenario)).post("/mock/scenario").then()
                .statusCode(200);
    }

    private static void useConfiguration(String configuration) {
        given().contentType("application/json").body(Map.of("configuration", configuration))
                .post(TestServerRoutes.CONFIGURATION).then().statusCode(200);
    }

    /** A session of the application for the user of the current scenario, whatever its login scripts. */
    private String session() {
        var cookie = sessions.open(scripted.engine().reference().scenario().user());
        var prefix = Cookies.SESSION + "=";
        return cookie.substring(prefix.length(), cookie.indexOf(';'));
    }

    private JsonNode get(String path) {
        try {
            return MAPPER.readTree(given().cookie(Cookies.SESSION, session()).get(path).then().statusCode(200).extract()
                    .asString());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The rail of the user of a scenario under a configuration. */
    private JsonNode rail(String scenario, String configuration) {
        useScenario(scenario);
        useConfiguration(configuration);
        return get(RAIL);
    }

    /** The groups of a rail, each as {@code id: element element}. */
    private static String drawn(JsonNode rail) {
        return StreamSupport.stream(rail.path("groups").spliterator(), false)
                .map(group -> group.path("id").asText() + ": "
                        + String.join(" ", group.path("entries").findValuesAsText("element")))
                .collect(Collectors.joining(" | "));
    }

    /**
     * Compares a file with what the test server answers, or writes it.
     *
     * @param file   the name of the file below the directory of the recorded answers
     * @param served what the test server answers
     */
    private static void compareOrRecord(String file, JsonNode served) throws IOException {
        var path = RECORDED.resolve(file);
        var hint = path + " is not what the test server answers; write it again with -D" + RECORD
                + "=true (test-server/README.adoc, The Recorded Answers)";
        if (Boolean.getBoolean(RECORD)) {
            Files.createDirectories(RECORDED);
            var indenter = new DefaultIndenter("  ", "\n");
            var printer = new DefaultPrettyPrinter(Separators.createDefaultInstance()
                    .withObjectFieldValueSpacing(Separators.Spacing.AFTER).withArrayEmptySeparator("")
                    .withObjectEmptySeparator("")).withArrayIndenter(indenter).withObjectIndenter(indenter);
            Files.writeString(path, MAPPER.writer(printer).writeValueAsString(served) + "\n", StandardCharsets.UTF_8);
        }
        assertTrue(Files.isRegularFile(path), hint);
        assertEquals(MAPPER.readTree(path.toFile()), served, hint);
    }

    @Test
    @DisplayName("rail.json holds the rail of every scenario's user, and of the user of workshop under every configuration")
    void railIsRecorded() throws Exception {
        ObjectNode served = MAPPER.createObjectNode();
        for (String configuration : content.names()) {
            var answers = served.putObject(configuration);
            var users = Configurations.DEFAULT.equals(configuration) ? scenarios() : List.of(WORKSHOP);
            for (String scenario : users) {
                answers.set(scenario, rail(scenario, configuration));
            }
        }

        assertFalse(scenarios().isEmpty());
        compareOrRecord("rail.json", served);
    }

    @ParameterizedTest
    @CsvSource(delimiter = ';', value = {
            "default; work: due samm threat-models incident-reports isms | documents: test-note",
            "module-off; work: due samm incident-reports isms | documents: test-note",
            "category-placed; work: due samm test-note threat-models incident-reports isms",
            "unlisted; work: due samm threat-models isms incident-reports | documents: meeting-minutes test-note",
            "reordered; documents: due test-note | work: isms samm incident-reports threat-models",
            "category-two; work: due samm threat-models incident-reports isms | documents: test-note meeting-minutes",
            "no-category; work: due samm threat-models incident-reports isms",
            "long-name; work: due samm threat-models incident-reports isms | documents: test-note",
            "icon-unknown; work: due samm threat-models incident-reports isms | documents: test-note"})
    @DisplayName("each configuration of the seed answers its groups and entries to the user of workshop")
    void railOfAConfiguration(String configuration, String expected) {
        assertEquals(expected + " | " + REGISTERS, drawn(rail(WORKSHOP, configuration)));
    }

    @ParameterizedTest
    @CsvSource(delimiter = ';', value = {
            "catalog-admin; work: due samm",
            "category-admin; work: due | documents: test-note",
            "config-admin; work: due",
            "degraded; work: due samm threat-models incident-reports isms",
            "empty; work: due samm threat-models isms",
            "first-login; work: due samm",
            "local; work: due samm threat-models incident-reports isms",
            "login-trouble; work: due samm threat-models isms",
            "new-installation; work: due",
            "no-rights; work: due",
            "read-only; work: due samm threat-models incident-reports isms | documents: test-note",
            "release; work: due samm isms",
            "workshop; work: due samm threat-models incident-reports isms | documents: test-note"})
    @DisplayName("the seed grants the user of each scenario what the scenario lets the user read")
    void railOfAScenario(String scenario, String expected) {
        assertEquals(expected + " | " + REGISTERS, drawn(rail(scenario, Configurations.DEFAULT)));
    }

    @Test
    @DisplayName("every scenario has its expected rail")
    void everyScenarioIsNamed() throws Exception {
        var named = new ArrayList<String>();
        for (String row : RecordedAnswersTest.class.getDeclaredMethod("railOfAScenario", String.class, String.class)
                .getAnnotation(CsvSource.class).value()) {
            named.add(row.substring(0, row.indexOf(';')));
        }

        assertEquals(scenarios(), named);
    }

    /** The states that script a list of the categories of their own, each with its configuration. */
    private static Map<String, String> configurationsOfTheStates() throws IOException {
        Map<String, String> pairs = new TreeMap<>();
        for (var pair : MAPPER.readTree(STATE_CONFIGURATIONS.toFile()).properties()) {
            pairs.put(pair.getKey(), pair.getValue().asText());
        }
        return pairs;
    }

    @Test
    @DisplayName("every state that scripts a list of the categories of its own names its configuration")
    void everyStateWithCategoriesIsNamed() throws Exception {
        var scripting = new TreeSet<String>();
        for (String scenario : scenarios()) {
            var states = MAPPER.readTree(SCENARIOS.resolve(scenario + ".json").toFile()).path("states");
            for (var state : states.properties()) {
                if (state.getValue().path("routes").has("GET /api/v1/categories")) {
                    scripting.add(scenario + "#" + state.getKey());
                }
            }
        }

        assertFalse(scripting.isEmpty());
        assertEquals(scripting, configurationsOfTheStates().keySet());
    }

    @Test
    @DisplayName("the long name and the unknown icon are answered as the configuration states them")
    void descriptorsOfTheConfigurations() {
        var longName = rail(WORKSHOP, "long-name").path("groups").get(1).path("entries").get(0).path("display");
        var unknownIcon = rail(WORKSHOP, "icon-unknown").path("groups").get(1).path("entries").get(0).path("display");

        assertEquals("Records of processing activities and technical measures", longName.path("name").path("en").asText());
        assertEquals("Verzeichnis der Verarbeitungstätigkeiten und Schutzmaßnahmen",
                longName.path("name").path("de").asText());
        assertEquals("clipboard-list", unknownIcon.path("icon").asText());
    }

    /**
     * The profiles and states whose scripted list of the categories is held against the rail: every profile that scripts
     * the list, under the default configuration, and every state that scripts one of its own, under its configuration.
     */
    static Stream<Arguments> scriptedLists() throws IOException {
        var pairs = configurationsOfTheStates();
        for (String profile : scenarios()) {
            if (MAPPER.readTree(SCENARIOS.resolve(profile + ".json").toFile()).path("routes")
                    .has("GET /api/v1/categories")) {
                pairs.put(profile, Configurations.DEFAULT);
            }
        }
        return pairs.entrySet().stream().map(pair -> Arguments.of(pair.getKey(), pair.getValue()));
    }

    @Test
    @DisplayName("the scripted list of the categories of more than one profile is held against the rail")
    void scriptedListsOfTheProfiles() throws IOException {
        var profiles = scriptedLists().map(pair -> (String) pair.get()[0]).filter(name -> !name.contains("#")).toList();

        assertTrue(profiles.containsAll(List.of(WORKSHOP, "read-only", "category-admin", "release")), profiles::toString);
    }

    @ParameterizedTest
    @MethodSource("scriptedLists")
    @DisplayName("the document categories of the rail are the switched-on ones of the scripted list of the categories")
    void categoriesAgreeWithTheScriptedList(String reference, String configuration) {
        var rail = rail(reference, configuration);
        var listed = new TreeSet<String>();
        get("/api/v1/categories").path("categories").forEach(category -> {
            if (category.path("generic").asBoolean() && category.path("enabled").asBoolean(true)) {
                listed.add(category.path("id").asText());
            }
        });

        var drawn = new TreeSet<String>();
        rail.findParents("source").stream().filter(entry -> "category".equals(entry.path("source").asText()))
                .forEach(entry -> drawn.add(entry.path("element").asText()));

        assertEquals(listed, drawn);
    }
}
