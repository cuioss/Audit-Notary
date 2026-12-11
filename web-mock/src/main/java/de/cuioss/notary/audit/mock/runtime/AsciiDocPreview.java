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

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The deliberately tiny, deterministic renderer behind the built-in handler {@code render-asciidoc}
 * (doc/specification/rest-api.adoc, <em>Form Kit Requests</em>). It is a mock, not Asciidoctor: the whole source is
 * HTML-escaped first, so a script in the source cannot survive; the answer shows that the preview follows the source.
 * The rules, in the order they apply:
 * <ul>
 * <li>a table is a line {@code |===}, optionally preceded by an attribute line such as {@code [cols="1,3"]}, up to the
 * next line {@code |===} or the end of the source; it may hold blank lines. Each {@code |} starts a cell, the cell's
 * text is trimmed, and a line that does not start with {@code |} continues the last cell. The number of columns comes
 * from {@code cols} (a list whose entries count one column each or {@code n*} for n columns; the mock also accepts a
 * bare number, which the Asciidoctor pages do not describe), else from the cells on the first line; the cells fill the
 * rows in that order. By the mock's own rule, empty entries at the end of the {@code cols} list are dropped, so a
 * trailing comma adds no column, while an empty entry in the middle counts as one column. A column count or multiplier
 * above {@link #MAX_COLUMNS} ({@value #MAX_COLUMNS}), the mock's own bound, counts as {@link #MAX_COLUMNS}, and so do
 * the sum of the entries and the count inferred from the cells on the first line; a row never holds more columns than
 * the table has cells.
 * The first row is the header row ({@code thead}, {@code th}) when the attribute line sets
 * {@code options="header"} or {@code %header}, or when the first line holds every cell of the first row and a blank
 * line follows it; every other row is a {@code tbody} row of {@code td}. In the attribute line, spaces or tabs may
 * follow the comma before a named attribute, as in {@code [cols="1,1", options="header"]}. Checked against
 * https://docs.asciidoctor.org/asciidoc/latest/tables/build-a-basic-table/ (cells, implicit header row),
 * https://docs.asciidoctor.org/asciidoc/latest/tables/add-header-row/ (header row),
 * https://docs.asciidoctor.org/asciidoc/latest/tables/add-columns/ (column count, column multiplier) and
 * https://docs.asciidoctor.org/asciidoc/latest/attributes/element-attributes/ (the space after the comma of an
 * attribute list is optional);</li>
 * <li>outside a table, blocks are separated by blank lines;</li>
 * <li>a block whose every line starts with {@code "* "} is a list, one item per line;</li>
 * <li>a block whose every line starts with {@code ". "} is an ordered list ({@code ol}), one item per line. Checked
 * against https://docs.asciidoctor.org/asciidoc/latest/lists/ordered/;</li>
 * <li>a block of one line that starts with {@code "== "} to {@code "====== "} is the heading {@code h2} to
 * {@code h6};</li>
 * <li>a block whose first line is a term, a text followed by {@code ::} and a space or the line end, is a description
 * list ({@code dl}, {@code dt}, {@code dd}): each term line starts an entry, the text after {@code ::} is its value,
 * the {@code "* "} lines below a term are a list inside its value, and any other line continues the value or the last
 * item. Checked against https://docs.asciidoctor.org/asciidoc/latest/lists/description/;</li>
 * <li>every other block is {@code <div><p>} with its lines joined by {@code <br>};</li>
 * <li>inside a block or a cell, {@code *x*} is strong, {@code _x_} emphasis and {@code `x`} code; non-greedy, not
 * nested.</li>
 * </ul>
 * Not supported: nested tables, cell and row spans, cell specifiers and styles, the {@code noheader} and
 * {@code footer} options, the CSV and DSV table formats and other cell separators, the description list markers
 * {@code :::}, {@code ::::} and {@code ;;}, nested description lists and horizontal description lists. Listing, literal
 * and other delimited blocks are not recognised as such, so a line {@code |===} inside one still opens a table. Two
 * limits of the tables are silent: the text before the first {@code |} of a row line is dropped on the first line of a
 * table (on a later line it joins the last cell), and an escaped pipe {@code \|} still splits the cell. Nested and numbered ordered lists ({@code ..}, {@code 1.}) are not recognised. The
 * only elements the renderer emits are {@code h2} to {@code h6}, {@code div}, {@code p}, {@code br}, {@code strong},
 * {@code em}, {@code code}, {@code ul}, {@code ol}, {@code li}, {@code table}, {@code thead}, {@code tbody}, {@code tr}, {@code th}, {@code td},
 * {@code dl}, {@code dt} and {@code dd}, none with an attribute.
 */
final class AsciiDocPreview {

    /** The longest source the handler renders, in bytes of UTF-8. */
    static final int LIMIT_BYTES = 65_536;

    private static final Pattern HEADING = Pattern.compile("(={2,6}) (.*)");
    private static final Pattern INLINE = Pattern.compile("\\*([^*]+?)\\*|_([^_]+?)_|`([^`]+?)`");
    private static final String ITEM = "* ";
    private static final String ORDERED_ITEM = ". ";

