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

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static de.cuioss.notary.audit.mock.CategoryAdminTest.filesOf;
import static de.cuioss.notary.audit.mock.CategoryAdminTest.properties;
import static de.cuioss.notary.audit.mock.IncidentFixtures.data;
import static de.cuioss.notary.audit.mock.IsmsTest.list;
import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The states of the profile category-admin (doc/specification/rest-api.adoc, <em>Category and Configuration Requests</em>): the copy of
 * a category, the refusals of the create, the draft with its six problems, the two refusals of the preview, the activation with the
 * acknowledgement of the documents that would fail, the step-up, the clean draft and the refusals and the outage of the activation.
 * The files of the states are checked against the base files ({@link CategoryAdminTest}); the chains walk the links the way the web
 * app does.
 */
@DisplayName("The categories of the administration: the states of category-admin")
class CategoryAdminStatesTest {

    static final String CATS = "/api/v1/admin/categories";
    static final String ACTIVATION = CATS + "/test-note/activation";

    static MockClient start(String profile) {
        return MockClient.start(profile).login();
    }

    static JsonNode get(MockClient client, String path) {
        var response = client.get(path);
        assertEquals(200, response.statusCode(), path);
        return json(response);
    }

    static void goTo(MockClient client, String state) {
        assertEquals(200, client.send("POST", "/mock/goto/" + state, null, Map.of()).statusCode(), state);
    }

    static String stateOf(MockClient client) {
        return get(client, "/mock/state").path("state").asText();
    }

    static JsonNode answer(MockClient client, String method, String path, int status, String outcome) {
        var response = client.change(method, path, "{}");
        assertEquals(status, response.statusCode(), method + " " + path);
        var body = json(response);
        assertEquals(outcome, body.path("outcome").asText(), method + " " + path);
        return body;
    }

    /** An open event stream, read frame by frame. */
    static final class Stream {
        private final BlockingQueue<String> lines = new LinkedBlockingQueue<>();

        Stream(MockClient client) {
            HttpResponse<java.util.stream.Stream<String>> response = client.events();
            assertEquals(200, response.statusCode());
            Thread.ofVirtual().start(() -> response.body().forEach(lines::add));
        }

        JsonNode await(String name) throws InterruptedException {
            while (true) {
                String line = lines.poll(5, TimeUnit.SECONDS);
                assertNotNull(line, "no event " + name + " within 5 s");
                if (line.equals("event: " + name)) {
                    String data = lines.poll(5, TimeUnit.SECONDS);
                    assertNotNull(data);
                    try {
                        return MockClient.MAPPER.readTree(data.substring("data: ".length()));
                    } catch (IOException e) {
                        throw new UncheckedIOException(e);
                    }
                }
            }
        }
    }

    private static List<String> ids(JsonNode rows) {
        return list(rows).stream().map(row -> row.path("id").asText()).toList();
    }

    private static String lineOf(String text, int line) {
        return text.split("\n", -1)[line - 1];
    }

    @Nested
    @DisplayName("the copy of a category")
    class TheCopy {

