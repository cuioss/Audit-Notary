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

import com.fasterxml.jackson.databind.JsonNode;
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
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Every incident report the mock serves renders without AsciiDoc source in its output and keeps the tables and
 * description lists its source holds: each report is cut into its level-2 sections as the web app cuts it
 * ({@code web-app/src/lib/incidents/report.ts}, {@code reportSections}) and each section is rendered as the handler
 * {@code render-asciidoc} renders it. The expected reports are the ones the scenarios' routes name in a
 * {@code body_file}, so a lost report fails instead of passing unread; the German reports ({@code -report-de.json}, which
 * the state {@code content-language-de} names) are rendered and route-checked like the English ones. The other fixtures whose AsciiDoc field a view
 * previews through {@code render-asciidoc} (the body of a test note) render without source constructs too: no table,
 * no description-list marker, no ordered-list item left as {@code . } text.
 */
@DisplayName("The previewed AsciiDoc fixtures as the render-asciidoc handler renders them")
class RenderedFixturesTest {

    private static final ClassLoader CLASS_LOADER = RenderedFixturesTest.class.getClassLoader();
    private static final Path SCENARIO_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.FOLDER);
    private static final Path DATA_DIRECTORY = Path.of("src/main/resources", ScenarioRegistry.DATA_FOLDER);
    private static final ObjectMapper MAPPER = new ObjectMapper();
    /** A report fixture, English ({@code -report.json}) or German ({@code -report-de.json}). */
    private static final Pattern REPORT_FILE = Pattern.compile("incident-.+-report(-de)?\\.json");

    /** The delimiters of the blocks whose lines are text and never headings: listing, literal, comment, passthrough. */
    private static final Pattern RAW_DELIMITER = Pattern.compile("(-{4,}|\\.{4,}|/{4,}|\\+{4,})\\s*");
    /** A heading of level two to five, which goes one level down; the level-one title is the report's. */
    private static final Pattern HEADING = Pattern.compile("={2,5} \\S.*");
    /** The marker of a description list term: two colons at the end of a term, before a value or the end of the line. */
    private static final Pattern TERM_MARKER = Pattern.compile("::(\\s|<|$)");
    /** A description list term line of the source, as the renderer reads it: a term, {@code ::}, a value or nothing. */
    private static final Pattern TERM_LINE = Pattern.compile("(\\S.*?)::(?:[ \\t]+(.*))?");
    private static final String TABLE_DELIMITER = "|===";
    /** A text without inline marks or characters the renderer escapes, so it stands in the HTML as in the source. */
    private static final Pattern PLAIN = Pattern.compile("[\\p{L}\\p{N} .,:;()/+-]+");
    private static final String BODY_FILE = "body_file";
    /**
     * The tags of the rendering that open a text of their own, so that an ordered-list item left as source stands right
     * behind one of them. {@link #shouldKnowEveryTagTheRenderingEmits()} fails when the preview emits a tag that is in
     * none of the three lists, so this list cannot fall behind the renderer.
     */
    private static final List<String> TEXT_TAGS = List.of("p", "br", "li", "dt", "dd", "th", "td");
    /** The tags of the rendering that hold other tags and no text of their own. */
    private static final List<String> STRUCTURE_TAGS = List.of("div", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "table",
            "thead", "tbody", "tr", "dl");
    /** The tags of the rendering inside a text, after which a dot and a space are a sentence and no list item. */
    private static final List<String> INLINE_TAGS = List.of("strong", "em", "code");
    /** A line of the rendered HTML that starts with a dot and a space: an ordered-list item left as source. */
    private static final Pattern ORDERED_ITEM_SOURCE = Pattern
            .compile("(^|<" + String.join(">|<", TEXT_TAGS) + ">)\\. ");
    private static final Pattern OPENING_TAG = Pattern.compile("<([a-z][a-z0-9]*)>");
    /** A source with every construct the renderer knows, so that its rendering holds every tag it can emit. */
    private static final String EVERY_CONSTRUCT = """
            == Heading

            === H3

            ==== H4

            ===== H5

            ====== H6

            A *strong*, _em_ and `code` text
            on two lines

            * a
            * b

            . one
            . two

            Term:: value
            Actions::
            * done

            [%header]
            |===
            |Head |Other

            |cell |cell
            |===
            """;

    /** What a section's source holds outside a listing, literal, comment or passthrough block; empty texts are none. */
    private record Structure(boolean table, boolean descriptionList, String firstCell, String firstTerm,
    String firstValue) {
    }

    /**
     * The report files the scenarios name, the authoritative list: every {@code body_file} of a route or a link of a
     * scenario file that names an incident report.
     */
    static List<String> reportRoutes() {
        SortedSet<String> names = new TreeSet<>();
        try (Stream<Path> files = Files.list(SCENARIO_DIRECTORY)) {
            for (Path file : files.filter(Files::isRegularFile)
                    .filter(path -> path.getFileName().toString().endsWith(".json")).toList()) {
                MAPPER.readTree(file.toFile()).findValues(BODY_FILE).stream().map(JsonNode::asText)
                        .filter(name -> REPORT_FILE.matcher(name).matches()).forEach(names::add);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return List.copyOf(names);
    }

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
    @DisplayName("reads exactly the report fixtures the scenarios' routes name")
    void shouldReadEveryReportFixture() {
        List<String> routes = reportRoutes();
        assertFalse(routes.isEmpty(), "no scenario route names a report");
        assertEquals(routes, reportFixtures(), "the report files the routes name and the report fixtures");
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("reportFixtures")
    @DisplayName("renders every section of a report without table or description-list source and keeps its structure")
    void shouldRenderWithoutSource(String fixture) throws Exception {
        String adoc = MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, fixture).orElseThrow()).path("adoc").asText();
        List<String> sections = reportSections(adoc);
        List<Executable> checks = new ArrayList<>();
        for (String section : sections) {
            String html = AsciiDocPreview.render(section);
            String place = fixture + ", section " + section.lines().findFirst().orElse("") + ": " + html;
            checks.add(() -> assertFalse(html.contains(TABLE_DELIMITER), place));
            checks.add(() -> assertFalse(html.contains("[cols="), place));
            checks.add(() -> assertFalse(TERM_MARKER.matcher(html).find(), place));
            Structure structure = structure(section);
            if (structure.table()) {
                checks.add(() -> assertTrue(html.contains("<table>"), "no table: " + place));
            }
            if (structure.descriptionList()) {
                checks.add(() -> assertTrue(html.contains("<dl>"), "no description list: " + place));
            }
            if (PLAIN.matcher(structure.firstCell()).matches()) {
                checks.add(() -> assertTrue(html.contains(">" + structure.firstCell() + "</t"),
                        "first cell " + structure.firstCell() + " lost: " + place));
            }
            if (PLAIN.matcher(structure.firstTerm()).matches()) {
                checks.add(() -> assertTrue(html.contains("<dt>" + structure.firstTerm() + "</dt>"),
                        "first term " + structure.firstTerm() + " lost: " + place));
            }
            if (PLAIN.matcher(structure.firstValue()).matches()) {
                checks.add(() -> assertTrue(html.contains("<dd>" + structure.firstValue()),
                        "first value " + structure.firstValue() + " lost: " + place));
            }
        }
        assertFalse(sections.isEmpty(), fixture + " has no section");
        assertAll(fixture, checks);
    }

    /**
     * The other fixtures whose AsciiDoc field a view previews through {@code render-asciidoc}: every {@code body_file} a
     * scenario names that is a read of a test note ({@code repository} {@code test-notes}) with a {@code body} in its
     * data, the field the note's form previews.
     */
    static List<String> previewedFixtures() {
        SortedSet<String> names = new TreeSet<>();
        try (Stream<Path> files = Files.list(SCENARIO_DIRECTORY)) {
            for (Path file : files.filter(Files::isRegularFile)
                    .filter(path -> path.getFileName().toString().endsWith(".json")).toList()) {
                MAPPER.readTree(file.toFile()).findValues(BODY_FILE).stream().map(JsonNode::asText).forEach(names::add);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return names.stream().filter(name -> !previewedSource(name).isEmpty()).toList();
    }

    /** The previewed AsciiDoc of a fixture: the {@code body} of a test note's data, empty for any other fixture. */
    private static String previewedSource(String fixture) {
        var text = ScenarioRegistry.readDataFile(CLASS_LOADER, fixture);
        if (text.isEmpty()) {
            return "";
        }
        try {
            JsonNode read = MAPPER.readTree(text.get());
            if (!"test-notes".equals(read.path("repository").asText())) {
                return "";
            }
            return read.path("parts").path("data").path("value").path("body").asText("");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @Test
    @DisplayName("previews every test note fixture of n9 besides the incident reports")
    void shouldPreviewTheTestNotes() {
        List<String> fixtures = previewedFixtures();
        List<String> n9;
        try (Stream<Path> files = Files.list(DATA_DIRECTORY)) {
            n9 = files.map(file -> file.getFileName().toString())
                    .filter(name -> name.startsWith("document-test-note-n9") && name.endsWith(".json"))
                    // The reads of the note; its revision lists and its diff hold no body.
                    .filter(name -> !name.contains("-revisions") && !name.endsWith("-diff.json")).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        assertFalse(n9.isEmpty(), "no fixture of the test note n9");
        assertTrue(fixtures.containsAll(n9), "the fixtures of n9 " + n9 + " among the previewed fixtures " + fixtures);
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("previewedFixtures")
    @DisplayName("renders every previewed AsciiDoc field without source constructs")
    void shouldRenderPreviewedFieldsWithoutSource(String fixture) {
        String html = AsciiDocPreview.render(previewedSource(fixture));
        String place = fixture + ": " + html;
        assertAll(fixture,
                () -> assertFalse(html.contains(TABLE_DELIMITER), place),
                () -> assertFalse(html.contains("[cols="), place),
                () -> assertFalse(TERM_MARKER.matcher(html).find(), place),
                () -> assertFalse(ORDERED_ITEM_SOURCE.matcher(html).find(), "an ordered-list item stays source: " + place));
    }

    @Test
    @DisplayName("knows every tag the rendering emits, so the boundary of an ordered-list item cannot fall behind it")
    void shouldKnowEveryTagTheRenderingEmits() {
        String html = AsciiDocPreview.render(EVERY_CONSTRUCT);
        SortedSet<String> emitted = new TreeSet<>();
        Matcher tag = OPENING_TAG.matcher(html);
        while (tag.find()) {
            emitted.add(tag.group(1));
        }
        SortedSet<String> known = new TreeSet<>(TEXT_TAGS);
        known.addAll(STRUCTURE_TAGS);
        known.addAll(INLINE_TAGS);
        assertEquals(known, emitted, "the tags of the lists of this test and the tags of the rendering of every construct: "
                + html);
    }

    @Test
    @DisplayName("flags a dot and a space behind every tag that opens a text, but not behind an inline tag")
    void shouldFlagAnOrderedItemLeftAsSourceBehindATextTag() {
        for (String tag : TEXT_TAGS) {
            assertTrue(ORDERED_ITEM_SOURCE.matcher("<table><tr><" + tag + ">. item</" + tag + ">").find(), tag);
        }
        assertTrue(ORDERED_ITEM_SOURCE.matcher(". item").find());
        assertFalse(ORDERED_ITEM_SOURCE.matcher(AsciiDocPreview.render("It is *so*. Done, `x`. Next, _y_. End")).find());
    }

    /**
     * Reads what a section's source holds: a table delimiter, a description list term line outside a table, the text
     * of the first cell and the first term with its value. A line inside a listing, literal, comment or passthrough
     * block holds nothing.
     */
    private static Structure structure(String section) {
        boolean table = false;
        boolean descriptionList = false;
        boolean inTable = false;
        String firstCell = "";
        String firstTerm = "";
        String firstValue = "";
        String raw = null;
        for (String line : section.split("\r?\n", -1)) {
            boolean delimiter = RAW_DELIMITER.matcher(line).matches();
            if (raw != null) {
                if (delimiter && line.strip().equals(raw)) {
                    raw = null;
                }
            } else if (delimiter && !inTable) {
                raw = line.strip();
            } else if (TABLE_DELIMITER.equals(line.strip())) {
                table = true;
                inTable = !inTable;
            } else if (inTable) {
                if (firstCell.isEmpty() && line.startsWith("|")) {
                    firstCell = line.substring(1).split(Pattern.quote("|"), -1)[0].strip();
                }
            } else {
                Matcher term = TERM_LINE.matcher(line);
                if (term.matches()) {
                    descriptionList = true;
                    if (firstTerm.isEmpty()) {
                        firstTerm = term.group(1).strip();
                        firstValue = term.group(2) == null ? "" : term.group(2).strip();
                    }
                }
            }
        }
        return new Structure(table, descriptionList, firstCell, firstTerm, firstValue);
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
