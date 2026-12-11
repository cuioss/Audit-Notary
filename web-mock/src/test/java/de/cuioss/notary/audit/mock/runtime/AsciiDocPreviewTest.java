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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The render-asciidoc handler's renderer")
class AsciiDocPreviewTest {

    @Test
    @DisplayName("renders the example of the contract")
    void shouldRenderTheExample() {
        assertEquals("<h2>Decision</h2><div><p>We <strong>agree</strong> to rotate the keys, see "
                + "<code>ops/keys</code>.</p></div>",
                AsciiDocPreview.render("== Decision\n\nWe *agree* to rotate the keys, see `ops/keys`."));
    }

    @ParameterizedTest
    @CsvSource({"'==', 2", "'===', 3", "'====', 4", "'=====', 5", "'======', 6"})
    @DisplayName("maps the number of equals signs to the heading level h2 to h6")
    void shouldRenderHeadings(String marks, int level) {
        assertEquals("<h" + level + ">Title</h" + level + ">", AsciiDocPreview.render(marks + " Title"));
    }

    @Test
    @DisplayName("keeps a single equals sign, seven equals signs and a heading of several lines as paragraphs")
    void shouldNotRenderOtherHeadings() {
        assertEquals("<div><p>= One</p></div><div><p>======= Seven</p></div><div><p>== A<br>B</p></div>",
                AsciiDocPreview.render("= One\n\n======= Seven\n\n== A\nB"));
    }

    @Test
    @DisplayName("renders a block of star lines as a list with inline marks")
    void shouldRenderLists() {
        assertEquals("<ul><li>quarterly</li><li>before <em>every</em> release</li></ul>",
                AsciiDocPreview.render("* quarterly\n* before _every_ release"));
    }

    // The ordered list syntax: https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/

    @Test
    @DisplayName("renders a block of lines starting with a dot and a space as an ordered list, in the shape of the test notes")
    void shouldRenderOrderedLists() {
        assertEquals("<ol><li>Open the login page</li><li>Enter a <code>valid</code> user</li><li>Submit the form</li></ol>",
                AsciiDocPreview.render(". Open the login page\n. Enter a `valid` user\n. Submit the form"));
        assertEquals("<ol><li>one</li><li>two</li></ol>", AsciiDocPreview.render(". one\n. two"));
    }

    @Test
    @DisplayName("escapes a hostile source inside an item of an ordered list")
    void shouldEscapeInsideAnOrderedList() {
        assertEquals("<ol><li>&lt;script&gt;alert(1)&lt;/script&gt;</li><li>&lt;img src=x onerror=&#39;y&#39;&gt; &amp; <strong>&lt;b&gt;</strong></li></ol>",
                AsciiDocPreview.render(". <script>alert(1)</script>\n. <img src=x onerror='y'> & *<b>*"));
    }

    @Test
    @DisplayName("renders a block that is only partly a list as a paragraph")
    void shouldRenderAMixedBlockAsParagraph() {
        assertEquals("<div><p>* one<br>two</p></div>", AsciiDocPreview.render("* one\ntwo"));
    }

    @Test
    @DisplayName("joins the lines of a paragraph with br and separates blocks by blank lines, also with CRLF")
    void shouldJoinLines() {
        assertEquals("<div><p>a<br>b</p></div><div><p>c</p></div>", AsciiDocPreview.render("a\r\nb\r\n\r\n  \r\nc"));
    }

    @Test
    @DisplayName("escapes the whole source before it marks anything up")
    void shouldEscape() {
        assertEquals("<div><p>&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt; &amp; <strong>&lt;b&gt;</strong></p></div>",
                AsciiDocPreview.render("<img src=\"x\" onerror='y'> & *<b>*"));
    }

    @Test
    @DisplayName("does not nest the inline marks, and leaves a lone mark as it is")
    void shouldNotNest() {
        assertEquals("<div><p><code>a*b*c</code> and 2 * 3 and <em>x</em></p></div>",
                AsciiDocPreview.render("`a*b*c` and 2 * 3 and _x_"));
    }

    @Test
    @DisplayName("renders an empty or blank source as nothing")
    void shouldRenderNothing() {
        assertEquals("", AsciiDocPreview.render(""));
        assertEquals("", AsciiDocPreview.render("  \n\n \n"));
    }

    // ---------------------------------------------------------------------------------------------------- tables
    // The table syntax: https://docs.asciidoctor.org/asciidoc/latest/tables/build-a-basic-table/
    // The header row: https://docs.asciidoctor.org/asciidoc/latest/tables/add-header-row/

    @Test
    @DisplayName("renders a table whose first row is not followed by a blank line without a header row")
    void shouldRenderATableWithoutHeaderRow() {
        assertEquals("<table><tbody><tr><td>State</td><td>draft</td></tr><tr><td>Severity</td><td>high</td></tr>"
                + "</tbody></table>",
                AsciiDocPreview.render("[cols=\"1,3\"]\n|===\n|State |draft\n|Severity |high\n|==="));
    }

    static Stream<String> tablesWithHeaderRow() {
        return Stream.of("|===\n|Name |Role\n\n|Alex |owner\n|===",
                "[options=\"header\"]\n|===\n|Name |Role\n|Alex |owner\n|===",
                "[%header,cols=\"1,1\"]\n|===\n|Name |Role\n|Alex |owner\n|===");
    }

    @ParameterizedTest
    @MethodSource("tablesWithHeaderRow")
    @DisplayName("renders the first row as the header row when a blank line follows it or the header option is set")
    void shouldRenderTheHeaderRow(String source) {
        assertEquals("<table><thead><tr><th>Name</th><th>Role</th></tr></thead>"
                + "<tbody><tr><td>Alex</td><td>owner</td></tr></tbody></table>",
                AsciiDocPreview.render(source));
    }

