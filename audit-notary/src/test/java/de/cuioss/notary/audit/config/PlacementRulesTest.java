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

import de.cuioss.notary.audit.service.LibraryRepositoryRules;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@DisplayName("placement: the map is read, and a wrong one is refused with its code at its pointer (AUN-CONF-1)")
class PlacementRulesTest {

    private static final String CONTENT = "samm-assessments";
    private static final Instant NEW_YEAR = Instant.parse("2027-01-01T00:00:00Z");

    private final ConfigurationLoader loader = new ConfigurationLoader(_ -> null, new LibraryRepositoryRules());

    @TempDir
    private Path directory;

    private Path file;

    @BeforeEach
    void openDirectory() throws IOException {
        ExampleConfiguration.copyTo(directory);
        file = directory.resolve(ConfigurationLoader.FILE_NAME);
    }

    private List<String> violations() {
        return loader.read(directory).violations().stream()
                .map(violation -> violation.pointer() + " " + violation.code()).toList();
    }

    private PlacementMap map() {
        var result = loader.read(directory);
        assertEquals(List.of(), result.violations());
        var configuration = result.configuration();
        assertNotNull(configuration);
        return configuration.placement();
    }

    /** Replaces {@code repositories}, {@code placement} and {@code rights} of the example. */
    private void write(List<String> aliases, String placement) throws IOException {
        var text = Files.readString(file);
        var repositories = aliases.stream().map(alias -> "  - {alias: " + alias + ", remote: \"file:/srv/" + alias
                + ".git\", confidentiality: restricted, retention: unlimited}\n").collect(Collectors.joining());
        Files.writeString(file, text.substring(0, text.indexOf("repositories:")) + "repositories:\n" + repositories
                + "rights: {}\n" + placement + text.substring(text.indexOf("oidc:")));
    }

    /** The example of {@code configuration.adoc}, Placement. */
    private static String documentedDefault() throws IOException {
        var page = Files.readString(Path.of("../doc/specification/configuration.adoc"));
        var start = page.indexOf("placement:\n", page.indexOf("[#_placement]"));
        return page.substring(start, page.indexOf("----", start));
    }

    @Test
    @DisplayName("the default layout of configuration.adoc, with two repositories, is accepted and read")
    void defaultLayout() throws Exception {
        write(List.of("content", "persons"), documentedDefault());

        var map = map();

        assertEquals(Optional.of(new PlacementMap.Place("content", "samm", null)), map.place("samm", NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("content", "configuration", null)),
                map.place(PlacementMap.CONFIGURATION, NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("content", "catalogs", null)),
                map.place(PlacementMap.CATALOGS, NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("persons", "", null)), map.place(PlacementMap.PERSONS, NEW_YEAR));
        assertEquals(7, map.entries().size());
    }

    @Test
    @DisplayName("the default paths with one repository per element are accepted")
    void oneRepositoryPerElement() throws Exception {
        var keys = List.copyOf(map().entries().keySet());
        write(keys.stream().map(key -> "of-" + key).toList(), "placement:\n" + keys.stream()
                .map(key -> "  " + key + ": {repository: of-" + key + "}\n").collect(Collectors.joining()));

        var map = map();

        assertEquals(Optional.of(new PlacementMap.Place("of-isms", "isms", null)), map.place("isms", NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("of-persons", "", null)),
                map.place(PlacementMap.PERSONS, NEW_YEAR));
    }

    @Test
    @DisplayName("one repository for everything is accepted: the person entries lie beside the paths")
    void oneRepository() {
        assertEquals(Optional.of(new PlacementMap.Place(CONTENT, "", null)), map().place(PlacementMap.PERSONS, NEW_YEAR));
    }

