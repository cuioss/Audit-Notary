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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.PartState;
import de.cuioss.notary.audit.service.LibraryRepositoryRules;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The configurations of the test server: the directory, and the ones a file derives from it (AUN-TEST-1)")
class ConfigurationsTest {

    private static final Path DIRECTORY = Path.of("config");

    @TempDir
    private Path temp;

    private Configurations load(String named) throws IOException {
        var file = temp.resolve("configurations.yaml");
        Files.writeString(file, named);
        return Configurations.load(DIRECTORY, file, temp.resolve("work"), new LibraryRepositoryRules());
    }

    @Test
    @DisplayName("the configurations of the module are read, the default first, and each differs from it as it says")
    void configurationsOfTheModule() throws Exception {
        var configurations = Configurations.load(DIRECTORY, Path.of("configurations.yaml"), temp.resolve("work"),
                new LibraryRepositoryRules());
        var standard = configurations.content(Configurations.DEFAULT).orElseThrow();
        var moduleOff = configurations.content("module-off").orElseThrow();
        var longName = configurations.content("long-name").orElseThrow();

        var named = new ArrayList<>(List.of(Configurations.DEFAULT));
        new ObjectMapper(new YAMLFactory()).readTree(Path.of("configurations.yaml").toFile()).fieldNames()
                .forEachRemaining(named::add);
        assertEquals(named, configurations.names());
        assertTrue(named.size() > 1);
        assertFalse(standard.elements().get(1).off());
        assertTrue(moduleOff.elements().get(1).off());
        assertEquals("threat-models", moduleOff.elements().get(1).id());
        assertEquals(standard.displays(), moduleOff.displays());
        assertEquals("Test notes", standard.displays().get("test-note").name().get("en"));
        assertEquals("Records of processing activities and technical measures",
                longName.displays().get("test-note").name().get("en"));
        try (var left = Files.list(temp.resolve("work"))) {
            assertEquals(List.of(), left.toList(), "no written configuration is left behind");
        }
        assertEquals(standard.rail(), longName.rail());
        assertTrue(configurations.content("no-such-configuration").isEmpty());
    }

    @Test
    @DisplayName("a module file that is written back with a key replaced reads as the one of the directory")
    void rewrittenModuleFile() throws Exception {
        var configurations = load("""
                recoloured:
                  modules/samm.yaml:
                    owner: catalogs/team/security
                """);

        assertEquals(configurations.content(Configurations.DEFAULT).orElseThrow().parts(),
                configurations.content("recoloured").orElseThrow().parts());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "a right|audit-notary.yaml|rights: {readers: [{element: samm, actions: [read]}]}|changes more than the content elements: [rights]",
            "the fetch interval|audit-notary.yaml|fetch: {interval: PT2H}|changes more than the content elements: [fetchInterval]",
            "the content language|audit-notary.yaml|content-language: de|changes more than the content elements: [content]",
            "a rail group with a reserved id|audit-notary.yaml|rail: {groups: [{id: registers, name: {en: A, de: B}, entries: []}]}|is not valid",
            "a file the directory does not hold|modules/none.yaml|module: none|is no file of the configuration directory",
            "a file outside the directory|../configurations.yaml|module: none|is no file of the configuration directory",
            "a file without keys|audit-notary.yaml|[rail]|names no keys of audit-notary.yaml",
            "an entry the list does not have|audit-notary.yaml|categories: {no-such: {off: true}}|names the entry no-such of audit-notary.yaml#/categories",
            "an entry without members|audit-notary.yaml|categories: {samm: off}|names the entry samm of audit-notary.yaml#/categories"})
    @DisplayName("a configuration is refused when it changes more than the content elements, is not valid or names no file")
    void refused(String what, String file, String keys, String reason) {
        var named = "broken:\n  " + file + ":\n    " + keys + "\n";

        var refused = assertThrows(IllegalStateException.class, () -> load(named), what);

        assertTrue(refused.getMessage().contains(reason), refused.getMessage());
        assertTrue(refused.getMessage().contains("broken"), refused.getMessage());
    }

    @Test
    @DisplayName("a mapping from id to members replaces the entries it names, and the list keeps the others and its order")
    void entriesById() throws Exception {
        var configurations = load("""
                switched:
                  audit-notary.yaml:
                    categories: {isms: {off: true}, meeting-minutes: {}}
                """);

        var base = configurations.content(Configurations.DEFAULT).orElseThrow().elements();
        var switched = configurations.content("switched").orElseThrow().elements();
        assertEquals(base.stream().map(ContentSettings.Element::id).toList(),
                switched.stream().map(ContentSettings.Element::id).toList());
        assertEquals(List.of("isms", "supplier-assessment"),
                switched.stream().filter(ContentSettings.Element::off).map(ContentSettings.Element::id).toList());
        assertEquals(List.of("meeting-minutes", "supplier-assessment"),
                base.stream().filter(ContentSettings.Element::off).map(ContentSettings.Element::id).toList());
    }

    @Test
    @DisplayName("a configuration that places an element elsewhere is refused")
    void placementChanged() throws Exception {
        var file = Files.readString(DIRECTORY.resolve("audit-notary.yaml"));
        var placement = file.substring(file.indexOf("placement:\n"), file.indexOf("rights:\n"))
                .replace("path: samm }", "path: elsewhere }");
        var named = "moved:\n  audit-notary.yaml:\n" + placement.indent(4);

        var refused = assertThrows(IllegalStateException.class, () -> load(named));

        assertTrue(refused.getMessage().contains("changes more than the content elements: [placement]"),
                refused.getMessage());
    }

    @Test
    @DisplayName("a configuration that names no files is refused")
    void withoutFiles() {
        var refused = assertThrows(IllegalStateException.class, () -> load("broken: 3\n"));

        assertTrue(refused.getMessage().contains("The configuration broken names no files"), refused.getMessage());
    }

    @Test
    @DisplayName("a part that a configuration switches off is off, as the application reads the word")
    void partSwitchedOff() throws Exception {
        var configurations = load("""
                part-off:
                  modules/incident-reports.yaml:
                    parts:
                      - {id: incident, state: off, name: {en: Incidents, de: Vorfälle}}
                """);

        assertEquals(PartState.USED, configurations.content(Configurations.DEFAULT).orElseThrow().parts()
                .get("incident-reports").get("incident"));
        assertEquals(PartState.OFF, configurations.content("part-off").orElseThrow().parts().get("incident-reports")
                .get("incident"));
    }

    @Test
    @DisplayName("the name default is the directory, and no configuration of the file takes it")
    void defaultIsTaken() {
        var refused = assertThrows(IllegalStateException.class, () -> load("default:\n  audit-notary.yaml: {}\n"));

        assertTrue(refused.getMessage().contains("default"), refused.getMessage());
    }
}
