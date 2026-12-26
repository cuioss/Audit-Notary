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

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.json.JsonReadFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.DisplayName;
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
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The keywords of every schema the scenarios serve, as the body of a request or as the text of a schema file: a link
 * field names its catalogs with the library's {@code gdr-catalogs}, a tag field its tag catalog with {@code x-catalog},
 * a person field has the library's format {@code gdr-person} on a string or on a list of strings, and no schema carries a
 * keyword or a format with the reserved prefix {@code gdr-} that the library does not define, or a mark that is no
 * boolean. That the type of a person field stands beside its format is a rule of this test, stricter than the library,
 * which reads the format wherever it applies to a string or a list of strings. Below which keyword a mark may stand is not
 * checked. The rules of the library are those of
 * <a href="https://github.com/cuioss/git-document-repository/blob/main/git-forms/doc/design.adoc#GDR-FORMS-12">GDR-FORMS-12</a>
 * (the form of {@code gdr-catalogs}),
 * <a href="https://github.com/cuioss/git-document-repository/blob/main/git-forms/doc/design.adoc#GDR-FORMS-13">GDR-FORMS-13</a>
 * (the person fields) and
 * <a href="https://github.com/cuioss/git-document-repository/blob/main/git-forms/doc/design.adoc#GDR-FORMS-2">GDR-FORMS-2</a>
 * (the reserved prefix {@code gdr-}).
 */
@DisplayName("The keywords of the served schemas")
class SchemaKeywordsTest {

    private static final Path SCENARIOS = Path.of("src/main/resources/scenarios");
    private static final String SCHEMA = "$schema";
    private static final String SCHEMA_FILE = "schema.json";
    private static final String FORMAT = "format";
    private static final String ITEMS = "items";
    private static final String LINK_CATALOGS = "gdr-catalogs";
    private static final String TAG_CATALOG = "x-catalog";
    private static final String LINK = "gdr-link";
    private static final String TAG = "gdr-tag";
    private static final String PERSON = "gdr-person";
    private static final String RESERVED = "gdr-";

    /** A mark of a person field that the library does not know, so that it checks nothing there. */
    private static final String UNKNOWN_PERSON_MARK = "x-person";

    /** The keywords with the reserved prefix the library defines. */
    private static final Set<String> LIBRARY_KEYWORDS = Set.of("gdr-split", "gdr-title", LINK_CATALOGS, "gdr-personal");

    /** The formats with the reserved prefix the library defines. */
    private static final Set<String> LIBRARY_FORMATS = Set.of(LINK, TAG, PERSON);

    /** The name of a catalog as a link spells it. */
    private static final Pattern CATALOG_NAME = Pattern.compile("[a-z0-9-]+");

    /** The keywords whose members are schemas under names of their own. */
    private static final Set<String> NAMED_SCHEMAS = Set.of("properties", "patternProperties", "$defs", "definitions",
            "dependentSchemas");

    /** The keywords whose value is a schema or a list of schemas; the values of the others are data. */
    private static final Set<String> SCHEMAS = Set.of(ITEMS, "prefixItems", "additionalProperties", "contains",
            "propertyNames", "unevaluatedItems", "unevaluatedProperties", "allOf", "anyOf", "oneOf", "not", "if", "then",
            "else", "contentSchema");

    /** The keywords whose value is data, in which the name of a keyword says nothing. */
    private static final Set<String> VALUES = Set.of("const", "enum", "default", "examples");

    /** A document type whose schema names its dialect. */
    private static final String NAMED = """
            {"schema": {"$schema": "https://json-schema.org/draft/2020-12/schema", "type": "object"}}""";

    /** Reads a schema text a user broke with a trailing comma as well: the state of the draft with problems serves one. */
    private static final ObjectMapper LENIENT = JsonMapper.builder().enable(JsonReadFeature.ALLOW_TRAILING_COMMA).build();

