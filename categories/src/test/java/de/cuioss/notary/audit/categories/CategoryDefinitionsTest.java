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
package de.cuioss.notary.audit.categories;

import de.cuioss.git.document.forms.Kind;
import de.cuioss.git.document.forms.KindConfiguration;
import de.cuioss.git.document.forms.SchemaValidator;
import de.cuioss.git.document.forms.ValidationResult;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The category definitions of the modules (AUN-GEN-1)")
class CategoryDefinitionsTest {

    private static final SchemaValidator VALIDATOR = new SchemaValidator();

    /** The narrative fragments of the incident example, by the names its template inserts. */
    private static final Map<String, String> NARRATIVE = Map.of(
            "course", "The course of the incident.",
            "root-cause-analysis", "The analysis of the root cause.",
            "lessons", "The lessons.");

    @TempDir
    private Path temp;

    static Stream<String> modules() {
        return ModuleDefinition.MODULES.keySet().stream().sorted();
    }

    static Stream<Arguments> kinds() {
        return modules().flatMap(module -> ModuleDefinition.MODULES.get(module).stream()
                .map(kind -> Arguments.of(module, kind)));
    }

    @Test
    @DisplayName("every directory of a definition is a module of the test")
    void everyDefinitionIsTested() throws IOException {
        try (var directories = Files.list(ModuleDefinition.DEFINITIONS)) {
            assertEquals(ModuleDefinition.MODULES.keySet(),
                    directories.map(directory -> directory.getFileName().toString()).collect(Collectors.toSet()));
        }
    }

    @ParameterizedTest
    @MethodSource("modules")
    @DisplayName("kinds.yaml loads, in its order and under the id of the module as alias")
    void kindsLoad(String module) {
        var kinds = ModuleDefinition.of(module).kinds().kinds();

        assertAll(
                () -> assertEquals(ModuleDefinition.MODULES.get(module), kinds.stream().map(Kind::id).toList()),
                () -> assertEquals(Set.of(module), kinds.stream().map(Kind::repository).collect(Collectors.toSet())));
    }

    @ParameterizedTest
    @MethodSource("modules")
    @DisplayName("every file of a definition is named by kinds.yaml")
    void noFileIsLeftOver(String module) throws IOException {
        var definition = ModuleDefinition.of(module);
        Set<String> named = new HashSet<>(Set.of(KindConfiguration.FILE));
        for (Kind kind : definition.kinds().kinds()) {
            Stream.of(kind.schema(), kind.template(), kind.workflow(), kind.stages()).filter(Objects::nonNull)
                    .forEach(named::add);
        }
        try (var files = Files.walk(definition.directory())) {
            assertEquals(named, files.filter(Files::isRegularFile)
                    .map(file -> definition.directory().relativize(file).toString().replace('\\', '/'))
                    .collect(Collectors.toSet()));
        }
    }

    @ParameterizedTest
    @MethodSource("modules")
    @DisplayName("an unknown key of a kind refuses the definition, one that starts with x- does not")
    void unknownKeyIsRefused(String module) throws IOException {
        var definition = ModuleDefinition.of(module).directory().resolve(KindConfiguration.FILE);
        var kinds = Files.readString(definition);
        var file = temp.resolve(KindConfiguration.FILE);

        Files.writeString(file, kinds + "    display: {}\n");
        var unknown = ModuleDefinition.load(module, temp);
        Files.writeString(file, kinds + "    x-display: {}\n");
        var extension = ModuleDefinition.load(module, temp);

        assertAll(
                () -> assertFalse(unknown.isOk(), "an unknown key"),
                () -> assertNotNull(unknown.detail()),
                () -> assertTrue(String.valueOf(unknown.detail()).contains("unknown key"), unknown::detail),
                () -> assertTrue(extension.isOk(), extension::detail));
    }

    @ParameterizedTest
    @MethodSource("kinds")
    @DisplayName("the example of a kind is valid and holds every mandatory field")
    void exampleIsValid(String module, String kind) {
        var definition = ModuleDefinition.of(module);
        var schema = definition.document(kind).schema();
        var example = definition.example(kind);

        assertAll(
                () -> assertInstanceOf(ValidationResult.Valid.class, VALIDATOR.validate(schema, example),
                        () -> VALIDATOR.validate(schema, example).toString()),
                () -> assertInstanceOf(ValidationResult.Valid.class, VALIDATOR.required(schema, example),
                        () -> VALIDATOR.required(schema, example).toString()));
    }

    @ParameterizedTest
    @MethodSource("kinds")
    @DisplayName("the template of a kind renders its example")
    void templateRenders(String module, String kind) {
        var definition = ModuleDefinition.of(module);
        var template = Objects.requireNonNull(definition.document(kind).template());
        var data = new LinkedHashMap<>(definition.example(kind));
        data.put("gdr", Map.of("state", "draft"));

        assertEquals(definition.exampleOutput(kind), ModuleDefinition.value(template.render(data, NARRATIVE)));
    }

    /** A link into another module is in no example, because the repository of a test holds the documents of one module. */
    @Test
    @DisplayName("the template of a risk shows its origin, the one of an incident the risks of its review")
    void linksIntoAnotherModuleAreRendered() {
        var risk = ModuleDefinition.of("isms").document("risk").template();
        var incident = ModuleDefinition.of("incident-reports").document("incident").template();
        var origin = "samm/scope/01JZC1D3F5H7K9N1Q3S5V7X9Z2";

        var renderedRisk = ModuleDefinition.value(Objects.requireNonNull(risk).render(
                Map.of("gdr", Map.of("state", "draft"), "origin", origin), Map.of()));
        var renderedIncident = ModuleDefinition.value(Objects.requireNonNull(incident).render(
                Map.of("gdr", Map.of("state", "draft"), "review", Map.of("risks", List.of("isms/risk/R-021"))),
                NARRATIVE));

        assertAll(
                () -> assertTrue(renderedRisk.contains("Origin:: " + origin + "\n"), renderedRisk),
                () -> assertTrue(renderedIncident.contains("Risk of the register: isms/risk/R-021\n"), renderedIncident));
    }

    @Test
    @DisplayName("the risks of the ISMS are numbered R-001, every other kind has a document of its own")
    void onlyRisksAreNumbered() {
        var numbered = modules().flatMap(module -> ModuleDefinition.of(module).kinds().kinds().stream())
                .filter(Kind::isNumbered).toList();
        var numbering = Objects.requireNonNull(numbered.getFirst().numbering());

        assertAll(
                () -> assertEquals(List.of("risk"), numbered.stream().map(Kind::id).toList()),
                () -> assertEquals("R-", numbering.prefix()),
                () -> assertEquals(3, numbering.digits()));
    }
}
