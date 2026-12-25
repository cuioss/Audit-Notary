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
 * and no schema carries a keyword or a format with the reserved prefix {@code gdr-} that the library does not define, or
 * a mark that is no boolean. Where a mark may stand is not checked. The rules of the library are those of
 * <a href="https://github.com/cuioss/git-document-repository/blob/main/git-forms/doc/design.adoc#GDR-FORMS-12">GDR-FORMS-12</a>
 * (the form of {@code gdr-catalogs}) and
 * <a href="https://github.com/cuioss/git-document-repository/blob/main/git-forms/doc/design.adoc#GDR-FORMS-2">GDR-FORMS-2</a>
 * (the reserved prefix {@code gdr-}).
 */
@DisplayName("The keywords of the served schemas")
class SchemaKeywordsTest {

    private static final Path SCENARIOS = Path.of("src/main/resources/scenarios");
    private static final String SCHEMA = "$schema";
    private static final String FORMAT = "format";
    private static final String LINK_CATALOGS = "gdr-catalogs";
    private static final String TAG_CATALOG = "x-catalog";
    private static final String LINK = "gdr-link";
    private static final String TAG = "gdr-tag";
    private static final String RESERVED = "gdr-";

    /** The keywords with the reserved prefix the library defines. */
    private static final Set<String> LIBRARY_KEYWORDS = Set.of("gdr-split", "gdr-title", LINK_CATALOGS, "gdr-personal");

    /** The formats with the reserved prefix the library defines. */
    private static final Set<String> LIBRARY_FORMATS = Set.of(LINK, TAG, "gdr-person");

    /** The name of a catalog as a link spells it. */
    private static final Pattern CATALOG_NAME = Pattern.compile("[a-z0-9-]+");

    /** One of the two keywords in the text of a file, also inside the text of a schema file it holds. */
    private static final Pattern CATALOG_KEYWORD = Pattern.compile("\\\\?\"(?:gdr-catalogs|x-catalog)\\\\?\"\\s*:");

    /** The keywords whose members are schemas under names of their own. */
    private static final Set<String> NAMED_SCHEMAS = Set.of("properties", "patternProperties", "$defs", "definitions",
            "dependentSchemas");

    /** The keywords whose value is a schema or a list of schemas; the values of the others are data. */
    private static final Set<String> SCHEMAS = Set.of("items", "prefixItems", "additionalProperties", "contains",
            "propertyNames", "unevaluatedItems", "unevaluatedProperties", "allOf", "anyOf", "oneOf", "not", "if", "then",
            "else", "contentSchema");

    /** Reads a schema text a user broke with a trailing comma as well: the state of the draft with problems serves one. */
    private static final ObjectMapper LENIENT = JsonMapper.builder().enable(JsonReadFeature.ALLOW_TRAILING_COMMA).build();

    /** What a walk met: the schemas, the schema objects that name catalogs, and what the rules refuse. */
    private static final class Findings {
        private int schemas;
        private final List<String> naming = new ArrayList<>();
        private final List<String> problems = new ArrayList<>();
    }

