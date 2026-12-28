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

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/**
 * Who answers each request of the web app: the rows of the class path resource {@value #RESOURCE}. A request is
 * answered by the row whose method and path match it; of several, the one with the fewest placeholders wins.
 *
 * @param rows the rows in the order of the file
 */
public record Answers(List<Row> rows) {

    /** The class path resource that holds the rows. */
    public static final String RESOURCE = "answers.txt";

    private static final String SEPARATOR = "\\|";

    /** Who answers a request. */
    public enum Who {

        /** The application answers, unchanged. */
        APPLICATION("application"),

        /** The application answers, and the test server adds the members the row names. */
        APPLICATION_WITH_ADDITIONS("application with additions"),

        /** The scenario answers. */
        SCRIPTED("scripted"),

        /** The test login answers. */
        TEST_LOGIN("test login");

        private final String text;

        Who(String text) {
            this.text = text;
        }

        /**
         * @return the word of the file
         */
        public String text() {
            return text;
        }

        static Who parse(String text) {
            return Arrays.stream(values()).filter(who -> who.text.equals(text)).findFirst()
                    .orElseThrow(() -> new IllegalArgumentException("Unknown answerer in " + RESOURCE + ": " + text));
        }
    }

    /**
     * One row.
     *
     * @param method  the HTTP method
     * @param path    the path, a segment <code>{name}</code> standing for any one segment
     * @param who     who answers
     * @param members the members the test server adds; empty unless {@code who} is
     *                {@link Who#APPLICATION_WITH_ADDITIONS}
     */
    public record Row(String method, String path, Who who, List<String> members) {

        /**
         * Creates the row.
         */
        public Row {
            members = List.copyOf(members);
        }

        /**
         * @return method and path, as the file writes them
         */
        public String key() {
            return method + " " + path;
        }

        /**
         * @param requestMethod the method of a request
         * @param requestPath   the path of a request, or a path with placeholders of its own
         * @return whether the row answers it
         */
        public boolean matches(String requestMethod, String requestPath) {
            if (!method.equals(requestMethod)) {
                return false;
            }
            var own = path.split("/", -1);
            var other = requestPath.split("/", -1);
            if (own.length != other.length) {
                return false;
            }
            for (int index = 0; index < own.length; index++) {
                if (!isPlaceholder(own[index]) && !own[index].equals(other[index])) {
                    return false;
                }
            }
            return true;
        }

        int placeholders() {
            return (int) Arrays.stream(path.split("/", -1)).filter(Row::isPlaceholder).count();
        }

        private static boolean isPlaceholder(String segment) {
            return segment.startsWith("{") && segment.endsWith("}");
        }
    }

    /**
     * Creates the list.
     */
    public Answers {
        rows = List.copyOf(rows);
    }

    /**
     * Reads the rows from the class path.
     *
     * @return the rows
     * @throws IllegalStateException    if the resource is missing
     * @throws IllegalArgumentException if a line is no row
     */
    public static Answers load() {
        try (var in = Answers.class.getClassLoader().getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Missing class path resource " + RESOURCE);
            }
            return parse(new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8)).lines().toList());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * @param lines the lines of the file; an empty line and a line that starts with {@code #} are no rows
     * @return the rows
     * @throws IllegalArgumentException if a line is no row, or two rows have the same method and path
     */
    public static Answers parse(List<String> lines) {
        List<Row> rows = new ArrayList<>();
        for (String line : lines) {
            if (line.isBlank() || line.startsWith("#")) {
                continue;
            }
            var row = row(line);
            if (rows.stream().anyMatch(other -> other.key().equals(row.key()))) {
                throw new IllegalArgumentException("Two rows in " + RESOURCE + " for " + row.key());
            }
            rows.add(row);
        }
        return new Answers(rows);
    }

    private static Row row(String line) {
        var parts = Arrays.stream(line.split(SEPARATOR, -1)).map(String::strip).toList();
        var request = parts.getFirst().split(" ");
        if (parts.size() < 2 || parts.size() > 3 || request.length != 2 || !request[1].startsWith("/")) {
            throw new IllegalArgumentException("No row in " + RESOURCE + ": " + line);
        }
        var who = Who.parse(parts.get(1));
        List<String> members = parts.size() == 3
                ? Arrays.stream(parts.get(2).split(",")).map(String::strip).filter(member -> !member.isEmpty()).toList()
                : List.of();
        if (members.isEmpty() == (who == Who.APPLICATION_WITH_ADDITIONS)) {
            throw new IllegalArgumentException("Only a row of '" + Who.APPLICATION_WITH_ADDITIONS.text()
                    + "' names members, and it names at least one, in " + RESOURCE + ": " + line);
        }
        return new Row(request[0], request[1], who, members);
    }

    /**
     * @param method the method of a request
     * @param path   the path of a request
     * @return the row that answers it, or empty
     */
    public Optional<Row> find(String method, String path) {
        return rows.stream().filter(row -> row.matches(method, path)).min(Comparator.comparingInt(Row::placeholders));
    }
}
