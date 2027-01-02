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
package de.cuioss.notary.audit.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.service.LibraryRepositoryRules;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeFalse;

@EnableTestLogger
@DisplayName("The SAMM model files of a configuration: the original and The Structural Rule (category-samm.adoc)")
class SammModelFilesTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String MODELS = "modules/samm/models";
    private static final String SHIPPED = MODELS + "/v2.2.0";
    private static final String ENGLISH = SHIPPED + "/en.json";
    private static final String GERMAN = SHIPPED + "/de.json";
    private static final String PRACTICE = "/functions/0/practices/0";
    private static final String QUESTIONS = PRACTICE + "/streams/0/questions";

    private final ConfigurationLoader loader = new ConfigurationLoader(_ -> null, new LibraryRepositoryRules());

    @TempDir
    private Path directory;

    /** The example configuration with both files as the release ships them. */
    @BeforeEach
    void openDirectory() throws IOException {
        ExampleConfiguration.copyTo(directory);
        write(ENGLISH, model("en"));
        write(GERMAN, model("de"));
    }

    private static ObjectNode model(String language) {
        return (ObjectNode) SammModels.tree("v2.2.0", language).orElseThrow();
    }

    private void write(String file, JsonNode content) throws IOException {
        write(file, MAPPER.writeValueAsString(content));
    }

    private void write(String file, String text) throws IOException {
        var path = directory.resolve(file);
        Files.createDirectories(path.getParent());
        Files.writeString(path, text);
    }

    private List<String> violations() {
        return texts(loader.read(directory).violations());
    }

    private static List<String> texts(List<Violation> violations) {
        return violations.stream().map(violation -> violation.place() + " " + violation.code()).toList();
    }

    private void assertValid() {
        var result = loader.read(directory);
        assertEquals(List.of(), result.violations());
        assertEquals(List.of(), result.warnings());
        assertNotNull(result.configuration());
    }

    @Test
    @DisplayName("the files as the release ships them are valid, in another layout as well")
    void shippedFiles() throws Exception {
        assertValid();

        write(ENGLISH, MAPPER.writerWithDefaultPrettyPrinter().writeValueAsString(model("en")));
        var reordered = MAPPER.createObjectNode().set("functions", model("en").get("functions"));
        ((ObjectNode) reordered).setAll(model("en"));
        write(GERMAN + ".orig", "not read");
        write(SHIPPED + "/de.NOTICE.txt", "not read");
        write(ENGLISH, reordered);
        assertValid();
    }

    @ParameterizedTest
    @ValueSource(strings = {ENGLISH, GERMAN, SHIPPED, MODELS, "modules/samm"})
    @DisplayName("a file or a directory that is not there refuses nothing")
    void missing(String path) throws Exception {
        try (var files = Files.walk(directory.resolve(path))) {
            for (Path file : files.sorted((first, second) -> second.compareTo(first)).toList()) {
                Files.delete(file);
            }
        }

        assertValid();
    }

    @Test
    @DisplayName("a version whose original the release does not ship is a warning at its directory, whatever its files hold")
    void notShipped() throws Exception {
        write(MODELS + "/v2.1.0/en.json", "{");

        var result = loader.read(directory);

        assertEquals(List.of(), result.violations());
        assertEquals(List.of(MODELS + "/v2.1.0 MODEL_NOT_SHIPPED"), texts(result.warnings()));
        assertTrue(result.warnings().getFirst().rule().contains("not checked"), result.warnings()::toString);
    }

    @Test
    @DisplayName("the files are checked when no module has a file of its own")
    void withoutModuleFiles() throws Exception {
        try (var files = Files.list(directory.resolve("modules"))) {
            for (Path file : files.filter(Files::isRegularFile).toList()) {
                Files.delete(file);
            }
        }
        write(ENGLISH, model("en").put("source", "another"));

        assertTrue(violations().contains(ENGLISH + "#/source MODEL_ORIGINAL_CHANGED"), violations()::toString);
    }

    @Test
    @DisplayName("the files are checked while the module is switched off")
    void switchedOff() throws Exception {
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "  - id: samm\n",
                "  - id: samm\n    off: true\n");
        write(GERMAN, "{}");

        assertTrue(violations().contains(GERMAN + "#/functions MODEL_STRUCTURE"), violations()::toString);
    }

    @ParameterizedTest
    @ValueSource(strings = {"EN.json", "en.JSON", "german.json", "de-AT.json"})
    @DisplayName("a JSON file under another name is refused, so that none is taken for a checked one")
    void fileName(String name) throws Exception {
        Files.delete(directory.resolve(ENGLISH));
        write(SHIPPED + "/" + name, "{}");

        assertEquals(List.of(SHIPPED + "/" + name + " PATTERN"), violations());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "no JSON|{\"model\": |SYNTAX",
            "YAML|model: OWASP SAMM|SYNTAX",
            "a member written twice|{\"model\": \"a\", \"model\": \"b\"}|SYNTAX",
            "a second document|{} {}|SYNTAX",
            "a list|[]|TYPE"})
    @DisplayName("a file that holds no JSON object is refused")
    void syntax(String name, String text, String code) throws Exception {
        write(GERMAN, text);

        assertEquals(List.of(GERMAN + " " + code), violations(), name);
    }

    @Test
    @DisplayName("a directory in the place of a file, and a directory that cannot be searched, are refused")
    void unreadable() throws Exception {
        Files.delete(directory.resolve(GERMAN));
        Files.createDirectory(directory.resolve(GERMAN));
        assertEquals(List.of(GERMAN + " FILE_NOT_FOUND"), violations());
        Files.delete(directory.resolve(GERMAN));

        for (String parent : List.of("modules/samm", MODELS, SHIPPED)) {
            var path = directory.resolve(parent);
            var permissions = Files.getPosixFilePermissions(path);
            Files.setPosixFilePermissions(path, PosixFilePermissions.fromString("rw-------"));
            try {
                assumeFalse(Files.isExecutable(path), "the user may search every directory");
                assertEquals(List.of(parent + " FILE_NOT_FOUND"), violations());
            } finally {
                Files.setPosixFilePermissions(path, permissions);
            }
        }
    }

    @Nested
    @DisplayName("the official original")
    class Original {

        private final ObjectNode model = model("en");

        private void assertRefused(String... places) throws IOException {
            write(ENGLISH, model);
            assertEquals(List.of(places).stream().map(place -> ENGLISH + "#" + place + " MODEL_ORIGINAL_CHANGED").toList(),
                    violations());
        }

        @Test
        @DisplayName("is refused with one changed word, at the place of the text")
        void changedWord() throws Exception {
            var question = (ObjectNode) model.at(QUESTIONS + "/0");
            question.put("text", question.get("text").textValue().replace("understand", "know"));

            assertRefused(QUESTIONS + "/0/text");
        }

        @Test
        @DisplayName("is refused with a changed value, criterion, term or language")
        void changedValues() throws Exception {
            ((ObjectNode) model.at(QUESTIONS + "/0/answers/1")).put("value", 0.3);
            ((ArrayNode) model.at(QUESTIONS + "/0/quality")).set(2, "Other");
            ((ObjectNode) model.at(QUESTIONS + "/1")).put("level", "2");
            model.put("model", "SAMM").put("language", "de");

            assertRefused("/model", "/language", QUESTIONS + "/0/quality/2", QUESTIONS + "/0/answers/1/value",
                    QUESTIONS + "/1/level");
        }

        @Test
        @DisplayName("is refused with white space added to a text")
        void whiteSpace() throws Exception {
            model.put("attribution", model.get("attribution").textValue() + " ");

            assertRefused("/attribution");
        }
    }

    @Nested
    @DisplayName("a translation")
    class Translation {

        private final ObjectNode model = model("de");

        private void assertRefused(String... places) throws IOException {
            write(GERMAN, model);
            assertEquals(List.of(places).stream().map(place -> GERMAN + "#" + place + " MODEL_STRUCTURE").toList(),
                    violations());
        }

        private ObjectNode object(String pointer) {
            return (ObjectNode) model.at(pointer);
        }

        private ArrayNode list(String pointer) {
            return (ArrayNode) model.at(pointer);
        }

        @Test
        @DisplayName("may have other texts, and a term that stays is not in question")
        void edited() throws Exception {
            object(PRACTICE).put("name", "Eine andere Übersetzung").put("description", "OWASP SAMM");
            write(GERMAN, model);

            assertValid();
        }

        @Test
        @DisplayName("is refused with a missing id, at the list, and the entries behind it are compared with their own")
        void missingId() throws Exception {
            list(QUESTIONS).remove(1);

            assertRefused(QUESTIONS);
            assertTrue(loader.read(directory).violations().getFirst().rule().contains("sm-a-2"));
        }

        @Test
        @DisplayName("is refused with a changed id, at the entry and at the list that lacks the original's")
        void changedId() throws Exception {
            object(QUESTIONS + "/0").put("id", "SM-A-1");

            assertRefused(QUESTIONS + "/0", QUESTIONS);
        }

        @Test
        @DisplayName("is refused with an added, a repeated or an unnamed entry")
        void addedEntries() throws Exception {
            list(QUESTIONS).add(object(QUESTIONS + "/2").deepCopy().put("id", "sm-a-4")).add(object(QUESTIONS + "/2").deepCopy())
                    .add("sm-a-5");

            assertRefused(QUESTIONS + "/3", QUESTIONS + "/4", QUESTIONS + "/5");
        }

        @Test
        @DisplayName("is refused with its entries in another order")
        void order() throws Exception {
            var practices = list("/functions/0/practices");
            practices.add(practices.remove(0));
            var streams = list("/functions/1/practices/0/streams");
            streams.add(streams.remove(0));

            assertRefused("/functions/0/practices", "/functions/1/practices/0/streams");
        }

        @Test
        @DisplayName("is refused with fewer entries in a list whose entries have no id")
        void entries() throws Exception {
            list(QUESTIONS + "/0/quality").remove(0);
            list(QUESTIONS + "/0/answers").removeAll();

            assertRefused(QUESTIONS + "/0/quality", QUESTIONS + "/0/answers");
        }

        @Test
        @DisplayName("is refused with a missing, an empty, or an added member")
        void members() throws Exception {
            object(PRACTICE).remove("shortName");
            object(QUESTIONS + "/0").putNull("activity").put("hint", "Neu");
            model.put("changed", "2027");

            assertRefused(PRACTICE + "/shortName", QUESTIONS + "/0/activity", QUESTIONS + "/0/hint", "/changed");
        }

        @Test
        @DisplayName("is refused with a member of another shape")
        void shapes() throws Exception {
            object(QUESTIONS + "/0").put("quality", "Text");
            object(QUESTIONS + "/0").putObject("text");
            list(QUESTIONS + "/0/answers").set(0, MAPPER.createArrayNode());

            assertRefused(QUESTIONS + "/0/text", QUESTIONS + "/0/quality", QUESTIONS + "/0/answers/0");
        }

        @Test
        @DisplayName("is refused with a changed value that is no text")
        void values() throws Exception {
            object(QUESTIONS + "/0").put("level", 2);
            object(QUESTIONS + "/0/answers/3").put("value", true);
            object(PRACTICE).put("shortName", "SuM");

            assertRefused(PRACTICE + "/shortName", QUESTIONS + "/0/level", QUESTIONS + "/0/answers/3/value");
        }

        @ParameterizedTest(name = "[{0}]")
        @ValueSource(strings = {"", "  ", "\u00a0", "\u200b", "-", "Strategy and Metrics", " Strategy and Metrics\n",
                "Strategy and Metrics\u00a0", "\u200bStrategy and Metrics", "Strategy\u00a0and Metrics",
                "Strategy\u034f and Metrics", "Strategy and Metrics\ufe0f", "Strategy and Metrics\udb40\udd00", "\u3164",
                "Strategy and Metrics\ufff0", "\u2065Strategy and Metrics", "Strategy and Metrics\udb43\udfff"})
        @DisplayName("is refused with an empty text and with the text of the original, white space and invisible characters aside")
        void texts(String text) throws Exception {
            object(PRACTICE).put("name", text);

            assertRefused(PRACTICE + "/name");
        }

        @ParameterizedTest
        @CsvSource({"TEXT_MEMBERS,TEXTS", "TERMS_THAT_STAY,TERMS"})
        @DisplayName("is checked with the texts and the terms the check of the mock has")
        void listsOfTheMock(String constant, String own) throws Exception {
            var source = Files.readString(Path.of("../web-mock/src/test/java/de/cuioss/notary/audit/mock/SammModelVariantsTest.java"));
            var list = Pattern.compile(constant + " = Set\\.of\\(([^)]*)\\)").matcher(source);

            assertTrue(list.find(), constant);
            var members = Pattern.compile("\"([^\"]*)\"").matcher(list.group(1)).results()
                    .map(member -> member.group(1)).collect(Collectors.toSet());
            assertEquals(members, "TEXTS".equals(own) ? SammModelRule.TEXTS : SammModelRule.TERMS);
        }

        @Test
        @DisplayName("is refused when its member language is not the language of its file name")
        void language() throws Exception {
            model.put("language", "en");
            assertRefused("/language");

            model.remove("language");
            assertRefused("/language");

            write(GERMAN, model("de"));
            write(SHIPPED + "/fr.json", model("de"));
            assertEquals(List.of(SHIPPED + "/fr.json#/language MODEL_STRUCTURE"), violations());
        }

        @Test
        @DisplayName("is refused with a placeholder, as every file but audit-notary.yaml")
        void placeholder() throws Exception {
            object(PRACTICE).put("name", "${NAME}");
            write(GERMAN, model);

            assertEquals(List.of(GERMAN + "#" + PRACTICE + "/name PLACEHOLDER"), violations());
        }
    }
}