    @Test
    @DisplayName("an entry from a day on: the place before the day of the rollover and from it on, the day in UTC")
    void rollover() throws Exception {
        write(List.of("content", "persons", "incidents-2027", "incidents-2028"), documentedDefault());
        ExampleConfiguration.place(file, "incident-reports", """
                  incident-reports:
                    - { repository: incidents-2028, path: incident-reports, from: 2028-01-01 }
                    - { repository: content, path: incident-reports }
                    - { repository: incidents-2027, path: incidents, from: 2027-01-01 }
                """);

        var map = map();

        var start = new PlacementMap.Place("content", "incident-reports", null);
        var second = new PlacementMap.Place("incidents-2027", "incidents", LocalDate.of(2027, 1, 1));
        var third = new PlacementMap.Place("incidents-2028", "incident-reports", LocalDate.of(2028, 1, 1));
        assertEquals(List.of(start, second, third), map.entries().get("incident-reports"));
        assertEquals(Optional.of(start), map.place("incident-reports", NEW_YEAR.minusNanos(1)));
        assertEquals(Optional.of(second), map.place("incident-reports", NEW_YEAR));
        assertEquals(Optional.of(second), map.place("incident-reports", Instant.parse("2027-12-31T23:59:59Z")));
        assertEquals(Optional.of(third), map.place("incident-reports", Instant.parse("2028-01-01T00:00:00Z")));
        assertEquals(Optional.of(second), map.place("incident-reports", "incident", NEW_YEAR));
    }

    @Test
    @DisplayName("an entry of a document type overrides its element's, and its path defaults to its key")
    void documentType() throws Exception {
        write(List.of("content", "persons", "register"), documentedDefault());
        ExampleConfiguration.place(file, "+", """
                  isms/risk: { repository: register, path: risk }
                  isms/policy: { repository: register }
                """);

        var map = map();

        assertEquals(Optional.of(new PlacementMap.Place("register", "risk", null)), map.place("isms", "risk", NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("register", "isms/policy", null)),
                map.place("isms", "policy", NEW_YEAR));
        assertEquals(Optional.of(new PlacementMap.Place("content", "isms", null)),
                map.place("isms", "audit-report", NEW_YEAR));
        assertEquals(Optional.empty(), map.place("nothing", "risk", NEW_YEAR));
        assertEquals(Optional.empty(), map.place("nothing", NEW_YEAR));
    }

    @Test
    @DisplayName("a document category is placed like a module, with its document types")
    void documentCategory() throws Exception {
        Files.createDirectories(directory.resolve("categories/supplier-assessment"));
        Files.writeString(directory.resolve("categories/supplier-assessment/category.yaml"), """
                id: supplier-assessment
                display:
                  name: {en: Supplier assessments, de: Lieferantenbewertungen}
                  description: {en: Assessments of the suppliers, de: Bewertungen der Lieferanten}
                  icon: kind-document
                  color: blue
                """);
        Files.writeString(directory.resolve("categories/supplier-assessment/kinds.yaml"), """
                kinds:
                  - id: assessment
                    display:
                      name: {en: Assessment, de: Bewertung}
                      description: {en: One supplier, de: Ein Lieferant}
                      icon: kind-report
                      color: grey
                """);
        ExampleConfiguration.replace(file, "  - id: isms\n", "  - id: isms\n  - id: supplier-assessment\n");

        assertEquals(List.of("/placement/supplier-assessment ENTRY_MISSING"), violations());

        ExampleConfiguration.place(file, "+", """
                  supplier-assessment: { repository: samm-assessments }
                  supplier-assessment/nothing: { repository: samm-assessments, path: other }
                """);
        assertEquals(List.of("/placement/supplier-assessment~1nothing UNKNOWN_KIND"), violations());

        ExampleConfiguration.place(file, "supplier-assessment/nothing",
                "  supplier-assessment/assessment: { repository: samm-assessments, path: other }\n");
        assertEquals(Optional.of(new PlacementMap.Place(CONTENT, "other", null)),
                map().place("supplier-assessment", "assessment", NEW_YEAR));
    }

    @Test
    @DisplayName("the root of a repository is a path: an element alone in its repository lies there")
    void root() throws Exception {
        write(List.of("content", "persons", "threats"), documentedDefault());
        ExampleConfiguration.place(file, "threat-models", "  threat-models: { repository: threats, path: \"\" }\n");

        assertEquals(Optional.of(new PlacementMap.Place("threats", "", null)), map().place("threat-models", NEW_YEAR));
    }

    /** Adds a document category without document types to the directory and to {@code categories}. */
    private void addCategory(String id) throws IOException {
        Files.createDirectories(directory.resolve("categories/" + id));
        Files.writeString(directory.resolve("categories/" + id + "/category.yaml"), """
                id: %s
                display:
                  name: {en: Documents, de: Dokumente}
                  description: {en: Documents of a category, de: Dokumente einer Kategorie}
                  icon: kind-document
                  color: blue
                """.formatted(id));
        Files.writeString(directory.resolve("categories/" + id + "/kinds.yaml"), "kinds: []\n");
        ExampleConfiguration.replace(file, "  - id: isms\n", "  - id: isms\n  - id: " + id + "\n");
    }

