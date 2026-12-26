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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static de.cuioss.notary.audit.mock.CategoryAdminTest.DELIVERED;
import static de.cuioss.notary.audit.mock.CategoryAdminTest.IDS;
import static de.cuioss.notary.audit.mock.CategoryAdminTest.KINDS;
import static de.cuioss.notary.audit.mock.IncidentFixtures.data;
import static de.cuioss.notary.audit.mock.IsmsTest.fieldNames;
import static de.cuioss.notary.audit.mock.IsmsTest.list;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The configuration of the administration (doc/specification/rest-api.adoc, <em>The Configuration, the Shape of the Form</em>,
 * <em>Reading the Configuration</em>, <em>The History and the Differences</em>, <em>Expired Repositories</em>): the schema of the form,
 * the reads, the history of {@code audit-notary.yaml} with the diff of every commit, and the repositories whose retention has ended.
 * The fixtures are static: this class recomputes every derived figure and fails when a file drifts (the profiles answer the files:
 * {@link ProfilesTest}).
 */
@DisplayName("The configuration of the administration")
class ConfigurationAdminTest {

    static final LocalDate TODAY = LocalDate.parse("2026-11-26");
    static final List<String> COMMITS = List.of("0b9d2e4", "5a7c1f3", "c91e6d2", "7c3a9d1", "b82f0e5", "d41c7a9");
    static final String HEAD = "d41c7a9";
    private static final Path REGISTER = Path.of("../doc/specification/rest-api.adoc");
    private static final Pattern PERIOD_YEARS = Pattern.compile("P(\\d+)Y");

