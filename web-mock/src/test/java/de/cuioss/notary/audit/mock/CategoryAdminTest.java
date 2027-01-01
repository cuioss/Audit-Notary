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
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static de.cuioss.notary.audit.mock.IncidentFixtures.data;
import static de.cuioss.notary.audit.mock.IsmsTest.fieldNames;
import static de.cuioss.notary.audit.mock.IsmsTest.list;
import static de.cuioss.notary.audit.mock.IsmsTest.texts;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The categories of the administration (doc/specification/rest-api.adoc, <em>Category and Configuration Requests</em>): the list of
 * the seven categories, the files of every definition, the diff of the draft of {@code test-note} and the compatibility report. The
 * fixtures are static: this class recomputes every derived figure from the earlier steps and fails when a file drifts from them (the
 * profiles answer the files: {@link ProfilesTest}).
 */
@DisplayName("The categories of the administration")
class CategoryAdminTest {

    /** The seven categories in the order of the list: the id, the origin, the document types (id, repository, requires). */
    static final List<String> IDS = List.of("samm", "threat-models", "incident-reports", "isms", "test-note", "meeting-minutes",
            "supplier-assessment");
    static final List<String> DELIVERED = List.of("samm", "threat-models", "incident-reports", "isms");
    static final Map<String, List<List<String>>> KINDS = new LinkedHashMap<>();
    private static final Pattern FILE_PATH = Pattern.compile("(?!.*(\\.\\.|//))[a-z0-9][a-z0-9._/-]{0,127}");
    private static final Pattern HEX7 = Pattern.compile("[0-9a-f]{7}");

    static {
        KINDS.put("samm", List.of(List.of("scope", "samm-assessments", ""), List.of("assessment", "samm-assessments", "scope")));
        KINDS.put("threat-models", List.of(List.of("threat-model", "threat-models", "")));
        KINDS.put("incident-reports", List.of(List.of("incident", "isms-incidents-<year>", "")));
        KINDS.put("isms", List.of(List.of("policy", "isms-core", ""), List.of("isms-scope", "isms-core", ""),
                List.of("audit-report", "isms-core", ""), List.of("management-review", "isms-core", ""),
                List.of("risk", "isms-register", "")));
        KINDS.put("test-note", List.of(List.of("note", "test-notes", "")));
        KINDS.put("meeting-minutes", List.of(List.of("minutes", "meeting-minutes", "")));
        KINDS.put("supplier-assessment", List.of(List.of("supplier-questionnaire", "supplier-assessments", ""),
                List.of("supplier-review", "supplier-assessments", "supplier-questionnaire")));
    }

    /** The number of documents of every document type, from the lists of the earlier steps. */
    static Map<String, Integer> documentCounts() {
        Map<String, Integer> counts = new LinkedHashMap<>();
        var scopes = data("samm-scopes.json").path("scopes");
        counts.put("scope", scopes.size());
        int assessments = 0;
        for (var scope : scopes) {
            assessments += scope.path("assessments").asInt();
        }
        counts.put("assessment", assessments);
        counts.put("threat-model", data("reports-threat-evaluation.json").path("models").size());
        int incidents = 0;
        for (var year : data("incidents-years.json").path("years")) {
            incidents += year.path("incidents").asInt();
        }
        counts.put("incident", incidents);
        for (String kind : List.of("policy", "isms-scope", "audit-report", "management-review")) {
            counts.put(kind, (int) list(data("isms-documents.json").path("documents")).stream()
                    .filter(row -> kind.equals(row.path("kind").asText())).count());
        }
        counts.put("risk", data("isms-register.json").path("risks").size());
        counts.put("note", data("documents-test-notes.json").path("documents").size());
        counts.put("minutes", data("documents-meeting-minutes.json").path("documents").size());
        counts.put("supplier-questionnaire", 0);
        counts.put("supplier-review", 0);
        return counts;
    }

