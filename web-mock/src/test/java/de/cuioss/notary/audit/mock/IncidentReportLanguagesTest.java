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
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static de.cuioss.notary.audit.mock.IncidentFixtures.TEMPLATE_HEADINGS;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

/**
 * The language of the incident reports the mock serves (doc/specification/category-incident-reports.adoc, AUN-IR-1):
 * every report names its language, an English report {@code en} and a German one {@code de}. A German report is the
 * German counterpart of an English one: it has the same members apart from {@code language} and {@code adoc}, the same
 * level-2 sections in the same order (its headings are the English headings mapped through the template's German
 * headings) and each of the same shape (the number of its lines, table rows and description-list terms), and none of
 * the fixed English labels of the template (its headings and its table header rows) left in it. The state {@code content-language-de} of {@code workshop} answers each
 * report request of the base state with the German counterpart of the base state's English report, with the status and
 * the right ({@code requires}) of the base route; and every English report a route of the base state names has its German
 * counterpart, unless it is a named exception.
 */
@DisplayName("The language of the incident reports")
class IncidentReportLanguagesTest {

    private static final ClassLoader CLASS_LOADER = IncidentReportLanguagesTest.class.getClassLoader();
    private static final Path DATA_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.DATA_FOLDER);
    private static final Path WORKSHOP = Path.of("src/main/resources", ScenarioRegistry.FOLDER, "workshop.json");
    /** An English report fixture: {@code incident-<slug>-report.json}, the base report or the report of a state. */
    private static final Pattern ENGLISH_REPORT = Pattern.compile("incident-.+-report\\.json");
    /** A German report fixture: {@code incident-<slug>-report-de.json}. */
    private static final Pattern GERMAN_REPORT = Pattern.compile("(incident-.+-report)-de\\.json");
    /** The report request of an incident: {@code GET /api/v1/incidents/<year>/<id>/report}. */
    private static final Pattern REPORT_ROUTE = Pattern.compile("GET /api/v1/incidents/\\d{4}/[0-9A-Z]+/report");
    /** The delimiters of the blocks whose lines are text and never headings: listing, literal, comment, passthrough. */
    private static final Pattern RAW_DELIMITER = Pattern.compile("(-{4,}|\\.{4,}|/{4,}|\\+{4,})\\s*");
    private static final Pattern LEVEL_TWO_HEADING = Pattern.compile("== \\S.*");
    private static final String TABLE_DELIMITER = "|===";
    private static final String GERMAN_STATE = "content-language-de";
    private static final String LANGUAGE = "language";
    private static final String ADOC = "adoc";
    private static final String BODY_FILE = "body_file";
    private static final String ROUTES = "routes";
    private static final String STATUS = "status";
    private static final String REQUIRES = "requires";
    private static final String HEADING_PREFIX = "== ";
    /**
     * The English reports a base route of {@code workshop} names that have no German counterpart, each named on purpose.
     * Empty: every English report of the base state has its {@code -de} twin.
     */
    private static final Set<String> NO_TWIN_EXCEPTIONS = Set.of();

    private static JsonNode data(String name) {
        try {
            return MockClient.MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, name).orElseThrow());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The names, sorted, of the files of the data folder that match a pattern. */
    private static List<String> dataFiles(Pattern pattern) {
        try (Stream<Path> files = Files.list(DATA_DIRECTORY)) {
            return files.map(file -> file.getFileName().toString())
                    .filter(name -> pattern.matcher(name).matches())
                    .sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static List<String> englishReports() {
        return dataFiles(ENGLISH_REPORT);
    }

    static List<String> germanReports() {
        return dataFiles(GERMAN_REPORT);
    }

    /** The English counterpart of a German report: the same file name without {@code -de}. */
    private static String englishOf(String german) {
        Matcher matcher = GERMAN_REPORT.matcher(german);
        assertTrue(matcher.matches(), german);
        return matcher.group(1) + ".json";
    }

    /** The German counterpart of an English report: the same file name with {@code -de}. */
    private static String germanOf(String english) {
        assertTrue(ENGLISH_REPORT.matcher(english).matches(), english);
        return english.replaceFirst("\\.json$", "-de.json");
    }

    /**
     * Cuts a report into its level-2 sections as {@code reportSections} of the web app does
     * ({@code web-app/src/lib/incidents/report.ts}): the title is left out, a section starts at a level-2 heading, and a
     * line inside a listing, literal, comment or passthrough block is never a heading.
     */
    static List<List<String>> sections(String adoc) {
        List<List<String>> sections = new ArrayList<>();
        String raw = null;
        for (String line : adoc.split("\r?\n", -1)) {
            boolean delimiter = RAW_DELIMITER.matcher(line).matches();
            if (raw != null) {
                if (delimiter && line.strip().equals(raw)) {
                    raw = null;
                }
            } else if (delimiter) {
                raw = line.strip();
            } else if (line.startsWith("= ") && sections.isEmpty()) {
                continue;
            } else if (LEVEL_TWO_HEADING.matcher(line).matches()) {
                sections.add(new ArrayList<>());
            }
            if (!sections.isEmpty()) {
                sections.getLast().add(line);
            }
        }
        return sections;
    }

    /**
     * The shape of a section, which a translation keeps: the number of its lines, of its table rows and of its
     * description-list terms.
     */
    private static String shape(List<String> section) {
        long rows = section.stream().filter(line -> line.startsWith("|") && !TABLE_DELIMITER.equals(line.strip())).count();
        long terms = section.stream().filter(line -> line.contains("::")).count();
        return section.size() + " lines, " + rows + " table rows, " + terms + " terms";
    }

    /** The headings of the sections, each taken from the section's first line without the leading {@code == }. */
    static List<String> headings(List<List<String>> sections) {
        return sections.stream()
                .map(section -> section.getFirst().strip().substring(HEADING_PREFIX.length()).strip())
                .toList();
    }

    /**
     * The German headings a German report must have, in order: the headings of the English report mapped through the
     * template's headings ({@link IncidentFixtures#TEMPLATE_HEADINGS}). An English heading the template does not hold
     * fails with its name.
     */
    static List<String> germanHeadingsOf(List<List<String>> englishSections) {
        return headings(englishSections).stream()
                .map(heading -> {
                    String german = TEMPLATE_HEADINGS.get(heading);
                    if (german == null) {
                        fail("the template headings do not hold the English heading " + heading);
                    }
                    return german;
                })
                .toList();
    }

    /**
     * The fixed labels of the template in a report: its level-2 headings and the first row of each of its tables, each
     * taken whole. A whole row, not a single cell, because a German row may share a single word with the English one
     * (the deadline column {@code Status}).
     */
    static List<String> fixedLabels(String adoc) {
        List<String> labels = new ArrayList<>();
        boolean headerNext = false;
        boolean inTable = false;
        for (String line : adoc.split("\r?\n", -1)) {
            String stripped = line.strip();
            if (LEVEL_TWO_HEADING.matcher(line).matches()) {
                labels.add(stripped);
            } else if (TABLE_DELIMITER.equals(stripped)) {
                inTable = !inTable;
                headerNext = inTable;
            } else if (headerNext && stripped.startsWith("|")) {
                labels.add(stripped);
                headerNext = false;
            }
        }
        return labels;
    }

    /** The fixed labels of the English report that are still in the German one. */
    static List<String> englishLabelsLeft(String englishAdoc, String germanAdoc) {
        List<String> germanLabels = fixedLabels(germanAdoc);
        return fixedLabels(englishAdoc).stream().filter(germanLabels::contains).toList();
    }

    private static JsonNode workshop() {
        try {
            return MockClient.MAPPER.readTree(WORKSHOP.toFile());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The report requests of a set of routes, each with the file it answers. */
    private static Map<String, String> reportRoutes(JsonNode routes) {
        Map<String, String> reports = new TreeMap<>();
        for (var route : routes.properties()) {
            if (REPORT_ROUTE.matcher(route.getKey()).matches()) {
                reports.put(route.getKey(), route.getValue().path(BODY_FILE).asText());
            }
        }
        return reports;
    }

    /** The English reports a set of routes names in its {@code body_file}, sorted. */
    static List<String> englishReportsNamed(JsonNode routes) {
        return routes.properties().stream()
                .map(route -> route.getValue().path(BODY_FILE).asText())
                .filter(file -> ENGLISH_REPORT.matcher(file).matches())
                .distinct().sorted().toList();
    }

    /**
     * The English reports, of those named, whose German counterpart is not among the German reports and which are not
     * named as an exception.
     */
    static List<String> reportsWithoutTwin(List<String> englishNamed, List<String> german, Set<String> exceptions) {
        return englishNamed.stream()
                .filter(english -> !exceptions.contains(english))
                .filter(english -> !german.contains(germanOf(english)))
                .toList();
    }

    /**
     * The report requests of the German routes whose {@code status} or {@code requires} differs from the base route of
     * the same request, or that have no base route, each with what differs.
     */
    static List<String> routeDifferences(JsonNode baseRoutes, JsonNode germanRoutes) {
        List<String> differences = new ArrayList<>();
        for (var route : germanRoutes.properties()) {
            if (!REPORT_ROUTE.matcher(route.getKey()).matches()) {
                continue;
            }
            var base = baseRoutes.path(route.getKey());
            if (base.isMissingNode()) {
                differences.add(route.getKey() + ": no base route");
                continue;
            }
            for (String member : List.of(STATUS, REQUIRES)) {
                if (!base.path(member).equals(route.getValue().path(member))) {
                    differences.add(route.getKey() + ": " + member);
                }
            }
        }
        return differences;
    }

    @Nested
    @DisplayName("every report names its language")
    class NamedLanguage {

        @Test
        @DisplayName("the data folder holds a German report for each incident with a report request in the base state")
        void shouldShipTheGermanReports() {
            // Arrange
            int incidents = reportRoutes(workshop().path(ROUTES)).size();
            // Act and Assert
            assertAll(
                    () -> assertTrue(incidents > 0, "the base state has no report request"),
                    () -> assertEquals(incidents, germanReports().size(), germanReports()::toString));
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#englishReports")
        @DisplayName("an English report names en")
        void shouldNameEnglish(String report) {
            assertEquals("en", data(report).path(LANGUAGE).asText(), report);
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#germanReports")
        @DisplayName("a German report names de")
        void shouldNameGerman(String report) {
            assertEquals("de", data(report).path(LANGUAGE).asText(), report);
        }
    }

    @Nested
    @DisplayName("a German report is the counterpart of an English one")
    class Counterpart {

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#germanReports")
        @DisplayName("it has the members of its English counterpart, equal apart from language and adoc")
        void shouldKeepTheMembers(String german) {
            // Arrange
            String english = englishOf(german);
            assertTrue(englishReports().contains(english), "no English counterpart " + english);
            var englishReport = (ObjectNode) data(english).deepCopy();
            var germanReport = (ObjectNode) data(german).deepCopy();
            // Act
            englishReport.remove(List.of(LANGUAGE, ADOC));
            germanReport.remove(List.of(LANGUAGE, ADOC));
            // Assert
            assertEquals(englishReport, germanReport, german);
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#germanReports")
        @DisplayName("it has the level-2 sections of its English counterpart: the translated template headings in the same order, each section of the same shape")
        void shouldKeepTheSections(String german) {
            // Arrange
            var englishSections = sections(data(englishOf(german)).path(ADOC).asText());
            var germanSections = sections(data(german).path(ADOC).asText());
            // Act
            List<String> expectedHeadings = germanHeadingsOf(englishSections);
            List<String> englishShapes = englishSections.stream().map(IncidentReportLanguagesTest::shape).toList();
            List<String> germanShapes = germanSections.stream().map(IncidentReportLanguagesTest::shape).toList();
            // Assert
            assertAll(german,
                    () -> assertFalse(englishSections.isEmpty(), "no section"),
                    () -> assertEquals(englishSections.size(), germanSections.size(), "the number of sections"),
                    () -> assertEquals(expectedHeadings, headings(germanSections), "the heading of each section, in order"),
                    () -> assertEquals(englishShapes, germanShapes, "the shape of each section, in order"));
        }

        @Test
        @DisplayName("the order check finds two sections of the same shape exchanged")
        void shouldFindTwoSectionsExchanged() {
            // Arrange
            String english = "= T\n\n== Deadlines\n\nOne line.\n\n== Notifications\n\nOne line.\n";
            String inOrder = "= T\n\n== Fristen\n\nEine Zeile.\n\n== Meldungen\n\nEine Zeile.\n";
            String exchanged = "= T\n\n== Meldungen\n\nEine Zeile.\n\n== Fristen\n\nEine Zeile.\n";
            var englishSections = sections(english);
            var exchangedSections = sections(exchanged);
            // Act
            List<String> expected = germanHeadingsOf(englishSections);
            // Assert
            assertAll(
                    () -> assertEquals(List.of("Fristen", "Meldungen"), expected),
                    () -> assertEquals(englishSections.stream().map(IncidentReportLanguagesTest::shape).toList(),
                            exchangedSections.stream().map(IncidentReportLanguagesTest::shape).toList(),
                            "the shapes alone do not tell the exchange"),
                    () -> assertEquals(expected, headings(sections(inOrder))),
                    () -> assertNotEquals(expected, headings(exchangedSections)));
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#germanReports")
        @DisplayName("it holds none of the English headings and table header rows of its counterpart")
        void shouldTranslateTheFixedLabels(String german) {
            // Arrange
            String englishAdoc = data(englishOf(german)).path(ADOC).asText();
            String germanAdoc = data(german).path(ADOC).asText();
            // Act
            var left = englishLabelsLeft(englishAdoc, germanAdoc);
            // Assert
            assertAll(german,
                    () -> assertFalse(fixedLabels(englishAdoc).isEmpty(), "the English report has no fixed label"),
                    () -> assertEquals(List.of(), left, "English labels left in the German report"));
        }

        @Test
        @DisplayName("the label check finds an English heading and an English header row left in a report")
        void shouldFindAnEnglishLabelLeft() {
            // Arrange
            String english = "= T\n\n== Summary\n\n[cols=\"1,1\"]\n|===\n|Deadline |Status\n|a |b\n|===\n";
            String headingLeft = "= T\n\n== Summary\n\n[cols=\"1,1\"]\n|===\n|Frist |Status\n|a |b\n|===\n";
            String headerRowLeft = "= T\n\n== Zusammenfassung\n\n[cols=\"1,1\"]\n|===\n|Deadline |Status\n|a |b\n|===\n";
            String translated = "= T\n\n== Zusammenfassung\n\n[cols=\"1,1\"]\n|===\n|Frist |Status\n|a |b\n|===\n";
            // Act and Assert
            assertAll(
                    () -> assertEquals(List.of("== Summary"), englishLabelsLeft(english, headingLeft)),
                    () -> assertEquals(List.of("|Deadline |Status"), englishLabelsLeft(english, headerRowLeft)),
                    () -> assertEquals(List.of(), englishLabelsLeft(english, translated),
                            "a word shared by a whole row is no English label left"));
        }
    }

    @Nested
    @DisplayName("the state content-language-de of workshop")
    class GermanState {

        @Test
        @DisplayName("answers every report request of the base state with the German counterpart of its English report, with the status and the right of the base route")
        void shouldRouteTheGermanReports() {
            // Arrange
            var scenario = workshop();
            var baseRoutes = scenario.path(ROUTES);
            var germanRoutes = scenario.path("states").path(GERMAN_STATE).path(ROUTES);
            Map<String, String> base = reportRoutes(baseRoutes);
            Map<String, String> german = reportRoutes(germanRoutes);
            Map<String, String> expected = new TreeMap<>();
            base.forEach((route, file) -> expected.put(route, germanOf(file)));
            // Act
            var differences = routeDifferences(baseRoutes, germanRoutes);
            // Assert
            assertAll(
                    () -> assertFalse(base.isEmpty(), "the base state has no report request"),
                    () -> assertEquals(expected, german),
                    () -> assertEquals(List.of(), differences, "German routes that differ from their base route"),
                    () -> assertTrue(germanReports().containsAll(german.values()), german::toString));
        }

        @Test
        @DisplayName("the route comparison finds a German route whose base route changed its right alone")
        void shouldFindAChangedBaseRequires() {
            // Arrange
            String key = "GET /api/v1/incidents/2026/A1/report";
            JsonNode german = json("{\"" + key + "\":{\"status\":200,\"body_file\":\"incident-a-report-de.json\","
                    + "\"requires\":{\"repository\":\"isms-incidents-2026\",\"action\":\"read\"}}}");
            JsonNode sameBase = json("{\"" + key + "\":{\"status\":200,\"body_file\":\"incident-a-report.json\","
                    + "\"requires\":{\"repository\":\"isms-incidents-2026\",\"action\":\"read\"}}}");
            JsonNode changedBase = json("{\"" + key + "\":{\"status\":200,\"body_file\":\"incident-a-report.json\","
                    + "\"requires\":{\"repository\":\"isms-incidents-2026\",\"action\":\"edit\"}}}");
            // Act and Assert
            assertAll(
                    () -> assertEquals(List.of(), routeDifferences(sameBase, german)),
                    () -> assertEquals(List.of(key + ": requires"), routeDifferences(changedBase, german)));
        }
    }

    @Nested
    @DisplayName("the base state of workshop")
    class BaseState {

        @Test
        @DisplayName("names only English reports that have a German counterpart, or that are named exceptions")
        void shouldHaveATwinForEveryBaseReport() {
            // Arrange
            var named = englishReportsNamed(workshop().path(ROUTES));
            // Act
            var withoutTwin = reportsWithoutTwin(named, germanReports(), NO_TWIN_EXCEPTIONS);
            // Assert
            assertAll(
                    () -> assertFalse(named.isEmpty(), "the base state names no English report"),
                    () -> assertEquals(List.of(), withoutTwin, "English reports of the base state without a German twin"));
        }

        @Test
        @DisplayName("the twin check finds a base report without a twin that is not a named exception")
        void shouldFindABaseReportWithoutATwin() {
            // Arrange
            JsonNode routes = json("{\"GET /api/v1/incidents/2026/A1/report\":{\"body_file\":\"incident-a-report.json\"},"
                    + "\"GET /api/v1/incidents/2026/B2/report\":{\"body_file\":\"incident-b-report.json\"},"
                    + "\"GET /api/v1/status\":{\"body_file\":\"status.json\"}}");
            List<String> german = List.of("incident-a-report-de.json");
            // Act
            var named = englishReportsNamed(routes);
            // Assert
            assertAll(
                    () -> assertEquals(List.of("incident-a-report.json", "incident-b-report.json"), named),
                    () -> assertEquals(List.of("incident-b-report.json"), reportsWithoutTwin(named, german, Set.of())),
                    () -> assertEquals(List.of(), reportsWithoutTwin(named, german, Set.of("incident-b-report.json")),
                            "a named exception is no missing twin"));
        }
    }

    /** The English reports whose read is in the data folder: {@code incident-<name>-report.json} beside {@code incident-<name>.json}. */
    static List<String> englishReportsWithRead() {
        return englishReports().stream()
                .filter(report -> ScenarioRegistry.readDataFile(CLASS_LOADER, readOf(report)).isPresent())
                .toList();
    }

    /** The read of an English report: the same file name without {@code -report}. */
    private static String readOf(String report) {
        return report.replaceFirst("-report\\.json$", ".json");
    }

    /** The value of the first line of a report that starts with a prefix, without the prefix, or {@code null}. */
    private static String lineValue(String adoc, String prefix) {
        return adoc.lines().filter(line -> line.startsWith(prefix)).map(line -> line.substring(prefix.length()).strip())
                .findFirst().orElse(null);
    }

    /**
     * The rows of the table of the section {@code Notifications} of a report, each as {@code <recipient> | <channel>}, sorted;
     * the header row is left out.
     */
    static List<String> noticeRows(String adoc) {
        List<String> rows = new ArrayList<>();
        for (List<String> section : sections(adoc)) {
            if (!"== Notifications".equals(section.getFirst().strip())) {
                continue;
            }
            var tableRows = section.stream().filter(line -> line.startsWith("|") && !TABLE_DELIMITER.equals(line.strip())).toList();
            for (String row : tableRows.subList(Math.min(1, tableRows.size()), tableRows.size())) {
                String[] cells = row.substring(1).split(" \\|", -1);
                rows.add(cells[2].strip() + " | " + cells[3].strip());
            }
        }
        return rows.stream().sorted().toList();
    }

    /**
     * The rows the table of notices must show for the parts of a read, sorted: per notice the name of the external party
     * its recipient names and the id of the channel its channel names, {@code -} for a value the notice does not hold.
     */
    static List<String> expectedNoticeRows(JsonNode parts) {
        Map<String, String[]> notices = new TreeMap<>();
        for (IncidentFixtures.Reference reference : IncidentFixtures.references(parts)) {
            if (!reference.pointer().startsWith("/notifications/")) {
                continue;
            }
            String notice = reference.pointer().substring(0, reference.pointer().lastIndexOf('/'));
            String[] row = notices.computeIfAbsent(notice, key -> new String[]{"-", "-"});
            assertTrue(reference.wellFormed(), reference.pointer() + ": " + reference.value());
            if ("external".equals(reference.catalog())) {
                row[0] = IncidentFixtures.entryName("external", reference.entryId());
            } else {
                row[1] = reference.entryId();
            }
        }
        return notices.values().stream().map(row -> row[0] + " | " + row[1]).sorted().toList();
    }

    @Nested
    @DisplayName("an English report keeps the wording of the values its read refers to")
    class ReferencedWording {

        @Test
        @DisplayName("the data folder holds English reports beside their reads")
        void shouldFindTheReportsWithARead() {
            assertTrue(englishReportsWithRead().size() >= 10, englishReportsWithRead()::toString);
        }

        @ParameterizedTest(name = "{0}")
        @MethodSource("de.cuioss.notary.audit.mock.IncidentReportLanguagesTest#englishReportsWithRead")
        @DisplayName("it shows the id of the severity, and per notice the name of the recipient and the id of the channel")
        void shouldShowTheReferencedValues(String report) {
            // Arrange
            String adoc = data(report).path(ADOC).asText();
            var parts = data(readOf(report)).path("parts");
            var severity = IncidentFixtures.references(parts).stream()
                    .filter(reference -> "incident-severity".equals(reference.catalog())).findFirst();
            // Act
            List<String> expectedRows = expectedNoticeRows(parts);
            // Assert
            assertAll(report,
                    () -> assertEquals(severity.map(IncidentFixtures.Reference::entryId).orElse("not answered"),
                            lineValue(adoc, "|Severity |"), "the severity of the summary"),
                    () -> assertEquals(severity.map(IncidentFixtures.Reference::entryId).orElse(null),
                            lineValue(adoc, "Severity:: "), "the severity of the triage"),
                    () -> assertEquals(expectedRows, noticeRows(adoc), "the recipient and the channel of each notice"));
        }

        @Test
        @DisplayName("the notice check finds a recipient shown by its reference instead of its name")
        void shouldFindARecipientShownByItsReference() {
            // Arrange
            String report = """
                    = T
                    
                    == Notifications
                    
                    [cols="2,2,3,2,2"]
                    |===
                    |Notice |Sent |Recipient |Channel |Reference
                    |NIS2 early warning |2026-11-20T06:55:00Z |%s |reporting-portal |-
                    |===
                    """;
            JsonNode parts = json("{\"notifications\":{\"value\":{\"nis2-early-warning\":{\"sent-at\":\"2026-11-20T06:55:00Z\","
                    + "\"recipient\":\"catalogs/external/bsi-bbk-reporting-office\",\"channel\":\"catalogs/notification-channel/reporting-portal\"}}}}");
            // Act
            List<String> expected = expectedNoticeRows(parts);
            // Assert
            assertAll(
                    () -> assertEquals(List.of("Joint reporting office BSI and BBK | reporting-portal"), expected),
                    () -> assertEquals(expected, noticeRows(report.formatted("Joint reporting office BSI and BBK"))),
                    () -> assertNotEquals(expected, noticeRows(report.formatted("catalogs/external/bsi-bbk-reporting-office"))));
        }
    }

    private static JsonNode json(String text) {
        try {
            return MockClient.MAPPER.readTree(text);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