    private static final String TABLE_DELIMITER = "|===";
    private static final String CELL_SEPARATOR = "|";
    /** A block attribute line; the source is escaped, so its quotes are {@code &quot;}. */
    private static final Pattern ATTRIBUTES = Pattern.compile("\\[.*]");
    private static final Pattern COLS = Pattern.compile("(?:^|[\\[,])[ \\t]*cols=(?:&quot;([^&]*)&quot;|(\\d+))");
    private static final Pattern OPTIONS = Pattern
            .compile("(?:^|[\\[,])[ \\t]*(?:options|opts)=&quot;([^&]*)&quot;");
    /** The mock's own bound on a column count, a column multiplier and their sum; larger values count as this one. */
    static final int MAX_COLUMNS = 1_000;
    /** The number of digits of {@link #MAX_COLUMNS}; a longer number without leading zeros is larger. */
    private static final int MAX_COLUMNS_DIGITS = String.valueOf(MAX_COLUMNS).length();
    private static final Pattern HEADER_SHORTHAND = Pattern.compile("%header(?![\\w-])");
    private static final Pattern COLUMN_COUNT = Pattern.compile("\\d+");
    private static final Pattern COLUMN_MULTIPLIER = Pattern.compile("(\\d+)\\*.*");

    private static final Pattern TERM = Pattern.compile("(\\S.*?)::(?:[ \\t]+(.*))?");

    private AsciiDocPreview() {
    }

    /**
     * Renders a source.
     *
     * @param source the AsciiDoc source
     * @return the HTML; empty for an empty source
     */
    static String render(String source) {
        var html = new StringBuilder();
        List<String> lines = MockEngine.escapeHtml(source).replace("\r\n", "\n").replace('\r', '\n').strip().lines()
                .toList();
        List<String> block = new ArrayList<>();
        int index = 0;
        while (index < lines.size()) {
            String line = lines.get(index);
            int opening = tableOpening(lines, index);
            if (opening >= 0) {
                flush(block, html);
                int closing = opening + 1;
                while (closing < lines.size() && !isTableDelimiter(lines.get(closing))) {
                    closing++;
                }
                String attributes = opening > index ? line : "";
                html.append(renderTable(attributes, lines.subList(opening + 1, closing)));
                index = closing + 1;
            } else {
                if (line.isBlank()) {
                    flush(block, html);
                } else {
                    block.add(line);
                }
                index++;
            }
        }
        flush(block, html);
        return html.toString();
    }

    /** The index of the opening delimiter of a table that starts at {@code index}, or -1 when none starts there. */
    private static int tableOpening(List<String> lines, int index) {
        if (isTableDelimiter(lines.get(index))) {
            return index;
        }
        if (ATTRIBUTES.matcher(lines.get(index).strip()).matches() && index + 1 < lines.size()
                && isTableDelimiter(lines.get(index + 1))) {
            return index + 1;
        }
        return -1;
    }

    private static boolean isTableDelimiter(String line) {
        return TABLE_DELIMITER.equals(line.strip());
    }

    private static void flush(List<String> block, StringBuilder html) {
        if (!block.isEmpty()) {
            html.append(renderBlock(block));
            block.clear();
        }
    }

    private static String renderBlock(List<String> lines) {
        if (lines.stream().allMatch(line -> line.startsWith(ITEM))) {
            return list("ul", ITEM, lines);
        }
        if (lines.stream().allMatch(line -> line.startsWith(ORDERED_ITEM))) {
            return list("ol", ORDERED_ITEM, lines);
        }
        var heading = lines.size() == 1 ? HEADING.matcher(lines.getFirst()) : null;
        if (heading != null && heading.matches()) {
            int level = heading.group(1).length();
            return "<h" + level + ">" + inline(heading.group(2)) + "</h" + level + ">";
        }
        if (TERM.matcher(lines.getFirst()).matches()) {
            return renderDescriptionList(lines);
        }
        List<String> rendered = new ArrayList<>();
        lines.forEach(line -> rendered.add(inline(line)));
        return "<div><p>" + String.join("<br>", rendered) + "</p></div>";
    }

    /** A list of the element {@code tag}, one item per line, each line without its {@code marker}. */
    private static String list(String tag, String marker, List<String> lines) {
        var list = new StringBuilder("<").append(tag).append('>');
        lines.forEach(line -> list.append("<li>").append(inline(line.substring(marker.length()))).append("</li>"));
        return list.append("</").append(tag).append('>').toString();
    }

    // ------------------------------------------------------------------------------------------------------ tables

