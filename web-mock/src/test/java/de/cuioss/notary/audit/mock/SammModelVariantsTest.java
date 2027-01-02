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
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URISyntaxException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The structural check of the SAMM model variants (doc/specification/category-samm.adoc, <em>The Structural Rule</em>):
 * a language variant has exactly the ids and the structure of its official original, every text is non-empty, no text
 * equals the original's text at the same place unless it is on the named list of terms that stay untranslated, and
 * each file names its language. The configuration offers as {@code content-language} the fixed list {@code en},
 * {@code de}, whatever variants the model has (doc/specification/configuration.adoc, AUN-CONF-1). The Due list that the state
 * {@code content-language-de} of {@code workshop} answers names the practice of a review by its German model name and
 * differs from the English fixture in that title only.
 */
@DisplayName("The SAMM model variants")
class SammModelVariantsTest {

    private static final ClassLoader CLASS_LOADER = SammModelVariantsTest.class.getClassLoader();
    /** A model file: {@code samm-model-<version>.json} is the official original, {@code samm-model-<version>.<language>.json} a variant. */
    private static final Pattern MODEL_FILE = Pattern.compile("samm-model-(v[0-9.]+?)(?:\\.([a-z]{2}))?\\.json");
    private static final String ORIGINAL = "samm-model-v2.2.0.json";
    private static final String GERMAN = "samm-model-v2.2.0.de.json";
    private static final String LANGUAGE = "language";
    /** The check of a configuration follows the same rule; this module does not depend on it and reads its two lists. */
    private static final Path RULE = Path.of("../audit-notary/src/main/java/de/cuioss/notary/audit/config/SammModelRule.java");
    /** The members that hold a text of the model; every other member is an id or a value that the variant keeps. */
    private static final Set<String> TEXT_MEMBERS = listOfTheRule("TEXTS");
    /** The named list of terms that stay untranslated: product names and abbreviations. */
    private static final Set<String> TERMS_THAT_STAY = listOfTheRule("TERMS");
    /** A read fixture of the configuration: {@code admin-configuration*.json}. */
    private static final Pattern CONFIGURATION_FIXTURE = Pattern.compile("admin-configuration.*\\.json");
    private static final String CONFIGURATION_SCHEMA = "admin-configuration-schema.json";
    private static final String CONTENT_LANGUAGE = "content-language";
    private static final String SCHEMA = "schema";
    /** The fixed list of the content languages (doc/specification/configuration.adoc, Validation). */
    static final List<String> CONTENT_LANGUAGES = List.of("en", "de");