        @Test
        @DisplayName("copy-category creates access-review as a draft of Alex: eight rows, a definition of renamed files, a draft that is kept")
        void shouldCopyTestNote() {
            try (var client = start("category-admin")) {
                var created = client.change("POST", CATS, "{\"id\":\"access-review\",\"copyOf\":\"test-note\"}");
                assertEquals(201, created.statusCode());
                assertEquals("CREATED", json(created).path("outcome").asText());
                assertEquals("/categories/access-review/edit", json(created).path("address").asText());
                assertEquals(List.of("access-review-note"), IsmsTest.texts(json(created).path("kinds")));
                assertEquals("category-copied", stateOf(client));
                var list = get(client, CATS).path("categories");
                var copy = list.get(7);
                var definition = get(client, CATS + "/access-review");
                assertAll(
                        () -> assertEquals(8, list.size()),
                        () -> assertEquals(CategoryAdminTest.IDS, ids(list).subList(0, 7)),
                        () -> assertEquals(list(data("admin-categories.json").path("categories")), list(list).subList(0, 7)),
                        () -> assertEquals("access-review", copy.path("id").asText()),
                        () -> assertEquals("custom", copy.path("origin").asText()),
                        () -> assertFalse(copy.path("enabled").asBoolean()),
                        () -> assertTrue(copy.path("active").isNull()),
                        () -> assertEquals("2026-11-26T10:03:00Z", copy.path("draft").path("at").asText()),
                        () -> assertEquals("access-review-note", copy.path("kinds").get(0).path("id").asText()),
                        () -> assertEquals("test-notes", copy.path("kinds").get(0).path("repository").asText()),
                        () -> assertFalse(copy.path("kinds").get(0).path("enabled").asBoolean()),
                        () -> assertEquals(copy.path("kinds"), definition.path("kinds")),
                        () -> assertTrue(definition.path("history").isEmpty()),
                        () -> assertTrue(definition.path("draft").path("base").isNull()),
                        () -> assertEquals(copy.path("draft").path("at"), definition.path("draft").path("at")));
                var saved = client.change("PUT", CATS + "/access-review/draft", "{\"files\":[]}");
                assertEquals("DRAFT_SAVED", json(saved).path("outcome").asText());
                assertEquals(0, json(saved).path("problems").size());
                var report = get(client, CATS + "/access-review/compatibility");
                assertEquals(json(saved).path("at"), report.path("draft").path("at"), "the compatibility names the draft the save answered");
                assertEquals(json(saved).path("at"), copy.path("draft").path("at"), "as do the list and the definition");
                assertEquals(json(saved).path("at"), definition.path("draft").path("at"));
                assertEquals("access-review-note", report.path("kinds").get(0).path("id").asText());
                assertEquals(0, report.path("kinds").get(0).path("checked").asInt());
                assertTrue(report.path("base").isNull());
                answer(client, "POST", CATS, 409, "ID_TAKEN");
            }
        }

        @Test
        @DisplayName("renames every document type id with the new id as prefix, every message key and the transitions of the workflow")
        void shouldRenameTheFiles() {
            var active = filesOf(data("admin-category-test-note-active.json"));
            var copy = filesOf(data("admin-category-access-review.json"));
            var expectedPaths = new ArrayList<String>();
            active.keySet().forEach(path -> expectedPaths.add(path.startsWith("note/") ? "access-review-note/" + path.substring("note/".length()) : path));
            assertEquals(expectedPaths, new ArrayList<>(copy.keySet()));
            assertEquals("id: access-review\nrequires: {}\n", copy.get("category.yaml").path("content").asText());
            var kinds = copy.get("kinds.yaml").path("content").asText();
            assertTrue(kinds.contains("  - id: access-review-note\n"), kinds);
            assertFalse(kinds.contains("id: note"), kinds);
            assertEquals("access-review-note", copy.get("access-review-note/schema.json").path("kind").asText());
            assertEquals(MockClient.MAPPER.valueToTree(parse(active.get("note/schema.json"))), parse(copy.get("access-review-note/schema.json")));
            var workflow = copy.get("access-review-note/workflow.yaml").path("content").asText();
            assertTrue(workflow.contains("id: access-review.submit") && workflow.contains("id: access-review.release"), workflow);
            assertFalse(workflow.contains("test-note"), workflow);
            for (String language : List.of("en", "de")) {
                var before = properties(active.get("messages_" + language + ".properties").path("content").asText());
                var after = properties(copy.get("messages_" + language + ".properties").path("content").asText());
                Set<String> expected = new TreeSet<>();
                before.keySet().forEach(key -> expected.add(key.replace("category.test-note.transition.test-note.", "category.access-review.transition.access-review.")
                        .replace("category.test-note.note.", "category.access-review.access-review-note.")
                        .replace("category.test-note.", "category.access-review.")));
                assertEquals(expected, new TreeSet<>(after.keySet()), language);
                assertTrue(after.keySet().stream().allMatch(key -> key.startsWith("category.access-review.")), language);
                assertEquals(new ArrayList<>(before.values()), new ArrayList<>(after.values()), "the texts are those of the copy: " + language);
            }
        }