    private static String renderTable(String attributes, List<String> content) {
        List<String> cells = new ArrayList<>();
        int firstLineCells = -1;
        for (String line : content) {
            if (line.isBlank()) {
                continue;
            }
            String[] parts = line.split(Pattern.quote(CELL_SEPARATOR), -1);
            if (!parts[0].isBlank() && !cells.isEmpty()) {
                cells.set(cells.size() - 1, (cells.getLast() + " " + parts[0].strip()).strip());
            }
            for (int part = 1; part < parts.length; part++) {
                cells.add(parts[part].strip());
            }
            if (firstLineCells < 0) {
                firstLineCells = parts.length - 1;
            }
        }
        int columns = Math.max(1, columns(attributes, firstLineCells));
        boolean header = hasHeaderOption(attributes) || hasImplicitHeaderRow(content, firstLineCells, columns);

        var table = new StringBuilder("<table>");
        int start = 0;
        if (header && !cells.isEmpty()) {
            start = Math.min(columns, cells.size());
            table.append("<thead>").append(row(cells.subList(0, start), "th")).append("</thead>");
        }
        if (start < cells.size()) {
            table.append("<tbody>");
            int span = Math.min(columns, cells.size());
            for (int first = start; first < cells.size(); first += span) {
                table.append(row(cells.subList(first, Math.min(first + span, cells.size())), "td"));
            }
            table.append("</tbody>");
        }
        return table.append("</table>").toString();
    }

    private static int columns(String attributes, int firstLineCells) {
        Matcher cols = COLS.matcher(attributes);
        if (!cols.find()) {
            return Math.min(MAX_COLUMNS, firstLineCells);
        }
        String spec = cols.group(1) != null ? cols.group(1).strip() : cols.group(2);
        if (COLUMN_COUNT.matcher(spec).matches()) {
            return bounded(spec);
        }
        int count = 0;
        // The mock's own rule: split(",") drops the trailing empty entries, so a trailing comma adds no column,
        // while an empty entry in the middle still counts as one.
        for (String entry : spec.split(",")) {
            Matcher multiplier = COLUMN_MULTIPLIER.matcher(entry.strip());
            count = Math.min(MAX_COLUMNS, count + (multiplier.matches() ? bounded(multiplier.group(1)) : 1));
        }
        return count;
    }

    /** A number of digits, at most {@link #MAX_COLUMNS}; never throws, however many digits it has. */
    private static int bounded(String digits) {
        String significant = digits.replaceFirst("^0+", "");
        if (significant.length() > MAX_COLUMNS_DIGITS) {
            return MAX_COLUMNS;
        }
        return significant.isEmpty() ? 0 : Math.min(MAX_COLUMNS, Integer.parseInt(significant));
    }

    private static boolean hasHeaderOption(String attributes) {
        if (HEADER_SHORTHAND.matcher(attributes).find()) {
            return true;
        }
        Matcher options = OPTIONS.matcher(attributes);
        if (options.find()) {
            for (String option : options.group(1).split(",")) {
                if ("header".equals(option.strip())) {
                    return true;
                }
            }
        }
        return false;
    }

    /** The first line holds every cell of the first row and a blank line follows it. */
    private static boolean hasImplicitHeaderRow(List<String> content, int firstLineCells, int columns) {
        return content.size() > 1 && !content.getFirst().isBlank() && firstLineCells == columns
                && content.get(1).isBlank();
    }

    private static String row(List<String> cells, String tag) {
        var row = new StringBuilder("<tr>");
        cells.forEach(cell -> row.append('<').append(tag).append('>').append(inline(cell)).append("</").append(tag)
                .append('>'));
        return row.append("</tr>").toString();
    }

    // ------------------------------------------------------------------------------------------- description lists

    private record Entry(String term, List<String> value, List<String> items) {
    }

    private static String renderDescriptionList(List<String> lines) {
        List<Entry> entries = new ArrayList<>();
        for (String line : lines) {
            Matcher term = TERM.matcher(line);
            if (term.matches()) {
                List<String> value = new ArrayList<>();
                if (term.group(2) != null && !term.group(2).isBlank()) {
                    value.add(term.group(2).strip());
                }
                entries.add(new Entry(term.group(1).strip(), value, new ArrayList<>()));
            } else if (line.startsWith(ITEM)) {
                entries.getLast().items().add(line.substring(ITEM.length()));
            } else {
                List<String> items = entries.getLast().items();
                if (items.isEmpty()) {
                    entries.getLast().value().add(line.strip());
                } else {
                    items.set(items.size() - 1, items.getLast() + " " + line.strip());
                }
            }
        }
        var list = new StringBuilder("<dl>");
        for (Entry entry : entries) {
            list.append("<dt>").append(inline(entry.term())).append("</dt><dd>")
                    .append(inline(String.join(" ", entry.value())));
            if (!entry.items().isEmpty()) {
                list.append("<ul>");
                entry.items().forEach(item -> list.append("<li>").append(inline(item)).append("</li>"));
                list.append("</ul>");
            }
            list.append("</dd>");
        }
        return list.append("</dl>").toString();
    }

    // ------------------------------------------------------------------------------------------------------ inline

    private static String inline(String text) {
        return INLINE.matcher(text).replaceAll(match -> {
            String tag;
            String inner;
            if (match.group(1) != null) {
                tag = "strong";
                inner = match.group(1);
            } else if (match.group(2) != null) {
                tag = "em";
                inner = match.group(2);
            } else {
                tag = "code";
                inner = match.group(3);
            }
            return Matcher.quoteReplacement("<" + tag + ">" + inner + "</" + tag + ">");
        });
    }
}