    @Test
    @DisplayName("a document category with the id configuration: RESERVED_ID at the entry it would share")
    void elementNamedLikeTheConfigurationArea() throws Exception {
        addCategory("configuration");

        assertEquals(List.of("/placement/configuration RESERVED_ID"), violations());
    }

    /** What has an entry beside the content elements: the configuration area, the catalogs and the person entries. */
    static List<String> fixedEntries() {
        assertEquals(
                PlacementReader.FIXED, List.of(PlacementMap.CONFIGURATION, PlacementMap.CATALOGS, PlacementMap.PERSONS));
        return PlacementReader.FIXED;
    }

    @ParameterizedTest
    @MethodSource("fixedEntries")
    @DisplayName("a document category with the id of a fixed entry that is missing: each fault once at that entry")
    void elementNamedLikeAMissingEntry(String id) throws Exception {
        addCategory(id);
        ExampleConfiguration.place(file, id, "");

        // The directory of a category named catalogs or persons is refused as well, in a file of its own.
        var found = loader.read(directory).violations().stream()
                .filter(violation -> ConfigurationLoader.FILE_NAME.equals(violation.file()))
                .map(violation -> violation.pointer() + " " + violation.code()).toList();

        assertEquals(List.of("/placement/" + id + " ENTRY_MISSING", "/placement/" + id + " RESERVED_ID"), found);
    }

    @Test
    @DisplayName("the content elements without an entry are named in the order of categories")
    void missingEntriesInTheOrderOfCategories() throws Exception {
        ExampleConfiguration.replace(file,
                "  - id: samm\n  - id: threat-models\n  - id: incident-reports\n  - id: isms\n",
                "  - id: isms\n  - id: samm\n  - id: incident-reports\n  - id: threat-models\n");
        for (String id : List.of("samm", "threat-models", "incident-reports", "isms")) {
            ExampleConfiguration.place(file, id, "");
        }

        assertEquals(List.of("/placement/isms ENTRY_MISSING", "/placement/samm ENTRY_MISSING",
                "/placement/incident-reports ENTRY_MISSING", "/placement/threat-models ENTRY_MISSING"), violations());
    }

    @ParameterizedTest
    @ValueSource(strings = {"supplier.assessment", "supplier_assessment"})
    @DisplayName("a document category whose id the Git library does not take as a path: ID_PATTERN at the category, with and without a path of its entry")
    void keyThatIsNoPath(String id) throws Exception {
        addCategory(id);
        ExampleConfiguration.place(file, "+", "  " + id + ": { repository: samm-assessments }\n");

        var found = loader.read(directory).violations();

        assertEquals(List.of("categories/" + id + " ID_PATTERN", "audit-notary.yaml#/placement/" + id + " PATTERN"),
                found.stream().map(violation -> violation.place() + " " + violation.code()).toList());
        assertEquals("has a key that cannot serve as the path, which the Git library takes as segments of [a-z0-9-]+, "
                + "separated by /: the entry needs a path", found.getLast().rule());

        ExampleConfiguration.place(file, id, "  " + id + ": { repository: samm-assessments, path: supplier }\n");
        assertEquals(List.of("categories/" + id + " ID_PATTERN"), loader.read(directory).violations().stream()
                .map(violation -> violation.place() + " " + violation.code()).toList());
    }