    /**
     * The categories that the configuration switches on, read from the {@code categories} of the value of the configuration
     * read: the entries that are not marked off. A category that is off keeps its entry (doc/specification/configuration.adoc,
     * the setting {@code categories}).
     */
    static Set<String> switchedOn(JsonNode read) {
        return new TreeSet<>(ConfigurationAdminTest.switchedOn(read.path("value")));
    }

    static Map<String, JsonNode> byId(JsonNode rows) {
        Map<String, JsonNode> result = new LinkedHashMap<>();
        rows.forEach(row -> result.put(row.path("id").asText(), row));
        return result;
    }

    /** The files of a definition by path. */
    static Map<String, JsonNode> filesOf(JsonNode definition) {
        Map<String, JsonNode> files = new LinkedHashMap<>();
        for (var file : definition.path("files")) {
            assertNull(files.put(file.path("path").asText(), file), () -> "a path twice: " + file.path("path").asText());
        }
        return files;
    }

    static Map<String, String> properties(String text) {
        Map<String, String> result = new LinkedHashMap<>();
        for (String line : text.split("\n")) {
            int at = line.indexOf('=');
            if (!line.isBlank() && !line.startsWith("#") && at > 0) {
                assertNull(result.put(line.substring(0, at), line.substring(at + 1)), () -> "a key twice: " + line);
            }
        }
        return result;
    }

    // ------------------------------------------------------------------------------------------------- the diff of two file sets
    /** The changes between two values: objects by key (the keys of the first, then the new ones), everything else as a whole. */
    static void diffValues(JsonNode before, JsonNode after, String pointer, ArrayNode changes) {
        if (before != null && after != null && before.isObject() && after.isObject()) {
            Set<String> keys = new LinkedHashSet<>(fieldNames(before));
            keys.addAll(fieldNames(after));
            for (String key : keys) {
                diffValues(before.get(key), after.get(key), pointer + "/" + key, changes);
            }
        } else if (!Objects.equals(before == null ? JsonNodeFactory.instance.nullNode() : before,
                after == null ? JsonNodeFactory.instance.nullNode() : after)) {
            var change = changes.addObject().put("pointer", pointer);
            change.set("before", before == null ? JsonNodeFactory.instance.nullNode() : before);
            change.set("after", after == null ? JsonNodeFactory.instance.nullNode() : after);
        }
    }

    /** The diff of the files of a category as the register defines it: JSON by key, properties by key, any other text as one change. */
    static ArrayNode diffFiles(Map<String, JsonNode> active, Map<String, JsonNode> draft) {
        var sections = JsonNodeFactory.instance.arrayNode();
        for (String path : new TreeSet<>(union(active.keySet(), draft.keySet()))) {
            String before = active.containsKey(path) ? active.get(path).path("content").asText() : null;
            String after = draft.containsKey(path) ? draft.get(path).path("content").asText() : null;
            var changes = JsonNodeFactory.instance.arrayNode();
            if (path.endsWith(".json")) {
                diffValues(before == null ? null : parse(before), after == null ? null : parse(after), "", changes);
            } else if (path.endsWith(".properties")) {
                diffValues(asObject(before), asObject(after), "", changes);
            } else if (!Objects.equals(before, after)) {
                var change = changes.addObject().put("pointer", "");
                change.set("before", before == null ? JsonNodeFactory.instance.nullNode() : JsonNodeFactory.instance.textNode(before));
                change.set("after", after == null ? JsonNodeFactory.instance.nullNode() : JsonNodeFactory.instance.textNode(after));
            }
            if (!changes.isEmpty()) {
                var section = sections.addObject().put("part", path);
                section.put("status", before == null ? "added" : after == null ? "removed" : "changed");
                section.set("changes", changes);
            }
        }
        return sections;
    }

    private static Set<String> union(Set<String> a, Set<String> b) {
        Set<String> all = new HashSet<>(a);
        all.addAll(b);
        return all;
    }

