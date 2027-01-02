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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("SammModels: the SAMM model versions the release ships")
class SammModelsTest {

    private static final Path MOCK = Path.of("../web-mock/src/main/resources/scenarios/data");
    private static final String DIRECTORY = "META-INF/audit-notary/samm/models/";
    private static final String VERSION = "v2.2.0";

    private static String resource(String name) throws IOException {
        try (var in = SammModels.class.getClassLoader().getResourceAsStream(DIRECTORY + name)) {
            assertNotNull(in, name);
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    /** Every shipped file: its version, its language and the name its copy in the mock and its notice start with. */
    static Stream<Arguments> shipped() {
        return SammModels.SHIPPED.entrySet().stream().flatMap(version -> version.getValue().stream()
                .map(language -> Arguments.of(version.getKey(), language, "samm-model-" + version.getKey()
                        + (language.equals(version.getValue().getFirst()) ? "" : "." + language))));
    }

    @ParameterizedTest
    @MethodSource("shipped")
    @DisplayName("a shipped file is the file of the mock")
    void sameAsMock(String version, String language, String name) throws Exception {
        assertEquals(Files.readString(MOCK.resolve(name + ".json")), resource(version + "/" + language + ".json"));
    }

    @ParameterizedTest
    @MethodSource("shipped")
    @DisplayName("each file has a notice beside it that names the file and its licence")
    void notice(String version, String language, String name) throws Exception {
        var notice = resource(version + "/" + name + ".NOTICE.txt");

        assertTrue(notice.startsWith(language + ".json\n"), notice);
        assertTrue(notice.contains("CC BY-SA 4.0"), notice);
    }

    @Test
    @DisplayName("a file is read with every function, practice, stream, question and answer")
    void original() {
        var model = SammModels.find(VERSION, "en").orElseThrow();
        var practice = model.functions().getFirst().practices().getFirst();
        var question = practice.streams().getFirst().questions().getFirst();
        var questions = model.functions().stream().flatMap(function -> function.practices().stream())
                .flatMap(each -> each.streams().stream()).flatMap(stream -> stream.questions().stream()).toList();

        assertAll(
                () -> assertEquals("OWASP SAMM", model.model()),
                () -> assertEquals(VERSION, model.version()),
                () -> assertEquals("en", model.language()),
                () -> assertEquals("https://github.com/owaspsamm/core/tree/v2.2.0/model", model.source()),
                () -> assertTrue(model.licence().startsWith("CC BY-SA 4.0"), model.licence()),
                () -> assertTrue(model.attribution().contains("OWASP SAMM project"), model.attribution()),
                () -> assertEquals("Governance", model.functions().getFirst().name()),
                () -> assertEquals("SM", practice.shortName()),
                () -> assertEquals("Strategy and Metrics", practice.name()),
                () -> assertTrue(practice.description().startsWith("This practice forms the basis"), practice.description()),
                () -> assertEquals(List.of("A", "B"), practice.streams().stream().map(SammModel.PracticeStream::letter).toList()),
                () -> assertEquals("Create and Promote", practice.streams().getFirst().name()),
                () -> assertEquals("sm-a-1", question.id()),
                () -> assertEquals(1, question.level()),
                () -> assertEquals("Identify the organization's risk appetite", question.activity()),
                () -> assertEquals("Do you understand the enterprise-wide risk appetite for your applications?", question.text()),
                () -> assertEquals(4, question.quality().size()),
                () -> assertEquals(new SammModel.AnswerOption(0.25, "Yes, it covers general risks"), question.answers().get(1)),
                () -> assertEquals(90, questions.size()),
                () -> assertTrue(questions.stream().allMatch(each -> List.of(0.0, 0.25, 0.5, 1.0)
                        .equals(each.answers().stream().map(SammModel.AnswerOption::value).toList()))));
    }

    @Test
    @DisplayName("the German translation has the ids of the original and its own texts")
    void translation() {
        var german = SammModels.find(VERSION, "de").orElseThrow();

        assertEquals("de", german.language());
        assertTrue(german.attribution().endsWith("samm-model-v2.2.0.de.NOTICE.txt."), german.attribution());
        assertEquals(practices(SammModels.find(VERSION, "en").orElseThrow()), practices(german));
        assertEquals("Strategie und Kennzahlen", german.functions().getFirst().practices().getFirst().name());
    }

    @Test
    @DisplayName("every shipped version is one the module file can pin, with the functions and practices the registry lists")
    void registry() {
        assertTrue(ModuleRegistry.SAMM_VERSIONS.keySet().containsAll(SammModels.SHIPPED.keySet()));
        SammModels.SHIPPED.forEach((version, languages) -> languages.forEach(language -> assertEquals(
                ModuleRegistry.SAMM_VERSIONS.get(version), practices(SammModels.find(version, language).orElseThrow()),
                version + " " + language)));
    }

    @Test
    @DisplayName("a version or a language the release does not ship is absent")
    void absent() {
        assertEquals(Optional.of("en"), SammModels.originalLanguage(VERSION));
        assertEquals(Optional.empty(), SammModels.originalLanguage("v2.1.0"));
        assertEquals(Optional.empty(), SammModels.find("v2.1.0", "en"));
        assertEquals(Optional.empty(), SammModels.find(VERSION, "fr"));
    }

    private static Map<String, List<String>> practices(SammModel model) {
        return model.functions().stream().collect(Collectors.toMap(SammModel.BusinessFunction::id,
                function -> function.practices().stream().map(SammModel.SecurityPractice::id).toList()));
    }
}
