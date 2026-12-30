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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.testserver.Answers.Row;
import de.cuioss.notary.audit.testserver.Answers.Who;
import de.cuioss.notary.audit.web.StatusResource;
import jakarta.ws.rs.HttpMethod;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.lang.annotation.Annotation;
import java.lang.reflect.Method;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.file.FileSystem;
import java.nio.file.FileSystems;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The answers: every request of the web app has a row, and a row tells the truth (AUN-TEST-1)")
class AnswersTest {

    private static final Path SCENARIOS = Path.of("../web-mock/src/main/resources/scenarios");
    private static final Path REST_API = Path.of("../doc/specification/rest-api.adoc");
    /** The first cell of a row of the specification, which may start with an anchor, as {@code |[[_the_rail]]}. */
    private static final Pattern SPECIFIED = Pattern.compile("^\\|(?:\\[\\[[^\\]]*]])?`([A-Z]+ /[^`?]*)");
    private static final String EVENTS = "GET /api/v1/events";
    private static final String STATUS = "GET /api/v1/status";
    private static final String RAIL = "GET /api/v1/rail";
    private static final String ISMS_CORE = "GET /api/v1/documents/isms-core";
    private static final String ROUTES = "routes";

    /**
     * The rows the application answers whose additions the scenario scripts under the key of the request, while the
     * row says that it has additions.
     */
    private static final Set<String> ADDITIONS_FROM_THE_ROUTE = Set.of(STATUS);

    private final Answers answers = Answers.load();