    @Test
    @DisplayName("takes the number of columns from cols, so the cells of one row may stand on several lines")
    void shouldTakeTheColumnsFromCols() {
        assertEquals("<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>",
                AsciiDocPreview.render("[cols=\"1,1\"]\n|===\n|a\n|b\n|c |d\n|==="));
    }

    // The attribute list: https://docs.asciidoctor.org/asciidoc/latest/attributes/element-attributes/

    static Stream<String> tablesWithSpacedAttributes() {
        return Stream.of("[cols=\"1,1\", options=\"header\"]\n|===\n|Name\n|Role\n|Alex\n|owner\n|===",
                "[options=\"header\", cols=\"1,1\"]\n|===\n|Name\n|Role\n|Alex\n|owner\n|===");
    }

    @ParameterizedTest
    @MethodSource("tablesWithSpacedAttributes")
    @DisplayName("reads cols and options also after a comma and a space")
    void shouldReadSpacedAttributes(String source) {
        assertEquals("<table><thead><tr><th>Name</th><th>Role</th></tr></thead>"
                + "<tbody><tr><td>Alex</td><td>owner</td></tr></tbody></table>",
                AsciiDocPreview.render(source));
    }

    static Stream<String> tablesWithHugeColumnCounts() {
        return Stream.of("[cols=99999999999]\n|===\n|a |b\n|===", "[cols=\"99999999999*,1\"]\n|===\n|a |b\n|===");
    }

    @ParameterizedTest
    @MethodSource("tablesWithHugeColumnCounts")
    @DisplayName("bounds a column count beyond the int range instead of failing")
    void shouldBoundHugeColumnCounts(String source) {
        assertEquals("<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>", AsciiDocPreview.render(source));
    }

    @Test
    @DisplayName("renders a table whose column count is the largest int")
    void shouldRenderTheLargestColumnCount() {
        assertEquals("<table><thead><tr><th>a</th><th>b</th></tr></thead></table>",
                AsciiDocPreview.render("[cols=2147483647,options=\"header\"]\n|===\n|a |b\n|==="));
    }

    @Test
    @DisplayName("bounds the column count inferred from a first line of 1,001 cells")
    void shouldBoundTheInferredColumnCount() {
        assertEquals("<table><tbody><tr>" + "<td>x</td>".repeat(1_000) + "</tr><tr><td>x</td></tr></tbody></table>",
                AsciiDocPreview.render("|===\n" + "|x".repeat(1_001) + "\n|==="));
    }

    @Test
    @DisplayName("keeps a first line of 1,000 cells as one row")
    void shouldKeepAnInferredColumnCountAtTheBound() {
        assertEquals("<table><tbody><tr>" + "<td>x</td>".repeat(1_000) + "</tr></tbody></table>",
                AsciiDocPreview.render("|===\n" + "|x".repeat(1_000) + "\n|==="));
    }

    @Test
    @DisplayName("adds no column for an empty entry at the end of the cols list")
    void shouldDropATrailingEmptyColsEntry() {
        assertEquals("<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>",
                AsciiDocPreview.render("[cols=\"1,1,\"]\n|===\n|a |b\n|c |d\n|==="));
    }

    @Test
    @DisplayName("counts an empty entry in the middle of the cols list as one column")
    void shouldCountAnEmptyColsEntryInTheMiddle() {
        assertEquals("<table><tbody><tr><td>a</td><td>b</td><td>c</td></tr></tbody></table>",
                AsciiDocPreview.render("[cols=\"1,,1\"]\n|===\n|a |b |c\n|==="));
    }

    @Test
    @DisplayName("renders the inline marks inside the cells of a row in the shape of the deadlines")
    void shouldRenderInlineMarksInCells() {
        assertEquals("<table><tbody><tr><td>Deadline</td><td>Due</td><td>Status</td><td>Sent</td></tr>"
                + "<tr><td>NIS2 incident notification</td><td>2026-11-22T07:40:00Z</td><td><strong>MISSED</strong></td>"
                + "<td>2026-11-22T10:20:00Z</td></tr></tbody></table>",
                AsciiDocPreview.render("""
                        [cols="3,2,1,2"]
                        |===
                        |Deadline |Due |Status |Sent
                        |NIS2 incident notification |2026-11-22T07:40:00Z |*MISSED* |2026-11-22T10:20:00Z
                        |===\
                        """));
    }

    @Test
    @DisplayName("escapes the text of a cell as everything else")
    void shouldEscapeCells() {
        assertEquals("<table><tbody><tr><td>&lt;b&gt;</td><td>a &amp; b</td></tr></tbody></table>",
                AsciiDocPreview.render("|===\n|<b> |a & b\n|==="));
    }

    // ----------------------------------------------------------------------------------------- description lists
    // The description list syntax: https://docs.asciidoctor.org/asciidoc/latest/lists/description/

    @Test
    @DisplayName("renders lines of a term and a value as a description list")
    void shouldRenderADescriptionList() {
        assertEquals("<dl><dt>Severity</dt><dd>high</dd><dt>Tickets</dt><dd>SEC-2210</dd></dl>",
                AsciiDocPreview.render("Severity:: high\nTickets:: SEC-2210"));
    }

    @Test
    @DisplayName("renders the star lines below a term as a list inside its value, in the shape of the response")
    void shouldRenderAListAttachedToATerm() {
        assertEquals("<dl><dt>Actions</dt><dd><ul><li>Kind: containment; Done: <em>yes</em></li>"
                + "<li>Kind: recovery; Done: no</li></ul></dd></dl>",
                AsciiDocPreview.render("Actions::\n* Kind: containment; Done: _yes_\n* Kind: recovery; Done: no"));
    }
}