        private JsonNode parse(JsonNode file) {
            try {
                return MockClient.MAPPER.readTree(file.path("content").asText());
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
    }

    @Nested
    @DisplayName("the refusals of the create")
    class TheCreate {

        @Test
        @DisplayName("category-id-taken answers 409 ID_TAKEN and category-create-invalid answers 422 with /id PATTERN")
        void shouldRefuseTheCreate() {
            try (var client = start("category-admin")) {
                goTo(client, "category-id-taken");
                answer(client, "POST", CATS, 409, "ID_TAKEN");
                goTo(client, "category-create-invalid");
                var invalid = answer(client, "POST", CATS, 422, "VALIDATION");
                assertEquals("/id", invalid.path("errors").get(0).path("pointer").asText());
                assertEquals("PATTERN", invalid.path("errors").get(0).path("code").asText());
                assertEquals("category-create-invalid", stateOf(client));
            }
        }
    }

    @Nested
    @DisplayName("the draft with problems")
    class TheProblems {

        @Test
        @DisplayName("category-draft-problems answers six problems, five errors and one warning, each at a line that exists in the files of the definition")
        void shouldAnswerTheProblemsAtTheirPlace() {
            try (var client = start("category-admin")) {
                goTo(client, "category-draft-problems");
                var saved = client.change("PUT", CATS + "/test-note/draft", "{\"files\":[]}");
                var body = json(saved);
                var problems = list(body.path("problems"));
                var files = filesOf(get(client, CATS + "/test-note"));
                assertAll(
                        () -> assertEquals(200, saved.statusCode()),
                        () -> assertEquals("DRAFT_SAVED", body.path("outcome").asText()),
                        () -> assertEquals(List.of("SYNTAX", "REPOSITORY_NOT_CONFIGURED", "WORKFLOW_FORMAT", "TEMPLATE_SYNTAX", "MESSAGES_MISSING",
                                "UNUSED_MESSAGE"), problems.stream().map(p -> p.path("code").asText()).toList()),
                        () -> assertEquals(5, problems.stream().filter(p -> "error".equals(p.path("severity").asText())).count()),
                        () -> assertEquals(List.of("UNUSED_MESSAGE"), problems.stream()
                                .filter(p -> "warning".equals(p.path("severity").asText())).map(p -> p.path("code").asText()).toList()));
                for (var problem : problems) {
                    String file = problem.path("file").asText();
                    assertTrue(files.containsKey(file), file);
                    if (problem.path("line").isNull()) {
                        assertTrue(problem.path("column").isNull());
                        assertTrue(List.of("MESSAGES_MISSING", "UNUSED_MESSAGE").contains(problem.path("code").asText()), file);
                        continue;
                    }
                    String text = files.get(file).path("content").asText();
                    int count = text.split("\n", -1).length;
                    int line = problem.path("line").asInt();
                    int column = problem.path("column").asInt();
                    assertTrue(line >= 1 && line <= count, file + ":" + line);
                    String from = lineOf(text, line).substring(column - 1);
                    switch (problem.path("code").asText()) {
                        case "SYNTAX" -> assertTrue(from.startsWith("}"), from);
                        case "REPOSITORY_NOT_CONFIGURED" -> assertTrue(from.startsWith(problem.path("detail").path("repository").asText()), from);
                        case "WORKFLOW_FORMAT" -> assertTrue(from.startsWith("rights:"), from);
                        case "TEMPLATE_SYNTAX" -> assertTrue(from.startsWith("{{noted, status"), from);
                        default -> throw new AssertionError(problem.toString());
                    }
                }
                // the faults are in the files of the definition
                assertThrows(JsonProcessingException.class,
                        () -> MockClient.MAPPER.readTree(files.get("note/schema.json").path("content").asText()), "a syntax error in the schema");
                var de = properties(files.get("messages_de.properties").path("content").asText());
                var en = properties(files.get("messages_en.properties").path("content").asText());
                assertAll(
                        () -> assertTrue(files.get("kinds.yaml").path("content").asText().contains("repository: test-note-archive")),
                        () -> assertTrue(files.get("note/workflow.yaml").path("content").asText().contains("rights: edit")),
                        () -> assertTrue(files.get("note/template.adoc").path("content").asText().split("\\{\\{", -1).length
                                > files.get("note/template.adoc").path("content").asText().split("}}", -1).length, "an unclosed {{"),
                        () -> assertFalse(de.containsKey("category.test-note.note.field.status.option.decided")),
                        () -> assertTrue(en.containsKey("category.test-note.note.field.status.option.decided")),
                        () -> assertTrue(en.containsKey("category.test-note.note.field.legacy")),
                        () -> assertEquals(body.path("at"), get(client, CATS + "/test-note").path("draft").path("at"),
                                "the definition names the draft that the save answered"),
                        () -> assertEquals(data("admin-category-test-note.json").path("draft").path("base"),
                                get(client, CATS + "/test-note").path("draft").path("base")));
            }
        }
    }

    @Nested
    @DisplayName("the preview")
    class ThePreview {

        @Test
        @DisplayName("category-preview-invalid answers 422 TEMPLATE_INVALID with the place, category-preview-unavailable 503 RENDER_UNAVAILABLE")
        void shouldRefuseThePreview() {
            try (var client = start("category-admin")) {
                goTo(client, "category-preview-invalid");
                var invalid = answer(client, "POST", CATS + "/test-note/preview", 422, "TEMPLATE_INVALID");
                var problem = invalid.path("problems").get(0);
                assertEquals("note/template.adoc", problem.path("file").asText());
                assertEquals(3, problem.path("line").asInt());
                assertEquals(12, problem.path("column").asInt());
                assertEquals("TEMPLATE_SYNTAX", problem.path("code").asText());
                goTo(client, "category-preview-unavailable");
                answer(client, "POST", CATS + "/test-note/preview", 503, "RENDER_UNAVAILABLE");
            }
        }
    }

    @Nested
    @DisplayName("the activation")
    class TheActivation {

        @Test
        @DisplayName("activate-test-note answers DOCUMENTS_WOULD_FAIL, the acknowledged activation ACTIVATED as e3a9c52: active, no draft, three activations, events")
        void shouldWalkTheChain() throws Exception {
            try (var client = start("category-admin")) {
                var stream = new Stream(client);
                var refused = answer(client, "POST", ACTIVATION, 409, "DOCUMENTS_WOULD_FAIL");
                assertEquals(1, refused.path("failing").asInt());
                assertEquals(2, refused.path("released").asInt());
                assertEquals("category-activation-acknowledged", stateOf(client));
                var activated = client.change("POST", ACTIVATION, "{\"draft\":\"2026-11-25T17:20:00Z\",\"acknowledgeFailing\":true}");
                assertEquals(200, activated.statusCode());
                var result = json(activated);
                assertAll(
                        () -> assertEquals("ACTIVATED", result.path("outcome").asText()),
                        () -> assertEquals("e3a9c52", result.path("commit").asText()),
                        () -> assertEquals("2026-11-26T10:25:00Z", result.path("at").asText()),
                        () -> assertTrue(result.path("enabled").asBoolean()),
                        () -> assertEquals(0, result.path("excludedKinds").size()),
                        () -> assertEquals("category-activated", stateOf(client)));
                var event = stream.await("category-activated");
                assertEquals("test-note", event.path("category").asText());
                assertEquals("e3a9c52", event.path("commit").asText());
                assertEquals("e3a9c52", stream.await("configuration-applied").path("commit").asText());
                var row = list(get(client, CATS).path("categories")).stream().filter(r -> "test-note".equals(r.path("id").asText())).findFirst().orElseThrow();
                var definition = get(client, CATS + "/test-note");
                assertAll(
                        () -> assertEquals("e3a9c52", row.path("active").path("commit").asText()),
                        () -> assertEquals(PersonIds.ALEX_EXAMPLE, row.path("active").path("by").path("pseudonym").asText()),
                        () -> assertTrue(row.path("draft").isNull()),
                        () -> assertTrue(definition.path("draft").isNull()),
                        () -> assertEquals(List.of("e3a9c52", "6d1e8b3", "91c4a7e"), list(definition.path("history")).stream().map(h -> h.path("commit").asText()).toList()),
                        () -> assertEquals("Activated version 3", definition.path("history").get(0).path("summary").asText()),
                        () -> assertEquals(data("admin-category-test-note.json").path("files"), definition.path("files"), "the draft is the active version now"),
                        () -> assertEquals(0, get(client, CATS + "/test-note/diff").path("sections").size()),
                        () -> assertEquals("e3a9c52", get(client, CATS + "/test-note/diff").path("from").asText()),
                        () -> assertEquals(0, get(client, CATS + "/test-note/compatibility").path("kinds").size()),
                        () -> assertTrue(get(client, CATS + "/test-note/compatibility").path("draft").isNull()));
                answer(client, "POST", ACTIVATION, 409, "NO_DRAFT");
            }
        }

        @Test
        @DisplayName("category-activation-step-up asks for a fresh login, category-activation-stepped-up activates and moves to category-activated")
        void shouldAskTheStepUp() {
            try (var client = start("category-admin")) {
                goTo(client, "category-activation-step-up");
                var asked = answer(client, "POST", ACTIVATION, 403, "STEP_UP_REQUIRED");
                assertEquals("/api/v1/auth/login?step-up=mfa", asked.path("stepUp").asText());
                assertEquals("category-activation-stepped-up", stateOf(client));
                var done = answer(client, "POST", ACTIVATION, 200, "ACTIVATED");
                assertEquals("e3a9c52", done.path("commit").asText());
                assertEquals("category-activated", stateOf(client));
            }
        }

        @Test
        @DisplayName("category-compat-clean lists no failing document and activates at once")
        void shouldActivateACleanDraft() {
            try (var client = start("category-admin")) {
                goTo(client, "category-compat-clean");
                var kind = get(client, CATS + "/test-note/compatibility").path("kinds").get(0);
                assertAll(
                        () -> assertEquals(9, kind.path("checked").asInt()),
                        () -> assertEquals(0, kind.path("failing").size()),
                        () -> assertEquals(0, kind.path("failingTotal").asInt()),
                        () -> assertEquals(2, kind.path("released").size()),
                        () -> assertEquals(2, kind.path("releasedTotal").asInt()));
                assertEquals("e3a9c52", answer(client, "POST", ACTIVATION, 200, "ACTIVATED").path("commit").asText());
                assertEquals("category-activated", stateOf(client));
            }
        }

        @Test
        @DisplayName("refuses an activation that was overtaken, is invalid by now, changed since the review, or meets an unreachable Git server")
        void shouldRefuseTheActivation() {
            try (var client = start("category-admin")) {
                goTo(client, "category-activation-overtaken");
                var overtaken = answer(client, "POST", ACTIVATION, 409, "OVERTAKEN");
                assertEquals("4c8d0e1", overtaken.path("active").path("commit").asText());
                assertEquals("2026-11-26T09:50:00Z", overtaken.path("active").path("at").asText());
                assertEquals("Lea Brandt", overtaken.path("active").path("by").path("name").asText());
                goTo(client, "category-activation-invalid");
                var invalid = answer(client, "POST", ACTIVATION, 422, "CATEGORY_INVALID");
                assertEquals(5, invalid.path("problems").size());
                assertTrue(list(invalid.path("problems")).stream().allMatch(p -> "error".equals(p.path("severity").asText())));
                goTo(client, "category-changed-since-review");
                answer(client, "POST", ACTIVATION, 409, "CHANGED_SINCE_REVIEW");
                goTo(client, "category-git-unavailable");
                answer(client, "POST", ACTIVATION, 503, "GIT_UNAVAILABLE");
                var status = get(client, "/api/v1/status");
                List<String> down = new ArrayList<>();
                status.path("repositories").forEach(r -> {
                    if ("DOWN".equals(r.path("fetch").asText())) {
                        down.add(r.path("alias").asText());
                    }
                });
                assertAll(
                        () -> assertTrue(status.path("degraded").asBoolean()),
                        () -> assertEquals(Set.of("test-notes", "meeting-minutes"), Set.copyOf(down)),
                        () -> assertEquals(7, get(client, CATS).path("categories").size()),
                        () -> assertEquals("DRAFT_SAVED", json(client.change("PUT", CATS + "/test-note/draft", "{}")).path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("content-view-head-not-applied refuses the save of a view by administer-categories alone while the head is not applied")
        void shouldRefuseTheSaveOfAViewWhileTheHeadIsNotApplied() {
            try (var client = start("category-admin")) {
                goTo(client, "content-view-head-not-applied");
                var response = client.change("PUT", "/api/v1/admin/configuration/content/test-note", "{\"base\":\"9f3c2b8\",\"value\":{}}");
                var body = json(response);
                assertAll(
                        () -> assertEquals(403, response.statusCode()),
                        () -> assertEquals("FORBIDDEN", body.path("outcome").asText()),
                        () -> assertEquals("HEAD_NOT_APPLIED", body.path("reason").asText()),
                        () -> assertEquals("9f3c2b8", body.path("head").path("commit").asText()),
                        () -> assertEquals("REJECTED", body.path("head").path("status").asText()),
                        () -> assertEquals(List.of("administer-categories"), list(get(client, "/api/v1/session").path("rights")).stream()
                                        .filter(right -> "configuration".equals(right.path("repository").asText()))
                                        .flatMap(right -> list(right.path("actions")).stream()).map(JsonNode::asText).toList(),
                                "the caller holds administer-categories on the alias configuration and no other action"),
                        () -> assertEquals("content-view-head-not-applied", stateOf(client), "the state does not change"));
            }
        }

        @Test
        @DisplayName("has the states of the brief, and the links of the chain: one answer per state")
        void shouldHaveTheStatesAndTheLinks() {
            var scenario = IsmsTest.scenario("category-admin");
            Map<String, List<String>> links = new LinkedHashMap<>();
            scenario.path("states").fields().forEachRemaining(entry -> links.put(entry.getKey(), IsmsTest.fieldNames(entry.getValue().path("links"))));
            assertEquals(List.of("copy-category", "activate-test-note"), links.get("ready"));
            assertEquals(List.of("activate-acknowledged"), links.get("category-activation-acknowledged"));
            assertEquals(List.of("activate-step-up"), links.get("category-activation-step-up"));
            assertEquals(List.of("activate-stepped-up"), links.get("category-activation-stepped-up"));
            assertEquals(List.of("activate-clean"), links.get("category-compat-clean"));
            assertEquals(List.of("ready", "category-copied", "category-id-taken", "category-create-invalid", "category-draft-problems",
                    "category-preview-invalid", "category-preview-unavailable", "category-activation-acknowledged", "category-activated",
                    "category-activation-step-up", "category-activation-stepped-up", "category-compat-clean", "category-activation-overtaken",
                    "content-view-head-not-applied", "category-activation-invalid", "category-changed-since-review", "category-git-unavailable"), List.copyOf(links.keySet()));
        }
    }
}