    /** The scenario files of {@code web-mock}. */
    static List<Path> scenarioFiles() {
        try (var files = Files.list(SCENARIOS)) {
            return files.filter(path -> path.toString().endsWith(".json")).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The requests the scenarios answer: the keys of their routes and links, without the query. */
    static Set<String> scenarioRequests() {
        var mapper = new ObjectMapper();
        Set<String> requests = new TreeSet<>();
        try {
            for (var file : scenarioFiles()) {
                JsonNode scenario = mapper.readTree(file.toFile());
                scenario.path(ROUTES).fieldNames().forEachRemaining(key -> requests.add(withoutQuery(key)));
                for (JsonNode state : scenario.path("states")) {
                    state.path(ROUTES).fieldNames().forEachRemaining(key -> requests.add(withoutQuery(key)));
                    for (JsonNode link : state.path("links")) {
                        requests.add(withoutQuery(link.path("method").asText() + " " + link.path("path").asText()));
                    }
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return requests;
    }

    /** The requests doc/specification/rest-api.adoc specifies: the first cell of each of its rows. */
    static Set<String> specifiedRequests() {
        Set<String> requests = new TreeSet<>();
        try (var lines = Files.lines(REST_API)) {
            lines.map(line -> SPECIFIED.matcher(line.replace("\\", ""))).filter(Matcher::find)
                    .forEach(matcher -> requests.add(matcher.group(1).strip()));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return requests;
    }

    /** The requests the application answers: the resource methods of its package {@code web}. */
    static Set<String> applicationRequests() {
        Set<String> requests = new TreeSet<>();
        for (Class<?> type : webClasses()) {
            jakarta.ws.rs.Path root = type.getAnnotation(jakarta.ws.rs.Path.class);
            if (root == null) {
                continue;
            }
            for (Method method : type.getDeclaredMethods()) {
                jakarta.ws.rs.Path sub = method.getAnnotation(jakarta.ws.rs.Path.class);
                // Every annotation that names an HTTP method carries @HttpMethod, so no list of them is kept here.
                for (Annotation annotation : method.getAnnotations()) {
                    HttpMethod verb = annotation.annotationType().getAnnotation(HttpMethod.class);
                    if (verb != null) {
                        requests.add(verb.value() + " " + root.value() + (sub == null ? "" : sub.value()));
                    }
                }
            }
        }
        return requests;
    }

    private static List<Class<?>> webClasses() {
        String folder = StatusResource.class.getPackageName().replace('.', '/');
        try {
            URI location = StatusResource.class.getProtectionDomain().getCodeSource().getLocation().toURI();
            var root = Path.of(location);
            if (Files.isDirectory(root)) {
                return classesBelow(root.resolve(folder));
            }
            try (FileSystem jar = FileSystems.newFileSystem(root)) {
                return classesBelow(jar.getPath(folder));
            }
        } catch (URISyntaxException | IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static List<Class<?>> classesBelow(Path folder) throws IOException {
        List<Class<?>> classes = new ArrayList<>();
        try (var files = Files.list(folder)) {
            for (var file : files.toList()) {
                String name = file.getFileName().toString();
                if (name.endsWith(".class") && !name.contains("$") && !"package-info.class".equals(name)) {
                    classes.add(load(StatusResource.class.getPackageName() + "."
                            + name.substring(0, name.length() - ".class".length())));
                }
            }
        }
        return classes;
    }

    private static Class<?> load(String name) {
        try {
            return Class.forName(name, false, StatusResource.class.getClassLoader());
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The requests that match no row. */
    static List<String> withoutRow(Answers answers, Set<String> requests) {
        return requests.stream().filter(request -> find(answers, request).isEmpty()).toList();
    }

    /** The requests that are no row as they are written, although a row with a placeholder may match them. */
    static List<String> notARow(Answers answers, Set<String> requests) {
        Set<String> keys = keys(answers);
        return requests.stream().filter(request -> !keys.contains(request)).toList();
    }

    /** The rows that are none of the requests as they are written. */
    static List<String> notARequest(Answers answers, Set<String> requests) {
        return keys(answers).stream().filter(key -> !requests.contains(key)).toList();
    }

    private static Set<String> keys(Answers answers) {
        Set<String> keys = new TreeSet<>();
        answers.rows().forEach(row -> keys.add(row.key()));
        return keys;
    }

    /** The requests a scenario scripts although their row says that the application answers. */
    static List<String> scriptedBesideTheApplication(Answers answers, Set<String> scenarioRequests) {
        return scenarioRequests.stream().filter(request -> find(answers, request)
                .filter(AnswersTest::besideAScript).isPresent()).toList();
    }

    /** Whether the application answers the row and no route of a scenario is allowed beside it. */
    private static boolean besideAScript(Row row) {
        return row.who() == Who.APPLICATION
                || (row.who() == Who.APPLICATION_WITH_ADDITIONS && !ADDITIONS_FROM_THE_ROUTE.contains(row.key()));
    }

    /** The rows that name the application although it has no resource method for them. */
    static List<String> notAnswered(Answers answers, Set<String> applicationRequests) {
        return answers.rows().stream()
                .filter(row -> row.who() == Who.APPLICATION || row.who() == Who.APPLICATION_WITH_ADDITIONS)
                .map(Row::key).filter(key -> !applicationRequests.contains(key)).toList();
    }

    private static Optional<Row> find(Answers answers, String request) {
        var parts = request.split(" ", 2);
        return answers.find(parts[0], parts[1]);
    }

    private static String withoutQuery(String key) {
        int query = key.indexOf('?');
        return query < 0 ? key : key.substring(0, query);
    }

    private static Answers without(Answers answers, String key) {
        return new Answers(answers.rows().stream().filter(row -> !row.key().equals(key)).toList());
    }

    private static Answers with(Answers answers, Row added) {
        var rows = new ArrayList<>(without(answers, added.key()).rows());
        rows.add(added);
        return new Answers(rows);
    }

    @Test
    @DisplayName("every request a scenario answers and every request of the specification has a row")
    void everyRequestHasARow() {
        assertFalse(scenarioRequests().isEmpty());
        assertFalse(specifiedRequests().isEmpty());
        assertEquals(List.of(), withoutRow(answers, scenarioRequests()));
        assertEquals(List.of(), withoutRow(answers, specifiedRequests()));
    }

    @Test
    @DisplayName("a row taken out of the list is found")
    void rowTakenOut() {
        assertEquals(List.of("GET /api/v1/due"), withoutRow(without(answers, "GET /api/v1/due"), scenarioRequests()));
        assertEquals(List.of(EVENTS), withoutRow(without(answers, EVENTS), specifiedRequests()));
    }

    @Test
    @DisplayName("the rows and the requests of the specification are the same, by method and path as written")
    void rowsAreTheRequestsOfTheSpecification() {
        assertEquals(List.of(), notARow(answers, specifiedRequests()));
        assertEquals(List.of(), notARequest(answers, specifiedRequests()));
    }

    @Test
    @DisplayName("a row taken out is found although a placeholder matches its request, and so is a row too many")
    void rowBehindAPlaceholder() {
        var taken = without(answers, ISMS_CORE);
        var added = with(answers, new Row("GET", "/api/v1/no-such-request", Who.SCRIPTED, List.of()));

        assertEquals(List.of(), withoutRow(taken, specifiedRequests()));
        assertEquals(List.of(ISMS_CORE), notARow(taken, specifiedRequests()));
        assertEquals(List.of("GET /api/v1/no-such-request"), notARequest(added, specifiedRequests()));
    }

    @Test
    @DisplayName("a row of the specification that starts with an anchor is read")
    void rowWithAnAnchor() {
        assertTrue(specifiedRequests().contains(RAIL));
    }

    @Test
    @DisplayName("no scenario scripts a request the application answers")
    void noScriptedAnswerBesideTheApplication() {
        assertEquals(List.of(), scriptedBesideTheApplication(answers, scenarioRequests()));
    }

    @Test
    @DisplayName("a scripted answer left beside a moved row is found")
    void scriptedAnswerLeftBehind() {
        Set<String> withLeftover = new TreeSet<>(scenarioRequests());
        withLeftover.add(EVENTS);
        withLeftover.add("POST /api/v1/auth/logout");

        assertEquals(List.of(EVENTS, "POST /api/v1/auth/logout"), scriptedBesideTheApplication(answers, withLeftover));
    }

    @Test
    @DisplayName("the route of the status is allowed beside the application only while its row has additions")
    void statusWithoutAdditions() {
        var alone = with(answers, new Row("GET", "/api/v1/status", Who.APPLICATION, List.of()));

        assertTrue(scenarioRequests().contains(STATUS));
        assertEquals(List.of(STATUS), scriptedBesideTheApplication(alone, scenarioRequests()));
    }

    @Test
    @DisplayName("the application answers every row that names it")
    void applicationAnswersItsRows() {
        assertTrue(applicationRequests().contains(STATUS));
        assertEquals(List.of(), notAnswered(answers, applicationRequests()));
    }

    @Test
    @DisplayName("a row that names the application for a request it does not answer is found")
    void rowTheApplicationDoesNotAnswer() {
        var moved = with(answers, new Row("GET", "/api/v1/directory/me", Who.APPLICATION, List.of()));

        assertEquals(List.of("GET /api/v1/directory/me"), notAnswered(moved, applicationRequests()));
    }

    @Test
    @DisplayName("the rows that moved are those of the shell, the rail and the logout, and the due list stays scripted")
    void movedRows() {
        assertEquals(Who.APPLICATION, answers.find("GET", "/api/v1/events").orElseThrow().who());
        assertEquals(Who.APPLICATION, answers.find("GET", "/api/v1/rail").orElseThrow().who());
        for (String path : List.of("/api/v1/status", "/api/v1/session", "/api/v1/messages")) {
            assertEquals(Who.APPLICATION_WITH_ADDITIONS, answers.find("GET", path).orElseThrow().who(), path);
        }
        assertEquals(Who.APPLICATION_WITH_ADDITIONS, answers.find("POST", "/api/v1/auth/logout").orElseThrow().who());
        assertEquals(Who.SCRIPTED, answers.find("GET", "/api/v1/due").orElseThrow().who());
        assertEquals(Who.TEST_LOGIN, answers.find("GET", "/api/v1/auth/login").orElseThrow().who());
    }

    @Test
    @DisplayName("the most specific row answers, and a placeholder stands for one segment")
    void matching() {
        var parsed = Answers.parse(List.of("# comment", "", "GET /a/{id} | scripted", "GET /a/b | application",
                "GET /a/{id}/c | application with additions | one, two"));

        assertEquals(Who.APPLICATION, parsed.find("GET", "/a/b").orElseThrow().who());
        assertEquals(Who.SCRIPTED, parsed.find("GET", "/a/x").orElseThrow().who());
        assertEquals(List.of("one", "two"), parsed.find("GET", "/a/x/c").orElseThrow().members());
        assertTrue(parsed.find("POST", "/a/b").isEmpty());
        assertTrue(parsed.find("GET", "/a/b/c/d").isEmpty());
    }

    @Test
    @DisplayName("a line that is no row is refused")
    void refused() {
        for (String line : List.of("GET /a", "GET /a | somebody", "GET a | scripted", "GET /a | scripted | member",
                "GET /a | application with additions", "GET /a | scripted | x | y")) {
            var lines = List.of(line);
            assertThrows(IllegalArgumentException.class, () -> Answers.parse(lines), line);
        }
        var twice = List.of("GET /a | scripted", "GET /a | application");
        assertThrows(IllegalArgumentException.class, () -> Answers.parse(twice));
    }
}