    /** What a walk met: the schemas, the schema objects that name catalogs or a person, and what the rules refuse. */
    private static final class Findings {
        private int schemas;
        private int markedFields;
        private final List<String> marked = new ArrayList<>();
        private final List<String> problems = new ArrayList<>();
    }

    static List<Path> filesWithSchemas() {
        try (var files = Files.walk(SCENARIOS)) {
            var found = files.filter(file -> file.toString().endsWith(".json")).filter(file -> {
                var findings = new Findings();
                findSchemas(parse(text(file)), "", findings);
                return findings.schemas > 0 || holdsSchema(text(file));
            }).sorted().toList();
            assertFalse(found.isEmpty(), "no file of the scenarios holds a schema");
            return found;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Whether a text names a dialect, the properties of a schema or a keyword of one of the fields. */
    private static boolean holdsSchema(String text) {
        return text.contains(SCHEMA) || text.contains(RESERVED) || text.contains(TAG_CATALOG)
                || text.contains(UNKNOWN_PERSON_MARK) || text.contains("\"properties\"");
    }

    @ParameterizedTest
    @MethodSource("filesWithSchemas")
    @DisplayName("name the catalogs of a link field with gdr-catalogs, a person with gdr-person, and carry only the reserved words the library defines")
    void shouldCarryTheKeywordsOfTheLibrary(Path file) {
        assertCarriesTheKeywords(text(file));
    }

    /** Checks the schemas of an answer, and that the walk met every schema object that names a catalog or a person. */
    private static void assertCarriesTheKeywords(String text) {
        var findings = new Findings();

        findSchemas(parse(text), "", findings);

        assertAll(
                () -> assertEquals(List.of(), findings.problems),
                () -> assertTrue(findings.schemas > 0, "the answer holds a schema"),
                () -> assertEquals(findings.markedFields, findings.marked.size(),
                        () -> "the walk reaches every schema object that names a catalog or a person: " + findings.marked));
    }

    @Test
    @DisplayName("may show the name of a keyword in a value, which names no catalog")
    void shouldReadAValueAsData() {
        assertCarriesTheKeywords("""
                {"schema": {"$schema": "https://json-schema.org/draft/2020-12/schema",
                    "properties": {"default": {"format": "gdr-tag", "x-catalog": "topic"},
                        "a": {"default": {"x-catalog": "team"}, "examples": [{"gdr-catalogs": 1}]}}}}""");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "{'properties': {'a': {'format': 'gdr-tag'}}} | 2",
            "{'properties': {'a': {'gdr-titel': true}}}   | 2",
            "{'allOf': [{'format': 'gdr-lnik'}]}          | 2",
            "{'items': {'format': 'gdr-tag'}}             | 2",
            "{'type': 'object'}                           | 1",
            "{'not': {'format': 'gdr-tag'}}               | 2",
            "{}                                           | 1"
    })
    @DisplayName("are checked in a schema that names no dialect as well, beside one that does")
    void shouldCheckASchemaWithoutADialect(String schema, int problems) {
        String planted = schema.replace('\'', '"');
        String text = LENIENT.getNodeFactory().textNode(planted).toString();
        for (String answer : List.of(
                "{\"kinds\": [%s, {\"schema\": %s}]}".formatted(NAMED, planted),
                "{\"files\": [%s, {\"path\": \"kinds/note/schema.json\", \"content\": %s}]}".formatted(NAMED, text))) {
            var findings = new Findings();

            findSchemas(parse(answer), "", findings);

            assertEquals(problems, findings.problems.size(), () -> answer + ": " + findings.problems);
            assertTrue(findings.problems.getFirst().endsWith(": " + SCHEMA), findings.problems::toString);
        }
    }

    @Test
    @DisplayName("name catalogs in the bodies and in the schema files a definition holds as text")
    void shouldNameCatalogsInBothForms() {
        var body = new Findings();
        var definition = new Findings();

        findSchemas(parse(text(SCENARIOS.resolve("data/categories-test-note-schema.json"))), "", body);
        findSchemas(parse(text(SCENARIOS.resolve("data/admin-category-test-note.json"))), "", definition);

        assertAll(
                () -> assertTrue(body.marked.contains("/kinds/0/schema/properties/service"), body.marked::toString),
                () -> assertTrue(body.marked.contains("/kinds/0/schema/properties/tags/items"), body.marked::toString),
                () -> assertTrue(definition.marked.stream().anyMatch(pointer -> pointer.endsWith("/content/properties/service")),
                        definition.marked::toString));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', quoteCharacter = '`', value = {
            "{'format': 'gdr-link', 'x-catalog': 'team'}                               | x-catalog",
            "{'format': 'gdr-link', 'gdr-catalogs': ['team'], 'x-catalog': 'team'}     | x-catalog",
            "{'x-catalog': 'team'}                                                     | x-catalog",
            "{'format': 'gdr-link', 'gdr-catalogs': 'team'}                            | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalogs': []}                                | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalogs': ['team', 'team']}                  | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalogs': ['team', 7]}                       | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalogs': ['Team']}                          | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalogs': ['']}                              | gdr-catalogs",
            "{'format': 'gdr-tag', 'x-catalog': 'topic', 'gdr-catalogs': ['topic']}    | gdr-catalogs",
            "{'format': 'gdr-tag'}                                                     | x-catalog",
            "{'format': 'gdr-tag', 'x-catalog': ''}                                    | x-catalog",
            "{'format': 'gdr-tag', 'x-catalog': ['topic']}                             | x-catalog",
            "{'format': 'gdr-link', 'x-catalogs': ['team']}                            | x-catalogs",
            "{'format': 'gdr-lnik'}                                                    | format",
            "{'gdr-personal': 'yes'}                                                   | gdr-personal",
            "{'gdr-catalogs': ['team']}                                                | gdr-catalogs",
            "{'format': 'gdr-link', 'gdr-catalog': ['team']}                           | gdr-catalog",
            "{'gdr-titel': true}                                                       | gdr-titel",
            "{'type': 'string', 'x-person': true}                                      | x-person",
            "{'type': 'string', 'x-person': false}                                     | x-person",
            "{'type': 'string', 'format': 'gdr-person', 'x-person': true}              | x-person",
            "{'type': 'string', 'x-persons': true}                                     | x-persons",
            "{'type': 'integer', 'format': 'gdr-person'}                               | format",
            "{'type': 'object', 'format': 'gdr-person'}                                | format",
            "{'type': ['integer', 'null'], 'format': 'gdr-person'}                     | format",
            "{'format': 'gdr-person'}                                                  | format",
            "{'type': 'array', 'format': 'gdr-person'}                                 | format",
            "{'type': 'array', 'format': 'gdr-person', 'items': {'type': 'integer'}}   | format",
            "{'type': 'array', 'items': {'type': 'object', 'format': 'gdr-person'}}    | format"
    })
    @DisplayName("are refused at the field, wherever a schema holds it")
    void shouldFindEachRefusedKeyword(String field, String keyword) {
        String planted = field.replace('\'', '"');
        for (String place : List.of(
                "{\"properties\": {\"a\": %s}}", "{\"properties\": {\"a\": {\"items\": %s}}}",
                "{\"properties\": {\"properties\": %s}}", "{\"$defs\": {\"a\": %s}}", "{\"allOf\": [%s]}",
                "{\"patternProperties\": {\"^a\": {\"additionalProperties\": %s}}}")) {
            var findings = new Findings();

            walk(parse(place.formatted(planted)), "", findings);

            assertEquals(1, findings.problems.size(), () -> place + ": " + findings.problems);
            assertTrue(findings.problems.getFirst().endsWith(": " + keyword), findings.problems::toString);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{'format': 'gdr-link', 'gdr-catalogs': ['team', 'data-class']}",
            "{'format': 'gdr-link'}",
            "{'format': 'gdr-tag', 'x-catalog': 'topic'}",
            "{'type': 'string', 'format': 'gdr-person', 'gdr-personal': true}",
            "{'type': 'array', 'items': {'type': 'string', 'format': 'gdr-person'}}",
            "{'type': 'array', 'format': 'gdr-person', 'items': {'type': 'string'}}",
            "{'properties': {'a': {'type': 'object', 'gdr-split': true}, 'b': {'type': 'string', 'gdr-title': true}}}",
            "{'properties': {'gdr-anything': {'type': 'string'}}}",
            "{'const': {'gdr-anything': 1}, 'default': {'x-catalog': 'team', 'x-person': true}}"
    })
    @DisplayName("are accepted in the form of the library, and a name or a value is no keyword")
    void shouldAcceptTheKeywordsOfTheLibrary(String field) {
        var findings = new Findings();

        walk(parse(field.replace('\'', '"')), "", findings);

        assertEquals(List.of(), findings.problems);
    }

    /**
     * Finds the schemas of an answer: the member {@code schema} of a document type, the text of a file
     * {@code schema.json}, and any other object that names its dialect or has the form of a schema.
     */
    private static void findSchemas(JsonNode node, String pointer, Findings findings) {
        if (isSchema(node)) {
            checkRoot(node, pointer, findings);
        } else if (node.isTextual() && node.asText().startsWith("{") && holdsSchema(node.asText())) {
            findSchemas(parse(node.asText()), pointer, findings);
        } else if (node.isObject()) {
            boolean schemaFile = node.path("path").asText().endsWith(SCHEMA_FILE);
            node.properties().forEach(member -> {
                String place = pointer + "/" + member.getKey();
                JsonNode value = member.getValue();
                if ("schema".equals(member.getKey()) && value.isObject()) {
                    checkRoot(value, place, findings);
                } else if (schemaFile && "content".equals(member.getKey()) && value.isTextual()) {
                    checkRoot(parse(value.asText()), place, findings);
                } else {
                    findSchemas(value, place, findings);
                }
            });
        } else if (node.isArray()) {
            for (int i = 0; i < node.size(); i++) {
                findSchemas(node.get(i), pointer + "/" + i, findings);
            }
        }
    }

    /** Checks the root of a schema, which names its dialect, and the schemas below it. */
    private static void checkRoot(JsonNode root, String pointer, Findings findings) {
        findings.schemas++;
        findings.markedFields += markedFields(root, false);
        if (!root.path(SCHEMA).isTextual()) {
            findings.problems.add(pointer + ": " + SCHEMA);
        }
        walk(root, pointer, findings);
    }

    /** Whether a node is a schema: it names its dialect, holds schemas under a keyword, or carries a reserved word. */
    private static boolean isSchema(JsonNode node) {
        return node.isObject() && node.properties().stream().anyMatch(member -> {
            String keyword = member.getKey();
            JsonNode value = member.getValue();
            return SCHEMA.equals(keyword) || keyword.startsWith(RESERVED) || keyword.startsWith(TAG_CATALOG)
                    || keyword.startsWith(UNKNOWN_PERSON_MARK)
                    || FORMAT.equals(keyword) && value.asText().startsWith(RESERVED)
                    || NAMED_SCHEMAS.contains(keyword) && value.isObject()
                    || ITEMS.equals(keyword) && value.isObject()
                    || Set.of("allOf", "anyOf", "oneOf").contains(keyword);
        });
    }

    /**
     * Counts the objects of a schema that name a catalog or a person, below any keyword but one whose value is data, so
     * that the walk cannot miss a field below a keyword it does not know.
     *
     * @param names whether the members of the node are names chosen by the schema and no keywords
     */
    private static int markedFields(JsonNode node, boolean names) {
        int count = !names && isMarked(node) ? 1 : 0;
        for (var member : node.properties()) {
            if (names || !VALUES.contains(member.getKey())) {
                count += markedFields(member.getValue(), !names && NAMED_SCHEMAS.contains(member.getKey()));
            }
        }
        if (node.isArray()) {
            for (var element : node) {
                count += markedFields(element, false);
            }
        }
        return count;
    }

    /** Whether a schema object names a catalog or a person. */
    private static boolean isMarked(JsonNode schema) {
        return schema.has(LINK_CATALOGS) || schema.has(TAG_CATALOG) || schema.has(UNKNOWN_PERSON_MARK)
                || PERSON.equals(schema.path(FORMAT).asText());
    }

    /** Checks a schema object and the schemas below it. */
    private static void walk(JsonNode schema, String pointer, Findings findings) {
        check(schema, pointer, findings);
        for (var member : schema.properties()) {
            String place = pointer + "/" + member.getKey();
            if (NAMED_SCHEMAS.contains(member.getKey())) {
                member.getValue().properties().forEach(named -> walk(named.getValue(), place + "/" + named.getKey(), findings));
            } else if (SCHEMAS.contains(member.getKey())) {
                walkValue(member.getValue(), place, findings);
            }
        }
    }

    private static void walkValue(JsonNode value, String pointer, Findings findings) {
        if (value.isArray()) {
            for (int i = 0; i < value.size(); i++) {
                walk(value.get(i), pointer + "/" + i, findings);
            }
        } else {
            walk(value, pointer, findings);
        }
    }

    private static void check(JsonNode schema, String pointer, Findings findings) {
        String format = schema.path(FORMAT).asText();
        if (isMarked(schema)) {
            findings.marked.add(pointer);
        }
        if (TAG.equals(format) ? !isCatalogName(schema.path(TAG_CATALOG)) : schema.has(TAG_CATALOG)) {
            findings.problems.add(pointer + ": " + TAG_CATALOG);
        }
        if (schema.has(LINK_CATALOGS) && !(LINK.equals(format) && areCatalogNames(schema.path(LINK_CATALOGS)))) {
            findings.problems.add(pointer + ": " + LINK_CATALOGS);
        }
        if (format.startsWith(RESERVED) && !LIBRARY_FORMATS.contains(format)
                || PERSON.equals(format) && !isTextOrTexts(schema)) {
            findings.problems.add(pointer + ": " + FORMAT);
        }
        schema.properties().stream().filter(member -> isRefused(member.getKey(), member.getValue()))
                .forEach(member -> findings.problems.add(pointer + ": " + member.getKey()));
    }

    /** Whether a schema says beside its format that it is a string or a list of strings, the values a person stands in. */
    private static boolean isTextOrTexts(JsonNode schema) {
        String type = schema.path("type").asText();
        return "string".equals(type) || "array".equals(type) && "string".equals(schema.path(ITEMS).path("type").asText());
    }

    /**
     * Whether a keyword is a misspelt one that names catalogs or belongs to the library, a mark of a person the library
     * does not know, or a mark that is no boolean.
     */
    private static boolean isRefused(String keyword, JsonNode value) {
        if (keyword.startsWith(RESERVED)) {
            return !LIBRARY_KEYWORDS.contains(keyword) || !LINK_CATALOGS.equals(keyword) && !value.isBoolean();
        }
        return keyword.startsWith(UNKNOWN_PERSON_MARK)
                || keyword.startsWith(TAG_CATALOG) && !TAG_CATALOG.equals(keyword);
    }

    /** Whether the value is a non-empty array of unique catalog names. */
    private static boolean areCatalogNames(JsonNode named) {
        Set<String> names = new HashSet<>();
        for (var name : named) {
            if (!isCatalogName(name) || !names.add(name.asText())) {
                return false;
            }
        }
        return named.isArray() && !named.isEmpty();
    }

    private static boolean isCatalogName(JsonNode name) {
        return name.isTextual() && CATALOG_NAME.matcher(name.asText()).matches();
    }

    private static JsonNode parse(String text) {
        try {
            return LENIENT.readTree(text);
        } catch (JsonProcessingException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static String text(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
