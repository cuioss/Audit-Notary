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
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.MockClient;
import de.cuioss.notary.audit.mock.scenario.Right;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeSet;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;

import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The rail handler")
class RailTest {

    private static final String RAIL = "/api/v1/rail";
    private static final String RAIL_ROUTE = "GET " + RAIL;
    private static final String CONFIGURATION_ROUTE = "GET /api/v1/admin/configuration";
    private static final String CATEGORIES_ROUTE = "GET /api/v1/categories";
    private static final Path SCENARIOS = Path.of("src/main/resources/scenarios");
    private static final String REGISTERS = "registers: catalogs reports settings";

    /** One state of a profile with the routes that answer in it; {@code null} is the profile's own level. */
    record Level(String profile, String state, Map<String, JsonNode> routes) {

        @Override
        public String toString() {
            return state == null ? profile : profile + "#" + state;
        }
    }

    private static JsonNode read(Path file) {
        try {
            return MockClient.MAPPER.readTree(file.toFile());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static JsonNode data(String file) {
        return read(SCENARIOS.resolve("data").resolve(file));
    }

    private static List<JsonNode> list(JsonNode array) {
        return StreamSupport.stream(array.spliterator(), false).toList();
    }

    /** The groups of an answer, each as {@code id: element element}. */
    private static String drawn(JsonNode answer) {
        return list(answer.path("groups")).stream()
                .map(group -> group.path("id").asText() + ": " + list(group.path("entries")).stream()
                        .map(entry -> entry.path("element").asText()).collect(Collectors.joining(" ")))
                .collect(Collectors.joining(" | "));
    }

    private static List<Right> rights(JsonNode scenario) {
        return list(scenario.path("rights")).stream().map(right -> new Right(right.path("repository").asText(),
                list(right.path("actions")).stream().map(JsonNode::asText).toList())).toList();
    }

    private static List<Right> readOf(String... repositories) {
        return List.of(repositories).stream().map(repository -> new Right(repository, List.of("read"))).toList();
    }

    private static Map<String, JsonNode> routes(JsonNode level) {
        return level.path("routes").properties().stream().collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
    }

    /** Every profile, and every state of it that answers one of the requests this test compares. */
    static List<Level> levels() {
        List<Level> levels = new ArrayList<>();
        try (var files = Files.list(SCENARIOS)) {
            for (Path file : files.filter(path -> path.toString().endsWith(".json")).sorted().toList()) {
                var scenario = read(file);
                String profile = scenario.path("name").asText();
                var own = routes(scenario);
                levels.add(new Level(profile, null, own));
                for (var state : scenario.path("states").properties()) {
                    var overriding = routes(state.getValue());
                    if (List.of(RAIL_ROUTE, CONFIGURATION_ROUTE, CATEGORIES_ROUTE).stream().anyMatch(overriding::containsKey)) {
                        var merged = new HashMap<>(own);
                        merged.putAll(overriding);
                        levels.add(new Level(profile, state.getKey(), merged));
                    }
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return levels;
    }

    /** The configuration a level serves; empty where the read is refused or the installation has none. */
    private static Optional<JsonNode> servedConfiguration(Level level) {
        return Optional.ofNullable(level.routes().get(CONFIGURATION_ROUTE)).filter(route -> route.has("body_file"))
                .map(route -> data(route.path("body_file").asText()).path("value")).filter(value -> !value.isEmpty());
    }

    /** The levels that serve a configuration. */
    static List<Level> configuredLevels() {
        return levels().stream().filter(level -> servedConfiguration(level).isPresent()).toList();
    }

    private static JsonNode answerOf(Level level) {
        return Rail.answer(data(level.routes().get(RAIL_ROUTE).path("data_file").asText()),
                rights(read(SCENARIOS.resolve(level.profile() + ".json"))));
    }

    @Nested
    @DisplayName("over the profiles")
    class OverTheProfiles {

        @ParameterizedTest
        @CsvSource(delimiter = ';', value = {
                "ready; work: due samm threat-models incident-reports isms | documents: test-note",
                "rail-module-off; work: due samm incident-reports isms | documents: test-note",
                "rail-category-placed; work: due samm test-note threat-models incident-reports isms",
                "rail-unlisted; work: due samm threat-models isms incident-reports | documents: meeting-minutes test-note",
                "rail-reordered; documents: due test-note | work: isms samm incident-reports threat-models",
                "category-two; work: due samm threat-models incident-reports isms | documents: test-note meeting-minutes",
                "category-switched-off; work: due samm threat-models incident-reports isms | documents: test-note",
                "category-only-switched-off; work: due samm threat-models incident-reports isms"})
        @DisplayName("answers the groups and their entries in the order of the configuration")
        void shouldAnswerTheStatesOfWorkshop(String state, String expected) {
            try (var client = MockClient.start("workshop#" + state).login()) {
                var response = client.get(RAIL);

                assertEquals(200, response.statusCode());
                assertEquals(expected + " | " + REGISTERS, drawn(json(response)));
            }
        }

        @ParameterizedTest
        @CsvSource(delimiter = ';', value = {
                "catalog-admin; work: due samm",
                "category-admin; work: due | documents: test-note",
                "config-admin; work: due",
                "config-admin#configuration-saved; work: due",
                "new-installation; work: due",
                "no-rights; work: due",
                "release; work: due samm isms",
                "empty; work: due samm threat-models isms",
                "read-only; work: due samm threat-models incident-reports isms | documents: test-note"})
        @DisplayName("leaves out what the user may not read")
        void shouldFollowTheRights(String reference, String expected) {
            try (var client = MockClient.start(reference).login()) {
                assertEquals(expected + " | " + REGISTERS, drawn(json(client.get(RAIL))));
            }
        }

        @Test
        @DisplayName("is refused before the first login is done and answered afterwards")
        void shouldWaitForTheFirstLogin() {
            try (var client = MockClient.start("first-login").login()) {
                var before = client.get(RAIL);
                client.change("PUT", "/api/v1/directory/me", "{\"name\":\"Robin Newcomer\",\"team\":\"payments\",\"role\":\"developer\"}");
                var after = client.get(RAIL);

                assertAll(
                        () -> assertEquals(403, before.statusCode()),
                        () -> assertEquals("FIRST_LOGIN_REQUIRED", json(before).path("outcome").asText()),
                        () -> assertEquals("work: due samm | " + REGISTERS, drawn(json(after))));
            }
        }

        @Test
        @DisplayName("an entry carries its source, its descriptor and its address, and nothing of the data file besides")
        void shouldAnswerTheMembersOfTheRow() {
            var groups = answerOf(levels().stream().filter(level -> "workshop".equals(level.toString())).findFirst().orElseThrow())
                    .path("groups");
            var work = groups.get(0);
            var incidents = work.path("entries").get(3);
            var registers = groups.get(2);

            assertAll(
                    () -> assertEquals(MockClient.MAPPER.createObjectNode().put("en", "Work").put("de", "Arbeit"), work.path("name")),
                    () -> assertEquals("shell.group.registers", registers.path("name").asText()),
                    () -> assertEquals(MockClient.MAPPER.readTree("""
                            {"element": "due", "source": "lens", "display": {"name": "lens.due", "description": "lens.due.description",
                             "icon": "lens-due", "color": "grey"}, "address": "/"}"""), work.path("entries").get(0)),
                    () -> assertEquals(List.of("element", "source", "display", "address"),
                            incidents.properties().stream().map(Map.Entry::getKey).toList()),
                    () -> assertEquals("module", incidents.path("source").asText()),
                    () -> assertEquals("/incidents", incidents.path("address").asText()),
                    () -> assertEquals("category", groups.get(1).path("entries").get(0).path("source").asText()),
                    () -> assertEquals("/categories/test-note", groups.get(1).path("entries").get(0).path("address").asText()));
        }
    }

    @Nested
    @DisplayName("agrees with the other answers of the mock")
    class Agreement {

        static List<Level> levels() {
            return RailTest.levels();
        }

        static List<Level> configuredLevels() {
            return RailTest.configuredLevels();
        }

        @ParameterizedTest
        @MethodSource("levels")
        @DisplayName("every profile answers the rail, with canonical addresses")
        void shouldBeAnsweredEverywhere(Level level) {
            var addresses = CanonicalAddresses.load(MockClient.MAPPER, RailTest.class.getClassLoader());

            var entries = answerOf(level).findValuesAsText("address");

            assertFalse(entries.isEmpty());
            entries.forEach(address -> assertEquals(address, addresses.checkReturn(address)));
        }

        @ParameterizedTest
        @MethodSource("configuredLevels")
        @DisplayName("a state that serves a configuration answers the rail of that configuration")
        void shouldBeTheRailOfTheConfiguration(Level level) {
            var served = servedConfiguration(level).orElseThrow();
            var configuration = data(level.routes().get(RAIL_ROUTE).path("data_file").asText()).path("configuration");

            // The data is compared, not the answer: whoever administers the configuration may read none of the elements.
            assertAll(
                    () -> assertEquals(served.path("categories"), configuration.path("categories")),
                    () -> assertEquals(served.path("rail"), configuration.path("rail")));
        }

        @ParameterizedTest
        @MethodSource("levels")
        @DisplayName("its document categories are the enabled ones of the list of the categories")
        void shouldHoldTheListedCategories(Level level) {
            var route = level.routes().get(CATEGORIES_ROUTE);
            var listed = new TreeSet<String>();
            if (route != null) {
                list(data(route.path("body_file").asText()).path("categories")).stream()
                        .filter(category -> category.path("generic").asBoolean() && category.path("enabled").asBoolean(true))
                        .forEach(category -> listed.add(category.path("id").asText()));
            }

            var drawn = new TreeSet<String>();
            answerOf(level).findParents("source").stream().filter(entry -> "category".equals(entry.path("source").asText()))
                    .forEach(entry -> drawn.add(entry.path("element").asText()));

            assertEquals(listed, drawn);
        }

        @Test
        @DisplayName("the states compared are those before and after a save")
        void shouldCompareTheSavedStates() {
            assertTrue(configuredLevels().stream().map(Level::toString).toList().containsAll(List.of("category-admin", "config-admin",
                    "config-admin#configuration-saved", "new-installation#first-configuration-saved")));
        }

        @ParameterizedTest
        @ValueSource(strings = {"rail.json", "rail-category-two.json", "rail-no-category.json", "rail-module-off.json",
                "rail-category-placed.json", "rail-unlisted.json", "rail-reordered.json", "rail-long-name.json", "rail-icon-unknown.json",
                "rail-saved.json", "rail-first.json"})
        @DisplayName("the descriptor of a module is the one of its module file")
        void shouldHoldTheDescriptorsOfTheModules(String file) {
            var modules = list(data(file).path("elements")).stream().filter(element -> "module".equals(element.path("source").asText())).toList();

            assertEquals(4, modules.size());
            modules.forEach(module -> assertEquals(data("module-" + module.path("element").asText() + ".json").path("display"),
                    module.path("display"), module.path("element").asText()));
        }
    }

    @Nested
    @DisplayName("over a small configuration")
    class OverASmallConfiguration {

        private static JsonNode small(String categories, String groups) {
            try {
                return MockClient.MAPPER.readTree("""
                        {"configuration": {"categories": %s, "rail": {"groups": %s}},
                         "elements": [
                           {"element": "isms", "source": "module", "address": "/isms", "repositories": ["core", "years-<year>"], "display": {}},
                           {"element": "notes", "source": "category", "address": "/categories/notes", "repositories": ["notes"], "display": {}}]}
                        """.formatted(categories, groups));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        private static final String BOTH = "[{\"id\": \"isms\"}, {\"id\": \"notes\"}]";
        private static final String GROUPS = "[{\"id\": \"work\", \"name\": {}, \"entries\": []}, {\"id\": \"documents\", \"name\": {}, \"entries\": []}]";

        @ParameterizedTest
        @CsvSource({"core, true", "years-2026, true", "years-26, false", "years-2026-old, false", "years-, false", "other, false"})
        @DisplayName("one repository the user may read is enough, and a repository of a year is one of four digits")
        void shouldMatchTheRepositories(String repository, boolean shown) {
            var answer = Rail.answer(small(BOTH, GROUPS), readOf(repository));

            assertEquals(shown ? "work: due isms | " + REGISTERS : "work: due | " + REGISTERS, drawn(answer));
        }

        @Test
        @DisplayName("a right without read shows no entry")
        void shouldAskForTheRead() {
            var answer = Rail.answer(small(BOTH, GROUPS), List.of(new Right("notes", List.of("edit"))));

            assertEquals("work: due | " + REGISTERS, drawn(answer));
        }

        @Test
        @DisplayName("an element two groups list stands in the first of them only")
        void shouldShowAnElementOnce() {
            var twice = "[{\"id\": \"work\", \"name\": {}, \"entries\": [\"notes\"]}, {\"id\": \"documents\", \"name\": {}, \"entries\": [\"notes\", \"isms\"]}]";

            assertEquals("work: due notes | documents: isms | " + REGISTERS, drawn(Rail.answer(small(BOTH, twice), readOf("core", "notes"))));
        }

        @Test
        @DisplayName("a document category without the group documents is a broken data file")
        void shouldRefuseARailWithoutDocuments() {
            var data = small(BOTH, "[{\"id\": \"work\", \"name\": {}, \"entries\": []}]");
            var rights = readOf("notes");

            var refused = assertThrows(IllegalStateException.class, () -> Rail.answer(data, rights));

            assertTrue(refused.getMessage().contains("documents"));
        }
    }
}