    // ------------------------------------------------------------------------------------------------ the schema of the form
    /** The first JSON block under {@code [#_configuration_shape]} of the register. */
    static JsonNode registerSchema() {
        try {
            String text = Files.readString(REGISTER);
            int start = text.indexOf("[#_configuration_shape]");
            assertTrue(start > 0, "the register has no [#_configuration_shape]");
            var matcher = Pattern.compile("\\[source,json]\\n----\\n(.*?)\\n----", Pattern.DOTALL).matcher(text).region(start, text.length());
            assertTrue(matcher.find());
            return MockClient.MAPPER.readTree(matcher.group(1));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * The schema of a read: the file with the three enumerations replaced by the ids that exist, the two of
     * {@code categories} and the one of {@code rail.groups[].entries}.
     */
    static JsonNode withEnumerations(JsonNode placeholder, List<String> categories) {
        var schema = placeholder.deepCopy();
        var item = schema.path("properties").path("categories").path("items").path("properties");
        var categoryIds = (ObjectNode) item.path("id");
        var kindIds = (ObjectNode) item.path("exclude-kinds").path("items");
        var railEntries = (ObjectNode) schema.path("properties").path("rail").path("properties").path("groups").path("items")
                .path("properties").path("entries").path("items");
        categoryIds.set("enum", array(categories));
        kindIds.set("enum", array(categories.stream().flatMap(id -> KINDS.get(id).stream().map(kind -> kind.getFirst())).toList()));
        railEntries.set("enum", array(categories));
        return schema;
    }

    private static ArrayNode array(List<String> values) {
        var array = JsonNodeFactory.instance.arrayNode();
        values.forEach(array::add);
        return array;
    }

    // ---------------------------------------------------------------------------------------------- the small validator
    /** The violations of a value against a schema, as {@code pointer:CODE}; the keywords the schema uses. */
    static List<String> violations(JsonNode schema, JsonNode value) {
        List<String> found = new ArrayList<>();
        validate(schema, schema, value, "", found);
        return found;
    }

    private static void validate(JsonNode root, JsonNode schema, JsonNode value, String pointer, List<String> found) {
        if (schema.has("$ref")) {
            JsonNode target = root;
            for (String part : schema.path("$ref").asText().substring(2).split("/")) {
                target = target.path(part);
            }
            validate(root, target, value, pointer, found);
            return;
        }
        switch (schema.path("type").asText()) {
            case "object" -> {
                if (!value.isObject()) {
                    found.add(pointer + ":TYPE");
                    return;
                }
                schema.path("required").forEach(name -> {
                    if (!value.has(name.asText())) {
                        found.add(pointer + "/" + name.asText() + ":REQUIRED");
                    }
                });
                value.fields().forEachRemaining(entry -> {
                    var property = schema.path("properties").path(entry.getKey());
                    if (property.isMissingNode()) {
                        // additionalProperties: false of the schema (Draft 2020-12); an open object admits any other key
                        if (schema.path("additionalProperties").isBoolean() && !schema.path("additionalProperties").asBoolean()) {
                            found.add(pointer + "/" + entry.getKey() + ":UNKNOWN_PROPERTY");
                        }
                    } else {
                        validate(root, property, entry.getValue(), pointer + "/" + entry.getKey(), found);
                    }
                });
            }
            case "array" -> {
                if (!value.isArray()) {
                    found.add(pointer + ":TYPE");
                    return;
                }
                if (schema.has("minItems") && value.size() < schema.path("minItems").asInt()) {
                    found.add(pointer + ":MIN_ITEMS");
                }
                if (schema.has("maxItems") && value.size() > schema.path("maxItems").asInt()) {
                    found.add(pointer + ":MAX_ITEMS");
                }
                if (schema.path("uniqueItems").asBoolean() && new HashSet<>(list(value)).size() != value.size()) {
                    found.add(pointer + ":UNIQUE_ITEMS");
                }
                for (int i = 0; i < value.size(); i++) {
                    validate(root, schema.path("items"), value.get(i), pointer + "/" + i, found);
                }
            }
            case "string" -> {
                if (!value.isTextual()) {
                    found.add(pointer + ":TYPE");
                    return;
                }
                String text = value.asText();
                if (schema.has("enum") && !list(schema.path("enum")).contains(value)) {
                    found.add(pointer + ":ENUM");
                }
                if (schema.has("minLength") && text.length() < schema.path("minLength").asInt()) {
                    found.add(pointer + ":MIN_LENGTH");
                }
                if (schema.has("maxLength") && text.length() > schema.path("maxLength").asInt()) {
                    found.add(pointer + ":MAX_LENGTH");
                }
                if (schema.has("pattern") && !Pattern.compile(schema.path("pattern").asText()).matcher(text).find()) {
                    found.add(pointer + ":PATTERN");
                }
            }
            case "integer" -> {
                if (!isInteger(value)) {
                    found.add(pointer + ":TYPE");
                    return;
                }
                if (schema.has("minimum") && value.asLong() < schema.path("minimum").asLong()) {
                    found.add(pointer + ":MINIMUM");
                }
                if (schema.has("maximum") && value.asLong() > schema.path("maximum").asLong()) {
                    found.add(pointer + ":MAXIMUM");
                }
            }
            case "boolean" -> {
                if (!value.isBoolean()) {
                    found.add(pointer + ":TYPE");
                }
            }
            default -> throw new AssertionError("a type the validator does not know: " + schema);
        }
    }

    /** Draft 2020-12: an integer is a number without a fractional part, so {@code 3.0} is one and {@code 3.5} is not. */
    static boolean isInteger(JsonNode value) {
        return value.isIntegralNumber()
                || value.isNumber() && Double.isFinite(value.asDouble()) && value.decimalValue().stripTrailingZeros().scale() <= 0;
    }

    /** The value at a pointer of a commit's parent, {@code null} for a key that does not exist (an addition). */
    static JsonNode before(JsonNode parent, String pointer) {
        var node = parent.at(pointer);
        return node.isMissingNode() ? JsonNodeFactory.instance.nullNode() : node;
    }

    /** Every {@code before} of a diff is what the parent held at the pointer. */
    static void assertBeforeMatchesParent(String commit, JsonNode parent, JsonNode diff) {
        for (var section : diff.path("sections")) {
            for (var change : section.path("changes")) {
                assertEquals(before(parent, change.path("pointer").asText()), change.path("before"),
                        commit + " " + change.path("pointer").asText() + ": before is the value of the parent");
            }
        }
    }

    /** The value of any commit whose diff is a file: the value of its parent (the diff's {@code from}) with its changes applied. */
    static JsonNode valueOfCommit(String commit) {
        var diff = diff(commit);
        JsonNode parent = diff.path("from").isNull() ? MockClient.MAPPER.createObjectNode() : valueOfCommit(diff.path("from").asText());
        return apply(parent, diff);
    }

    // --------------------------------------------------------------------------------------------------- diffs and history
    static int changeCount(JsonNode diff) {
        int count = 0;
        for (var section : diff.path("sections")) {
            count += section.path("changes").size();
        }
        return count;
    }

    /** The value of a commit: the value of its parent with the changes of its diff (an after of {@code null} removes the key). */
    static JsonNode apply(JsonNode parent, JsonNode diff) {
        var value = parent.deepCopy();
        for (var section : diff.path("sections")) {
            for (var change : section.path("changes")) {
                String[] path = change.path("pointer").asText().substring(1).split("/");
                JsonNode node = value;
                for (int i = 0; i < path.length - 1; i++) {
                    if (!node.has(path[i])) {
                        ((ObjectNode) node).putObject(path[i]);
                    }
                    node = node.get(path[i]);
                }
                var after = change.path("after");
                if (after.isNull()) {
                    ((ObjectNode) node).remove(path[path.length - 1]);
                } else {
                    ((ObjectNode) node).set(path[path.length - 1], after);
                }
            }
        }
        return value;
    }

    static JsonNode diff(String commit) {
        return data("admin-configuration-diff-" + commit + ".json");
    }

    /** The value of a commit of the six: the changes of the diffs applied one after the other. */
    static JsonNode valueOf(String commit) {
        JsonNode value = MockClient.MAPPER.createObjectNode();
        for (String each : COMMITS) {
            value = apply(value, diff(each));
            if (each.equals(commit)) {
                return value;
            }
        }
        throw new AssertionError(commit);
    }

    static Set<String> aliases(JsonNode value) {
        Set<String> aliases = new TreeSet<>();
        value.path("repositories").forEach(entry -> aliases.add(entry.path("alias").asText()));
        return aliases;
    }

    /**
     * The ids the schema of a read offers for the list of the categories that have no entry in the value's list. A missing
     * entry is no switch: the specification refuses a configuration without an entry for a module of the release or for a
     * document category (doc/specification/configuration.adoc, the setting {@code categories}, and AUN-CONF-1), so a
     * category that is off keeps its entry, marked {@code off}.
     */
    static List<String> categoriesWithoutEntry(JsonNode read) {
        var entries = read.path("value").path("categories").findValuesAsText("id");
        return list(read.path("schema").path("properties").path("categories").path("items").path("properties").path("id").path("enum"))
                .stream().map(JsonNode::asText).filter(id -> !entries.contains(id)).toList();
    }

    /** The ids of the entries of a value's list of the categories that are not marked off. */
    static List<String> switchedOn(JsonNode value) {
        return list(value.path("categories")).stream().filter(entry -> !entry.path("off").asBoolean())
                .map(entry -> entry.path("id").asText()).toList();
    }

    /**
     * The reads of the configuration among the data files: every {@code admin-configuration*.json} that holds a value of
     * its own. The value of an empty installation is the empty object and is no such read. The list of categories is not
     * asked for here: a read whose value has lost it is still found, so that the check of its entries reports it.
     */
    static List<String> readsWithAValue() {
        try (var files = Files.list(Path.of("src/main/resources/scenarios/data"))) {
            return files.map(file -> file.getFileName().toString())
                    .filter(name -> name.startsWith("admin-configuration") && name.endsWith(".json"))
                    .filter(name -> !data(name).path("value").isEmpty()).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The checks every read has to pass, whatever its state: the value is valid, and what it names exists. */
    static void assertConsistentRead(String file, List<String> installed) {
        var read = data(file);
        var value = read.path("value");
        var served = list(read.path("repositories")).stream().map(r -> r.path("alias").asText()).toList();
        var existing = new ArrayList<String>();
        value.path("categories").forEach(entry -> existing.add(entry.path("id").asText()));
        assertAll(file,
                () -> assertEquals(withEnumerations(data("admin-configuration-schema.json"), installed), read.path("schema")),
                () -> assertEquals(List.of(), violations(read.path("schema"), value)),
                () -> assertTrue(installed.containsAll(existing), "a switch names a category that exists"),
                () -> assertEquals(switchedOn(value), list(value.path("rail").path("groups")).stream()
                                .flatMap(group -> list(group.path("entries")).stream()).map(JsonNode::asText).toList(),
                        "the rail lists every element that is switched on, each once"),
                () -> assertEquals(new ArrayList<>(value.path("repositories").findValuesAsText("alias")), served,
                        "one served entry per repository of the value, in its order"),
                () -> assertTrue(list(value.path("rights")).stream().allMatch(row -> aliases(value).contains(row.path("repository").asText())
                        || ("configuration".equals(row.path("repository").asText())
                        && List.of("administer-categories").equals(list(row.path("actions")).stream().map(JsonNode::asText).toList())))),
                () -> assertTrue(fieldNames(value).stream().allMatch(key -> data("admin-configuration-schema.json").path("properties").has(key))));
    }

    // ------------------------------------------------------------------------------------------------------------------ tests
    @Nested
    @DisplayName("the schema of the form")
    class TheSchema {

        @Test
        @DisplayName("is the block of the register, parses, and holds every property of the configuration")
        void shouldBeTheBlockOfTheRegister() {
            var schema = data("admin-configuration-schema.json");
            assertAll(
                    () -> assertEquals(registerSchema(), schema),
                    () -> assertEquals("https://json-schema.org/draft/2020-12/schema", schema.path("$schema").asText()),
                    () -> assertEquals(List.of("repositories", "rights", "categories", "rail", "step-up", "save", "drafts", "fetch", "anchor", "mcp",
                            "web", "directory", "content-language"), fieldNames(schema.path("properties"))),
                    () -> assertEquals(SammModelVariantsTest.CONTENT_LANGUAGES, list(schema.path("properties")
                                    .path("content-language").path("enum")).stream().map(JsonNode::asText).toList(),
                            "the fixed list of languages"),
                    () -> assertFalse(schema.has("required"), "no key is required"),
                    () -> assertEquals("<category ids>", schema.path("properties").path("categories").path("items").path("properties")
                            .path("id").path("enum").get(0).asText()),
                    () -> assertEquals("<document type ids>", schema.path("properties").path("categories").path("items").path("properties")
                            .path("exclude-kinds").path("items").path("enum").get(0).asText()),
                    () -> assertEquals("<category ids>", schema.path("properties").path("rail").path("properties").path("groups")
                            .path("items").path("properties").path("entries").path("items").path("enum").get(0).asText()));
        }

        @Test
        @DisplayName("is the schema of every read with the two enumerations replaced by the categories and document types that exist")
        void shouldBeTheSchemaOfTheReads() {
            var placeholder = data("admin-configuration-schema.json");
            for (String file : List.of("admin-configuration.json", "admin-configuration-empty.json")) {
                var schema = data(file).path("schema");
                var expected = withEnumerations(placeholder, "admin-configuration.json".equals(file) ? IDS : DELIVERED);
                assertEquals(expected, schema, file);
                var differing = new ArrayList<String>();
                collectDifferences(placeholder, schema, "", differing);
                assertEquals(List.of("/properties/categories/items/properties/id/enum", "/properties/categories/items/properties/exclude-kinds/items/enum",
                                "/properties/rail/properties/groups/items/properties/entries/items/enum"),
                        differing, file + ": the three enumerations are the only difference");
            }
        }

        @Test
        @DisplayName("takes the category and document type ids of a read from the list of the categories of the same profile")
        void shouldOfferTheCategoriesOfTheList() {
            for (var pair : List.of(List.of("admin-configuration.json", "admin-categories-config-admin.json"),
                    List.of("admin-configuration-empty.json", "admin-categories-delivered.json"),
                    List.of("admin-configuration-first.json", "admin-categories-first.json"),
                    List.of("admin-configuration-saved.json", "admin-categories-saved.json"))) {
                var rows = list(data(pair.get(1)).path("categories"));
                var ids = rows.stream().map(row -> row.path("id").asText()).toList();
                var kinds = rows.stream().flatMap(row -> list(row.path("kinds")).stream()).map(kind -> kind.path("id").asText()).toList();
                var item = data(pair.getFirst()).path("schema").path("properties").path("categories").path("items").path("properties");
                var railEntries = data(pair.getFirst()).path("schema").path("properties").path("rail").path("properties").path("groups")
                        .path("items").path("properties").path("entries").path("items");
                assertAll(pair.toString(),
                        () -> assertEquals(ids, list(item.path("id").path("enum")).stream().map(JsonNode::asText).toList()),
                        () -> assertEquals(ids, list(railEntries.path("enum")).stream().map(JsonNode::asText).toList()),
                        () -> assertEquals(kinds, list(item.path("exclude-kinds").path("items").path("enum")).stream().map(JsonNode::asText).toList()));
            }
        }

        @Test
        @DisplayName("closes every object: application-version and a misspelled key are unknown properties, the empty value is valid")
        void shouldRefuseUnknownKeys() {
            var schema = withEnumerations(data("admin-configuration-schema.json"), IDS);
            var json = MockClient.MAPPER;
            assertAll(
                    () -> assertEquals(List.of(), violations(schema, json.createObjectNode())),
                    () -> assertEquals(List.of("/application-version:UNKNOWN_PROPERTY"), violations(schema, parse("{\"application-version\":\"0.2.0\"}"))),
                    () -> assertEquals(List.of("/web/session/idleTimeout:UNKNOWN_PROPERTY"),
                            violations(schema, parse("{\"web\":{\"session\":{\"idleTimeout\":\"PT1H\"}}}"))),
                    () -> assertEquals(List.of("/rights/0/action:UNKNOWN_PROPERTY"), violations(schema,
                            parse("{\"rights\":[{\"group\":\"g\",\"repository\":\"r\",\"actions\":[\"read\"],\"action\":\"read\"}]}"))));
            assertTrue(allObjectsAreClosed(schema, ""), "every object of the schema has additionalProperties: false");
        }

        private boolean allObjectsAreClosed(JsonNode node, String pointer) {
            if (node.isObject()) {
                if ("object".equals(node.path("type").asText()) && !(node.path("additionalProperties").isBoolean()
                        && !node.path("additionalProperties").asBoolean())) {
                    return false;
                }
                for (String key : fieldNames(node)) {
                    if (!allObjectsAreClosed(node.get(key), pointer + "/" + key)) {
                        return false;
                    }
                }
            }
            return true;
        }

        @Test
        @DisplayName("reads a period as a shape with an amount after P and after T: PT and P1DT fail, PT5M, P30D and unlimited pass")
        void shouldReadThePeriodAsAShape() {
            var schema = withEnumerations(data("admin-configuration-schema.json"), IDS);
            for (String valid : List.of("PT5M", "P30D", "P7Y", "P1DT2H", "PT0S", "P1Y2M3W4DT5H6M7S")) {
                assertEquals(List.of(), violations(schema, parse("{\"fetch\":{\"interval\":\"" + valid + "\"}}")), valid);
            }
            for (String invalid : List.of("PT", "P", "P1DT", "PT5", "P1", "5M", "")) {
                assertEquals(List.of("/fetch/interval:PATTERN"), violations(schema, parse("{\"fetch\":{\"interval\":\"" + invalid + "\"}}")), invalid);
            }
            String repository = "{\"repositories\":[{\"alias\":\"a\",\"remote\":\"https://git.example.org/a.git\",\"confidentiality\":\"restricted\",\"retention\":\"%s\"}]}";
            for (String valid : List.of("unlimited", "P10Y", "PT1H")) {
                assertEquals(List.of(), violations(schema, parse(repository.formatted(valid))), valid);
            }
            for (String invalid : List.of("PT", "P1DT", "forever", "P")) {
                assertEquals(List.of("/repositories/0/retention:PATTERN"), violations(schema, parse(repository.formatted(invalid))), invalid);
            }
        }

        @Test
        @DisplayName("takes an integer written with a decimal point (3.0), and refuses 3.5 as a type and 21 and 0 as the limits")
        void shouldTakeIntegersWithADecimalPoint() {
            var schema = withEnumerations(data("admin-configuration-schema.json"), IDS);
            assertAll(
                    () -> assertEquals(List.of(), violations(schema, parse("{\"save\":{\"max-attempts\":3}}"))),
                    () -> assertEquals(List.of(), violations(schema, parse("{\"save\":{\"max-attempts\":3.0}}"))),
                    () -> assertEquals(List.of("/save/max-attempts:TYPE"), violations(schema, parse("{\"save\":{\"max-attempts\":3.5}}"))),
                    () -> assertEquals(List.of("/save/max-attempts:MAXIMUM"), violations(schema, parse("{\"save\":{\"max-attempts\":21.0}}"))),
                    () -> assertEquals(List.of("/save/max-attempts:MINIMUM"), violations(schema, parse("{\"save\":{\"max-attempts\":0}}"))));
        }

        private JsonNode parse(String json) {
            try {
                return MockClient.MAPPER.readTree(json);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        private void collectDifferences(JsonNode a, JsonNode b, String pointer, List<String> differing) {
            if (a.isObject() && b.isObject()) {
                for (String key : fieldNames(a)) {
                    collectDifferences(a.get(key), b.path(key), pointer + "/" + key, differing);
                }
            } else if (!a.equals(b)) {
                differing.add(pointer);
            }
        }
    }

    @Nested
    @DisplayName("the reads")
    class TheReads {

        @Test
        @DisplayName("hold a valid value, whose switches, repositories and rights name what exists")
        void shouldBeConsistent() {
            assertConsistentRead("admin-configuration.json", IDS);
            assertConsistentRead("admin-configuration-empty.json", DELIVERED);
        }

        @Test
        @DisplayName("find the reads with a value among the data files, the applied one among them")
        void shouldFindTheReads() {
            var reads = readsWithAValue();
            assertAll(
                    () -> assertTrue(reads.contains("admin-configuration.json"), reads::toString),
                    () -> assertTrue(reads.containsAll(List.of("admin-configuration-first.json", "admin-configuration-saved.json",
                            "admin-configuration-rejected.json", "admin-configuration-pending.json")), reads::toString),
                    () -> assertFalse(reads.contains("admin-configuration-empty.json"), "an empty installation has no list yet"),
                    () -> assertFalse(reads.stream().anyMatch(name -> name.contains("-diff-") || name.contains("-history")
                            || name.endsWith("-schema.json")), "a diff, a history and the schema hold no value"));
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.ConfigurationAdminTest#readsWithAValue")
        @DisplayName("have an entry for every category their schema offers: a category that is off keeps its entry, marked off")
        void shouldHaveAnEntryForEveryCategory(String file) {
            var read = data(file);
            var offered = list(read.path("schema").path("properties").path("categories").path("items").path("properties").path("id")
                    .path("enum"));
            assertAll(file,
                    () -> assertTrue(offered.size() >= 4, "the schema offers the four modules at least"),
                    () -> assertEquals(List.of(), categoriesWithoutEntry(read)),
                    () -> assertEquals(offered.size(), read.path("value").path("categories").size(), "and one entry each"));
        }

        @ParameterizedTest(name = "without {0}")
        @ValueSource(strings = {"samm", "isms", "test-note", "meeting-minutes", "supplier-assessment"})
        @DisplayName("name the category whose entry is missing from the applied value")
        void shouldNameAMissingEntry(String id) {
            var read = data("admin-configuration.json").deepCopy();
            var entries = (ArrayNode) read.path("value").path("categories");
            for (int i = entries.size() - 1; i >= 0; i--) {
                if (id.equals(entries.get(i).path("id").asText())) {
                    entries.remove(i);
                }
            }

            assertEquals(List.of(id), categoriesWithoutEntry(read));
        }

        @Test
        @DisplayName("mark each entry by what the list of the categories of the same profile serves: on where it is enabled, off where it is not")
        void shouldMarkTheEntriesAsTheListServesThem() {
            for (var pair : List.of(List.of("admin-configuration.json", "admin-categories-config-admin.json"),
                    List.of("admin-configuration.json", "admin-categories.json"),
                    List.of("admin-configuration-first.json", "admin-categories-first.json"),
                    List.of("admin-configuration-saved.json", "admin-categories-saved.json"))) {
                var rows = list(data(pair.get(1)).path("categories"));
                var enabled = rows.stream().filter(row -> row.path("enabled").asBoolean()).map(row -> row.path("id").asText()).toList();
                var value = data(pair.getFirst()).path("value");
                assertAll(pair.toString(),
                        () -> assertEquals(enabled, switchedOn(value)),
                        () -> assertEquals(rows.stream().map(row -> row.path("id").asText()).toList(),
                                value.path("categories").findValuesAsText("id"), "one entry per category of the list, in its order"));
            }
        }

        @Test
        @DisplayName("keep meeting-minutes and supplier-assessment in the applied value, both marked off as the scenarios serve them")
        void shouldKeepTheTwoCategoriesThatAreOff() {
            var entries = list(data("admin-configuration.json").path("value").path("categories"));

            assertEquals(List.of("{\"id\":\"meeting-minutes\",\"off\":true}", "{\"id\":\"supplier-assessment\",\"off\":true}"),
                    entries.stream().filter(entry -> entry.path("off").asBoolean()).map(JsonNode::toString).toList());
        }

        @Test
        @DisplayName("switch on the categories the list says are enabled, thirteen repositories, twelve rights and the eight sections")
        void shouldHoldTheCurrentConfiguration() {
            var read = data("admin-configuration.json");
            var value = read.path("value");
            var enabled = list(data("admin-categories.json").path("categories")).stream()
                    .filter(row -> row.path("enabled").asBoolean()).map(row -> row.path("id").asText()).toList();
            assertAll(
                    () -> assertEquals("CURRENT", read.path("state").asText()),
                    () -> assertEquals("0.1.0-SNAPSHOT", read.path("runningVersion").asText()),
                    () -> assertEquals(enabled, switchedOn(value)),
                    () -> assertEquals(13, value.path("repositories").size()),
                    () -> assertEquals(12, value.path("rights").size()),
                    () -> assertEquals(List.of("repositories", "rights", "categories", "rail", "step-up", "save", "drafts", "anchor", "fetch", "web",
                            "directory", "mcp", "content-language").stream().sorted().toList(), fieldNames(value).stream().sorted().toList()),
                    () -> assertEquals(HEAD, read.path("applied").path("commit").asText()),
                    () -> assertEquals(HEAD, read.path("head").path("commit").asText()),
                    () -> assertEquals("APPLIED", read.path("head").path("status").asText()),
                    () -> assertTrue(read.path("head").path("reason").isNull()),
                    () -> assertEquals(0, read.path("head").path("violations").size()),
                    () -> assertTrue(list(read.path("repositories")).stream().allMatch(r -> "SERVED".equals(r.path("state").asText()))),
                    () -> assertTrue(list(value.path("rights")).stream().anyMatch(row -> "configuration".equals(row.path("repository").asText())
                            && "category-admins".equals(row.path("group").asText()) && row.path("actions").size() == 1
                            && "administer-categories".equals(row.path("actions").get(0).asText()))),
                    () -> assertEquals(valueOf(HEAD), value, "the value is the head of the six commits"));
        }

        @Test
        @DisplayName("of an empty installation is empty: no commit, no value, no repository, the four delivered categories")
        void shouldHoldTheEmptyInstallation() {
            var read = data("admin-configuration-empty.json");
            assertAll(
                    () -> assertEquals("EMPTY", read.path("state").asText()),
                    () -> assertTrue(read.path("applied").isNull()),
                    () -> assertTrue(read.path("head").isNull()),
                    () -> assertEquals(0, read.path("value").size()),
                    () -> assertEquals(0, read.path("repositories").size()));
        }
    }

    @Nested
    @DisplayName("the history")
    class TheHistory {

        @Test
        @DisplayName("keeps an entry for each of the four modules in the value of every commit, switched on or marked off")
        void shouldKeepAnEntryForEveryModule() {
            for (String commit : COMMITS) {
                var entries = valueOf(commit).path("categories").findValuesAsText("id");
                assertEquals(DELIVERED, entries.stream().filter(DELIVERED::contains).toList(), commit);
            }
        }

        @Test
        @DisplayName("lists the six commits, newest first, the head applied, with the number of changes of each diff")
        void shouldListTheCommits() {
            var history = data("admin-configuration-history.json");
            var rows = list(history.path("commits"));
            var read = data("admin-configuration.json");
            assertEquals(COMMITS.reversed(), rows.stream().map(row -> row.path("commit").asText()).toList());
            assertAll(
                    () -> assertFalse(history.path("truncated").asBoolean()),
                    () -> assertEquals(read.path("head").path("commit"), rows.getFirst().path("commit")),
                    () -> assertEquals(List.of(true, false, false, false, false, false), rows.stream().map(r -> r.path("head").asBoolean()).toList()),
                    () -> assertEquals(List.of("APPLIED", "SUPERSEDED", "SUPERSEDED", "SUPERSEDED", "SUPERSEDED", "SUPERSEDED"),
                            rows.stream().map(r -> r.path("status").asText()).toList()),
                    () -> assertEquals(read.path("applied").path("commit"), rows.stream()
                            .filter(r -> "APPLIED".equals(r.path("status").asText())).findFirst().orElseThrow().path("commit")),
                    () -> assertEquals("Noor Haddad", rows.getFirst().path("by").path("name").asText()),
                    () -> assertEquals("2026-11-24T16:40:00Z", rows.getFirst().path("at").asText()),
                    () -> assertEquals(List.of("Noor Haddad", "Sam Okafor", "Noor Haddad", "Sam Okafor", "Noor Haddad", "Noor Haddad"),
                            rows.stream().map(r -> r.path("by").path("name").asText()).toList()));
            for (int i = 0; i < rows.size(); i++) {
                var row = rows.get(i);
                var diff = diff(row.path("commit").asText());
                assertAll(row.path("commit").asText(),
                        () -> assertEquals(changeCount(diff), row.path("changes").asInt(), "changes is the number of changes of the diff"),
                        () -> assertEquals(row.path("commit").asText(), diff.path("to").asText()),
                        () -> assertEquals("0.1.0-SNAPSHOT", row.path("applicationVersion").asText()),
                        () -> assertTrue(row.path("reason").isNull()));
            }
        }

        @Test
        @DisplayName("of a view lists the commits that change its scope, each with the number of changes of its scoped diff and the first one an addition")
        void shouldListTheCommitsOfAView() {
            var chain = list(data("admin-configuration-history.json").path("commits"));
            for (var element : List.of("samm", "test-note")) {
                var history = data("admin-configuration-history-element-" + element + ".json");
                var rows = list(history.path("commits"));
                var files = list(history.path("files")).stream().map(JsonNode::asText).toList();
                assertAll(element,
                        () -> assertEquals(element, history.path("element").asText()),
                        () -> assertFalse(history.path("truncated").asBoolean()),
                        () -> assertFalse(rows.isEmpty()));
                for (int i = 0; i < rows.size(); i++) {
                    var row = rows.get(i);
                    var commit = row.path("commit").asText();
                    var diff = data("admin-configuration-diff-" + commit + "-" + element + ".json");
                    // the commits of the six keep their author and time; the others are the commits of the view's own files
                    var inChain = chain.stream().filter(each -> commit.equals(each.path("commit").asText())).findFirst();
                    inChain.ifPresent(each -> assertEquals(each.path("by"), row.path("by"), commit));
                    inChain.ifPresent(each -> assertEquals(each.path("at"), row.path("at"), commit));
                    var older = i + 1 < rows.size() ? rows.get(i + 1).path("commit").asText() : null;
                    assertAll(element + " " + commit,
                            () -> assertEquals(changeCount(diff), row.path("changes").asInt(), "changes is the number of changes of the scoped diff"),
                            () -> assertEquals(commit, diff.path("to").asText()),
                            () -> assertEquals(older, diff.path("from").isNull() ? null : diff.path("from").asText(),
                                    "from is the commit before in the history of the scope, null for the first"),
                            () -> assertFalse(row.path("head").asBoolean()),
                            () -> assertTrue(list(diff.path("sections")).stream().allMatch(section -> files.contains(section.path("part").asText())),
                                    "every section is a file of the scope"));
                }
                // the first commit of a scope creates its members: every change of it is an addition
                var first = data("admin-configuration-diff-" + rows.getLast().path("commit").asText() + "-" + element + ".json");
                assertTrue(first.path("from").isNull());
                for (var section : first.path("sections")) {
                    assertTrue(list(section.path("changes")).stream().allMatch(change -> change.path("before").isNull()), element);
                }
            }
        }

        @Test
        @DisplayName("has a diff per commit whose from is the parent and that gives the value of the commit when applied to the parent")
        void shouldChainTheDiffs() {
            JsonNode parent = MockClient.MAPPER.createObjectNode();
            String parentCommit = null;
            var sections = new ArrayList<String>();
            for (String commit : COMMITS) {
                var diff = diff(commit);
                assertBeforeMatchesParent(commit, parent, diff);
                var value = apply(parent, diff);
                if (parentCommit == null) {
                    assertTrue(diff.path("from").isNull(), "the first commit has no parent");
                } else {
                    assertEquals(parentCommit, diff.path("from").asText(), commit);
                }
                assertEquals(1, diff.path("sections").size());
                sections.add(diff.path("sections").get(0).path("part").asText());
                assertEquals(List.of(), violations(withEnumerations(data("admin-configuration-schema.json"), IDS), value), commit);
                assertEquals(diff.path("sections").get(0).path("changes").size(), changeCount(diff));
                parent = value;
                parentCommit = commit;
            }
            assertEquals(data("admin-configuration.json").path("value"), parent);
            assertEquals(List.of("configuration", "configuration", "configuration", "configuration", "configuration", "configuration"), sections);
            var head = diff(HEAD);
            assertEquals(List.of("/step-up/max-age", "/fetch/interval"), list(head.path("sections").get(0).path("changes")).stream()
                    .map(change -> change.path("pointer").asText()).toList());
            assertEquals(List.of("PT10M", "PT15M"), list(head.path("sections").get(0).path("changes")).stream()
                    .map(change -> change.path("before").asText()).toList());
            assertEquals(List.of("PT5M", "PT5M"), list(head.path("sections").get(0).path("changes")).stream()
                    .map(change -> change.path("after").asText()).toList());
        }

        @Test
        @DisplayName("is written by the running version: no commit is newer than the status of the shell")
        void shouldBeWrittenByTheRunningVersion() {
            String running = scenarioStatusVersion("config-admin");
            for (var row : data("admin-configuration-history.json").path("commits")) {
                assertEquals(running, row.path("applicationVersion").asText(), row.path("commit").asText());
            }
            assertEquals(running, data("admin-configuration.json").path("runningVersion").asText());
            assertEquals(running, scenarioStatusVersion("category-admin"));
            assertEquals(running, scenarioStatusVersion("new-installation"));
        }
    }

    static String scenarioStatusVersion(String profile) {
        for (var endpoint : IsmsTest.endpoints(IsmsTest.scenario(profile))) {
            if (endpoint.state().isEmpty() && "GET".equals(endpoint.method()) && "/api/v1/status".equals(endpoint.path())) {
                return endpoint.answer().path("body").path("version").asText();
            }
        }
        throw new AssertionError("no status in " + profile);
    }

    @Nested
    @DisplayName("the save of a view")
    class TheSaveOfAView {

        /** The paragraph of the register that states the rules of the head for the save of a view. */
        private String rules() {
            try {
                String text = Files.readString(REGISTER);
                int start = text.indexOf("[#_the_head_of_main_for_a_view]");
                assertTrue(start > 0, "the register has no [#_the_head_of_main_for_a_view]");
                return text.substring(start, text.indexOf("=== The Empty Installation", start));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        @Test
        @DisplayName("is refused as overtaken for a head that is not applied, also with no file changed, and for any other head when base was not applied; an applied head that touched no file passes only when base was applied")
        void shouldStateTheRuleOfTheOvertakenHead() {
            var rules = rules();
            assertAll(
                    () -> assertTrue(rules.contains("The head now is not `base` and its `status` is not `APPLIED`"), "the refusal is by the status of the head"),
                    () -> assertTrue(rules.contains("also when no file of the save changed after `base`"), "no file need have changed"),
                    () -> assertTrue(rules.contains("The same holds for every head that is not `base` when `base` itself was not applied"),
                            "a base that was not applied makes every other head an overtaking one"),
                    () -> assertTrue(rules.contains("and changed no file of the save does not refuse the save when `base` was applied itself"),
                            "an applied head that touched no file of the save does not overtake it, but only when base was applied"));
        }

        @Test
        @DisplayName("is refused with 403 FORBIDDEN and the reason HEAD_NOT_APPLIED for administer-categories alone while the head is not applied")
        void shouldStateTheRuleOfTheCategoryAdministrator() {
            var rules = rules();
            assertAll(
                    () -> assertTrue(rules.contains("`administer-categories` and not `administer-configuration`"), "the rule names the caller"),
                    () -> assertTrue(rules.contains("`403 FORBIDDEN` and the member `reason` `HEAD_NOT_APPLIED`"), "the answer is named"),
                    () -> assertTrue(rules.contains("whose save this rule does not refuse"), "a configuration administrator is not refused"));
        }
    }

    @Nested
    @DisplayName("the expired repositories")
    class TheExpiredRepositories {

        private LocalDate endOf(String retention, LocalDate start) {
            var matcher = PERIOD_YEARS.matcher(retention);
            assertTrue(matcher.matches(), retention);
            return start.plusYears(Long.parseLong(matcher.group(1)));
        }

        @Test
        @DisplayName("are the repositories whose retention has ended today: the year end or the creation plus the retention; isms-incidents-2019 is not")
        void shouldBeTheRepositoriesWhoseRetentionHasEnded() {
            var due = list(due("catalog-admin"));
            var retention = new LinkedHashMap<String, String>();
            data("admin-configuration.json").path("value").path("repositories").forEach(r -> retention.put(r.path("alias").asText(), r.path("retention").asText()));
            // the incident repositories derive their start from the year; the others carry their start in the item
            Set<String> expectedIncidents = new TreeSet<>();
            retention.forEach((alias, period) -> {
                var year = Pattern.compile("isms-incidents-(\\d{4})").matcher(alias);
                if (year.matches() && !"unlimited".equals(period) && endOf(period, LocalDate.of(Integer.parseInt(year.group(1)), 12, 31)).isBefore(TODAY)) {
                    expectedIncidents.add(alias);
                }
            });
            assertEquals(new TreeSet<>(Set.of("isms-incidents-2018")), expectedIncidents);
            assertEquals(List.of("isms-incidents-2018", "pilot-notes"), due.stream().map(i -> i.path("repository").asText()).toList());
            for (var item : due) {
                String alias = item.path("repository").asText();
                var start = LocalDate.parse(item.path("startedOn").asText());
                assertAll(alias,
                        () -> assertEquals("expired", item.path("kind").asText()),
                        () -> assertEquals("settings", item.path("lens").asText()),
                        () -> assertTrue(item.path("address").isNull()),
                        () -> assertEquals("Repository " + alias, item.path("title").asText()),
                        () -> assertEquals(retention.get(alias), item.path("retention").asText()),
                        () -> assertEquals(endOf(retention.get(alias), start).toString(), item.path("due").asText(), "due is the end of the retention"),
                        () -> assertTrue(endOf(retention.get(alias), start).isBefore(TODAY)),
                        () -> assertEquals(alias.startsWith("isms-incidents-") ? "YEAR_END" : "CREATION", item.path("basis").asText()),
                        () -> assertTrue(!alias.startsWith("isms-incidents-") || start.equals(LocalDate.of(
                                Integer.parseInt(alias.substring("isms-incidents-".length())), 12, 31))));
            }
            assertEquals("2025-12-31", due.getFirst().path("due").asText());
            assertEquals("2026-03-14", due.get(1).path("due").asText());
            assertEquals("P7Y", retention.get("isms-incidents-2019"));
            assertEquals("2026-12-31", endOf(retention.get("isms-incidents-2019"), LocalDate.of(2019, 12, 31)).toString());
            assertFalse(endOf(retention.get("isms-incidents-2019"), LocalDate.of(2019, 12, 31)).isBefore(TODAY));
            assertTrue(due.stream().noneMatch(i -> "isms-incidents-2019".equals(i.path("repository").asText())));
        }

        private JsonNode due(String profile) {
            for (var endpoint : IsmsTest.endpoints(IsmsTest.scenario(profile))) {
                if (endpoint.state().isEmpty() && "GET".equals(endpoint.method()) && "/api/v1/due".equals(endpoint.path())) {
                    return endpoint.answer().path("body").path("items");
                }
            }
            throw new AssertionError("no due in " + profile);
        }

        @Test
        @DisplayName("are refused when they have not expired, naming the day the retention ends")
        void shouldNameTheEndOfTheRetention() {
            var route = IsmsTest.endpoints(IsmsTest.scenario("catalog-admin")).stream().filter(e -> e.state().isEmpty()
                    && "POST".equals(e.method()) && "/api/v1/repositories/isms-incidents-2019/deletion".equals(e.path())).findFirst().orElseThrow();
            assertEquals(409, route.answer().path("status").asInt());
            assertEquals("NOT_EXPIRED", route.answer().path("body").path("outcome").asText());
            assertEquals("2026-12-31", route.answer().path("body").path("endsOn").asText());
        }
    }
}
