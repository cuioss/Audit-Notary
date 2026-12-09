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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

/**
 * Every incident report the mock serves renders without AsciiDoc source in its output: each report is cut into its
 * level-2 sections as the web app cuts it ({@code web-app/src/lib/incidents/report.ts}, {@code reportSections}) and each
 * section is rendered as the handler {@code render-asciidoc} renders it.
 */
@DisplayName("The incident report fixtures as the render-asciidoc handler renders them")
class RenderedFixturesTest {

    /** The number of report fixtures; a lost fixture fails the count instead of passing unread. */
    private static final int REPORT_FIXTURES = 14;

    private static final ClassLoader CLASS_LOADER = RenderedFixturesTest.class.getClassLoader();
    private static final Path DATA_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.DATA_FOLDER);
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final Pattern REPORT_FILE = Pattern.compile("incident-.+-report\\.json");

    /** The delimiters of the blocks whose lines are text and never headings: listing, literal, comment, passthrough. */
    private static final Pattern RAW_DELIMITER = Pattern.compile("(-{4,}|\\.{4,}|/{4,}|\\+{4,})\\s*");
    /** A heading of level two to five, which goes one level down; the level-one title is the report's. */
    private static final Pattern HEADING = Pattern.compile("={2,5} \\S.*");
    /** The marker of a description list term: two colons at the end of a term, before a value or the end of the line. */
    private static final Pattern TERM_MARKER = Pattern.compile("::(\\s|<|$)");

    /**
     * The report fixtures, listed from the source folder of the data files (the module directory is the working directory
     * of the test run, as for the other fixture tests of this module); each is then read from the class path.
     */
    static List<String> reportFixtures() {
        try (Stream<Path> files = Files.list(DATA_DIRECTORY)) {
            return files.map(file -> file.getFileName().toString()).filter(name -> REPORT_FILE.matcher(name).matches())
                    .sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Test
    @DisplayName("reads every report fixture")
    void shouldReadEveryReportFixture() {
        assertEquals(REPORT_FIXTURES, reportFixtures().size(), () -> "report fixtures: " + reportFixtures());
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("reportFixtures")
    @DisplayName("renders every section of a report without table or description-list source")
    void shouldRenderWithoutSource(String fixture) throws Exception {
        String adoc = MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, fixture).orElseThrow()).path("adoc").asText();
        List<String> sections = reportSections(adoc);
        List<Executable> checks = new ArrayList<>();
        for (String section : sections) {
            String html = AsciiDocPreview.render(section);
            String place = fixture + ", section " + section.lines().findFirst().orElse("") + ": " + html;
            checks.add(() -> assertFalse(html.contains("|==="), place));
            checks.add(() -> assertFalse(html.contains("[cols="), place));
            checks.add(() -> assertFalse(TERM_MARKER.matcher(html).find(), place));
        }
        assertFalse(sections.isEmpty(), fixture + " has no section");
        assertAll(fixture, checks);
    }

    /**
     * Cuts a report into its level-2 sections as {@code reportSections} of the web app does: the title is left out, every
     * heading goes one level down, a line inside a listing, literal, comment or passthrough block is never a heading.
     */
    private static List<String> reportSections(String adoc) {
        List<List<String>> pieces = new ArrayList<>();
        String raw = null;
        for (String line : adoc.split("\r?\n", -1)) {
            boolean delimiter = RAW_DELIMITER.matcher(line).matches();
            if (raw != null) {
                if (delimiter && line.strip().equals(raw)) {
                    raw = null;
                }
            } else if (delimiter) {
                raw = line.strip();
            } else if (line.startsWith("= ") && pieces.isEmpty()) {
                continue;
            } else if (HEADING.matcher(line).matches()) {
                if (line.startsWith("== ") || pieces.isEmpty()) {
                    pieces.add(new ArrayList<>());
                }
                pieces.getLast().add("=" + line);
                continue;
            }
            if (pieces.isEmpty()) {
                pieces.add(new ArrayList<>());
            }
            pieces.getLast().add(line);
        }
        return pieces.stream().map(piece -> String.join("\n", piece).strip()).filter(source -> !source.isEmpty()).toList();
    }
}