    private static Set<String> listOfTheRule(String constant) {
        try {
            Matcher list = Pattern.compile("> " + constant + " = Set\\.of\\(([^)]*)\\);").matcher(Files.readString(RULE));
            assertTrue(list.find(), constant);
            Set<String> members = Pattern.compile("\"([^\"]+)\"").matcher(list.group(1)).results()
                    .map(member -> member.group(1)).collect(Collectors.toSet());
            assertFalse(members.isEmpty(), constant);
            return members;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static JsonNode data(String name) {
        try {
            return MockClient.MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, name).orElseThrow());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The names, sorted, of the files of the data folder that match a pattern. */
    private static List<String> dataFiles(Pattern pattern) {
        try (var files = Files.list(Path.of(CLASS_LOADER.getResource("scenarios/data/" + ORIGINAL).toURI()).getParent())) {
            return files.map(file -> file.getFileName().toString())
                    .filter(name -> pattern.matcher(name).matches())
                    .sorted().toList();
        } catch (IOException | URISyntaxException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The model files of the data folder. */
    private static List<String> modelFiles() {
        return dataFiles(MODEL_FILE);
    }

    /** The language variants of the data folder, each named by its file. */
    static List<String> variants() {
        return modelFiles().stream().filter(name -> languageOf(name) != null).toList();
    }

    /** The language a variant's file name carries, or {@code null} for an official original. */
    private static String languageOf(String file) {
        Matcher matcher = MODEL_FILE.matcher(file);
        assertTrue(matcher.matches(), file);
        return matcher.group(2);
    }

    /** The official original of a variant: the file of the same model version without a language. */
    private static String originalOf(String variant) {
        Matcher matcher = MODEL_FILE.matcher(variant);
        assertTrue(matcher.matches(), variant);
        return "samm-model-" + matcher.group(1) + ".json";
    }

    /**
     * Checks a variant against its original by the structural rule.
     *
     * @return the problems found, each with the JSON pointer where it is; empty when the variant matches
     */
    static List<String> problems(JsonNode original, JsonNode variant) {
        List<String> problems = new ArrayList<>();
        List<String> originalIds = ids(original);
        List<String> variantIds = ids(variant);
        originalIds.stream().filter(id -> !variantIds.contains(id)).forEach(id -> problems.add("missing id " + id));
        variantIds.stream().filter(id -> !originalIds.contains(id)).forEach(id -> problems.add("added id " + id));
        compare("", "", original, variant, problems);
        var language = variant.path(LANGUAGE);
        if (!language.isTextual() || language.asText().isBlank()) {
            problems.add("/language: the variant names no language");
        }
        return problems;
    }

    private static List<String> ids(JsonNode node) {
        List<String> ids = new ArrayList<>();
        collectIds(node, ids);
        return ids;
    }

    private static void collectIds(JsonNode node, List<String> ids) {
        if (node.isObject()) {
            for (var member : node.properties()) {
                if ("id".equals(member.getKey())) {
                    ids.add(member.getValue().asText());
                } else {
                    collectIds(member.getValue(), ids);
                }
            }
        } else if (node.isArray()) {
            node.forEach(entry -> collectIds(entry, ids));
        }
    }

    private static List<String> memberNames(JsonNode object) {
        List<String> names = new ArrayList<>();
        object.fieldNames().forEachRemaining(names::add);
        return names;
    }

    private static void compare(String pointer, String member, JsonNode original, JsonNode variant, List<String> problems) {
        if (original.isObject()) {
            if (!variant.isObject()) {
                problems.add(pointer + ": not an object");
                return;
            }
            var originalNames = memberNames(original);
            var variantNames = memberNames(variant);
            if (!Set.copyOf(originalNames).equals(Set.copyOf(variantNames))) {
                problems.add(pointer + ": members " + variantNames + " instead of " + originalNames);
            }
            for (String name : originalNames) {
                if (!LANGUAGE.equals(name) && variant.has(name)) {
                    compare(pointer + "/" + name, name, original.get(name), variant.get(name), problems);
                }
            }
        } else if (original.isArray()) {
            if (!variant.isArray()) {
                problems.add(pointer + ": not a list");
                return;
            }
            if (original.size() != variant.size()) {
                problems.add(pointer + ": " + variant.size() + " entries instead of " + original.size());
            }
            for (int i = 0; i < Math.min(original.size(), variant.size()); i++) {
                compare(pointer + "/" + i, member, original.get(i), variant.get(i), problems);
            }
        } else if (TEXT_MEMBERS.contains(member)) {
            if (!variant.isTextual() || variant.asText().isBlank()) {
                problems.add(pointer + ": empty text");
            } else if (variant.asText().equals(original.asText()) && !TERMS_THAT_STAY.contains(variant.asText())) {
                problems.add(pointer + ": untranslated text \"" + variant.asText() + "\"");
            }
        } else if (!original.equals(variant)) {
            problems.add(pointer + ": " + variant + " instead of " + original);
        }
    }

    @Nested
    @DisplayName("the shipped model files")
    class Shipped {

        @Test
        @DisplayName("the data folder holds the English original and its German variant")
        void shouldShipTheGermanVariant() {
            assertAll(
                    () -> assertTrue(modelFiles().contains(ORIGINAL)),
                    () -> assertTrue(variants().contains(GERMAN)),
                    () -> assertEquals(ORIGINAL, originalOf(GERMAN)));
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.SammModelVariantsTest#variants")
        @DisplayName("every variant matches its original by the structural rule")
        void shouldMatchItsOriginal(String variant) {
            assertEquals(List.of(), problems(data(originalOf(variant)), data(variant)), variant);
        }

        @Test
        @DisplayName("each file names its language: the original English, every variant the language of its file name")
        void shouldNameTheLanguage() {
            assertAll(
                    () -> assertEquals("en", data(ORIGINAL).path(LANGUAGE).asText()),
                    () -> variants().forEach(variant ->
                            assertEquals(languageOf(variant), data(variant).path(LANGUAGE).asText(), variant)));
        }

        @Test
        @DisplayName("the German variant has the 15 practices of the original under the same ids")
        void shouldKeepThePracticeIds() {
            var original = data(ORIGINAL).findValues("practices");
            var german = data(GERMAN).findValues("practices");
            List<String> originalIds = new ArrayList<>();
            List<String> germanIds = new ArrayList<>();
            original.forEach(list -> list.forEach(practice -> originalIds.add(practice.path("id").asText())));
            german.forEach(list -> list.forEach(practice -> germanIds.add(practice.path("id").asText())));
            assertAll(
                    () -> assertEquals(15, originalIds.size()),
                    () -> assertEquals(originalIds, germanIds));
        }
    }

    /** The read fixtures of the configuration that carry a schema, found by the member, not by a hand-kept list. */
    static List<String> configurationFixtures() {
        return dataFiles(CONFIGURATION_FIXTURE).stream().filter(name -> data(name).has(SCHEMA)).toList();
    }

    private static List<String> enumOf(JsonNode schema) {
        var enumeration = schema.at("/properties/" + CONTENT_LANGUAGE + "/enum");
        assertTrue(enumeration.isArray(), "the schema lists no enum of " + CONTENT_LANGUAGE);
        List<String> languages = new ArrayList<>();
        enumeration.forEach(language -> languages.add(language.asText()));
        return languages;
    }

    @Nested
    @DisplayName("the content language of the configuration")
    class ContentLanguage {

        @Test
        @DisplayName("the schema of the configuration offers the fixed list of languages")
        void shouldOfferTheFixedList() {
            var schema = data(CONFIGURATION_SCHEMA);
            assertAll(
                    () -> assertEquals(CONTENT_LANGUAGES, enumOf(schema)),
                    () -> assertEquals("string", schema.at("/properties/" + CONTENT_LANGUAGE + "/type").asText()));
        }

        @Test
        @DisplayName("the fixtures that carry a schema are found, the read of the installation among them")
        void shouldFindTheFixtures() {
            var fixtures = configurationFixtures();
            assertAll(
                    () -> assertTrue(fixtures.contains("admin-configuration.json"), fixtures::toString),
                    () -> assertTrue(fixtures.contains("admin-configuration-empty.json"), fixtures::toString),
                    () -> assertFalse(fixtures.contains(CONFIGURATION_SCHEMA), fixtures::toString));
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.SammModelVariantsTest#configurationFixtures")
        @DisplayName("the schema embedded in every read fixture offers the fixed list of languages")
        void shouldOfferTheFixedListInEveryFixture(String fixture) {
            assertEquals(CONTENT_LANGUAGES, enumOf(data(fixture).path(SCHEMA)), fixture);
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.SammModelVariantsTest#configurationFixtures")
        @DisplayName("every non-empty configuration value carries a content language the schema offers")
        void shouldCarryTheContentLanguage(String fixture) {
            var value = data(fixture).path("value");
            if (value.isObject() && !value.isEmpty()) {
                var language = value.path(CONTENT_LANGUAGE);
                assertAll(fixture,
                        () -> assertTrue(language.isTextual(), "the value carries no " + CONTENT_LANGUAGE),
                        () -> assertTrue(CONTENT_LANGUAGES.contains(language.asText()), language::toString));
            }
        }

        @Test
        @DisplayName("at least one fixture carries a non-empty value, so the check of the value is not empty")
        void shouldCheckAtLeastOneValue() {
            assertTrue(configurationFixtures().stream()
                    .map(fixture -> data(fixture).path("value"))
                    .anyMatch(value -> value.isObject() && !value.isEmpty()));
        }
    }

    /** The name of a practice in a model file, found by its id. */
    private static String practiceName(String model, String practiceId) {
        for (var function : data(model).path("functions")) {
            for (var practice : function.path("practices")) {
                if (practiceId.equals(practice.path("id").asText())) {
                    return practice.path("name").asText();
                }
            }
        }
        throw new AssertionError("no practice " + practiceId + " in " + model);
    }

    @Nested
    @DisplayName("the Due list of the German content language")
    class DueVariant {

        private static final String DUE = "due-workshop-lifecycle.json";
        private static final String DUE_GERMAN = "due-workshop-lifecycle-de.json";
        private static final String TITLE_POINTER = "/items/0/title";
        private static final String TITLE_PREFIX = "Payments 2026 Q4: ";

        @Test
        @DisplayName("the review of a practice names the practice by its name in the model file of the language")
        void shouldNameThePracticeInItsLanguage() {
            assertAll(
                    () -> assertEquals(TITLE_PREFIX + practiceName(ORIGINAL, "sm"), data(DUE).at(TITLE_POINTER).asText()),
                    () -> assertEquals(TITLE_PREFIX + practiceName(GERMAN, "sm"), data(DUE_GERMAN).at(TITLE_POINTER).asText()));
        }

        @Test
        @DisplayName("the German variant equals the English fixture except that one title")
        void shouldDifferInThatTitleOnly() {
            var english = (ObjectNode) data(DUE).deepCopy();
            var german = (ObjectNode) data(DUE_GERMAN).deepCopy();
            ((ObjectNode) english.at("/items/0")).remove("title");
            ((ObjectNode) german.at("/items/0")).remove("title");
            assertEquals(english, german);
        }
    }

    @Nested
    @DisplayName("the check fails a variant that breaks the rule")
    class Refusals {

        private final JsonNode original = data(ORIGINAL);
        private final ObjectNode german = (ObjectNode) data(GERMAN).deepCopy();

        private ArrayNode firstQuestions(JsonNode model) {
            return (ArrayNode) model.at("/functions/0/practices/0/streams/0/questions");
        }

        private ObjectNode firstPractice(JsonNode model) {
            return (ObjectNode) model.at("/functions/0/practices/0");
        }

        @Test
        @DisplayName("a missing id")
        void shouldFailAMissingId() {
            String id = firstQuestions(german).get(2).path("id").asText();
            firstQuestions(german).remove(2);
            var problems = problems(original, german);
            assertAll(
                    () -> assertTrue(problems.contains("missing id " + id), problems::toString),
                    () -> assertTrue(problems.contains("/functions/0/practices/0/streams/0/questions: 2 entries instead of 3"),
                            problems::toString));
        }

        @Test
        @DisplayName("an added id")
        void shouldFailAnAddedId() {
            var extra = (ObjectNode) firstQuestions(german).get(2).deepCopy();
            extra.put("id", "sm-a-4");
            firstQuestions(german).add(extra);
            var problems = problems(original, german);
            assertTrue(problems.contains("added id sm-a-4"), problems::toString);
        }

        @Test
        @DisplayName("a changed value that is no text")
        void shouldFailAChangedValue() {
            ((ObjectNode) firstQuestions(german).get(0)).put("level", 2);
            var problems = problems(original, german);
            assertEquals(List.of("/functions/0/practices/0/streams/0/questions/0/level: 2 instead of 1"), problems);
        }

        @Test
        @DisplayName("an empty text")
        void shouldFailAnEmptyText() {
            firstPractice(german).put("name", " ");
            assertEquals(List.of("/functions/0/practices/0/name: empty text"), problems(original, german));
        }

        @Test
        @DisplayName("a text equal to the original's that is not on the named list")
        void shouldFailAnUntranslatedText() {
            String english = firstPractice(original).path("name").asText();
            firstPractice(german).put("name", english);
            assertEquals(List.of("/functions/0/practices/0/name: untranslated text \"" + english + "\""),
                    problems(original, german));
        }

        @Test
        @DisplayName("a term on the named list may stay untranslated")
        void shouldAcceptATermThatStays() {
            var englishCopy = (ObjectNode) original.deepCopy();
            firstPractice(englishCopy).put("name", "SAMM");
            firstPractice(german).put("name", "SAMM");
            assertEquals(List.of(), problems(englishCopy, german));
        }

        @Test
        @DisplayName("a variant that names no language")
        void shouldFailAMissingLanguage() {
            german.remove(LANGUAGE);
            var problems = problems(original, german);
            assertAll(
                    () -> assertTrue(problems.contains("/language: the variant names no language"), problems::toString),
                    () -> assertFalse(problems.isEmpty()));
        }
    }
}