    static List<Path> filesWithSchemas() {
        try (var files = Files.walk(SCENARIOS)) {
            var found = files.filter(file -> file.toString().endsWith(".json")).filter(file -> holdsSchema(text(file)))
                    .sorted().toList();
            assertFalse(found.isEmpty(), "no file of the scenarios holds a schema");
            return found;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Whether a text names a dialect, or a keyword of one of the fields, which only a schema carries. */
    private static boolean holdsSchema(String text) {
        return text.contains(SCHEMA) || text.contains(RESERVED) || text.contains(TAG_CATALOG);
    }

    @ParameterizedTest
    @MethodSource("filesWithSchemas")
    @DisplayName("name the catalogs of a link field with gdr-catalogs, and carry only the reserved words the library defines")
    void shouldCarryTheKeywordsOfTheLibrary(Path file) {
        String text = text(file);
        var findings = new Findings();

        findSchemas(parse(text), "", findings);

        assertAll(
                () -> assertEquals(List.of(), findings.problems),
                () -> assertTrue(findings.schemas > 0, "the file holds a schema that names its dialect"),
                () -> assertEquals(CATALOG_KEYWORD.matcher(text).results().count(), findings.naming.size(),
                        () -> "the walk reaches every schema object that names a catalog: " + findings.naming));
    }

    @Test
    @DisplayName("name catalogs in the bodies and in the schema files a definition holds as text")
    void shouldNameCatalogsInBothForms() {
        var body = new Findings();
        var definition = new Findings();

        findSchemas(parse(text(SCENARIOS.resolve("data/categories-test-note-schema.json"))), "", body);
        findSchemas(parse(text(SCENARIOS.resolve("data/admin-category-test-note.json"))), "", definition);

        assertAll(
                () -> assertTrue(body.naming.contains("/kinds/0/schema/properties/service"), body.naming::toString),
                () -> assertTrue(body.naming.contains("/kinds/0/schema/properties/tags/items"), body.naming::toString),
                () -> assertTrue(definition.naming.stream().anyMatch(pointer -> pointer.endsWith("/content/properties/service")),
                        definition.naming::toString));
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
            "{'gdr-titel': true}                                                       | gdr-titel"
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
            "{'format': 'gdr-person', 'gdr-personal': true}",
            "{'properties': {'a': {'type': 'object', 'gdr-split': true}, 'b': {'type': 'string', 'gdr-title': true}}}",
            "{'properties': {'gdr-anything': {'type': 'string'}}}",
            "{'const': {'gdr-anything': 1}, 'default': {'x-catalog': 'team'}}"
    })
    @DisplayName("are accepted in the form of the library, and a name or a value is no keyword")
    void shouldAcceptTheKeywordsOfTheLibrary(String field) {
        var findings = new Findings();

        walk(parse(field.replace('\'', '"')), "", findings);

        assertEquals(List.of(), findings.problems);
    }

    /** Finds the schemas of an answer: an object that names its dialect, also one held as the text of a file. */
    private static void findSchemas(JsonNode node, String pointer, Findings findings) {
        if (node.isObject() && node.path(SCHEMA).isTextual()) {
            findings.schemas++;
            walk(node, pointer, findings);
        } else if (node.isTextual() && node.asText().contains("\"" + SCHEMA + "\"")) {
            findSchemas(parse(node.asText()), pointer, findings);
        } else if (node.isObject()) {
            node.properties().forEach(member -> findSchemas(member.getValue(), pointer + "/" + member.getKey(), findings));
        } else if (node.isArray()) {
            for (int i = 0; i < node.size(); i++) {
                findSchemas(node.get(i), pointer + "/" + i, findings);
            }
        }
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
        if (schema.has(TAG_CATALOG) || schema.has(LINK_CATALOGS)) {
            findings.naming.add(pointer);
        }
        if (TAG.equals(format) ? !isCatalogName(schema.path(TAG_CATALOG)) : schema.has(TAG_CATALOG)) {
            findings.problems.add(pointer + ": " + TAG_CATALOG);
        }
        if (schema.has(LINK_CATALOGS) && !(LINK.equals(format) && areCatalogNames(schema.path(LINK_CATALOGS)))) {
            findings.problems.add(pointer + ": " + LINK_CATALOGS);
        }
        if (format.startsWith(RESERVED) && !LIBRARY_FORMATS.contains(format)) {
            findings.problems.add(pointer + ": " + FORMAT);
        }
        schema.properties().stream().filter(member -> isRefused(member.getKey(), member.getValue()))
                .forEach(member -> findings.problems.add(pointer + ": " + member.getKey()));
    }

    /** Whether a keyword is a misspelt one that names catalogs or belongs to the library, or a mark that is no boolean. */
    private static boolean isRefused(String keyword, JsonNode value) {
        if (keyword.startsWith(RESERVED)) {
            return !LIBRARY_KEYWORDS.contains(keyword) || !LINK_CATALOGS.equals(keyword) && !value.isBoolean();
        }
        return keyword.startsWith(TAG_CATALOG) && !TAG_CATALOG.equals(keyword);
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