    @Test
    @DisplayName("a configuration without placement: REQUIRED at /placement, and no entry is named missing")
    void withoutPlacement() throws Exception {
        ExampleConfiguration.place(file, "*", "");

        assertEquals(List.of("/placement REQUIRED"), violations());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "an unknown alias|samm|samm: {repository: nowhere}|/placement/samm/repository REFERENCE_NOT_FOUND",
            "an unknown alias from a later day|samm|samm:~    - {repository: samm-assessments}~    - {repository: nowhere, from: 2027-01-01}|/placement/samm/1/repository REFERENCE_NOT_FOUND",
            "a module without an entry|isms|``|/placement/isms ENTRY_MISSING",
            "a module that is switched off, without an entry|isms|``|/placement/isms ENTRY_MISSING",
            "the configuration area without an entry|configuration|``|/placement/configuration ENTRY_MISSING",
            "the catalogs without an entry|catalogs|``|/placement/catalogs ENTRY_MISSING",
            "the person entries without an entry|persons|``|/placement/persons ENTRY_MISSING",
            "an entry for an element the configuration does not have|+|nothing: {repository: samm-assessments}|/placement/nothing UNKNOWN_CATEGORY",
            "a document type of an element the configuration does not have|+|nothing/risk: {repository: samm-assessments}|/placement/nothing~1risk UNKNOWN_CATEGORY",
            "a document type of the catalogs|+|catalogs/team: {repository: samm-assessments}|/placement/catalogs~1team UNKNOWN_CATEGORY",
            "a document type its module does not have|+|isms/nothing: {repository: samm-assessments}|/placement/isms~1nothing UNKNOWN_KIND",
            "a module part that is no document type|+|samm/targets: {repository: samm-assessments}|/placement/samm~1targets UNKNOWN_KIND",
            "two entries with one path|isms|isms: {repository: samm-assessments, path: samm}|/placement/isms PATH_OVERLAP",
            "a path inside another one|isms|isms: {repository: samm-assessments, path: samm/isms}|/placement/isms PATH_OVERLAP",
            "a path around another one|threat-models|threat-models: {repository: samm-assessments, path: isms/threat-models}|/placement/isms PATH_OVERLAP",
            "a document type inside its element|+|isms/risk: {repository: samm-assessments}|/placement/isms~1risk PATH_OVERLAP",
            "a later entry at the path of another element|isms|isms:~    - {repository: samm-assessments}~    - {repository: samm-assessments, path: samm, from: 2027-01-01}|/placement/isms/1 PATH_OVERLAP",
            "a path that holds the person entries|samm|samm: {repository: samm-assessments, path: persons}|/placement/samm PATH_OVERLAP",
            "a path inside the person entries|samm|samm: {repository: samm-assessments, path: persons/samm}|/placement/samm PATH_OVERLAP",
            "a day on the catalogs|catalogs|catalogs: {repository: samm-assessments, path: catalogs, from: 2027-01-01}|/placement/catalogs/from NO_ROLLOVER",
            "the catalogs as a list|catalogs|catalogs:~    - {repository: samm-assessments, path: catalogs}|/placement/catalogs NO_ROLLOVER",
            "a path in upper case|samm|samm: {repository: samm-assessments, path: Samm}|/placement/samm/path PATTERN",
            "a path from the root|samm|samm: {repository: samm-assessments, path: /samm}|/placement/samm/path PATTERN",
            "a path that ends with a separator|samm|samm: {repository: samm-assessments, path: samm/}|/placement/samm/path PATTERN",
            "a path that leaves its repository|samm|samm: {repository: samm-assessments, path: ../samm}|/placement/samm/path PATTERN",
            "the root beside other paths|samm|samm: {repository: samm-assessments, path: \"\"}|/placement/samm PATH_OVERLAP",
            "a path with a space around it|samm|samm: {repository: samm-assessments, path: \" samm \"}|/placement/samm/path PATTERN",
            "a path that is a number|samm|samm: {repository: samm-assessments, path: 7}|/placement/samm/path TYPE",
            "an entry without a value|samm|samm:|/placement/samm REQUIRED",
            "an unknown alias and a path of another form|samm|samm: {repository: nowhere, path: Samm}|/placement/samm/repository REFERENCE_NOT_FOUND;/placement/samm/path PATTERN",
            "an unknown alias in the first of two entries without a day|samm|samm:~    - {repository: nowhere}~    - {repository: samm-assessments, path: other}|/placement/samm/0/repository REFERENCE_NOT_FOUND;/placement/samm/1 ROLLOVER_DAY",
            "a first entry that is no mapping, before a dated one|samm|samm:~    - nowhere~    - {repository: samm-assessments, from: 2027-01-01}|/placement/samm/0 TYPE",
            "a path of another form beside an entry with a day that is none|samm|samm:~    - {repository: samm-assessments, path: Samm}~    - {repository: samm-assessments, path: other, from: 2027-02-30}|/placement/samm/1/from PATTERN;/placement/samm/0/path PATTERN",
            "an overlap beside an entry of the key that is no mapping|isms|isms:~    - nowhere~    - {repository: samm-assessments, path: samm, from: 2027-01-01}|/placement/isms/0 TYPE;/placement/isms/1 PATH_OVERLAP",
            "a first entry of another form, before a dated one|samm|samm:~    - {repository: samm-assessments, path: Samm}~    - {repository: samm-assessments, from: 2027-01-01}|/placement/samm/0/path PATTERN",
            "two entries without a day|samm|samm:~    - {repository: samm-assessments}~    - {repository: samm-assessments, path: other}|/placement/samm/1 ROLLOVER_DAY",
            "two entries from one day|samm|samm:~    - {repository: samm-assessments}~    - {repository: samm-assessments, path: a, from: 2027-01-01}~    - {repository: samm-assessments, path: b, from: 2027-01-01}|/placement/samm/2 ROLLOVER_DAY",
            "one entry, from a day on|samm|samm: {repository: samm-assessments, from: 2027-01-01}|/placement/samm ROLLOVER_DAY",
            "every entry from a day on|samm|samm:~    - {repository: samm-assessments, from: 2027-01-01}~    - {repository: samm-assessments, path: other, from: 2028-01-01}|/placement/samm/0 ROLLOVER_DAY",
            "a day that is none|samm|samm:~    - {repository: samm-assessments}~    - {repository: samm-assessments, path: other, from: 2027-02-30}|/placement/samm/1/from PATTERN",
            "a day with a time|samm|samm:~    - {repository: samm-assessments}~    - {repository: samm-assessments, path: other, from: \"2027-01-01T00:00:00Z\"}|/placement/samm/1/from PATTERN",
            "a path for the person entries|persons|persons: {repository: samm-assessments, path: people}|/placement/persons/path UNKNOWN_PROPERTY",
            "a key an entry does not know|samm|samm: {repository: samm-assessments, remote: file:/srv/a.git}|/placement/samm/remote UNKNOWN_PROPERTY",
            "an entry without a repository|samm|samm: {path: samm}|/placement/samm/repository REQUIRED",
            "an entry that is a text|samm|samm: samm-assessments|/placement/samm TYPE",
            "an entry of a list that is a text|samm|samm: [samm-assessments]|/placement/samm/0 TYPE",
            "an empty list|samm|samm: []|/placement/samm MIN_ITEMS",
            "a placement that is a list|*|placement: [samm]|/placement TYPE"})
    @DisplayName("a wrong map is refused")
    void refused(String name, String key, String entry, String expected) throws Exception {
        if (name.contains("switched off")) {
            ExampleConfiguration.replace(file, "  - id: isms\n", "  - id: isms\n    off: true\n");
        }
        // The first line gets its indentation here, because a column of the table starts at its first character.
        var lines = "``".equals(entry) ? "" : ("*".equals(key) ? "" : "  ") + entry.replace("~", "\n") + "\n";
        ExampleConfiguration.place(file, key, lines);

        assertEquals(List.of(expected.split(";")), violations(), name);
    }

    @Test
    @DisplayName("every violation of a map is named in one run")
    void everyViolation() throws Exception {
        ExampleConfiguration.place(file, "*", """
                placement:
                  configuration: { repository: samm-assessments, path: configuration }
                  catalogs: { repository: nowhere, path: configuration }
                  persons: { repository: samm-assessments }
                  samm: { repository: samm-assessments, path: configuration/samm }
                  threat-models: { repository: samm-assessments, path: Threats }
                  incident-reports: { repository: samm-assessments, path: persons }
                  nothing: { repository: samm-assessments }
                """);

        assertEquals(List.of("/placement/catalogs/repository REFERENCE_NOT_FOUND", "/placement/nothing UNKNOWN_CATEGORY",
                "/placement/isms ENTRY_MISSING", "/placement/samm PATH_OVERLAP", "/placement/threat-models/path PATTERN",
                "/placement/incident-reports PATH_OVERLAP"), violations());
    }

    @Test
    @DisplayName("a placeholder without a value in an entry is reported as that only")
    void placeholder() throws Exception {
        ExampleConfiguration.place(file, "samm", "  samm: {repository: \"${CONTENT}\"}\n");

        assertEquals(List.of("/placement/samm/repository PLACEHOLDER"), violations());
    }

    @Test
    @DisplayName("rules that find nothing read the map and name no place")
    void withoutTheLibrary() {
        var configuration = new ConfigurationLoader(_ -> null, RepositoryRules.NONE).read(directory).configuration();

        assertNotNull(configuration);
        assertEquals(7, configuration.placement().entries().size());
        assertEquals(Optional.empty(), configuration.placement().place("samm", NEW_YEAR));
    }
}