    private static JsonNode parse(String json) {
        try {
            return MockClient.MAPPER.readTree(json);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static JsonNode asObject(String properties) {
        ObjectNode node = JsonNodeFactory.instance.objectNode();
        if (properties != null) {
            properties(properties).forEach(node::put);
        }
        return node;
    }

    // ------------------------------------------------------------------------------------------------- the compatibility
    /** What a save checks of the properties a value has: {@code enum}, {@code maxLength} and the type of a string (required is excepted). */
    static List<String> saveErrors(JsonNode schema, JsonNode value) {
        List<String> errors = new ArrayList<>();
        value.fields().forEachRemaining(entry -> {
            var property = schema.path("properties").path(entry.getKey());
            if (property.isMissingNode()) {
                return;
            }
            if (property.has("enum") && !list(property.path("enum")).contains(entry.getValue())) {
                errors.add("/" + entry.getKey() + ":ENUM");
            }
            if (property.has("maxLength") && entry.getValue().isTextual() && entry.getValue().asText().length() > property.path("maxLength").asInt()) {
                errors.add("/" + entry.getKey() + ":MAX_LENGTH");
            }
        });
        return errors;
    }

    /** The working value of a note: the {@code data} part of its base read in {@code workshop}. */
    static JsonNode noteValue(String id) {
        for (var endpoint : IsmsTest.endpoints(IsmsTest.scenario("workshop"))) {
            if (endpoint.state().isEmpty() && "GET".equals(endpoint.method())
                    && endpoint.path().equals("/api/v1/documents/test-notes/" + id)) {
                return data(endpoint.answer().path("body_file").asText()).path("parts").path("data").path("value");
            }
        }
        throw new AssertionError("no base read of the note " + id);
    }

    // ------------------------------------------------------------------------------------------------------------------ tests
    @Nested
    @DisplayName("the list")
    class TheList {

        @Test
        @DisplayName("holds the seven categories in the order of the register, with their document types, rights and numbers")
        void shouldListTheCategories() {
            var counts = documentCounts();
            var on = switchedOn(data("admin-configuration.json"));
            var rows = list(data("admin-categories.json").path("categories"));
            assertEquals(IDS, rows.stream().map(row -> row.path("id").asText()).toList());
            for (var row : rows) {
                String id = row.path("id").asText();
                var kinds = KINDS.get(id);
                assertAll(id,
                        () -> assertEquals(DELIVERED.contains(id) ? "delivered" : "custom", row.path("origin").asText()),
                        () -> assertEquals(on.contains(id), row.path("enabled").asBoolean(), "enabled is false when the entry of the configuration is marked off"),
                        () -> assertEquals(kinds.stream().map(k -> k.getFirst()).toList(),
                                list(row.path("kinds")).stream().map(k -> k.path("id").asText()).toList()),
                        () -> assertEquals(kinds.stream().map(k -> k.get(1)).toList(),
                                list(row.path("kinds")).stream().map(k -> k.path("repository").asText()).toList()),
                        () -> assertEquals(kinds.stream().map(k -> k.get(2).isEmpty() ? List.<String>of() : List.of(k.get(2))).toList(),
                                list(row.path("kinds")).stream().map(k -> texts(k.path("requires"))).toList()),
                        () -> assertEquals(kinds.stream().map(k -> counts.get(k.getFirst())).toList(),
                                list(row.path("kinds")).stream().map(k -> k.path("documents").asInt()).toList()),
                        () -> assertTrue(list(row.path("kinds")).stream().allMatch(k -> k.path("enabled").asBoolean() == on.contains(id))));
            }
        }

        @Test
        @DisplayName("counts the documents of the earlier steps: SAMM 4 and 6, threat models 6, incidents 9, ISMS 3, 1, 2, 2 and 8, notes 9, minutes 2")
        void shouldCountTheDocuments() {
            var counts = documentCounts();
            assertEquals(Map.ofEntries(Map.entry("scope", 4), Map.entry("assessment", 6), Map.entry("threat-model", 6),
                    Map.entry("incident", 9), Map.entry("policy", 3), Map.entry("isms-scope", 1), Map.entry("audit-report", 2),
                    Map.entry("management-review", 2), Map.entry("risk", 8), Map.entry("note", 9), Map.entry("minutes", 2),
                    Map.entry("supplier-questionnaire", 0), Map.entry("supplier-review", 0)), counts);
        }

        @Test
        @DisplayName("has the active version and the draft of the register: only the custom categories are active, only test-note has a draft")
        void shouldHaveTheActiveVersionAndTheDraft() {
            var rows = byId(data("admin-categories.json").path("categories"));
            var active = Map.of("test-note", "6d1e8b3", "meeting-minutes", "2fa7c04", "supplier-assessment", "b07e5d9");
            for (String id : IDS) {
                var row = rows.get(id);
                if (active.containsKey(id)) {
                    assertEquals(active.get(id), row.path("active").path("commit").asText(), id);
                    assertEquals(PersonIds.ALEX_EXAMPLE, row.path("active").path("by").path("pseudonym").asText(), id);
                } else {
                    assertTrue(row.path("active").isNull(), id);
                }
                assertEquals("test-note".equals(id), !row.path("draft").isNull(), id);
            }
            assertEquals("2026-11-25T17:20:00Z", rows.get("test-note").path("draft").path("at").asText());
            assertEquals(1, rows.get("test-note").path("draft").size(), "the list names the time of the draft only");
        }

        @Test
        @DisplayName("is the same for a configuration administrator without any draft, and for the empty installation the four delivered categories off")
        void shouldHaveTheOtherLists() {
            var original = data("admin-categories.json").path("categories");
            var admin = data("admin-categories-config-admin.json").path("categories");
            assertEquals(original.size(), admin.size());
            for (int i = 0; i < original.size(); i++) {
                var expected = original.get(i).deepCopy();
                ((ObjectNode) expected).putNull("draft");
                assertEquals(expected, admin.get(i), original.get(i).path("id").asText());
            }
            var delivered = list(data("admin-categories-delivered.json").path("categories"));
            assertEquals(DELIVERED, delivered.stream().map(row -> row.path("id").asText()).toList());
            for (var row : delivered) {
                assertFalse(row.path("enabled").asBoolean());
                assertTrue(row.path("active").isNull() && row.path("draft").isNull());
                list(row.path("kinds")).forEach(kind -> assertEquals(0, kind.path("documents").asInt()));
            }
            assertEquals(switchedOn(data("admin-configuration.json")), new TreeSet<>(list(original).stream()
                    .filter(row -> row.path("enabled").asBoolean()).map(row -> row.path("id").asText()).toList()));
        }
    }

    @Nested
    @DisplayName("the definitions")
    class TheDefinitions {

        @Test
        @DisplayName("repeat the row of the list, with the history of the activations (none for a delivered category)")
        void shouldRepeatTheRow() {
            var rows = byId(data("admin-categories.json").path("categories"));
            for (String id : IDS) {
                var definition = data("admin-category-" + id + ".json");
                var row = rows.get(id);
                for (String member : List.of("id", "origin", "enabled", "kinds", "active")) {
                    assertEquals(row.path(member), definition.path(member), id + "." + member);
                }
                var history = list(definition.path("history"));
                if (DELIVERED.contains(id)) {
                    assertTrue(history.isEmpty(), id);
                } else {
                    assertFalse(history.isEmpty(), id);
                    assertEquals(row.path("active").path("commit"), history.getFirst().path("commit"), "the newest activation is the active version");
                    history.forEach(entry -> assertTrue(HEX7.matcher(entry.path("commit").asText()).matches()));
                }
            }
            assertEquals(2, data("admin-category-test-note.json").path("history").size());
            assertEquals(List.of("Activated version 2", "Activated version 1"),
                    list(data("admin-category-test-note.json").path("history")).stream().map(h -> h.path("summary").asText()).toList());
            assertEquals("base", fieldNames(data("admin-category-test-note.json").path("draft")).get(1));
            assertEquals("6d1e8b3", data("admin-category-test-note.json").path("draft").path("base").asText());
            assertTrue(data("admin-category-meeting-minutes.json").path("draft").isNull());
        }

        @Test
        @DisplayName("hold files that parse, are unique by path, match the pattern of the register and name a document type of the category")
        void shouldHoldWellFormedFiles() {
            for (String id : IDS) {
                var definition = data("admin-category-" + id + ".json");
                var files = filesOf(definition);
                var kinds = KINDS.get(id).stream().map(k -> k.getFirst()).toList();
                var prefix = "category-" + id + ": ";
                for (var file : files.values()) {
                    String path = file.path("path").asText();
                    assertTrue(FILE_PATH.matcher(path).matches(), prefix + path);
                    assertTrue(List.of("category", "kinds", "schema", "workflow", "template", "recipe", "messages").contains(file.path("type").asText()),
                            prefix + path);
                    if (file.has("kind")) {
                        assertTrue(kinds.contains(file.path("kind").asText()), prefix + path);
                        assertTrue(path.startsWith(file.path("kind").asText() + "/"), prefix + path);
                    }
                    if (path.endsWith(".json")) {
                        assertTrue(parse(file.path("content").asText()).isObject(), prefix + path);
                    }
                    if (path.endsWith(".properties")) {
                        assertFalse(properties(file.path("content").asText()).isEmpty(), prefix + path);
                    }
                }
                var layout = new ArrayList<>(List.of("category.yaml", "kinds.yaml"));
                for (String kind : kinds) {
                    layout.add(kind + "/schema.json");
                    layout.add(kind + "/workflow.yaml");
                    if (files.containsKey(kind + "/template.adoc")) {
                        layout.add(kind + "/template.adoc");
                    }
                }
                if ("threat-models".equals(id)) {
                    layout.addAll(List.of("recipes/quick-start.yaml", "recipes/stride.yaml"));
                }
                layout.addAll(List.of("messages_en.properties", "messages_de.properties"));
                assertEquals(layout, new ArrayList<>(files.keySet()), prefix + "the order of the layout");
                assertEquals(properties(files.get("messages_en.properties").path("content").asText()).keySet(),
                        properties(files.get("messages_de.properties").path("content").asText()).keySet(), prefix + "both languages hold the same keys");
                assertEquals("en", files.get("messages_en.properties").path("language").asText());
                assertEquals("de", files.get("messages_de.properties").path("language").asText());
            }
        }

        @Test
        @DisplayName("name the document types and repositories of the row in kinds.yaml, and the id in category.yaml")
        void shouldNameTheKinds() {
            for (String id : IDS) {
                var files = filesOf(data("admin-category-" + id + ".json"));
                String kindsText = files.get("kinds.yaml").path("content").asText();
                List<String> ids = new ArrayList<>();
                List<String> repositories = new ArrayList<>();
                var idPattern = Pattern.compile("(?m)^  - id: (.+)$");
                var repositoryPattern = Pattern.compile("(?m)^    repository: (.+)$");
                idPattern.matcher(kindsText).results().forEach(match -> ids.add(match.group(1)));
                repositoryPattern.matcher(kindsText).results().forEach(match -> repositories.add(match.group(1)));
                assertEquals(KINDS.get(id).stream().map(k -> k.getFirst()).toList(), ids, id);
                assertEquals(KINDS.get(id).stream().map(k -> k.get(1)).toList(), repositories, id);
                for (var kind : KINDS.get(id)) {
                    assertEquals(!kind.get(2).isEmpty(), kindsText.contains("requires: [" + kind.get(2) + "]"), id + " " + kind.getFirst());
                }
                assertEquals("id: " + id + "\nrequires: {}\n", files.get("category.yaml").path("content").asText());
            }
        }

        @Test
        @DisplayName("carry the schemas of the fixtures: isms, threat models, incident reports, meeting minutes and the active test note")
        void shouldCarryTheSchemasOfTheFixtures() {
            for (String id : List.of("isms", "threat-models", "incident-reports", "meeting-minutes", "test-note")) {
                var fixture = data("categories-" + id + "-schema.json");
                var files = filesOf("test-note".equals(id) ? data("admin-category-test-note-active.json") : data("admin-category-" + id + ".json"));
                for (var kind : fixture.path("kinds")) {
                    assertEquals(kind.path("schema"), parse(files.get(kind.path("id").asText() + "/schema.json").path("content").asText()),
                            id + "/" + kind.path("id").asText());
                }
            }
            // the schemas written for samm and supplier-assessment hold what the table needs: a title or a supplier, a gdr-link, an enum
            assertEquals(List.of("title", "subject", "description"), fieldNames(parse(filesOf(data("admin-category-samm.json"))
                    .get("scope/schema.json").path("content").asText()).path("properties")));
            assertEquals(List.of("accepted", "follow-up", "rejected"), texts(parse(filesOf(data("admin-category-supplier-assessment.json"))
                    .get("supplier-review/schema.json").path("content").asText()).path("properties").path("verdict").path("enum")));
        }

        @Test
        @DisplayName("deliver the incident definition with catalog references for severity, response kind, channel, recipient and root-cause category, not enums")
        void shouldDeliverTheIncidentCatalogReferences() {
            // Arrange
            var properties = parse(filesOf(data("admin-category-incident-reports.json")).get("incident/schema.json")
                    .path("content").asText()).path("properties");
            var notifications = properties.path("notifications").path("properties");
            Map<String, JsonNode> fields = new LinkedHashMap<>();
            fields.put("severity", properties.path("triage").path("properties").path("severity"));
            fields.put("kind", properties.path("response").path("properties").path("actions").path("items").path("properties").path("kind"));
            fields.put("category", properties.path("review").path("properties").path("root-causes").path("items").path("properties").path("category"));
            notifications.properties().forEach(notice -> {
                var noticeProperties = notice.getValue().has("items") ? notice.getValue().path("items").path("properties")
                        : notice.getValue().path("properties");
                if (noticeProperties.has("channel")) {
                    fields.put(notice.getKey() + "/channel", noticeProperties.path("channel"));
                    fields.put(notice.getKey() + "/recipient", noticeProperties.path("recipient"));
                }
            });
            Map<String, String> catalogs = Map.of("severity", "incident-severity", "kind", "response-action",
                    "category", "root-cause-category", "channel", "notification-channel", "recipient", "external");
            // Act and Assert
            assertTrue(fields.size() > 3, "no notice with a channel: " + fields.keySet());
            fields.forEach((field, property) -> assertAll(field,
                    () -> assertFalse(property.isMissingNode(), "the property is missing"),
                    () -> assertFalse(property.has("enum"), "a fixed enum is left"),
                    () -> assertEquals("gdr-link", property.path("format").asText()),
                    () -> assertEquals(List.of(catalogs.get(field.substring(field.lastIndexOf('/') + 1))),
                            texts(property.path("gdr-catalogs")))));
        }

        @Test
        @DisplayName("hold a workflow whose transitions carry the right and the step-up of the release, and a template whose placeholders are fields")
        void shouldHoldTheWorkflowsAndTemplates() {
            for (String id : IDS) {
                var files = filesOf(data("admin-category-" + id + ".json"));
                for (var kind : KINDS.get(id)) {
                    String workflow = files.get(kind.getFirst() + "/workflow.yaml").path("content").asText();
                    assertTrue(workflow.contains("right: approve\n    step-up: true"), id + " releases with approve and the step-up");
                    assertEquals(!"samm".equals(id), workflow.contains("right: edit"), id + ": samm is released once, without a submit");
                    var template = files.get(kind.getFirst() + "/template.adoc");
                    if (template != null) {
                        var properties = parse(files.get(kind.getFirst() + "/schema.json").path("content").asText()).path("properties");
                        Pattern.compile("\\{\\{([^}]+)}}").matcher(template.path("content").asText()).results().forEach(match ->
                                assertTrue(properties.has(match.group(1).split("\\.")[0]), id + " " + match.group(1)));
                    }
                }
            }
        }

        @Test
        @DisplayName("hold the two recipes of the mock in threat-models, and the texts of the fixture categories in test-note and meeting-minutes")
        void shouldHoldTheRecipesAndTheFixtureMessages() {
            var recipes = filesOf(data("admin-category-threat-models.json"));
            assertEquals("recipe", recipes.get("recipes/stride.yaml").path("type").asText());
            assertTrue(recipes.get("recipes/stride.yaml").path("content").asText().startsWith("id: stride\n"));
            assertTrue(recipes.get("recipes/quick-start.yaml").path("content").asText().startsWith("id: quick-start\n"));
            for (String language : List.of("en", "de")) {
                var fixture = properties(MessagesFile.read("messages_" + language + ".properties"));
                for (String id : List.of("test-note", "meeting-minutes")) {
                    var own = properties(filesOf(data("admin-category-" + id + ".json")).get("messages_" + language + ".properties").path("content").asText());
                    var expected = new TreeSet<String>();
                    fixture.keySet().stream().filter(key -> key.startsWith("category." + id + ".")).forEach(expected::add);
                    var actual = new TreeSet<>(own.keySet());
                    if ("test-note".equals(id)) {
                        actual.removeAll(List.of("category.test-note.note.field.priority", "category.test-note.note.field.status.option.decided"));
                    }
                    assertEquals(expected, actual, id + " " + language);
                    expected.forEach(key -> assertEquals(fixture.get(key), own.get(key), key));
                }
                // The category that is only listed has its names in the catalogue, so that the list says them in both languages.
                var supplier = properties(filesOf(data("admin-category-supplier-assessment.json")).get("messages_" + language + ".properties").path("content").asText());
                for (String key : List.of("category.supplier-assessment.name", "category.supplier-assessment.supplier-questionnaire.name",
                        "category.supplier-assessment.supplier-review.name")) {
                    assertEquals(supplier.get(key), fixture.get(key), key + " " + language);
                }
            }
        }
    }

    @Nested
    @DisplayName("the draft of test-note")
    class TheDraft {

        @Test
        @DisplayName("differs from the active files exactly by the diff: three files, with two, two and three changes")
        void shouldDifferByTheDiff() {
            var active = filesOf(data("admin-category-test-note-active.json"));
            var draft = filesOf(data("admin-category-test-note.json"));
            var diff = data("admin-category-test-note-diff.json");
            var sections = diffFiles(active, draft);
            assertAll(
                    () -> assertEquals(sections, diff.path("sections")),
                    () -> assertEquals(List.of("messages_de.properties", "messages_en.properties", "note/schema.json"),
                            list(diff.path("sections")).stream().map(s -> s.path("part").asText()).toList()),
                    () -> assertEquals(List.of(2, 2, 3), list(diff.path("sections")).stream().map(s -> s.path("changes").size()).toList()),
                    () -> assertEquals("test-note", diff.path("category").asText()),
                    () -> assertEquals("6d1e8b3", diff.path("from").asText()),
                    () -> assertEquals("draft", diff.path("to").asText()));
        }

        @Test
        @DisplayName("renames agreed to decided and adds a mandatory priority; the active version is the one the notes use")
        void shouldRenameTheStatus() {
            var draft = parse(filesOf(data("admin-category-test-note.json")).get("note/schema.json").path("content").asText());
            var active = parse(filesOf(data("admin-category-test-note-active.json")).get("note/schema.json").path("content").asText());
            assertEquals(List.of("open", "decided", "dropped"), texts(draft.path("properties").path("status").path("enum")));
            assertEquals(List.of("open", "agreed", "dropped"), texts(active.path("properties").path("status").path("enum")));
            assertEquals(List.of("title", "noted", "status", "priority"), texts(draft.path("required")));
            assertEquals(data("categories-test-note-schema.json").path("kinds").get(0).path("schema"), active);
            assertTrue(data("admin-category-test-note-active.json").path("draft").isNull());
        }

        @Test
        @DisplayName("fails nine saved notes by one in review and two released, as the notes of documents-test-notes say")
        void shouldReportTheCompatibility() {
            var report = data("admin-category-test-note-compatibility.json");
            var kind = report.path("kinds").get(0);
            var schema = parse(filesOf(data("admin-category-test-note.json")).get("note/schema.json").path("content").asText());
            List<String> failing = new ArrayList<>();
            List<String> released = new ArrayList<>();
            int checked = 0;
            var failingRows = list(kind.path("failing"));
            var releasedRows = list(kind.path("released"));
            for (var note : data("documents-test-notes.json").path("documents")) {
                checked++;
                var errors = saveErrors(schema, noteValue(note.path("id").asText()));
                if (errors.isEmpty()) {
                    continue;
                }
                ("released".equals(note.path("state").asText()) ? released : failing).add(note.path("id").asText());
                var rows = "released".equals(note.path("state").asText()) ? releasedRows : failingRows;
                var row = rows.stream().filter(r -> r.path("id").asText().equals(note.path("id").asText())).findFirst().orElseThrow();
                assertAll(note.path("title").asText(),
                        () -> assertEquals(note.path("title"), row.path("title")),
                        () -> assertEquals(note.path("state"), row.path("state")),
                        () -> assertEquals(note.path("version"), row.path("version")),
                        () -> assertEquals(note.path("address"), row.path("address")),
                        () -> assertEquals(errors, list(row.path("errors")).stream()
                                .map(e -> e.path("pointer").asText() + ":" + e.path("code").asText()).toList()),
                        () -> assertTrue(list(row.path("errors")).stream().allMatch(e -> "data".equals(e.path("part").asText()))));
            }
            final int total = checked;
            assertAll(
                    () -> assertEquals(9, total),
                    () -> assertEquals(total, kind.path("checked").asInt()),
                    () -> assertEquals(failing, list(kind.path("failing")).stream().map(r -> r.path("id").asText()).toList()),
                    () -> assertEquals(released.stream().sorted().toList(), list(kind.path("released")).stream().map(r -> r.path("id").asText()).sorted().toList()),
                    () -> assertEquals(1, kind.path("failingTotal").asInt()),
                    () -> assertEquals(2, kind.path("releasedTotal").asInt()),
                    () -> assertEquals(List.of("Access review cadence"), list(kind.path("failing")).stream().map(r -> r.path("title").asText()).toList()),
                    () -> assertEquals(List.of("Key rotation, decision of 24 November", "Vendor onboarding questions"),
                            list(kind.path("released")).stream().map(r -> r.path("title").asText()).sorted().toList()),
                    () -> assertEquals("note", kind.path("id").asText()),
                    () -> assertEquals("test-notes", kind.path("repository").asText()),
                    () -> assertEquals("2026-11-25T17:20:00Z", report.path("draft").path("at").asText()),
                    () -> assertEquals("6d1e8b3", report.path("base").asText()),
                    () -> assertNotNull(kind));
        }
    }

    /** The messages of the mock, read from the class path like the engine does. */
    static final class MessagesFile {
        private MessagesFile() {
        }

        static String read(String name) {
            try (var stream = CategoryAdminTest.class.getClassLoader().getResourceAsStream("scenarios/messages/" + name)) {
                return new String(Objects.requireNonNull(stream).readAllBytes(), StandardCharsets.UTF_8);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
    }
}
