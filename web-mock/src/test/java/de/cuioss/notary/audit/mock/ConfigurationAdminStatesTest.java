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
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

import static de.cuioss.notary.audit.mock.CategoryAdminStatesTest.answer;
import static de.cuioss.notary.audit.mock.CategoryAdminStatesTest.get;
import static de.cuioss.notary.audit.mock.CategoryAdminStatesTest.goTo;
import static de.cuioss.notary.audit.mock.CategoryAdminStatesTest.start;
import static de.cuioss.notary.audit.mock.CategoryAdminStatesTest.stateOf;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.HEAD;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.apply;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.assertConsistentRead;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.changeCount;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.diff;
import static de.cuioss.notary.audit.mock.ConfigurationAdminTest.valueOf;
import static de.cuioss.notary.audit.mock.IncidentFixtures.data;
import static de.cuioss.notary.audit.mock.IsmsTest.list;
import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The states of the profiles config-admin, new-installation and catalog-admin for the operations (doc/specification/rest-api.adoc,
 * <em>The History and the Differences</em>, <em>Saving the Configuration</em>, <em>The Empty Installation</em>, <em>Expired
 * Repositories</em>): the save with its refusals, the heads that are rejected, newer or overtaken, the first save of an empty
 * installation, the deletion of the repositories whose retention has ended. The files of the states are checked against the base
 * ({@link ConfigurationAdminTest}); the chains walk the links the way the web app does.
 */
@DisplayName("The configuration of the administration: the states of config-admin, new-installation and catalog-admin")
class ConfigurationAdminStatesTest {

    private static final String CONFIG = "/api/v1/admin/configuration";
    private static final String RUNNING = "0.1.0-SNAPSHOT";

    /** Whether a pointer resolves in a value. */
    private static boolean resolves(JsonNode value, String pointer) {
        return !value.at(pointer).isMissingNode();
    }

    private static List<String> codes(JsonNode errors) {
        return list(errors).stream().map(error -> error.path("code").asText()).toList();
    }

    /** AUN-CONF-5: versions are compared by their numbers (major, minor, patch); a {@code -SNAPSHOT} version sorts before its release. */
    private static boolean isNewerThan(String version, String running) {
        var pattern = Pattern.compile("(\\d+)\\.(\\d+)\\.(\\d+)(-SNAPSHOT)?");
        var a = pattern.matcher(version);
        var b = pattern.matcher(running);
        assertTrue(a.matches() && b.matches(), version + " " + running);
        for (int i = 1; i <= 3; i++) {
            int compared = Integer.compare(Integer.parseInt(a.group(i)), Integer.parseInt(b.group(i)));
            if (compared != 0) {
                return compared > 0;
            }
        }
        return a.group(4) == null && b.group(4) != null;
    }

    /** The commit whose value the form shows for a read: the applied one. */
    private static void assertValueIsTheAppliedCommit(String file) {
        var read = data(file);
        if (!read.path("applied").isNull()) {
            assertEquals(ConfigurationAdminTest.valueOfCommit(read.path("applied").path("commit").asText()), read.path("value"), file);
        }
    }

    /** A diff from a commit outside the history answers {@code 404 NOT_FOUND}. */
    private static void assertNotFound(MockClient client, String path) {
        var response = client.get(path);
        assertEquals(404, response.statusCode(), path);
        assertEquals("NOT_FOUND", json(response).path("outcome").asText(), path);
    }

    /** The commit rows of a history file against the diffs: the parent, the number of changes and the value, for the commits of a state. */
    private static void assertConsistentHistory(String state, String file, String readFile, List<String> installed) {
        var history = list(data(file).path("commits"));
        var read = data(readFile);
        assertConsistentRead(readFile, installed);
        assertValueIsTheAppliedCommit(readFile);
        assertAll(state,
                () -> assertEquals(read.path("head").path("commit"), history.getFirst().path("commit")),
                () -> assertEquals(List.of(true), history.stream().map(r -> r.path("head").asBoolean()).filter(h -> h).toList(), "one head"),
                () -> assertTrue(history.getFirst().path("head").asBoolean()),
                () -> assertEquals(read.path("applied").isNull() ? List.of() : List.of(read.path("applied").path("commit").asText()),
                        history.stream().filter(r -> "APPLIED".equals(r.path("status").asText())).map(r -> r.path("commit").asText()).toList()),
                () -> assertEquals(1, history.stream().filter(r -> "APPLIED".equals(r.path("status").asText())).count()
                        + (read.path("applied").isNull() ? 1 : 0)));
        for (int i = 0; i < history.size(); i++) {
            var row = history.get(i);
            var diff = diff(row.path("commit").asText());
            String parent = i + 1 < history.size() ? history.get(i + 1).path("commit").asText() : null;
            assertAll(state + " " + row.path("commit").asText(),
                    () -> assertEquals(changeCount(diff), row.path("changes").asInt()),
                    () -> assertEquals(parent, diff.path("from").isNull() ? null : diff.path("from").asText()),
                    () -> assertEquals(row.path("commit").asText(), diff.path("to").asText()),
                    () -> assertEquals(isNewerThan(row.path("applicationVersion").asText(), RUNNING), "NEWER_VERSION".equals(row.path("reason").asText())),
                    () -> ConfigurationAdminTest.assertBeforeMatchesParent(row.path("commit").asText(),
                            parent == null ? MockClient.MAPPER.createObjectNode() : ConfigurationAdminTest.valueOfCommit(parent), diff),
                    () -> assertEquals(isNewerThan(row.path("applicationVersion").asText(), RUNNING),
                            "3e7b1c0".equals(row.path("commit").asText()), "only 3e7b1c0 was written by a newer version"));
        }
    }

    /** The pointers of the changes of a diff, in its order. */
    private static List<String> pointers(JsonNode diff) {
        return list(diff.path("sections")).stream().flatMap(section -> list(section.path("changes")).stream())
                .map(change -> change.path("pointer").asText()).toList();
    }

    @Nested
    @DisplayName("the save of config-admin")
    class TheSave {

        @Test
        @DisplayName("save-configuration answers SAVED as f2a5c88: supplier-assessment is on, seven commits, f2a5c88 applied and d41c7a9 superseded, no change left")
        void shouldWalkTheChain() throws Exception {
            try (var client = start("config-admin")) {
                var stream = new CategoryAdminStatesTest.Stream(client);
                var saved = client.change("PUT", CONFIG, "{\"head\":\"d41c7a9\",\"value\":{}}");
                var result = json(saved);
                assertAll(
                        () -> assertEquals(200, saved.statusCode()),
                        () -> assertEquals("SAVED", result.path("outcome").asText()),
                        () -> assertEquals("f2a5c88", result.path("commit").asText()),
                        () -> assertEquals("2026-11-26T10:20:00Z", result.path("at").asText()),
                        () -> assertEquals(RUNNING, result.path("applicationVersion").asText()),
                        () -> assertEquals("configuration-saved", stateOf(client)));
                assertEquals("f2a5c88", stream.await("configuration-applied").path("commit").asText());
                var read = get(client, CONFIG);
                var history = list(get(client, CONFIG + "/history").path("commits"));
                var categories = list(get(client, "/api/v1/admin/categories").path("categories"));
                var supplier = categories.stream().filter(c -> "supplier-assessment".equals(c.path("id").asText())).findFirst().orElseThrow();
                assertAll(
                        () -> assertEquals("CURRENT", read.path("state").asText()),
                        () -> assertEquals("f2a5c88", read.path("applied").path("commit").asText()),
                        () -> assertEquals("f2a5c88", read.path("head").path("commit").asText()),
                        () -> assertTrue(ConfigurationAdminTest.switchedOn(read.path("value")).contains("supplier-assessment")),
                        () -> assertEquals(List.of(), ConfigurationAdminTest.categoriesWithoutEntry(read)),
                        () -> assertEquals(7, history.size()),
                        () -> assertEquals(List.of("f2a5c88", "d41c7a9"), history.stream().limit(2).map(r -> r.path("commit").asText()).toList()),
                        () -> assertEquals(List.of("APPLIED", "SUPERSEDED"), history.stream().limit(2).map(r -> r.path("status").asText()).toList()),
                        () -> assertTrue(supplier.path("enabled").asBoolean()),
                        () -> assertTrue(list(supplier.path("kinds")).stream().allMatch(k -> k.path("enabled").asBoolean())),
                        () -> assertEquals(List.of("/categories", "/rail"), pointers(get(client, CONFIG + "/diff?to=f2a5c88")),
                                "the write that switches the category on lists it in the rail"),
                        () -> assertEquals(HEAD, get(client, CONFIG + "/diff?to=f2a5c88").path("from").asText()));
                assertConsistentHistory("configuration-saved", "admin-configuration-history-saved.json", "admin-configuration-saved.json",
                        CategoryAdminTest.IDS);
                assertEquals(apply(valueOf(HEAD), diff("f2a5c88")), read.path("value"));
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }

        @Test
        @DisplayName("configuration-step-up asks for a fresh login, configuration-stepped-up saves and moves to configuration-saved")
        void shouldAskTheStepUp() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-step-up");
                var asked = answer(client, "PUT", CONFIG, 403, "STEP_UP_REQUIRED");
                assertEquals("/api/v1/auth/login?step-up=mfa", asked.path("stepUp").asText());
                assertEquals("configuration-stepped-up", stateOf(client));
                assertEquals("f2a5c88", answer(client, "PUT", CONFIG, 200, "SAVED").path("commit").asText());
                assertEquals("configuration-saved", stateOf(client));
            }
        }

        @Test
        @DisplayName("configuration-invalid answers eight violations whose pointers exist, configuration-kind-required the three of the switches")
        void shouldRefuseAnInvalidValue() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-invalid");
                var errors = answer(client, "PUT", CONFIG, 422, "VALIDATION").path("errors");
                var value = valueOf(HEAD);
                assertAll(
                        () -> assertEquals(List.of("DUPLICATE_ALIAS", "RESERVED_ALIAS", "PERIOD", "REFERENCE_NOT_FOUND", "ENUM", "SESSION_LIFETIME",
                                "FILE_NOT_FOUND", "URI"), codes(errors)),
                        () -> assertEquals("/repositories/1/alias", errors.get(0).path("detail").path("with").asText()),
                        () -> assertEquals("/web/session/max-lifetime", errors.get(5).path("detail").path("with").asText()),
                        () -> assertTrue(list(errors).stream().allMatch(e -> resolves(value, e.path("pointer").asText())),
                                "every pointer is a member of the value that has the faults"),
                        () -> assertTrue(resolves(value, errors.get(0).path("detail").path("with").asText())),
                        () -> assertTrue(resolves(value, errors.get(5).path("detail").path("with").asText())));
                goTo(client, "configuration-kind-required");
                var switches = answer(client, "PUT", CONFIG, 422, "VALIDATION").path("errors");
                var faulty = (ObjectNode) value.deepCopy();
                ((ObjectNode) faulty.path("categories").get(0)).putArray("exclude-kinds").add("scope");
                // supplier-assessment has its entry, marked off: the mark is taken away, which switches the category on
                ((ObjectNode) faulty.path("categories").get(6)).remove("off");
                ((ArrayNode) faulty.path("categories")).addObject().put("id", "warranty");
                var repositories = (ArrayNode) faulty.path("repositories");
                for (int i = repositories.size() - 1; i >= 0; i--) {
                    if ("supplier-assessments".equals(repositories.get(i).path("alias").asText())) {
                        repositories.remove(i);
                    }
                }
                assertAll(
                        () -> assertEquals(List.of("KIND_REQUIRED", "REPOSITORY_NOT_CONFIGURED", "UNKNOWN_CATEGORY"), codes(switches)),
                        () -> assertEquals("scope", switches.get(0).path("detail").path("kind").asText()),
                        () -> assertEquals("assessment", switches.get(0).path("detail").path("requiredBy").asText()),
                        () -> assertEquals("supplier-assessments", switches.get(1).path("detail").path("repository").asText()),
                        () -> assertFalse(ConfigurationAdminTest.aliases(faulty).contains(switches.get(1).path("detail").path("repository").asText()),
                                "the repository that the category needs is not configured in the value"),
                        () -> assertEquals("supplier-assessment", faulty.at(switches.get(1).path("pointer").asText()).asText()),
                        () -> assertTrue(CategoryAdminTest.KINDS.get("samm").stream()
                                .anyMatch(k -> "assessment".equals(k.getFirst()) && "scope".equals(k.get(2)))),
                        () -> assertTrue(list(switches).stream().allMatch(e -> resolves(faulty, e.path("pointer").asText()))));
            }
        }

        @Test
        @DisplayName("content-view-head-moved answers OVERTAKEN for the save of a view when the head moved to a rejected commit, whatever the files")
        void shouldRefuseTheSaveOfAViewForAHeadItDidNotShow() {
            try (var client = start("config-admin")) {
                goTo(client, "content-view-head-moved");
                var refused = client.change("PUT", CONFIG + "/content/test-note", "{\"base\":\"d41c7a9\",\"value\":{}}");
                var head = json(refused).path("head");
                var row = list(data("admin-configuration-history-rejected.json").path("commits")).stream()
                        .filter(commit -> "9f3c2b8".equals(commit.path("commit").asText())).findFirst().orElseThrow();
                assertAll(
                        () -> assertEquals(409, refused.statusCode()),
                        () -> assertEquals("OVERTAKEN", json(refused).path("outcome").asText()),
                        () -> assertEquals(HEAD, json(refused).path("base").asText(), "base is the commit the view read"),
                        () -> assertEquals("9f3c2b8", head.path("commit").asText()),
                        () -> assertEquals("REJECTED", head.path("status").asText(), "the head is not applied"),
                        () -> assertEquals(row.path("at").asText(), head.path("at").asText()),
                        () -> assertEquals("REJECTED", row.path("status").asText(), "the history of the mock holds the same commit as rejected"),
                        () -> assertEquals(Set.of("commit", "at", "by", "applicationVersion", "status"), Set.copyOf(IsmsTest.fieldNames(head)),
                                "the head of the answer has the members of the register"),
                        () -> assertEquals("content-view-head-moved", stateOf(client), "the state does not change"));
            }
        }

        @Test
        @DisplayName("configuration-overtaken answers OVERTAKEN with the head a19e3d4, configuration-overtaken-reread reads it and the retry is saved as e7c3b19 on top of it")
        void shouldBeOvertaken() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-overtaken");
                assertEquals(data("admin-configuration.json"), get(client, CONFIG));
                var refused = client.change("PUT", CONFIG, "{\"head\":\"d41c7a9\",\"value\":{}}");
                var head = json(refused).path("head");
                assertAll(
                        () -> assertEquals(409, refused.statusCode()),
                        () -> assertEquals("OVERTAKEN", json(refused).path("outcome").asText()),
                        () -> assertEquals("a19e3d4", head.path("commit").asText()),
                        () -> assertEquals("2026-11-26T09:58:00Z", head.path("at").asText()),
                        () -> assertEquals("Sam Okafor", head.path("by").path("name").asText()),
                        () -> assertEquals(RUNNING, head.path("applicationVersion").asText()),
                        () -> assertEquals("APPLIED", head.path("status").asText()),
                        () -> assertEquals("configuration-overtaken-reread", stateOf(client)));
                var read = get(client, CONFIG);
                assertAll(
                        () -> assertEquals("a19e3d4", read.path("head").path("commit").asText()),
                        () -> assertEquals("P14D", read.path("value").path("drafts").path("expiry").asText()),
                        () -> assertEquals(7, list(get(client, CONFIG + "/history").path("commits")).size()),
                        () -> assertEquals("/drafts/expiry", get(client, CONFIG + "/diff?to=a19e3d4").path("sections").get(0).path("changes").get(0).path("pointer").asText()),
                        () -> assertEquals("P30D", get(client, CONFIG + "/diff?to=a19e3d4").path("sections").get(0).path("changes").get(0).path("before").asText()));
                assertConsistentHistory("configuration-overtaken-reread", "admin-configuration-history-overtaken.json", "admin-configuration-overtaken.json",
                        CategoryAdminTest.IDS);
                assertEquals(apply(valueOf(HEAD), diff("a19e3d4")), read.path("value"));
                var retry = answer(client, "PUT", CONFIG, 200, "SAVED");
                assertEquals("e7c3b19", retry.path("commit").asText());
                assertEquals("configuration-saved-overtaken", stateOf(client));
                var after = get(client, CONFIG);
                var history = list(get(client, CONFIG + "/history").path("commits"));
                assertAll(
                        () -> assertEquals("e7c3b19", after.path("applied").path("commit").asText()),
                        () -> assertEquals("P14D", after.path("value").path("drafts").path("expiry").asText(), "what Sam saved is kept"),
                        () -> assertTrue(ConfigurationAdminTest.switchedOn(after.path("value")).contains("supplier-assessment"),
                                "and the category is on"),
                        () -> assertEquals(8, history.size()),
                        () -> assertEquals(List.of("e7c3b19", "a19e3d4", HEAD), history.stream().limit(3).map(r -> r.path("commit").asText()).toList()),
                        () -> assertEquals(List.of("APPLIED", "SUPERSEDED", "SUPERSEDED"),
                                history.stream().limit(3).map(r -> r.path("status").asText()).toList()),
                        () -> assertEquals("a19e3d4", get(client, CONFIG + "/diff?to=e7c3b19").path("from").asText(), "the save is on top of the head the editor read"),
                        () -> assertEquals(List.of("/categories", "/rail"), pointers(get(client, CONFIG + "/diff?to=e7c3b19"))));
                assertConsistentHistory("configuration-saved-overtaken", "admin-configuration-history-saved-overtaken.json",
                        "admin-configuration-saved-overtaken.json", CategoryAdminTest.IDS);
                assertEquals(apply(valueOf(HEAD), diff("a19e3d4")).path("drafts"), ConfigurationAdminTest.valueOfCommit("e7c3b19").path("drafts"));
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }
    }

    @Nested
    @DisplayName("the heads that are not applied")
    class TheHeads {

        @Test
        @DisplayName("configuration-rejected-head: state REJECTED_HEAD, three violations, no author, d41c7a9 applied; the save moves on")
        void shouldRejectTheHead() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-rejected-head");
                var read = get(client, CONFIG);
                var head = read.path("head");
                var value = apply(valueOf(HEAD), diff("9f3c2b8"));
                assertAll(
                        () -> assertEquals("REJECTED_HEAD", read.path("state").asText()),
                        () -> assertEquals(HEAD, read.path("applied").path("commit").asText()),
                        () -> assertEquals("9f3c2b8", head.path("commit").asText()),
                        () -> assertEquals("2026-11-25T18:02:00Z", head.path("at").asText()),
                        () -> assertTrue(head.path("by").isNull()),
                        () -> assertEquals("REJECTED", head.path("status").asText()),
                        () -> assertEquals("INVALID", head.path("reason").asText()),
                        () -> assertEquals(List.of("PERIOD", "REFERENCE_NOT_FOUND", "SESSION_LIFETIME"), codes(head.path("violations"))),
                        () -> assertTrue(list(head.path("violations")).stream().allMatch(v -> resolves(value, v.path("pointer").asText())),
                                "the violations point at members of the rejected value"),
                        () -> assertTrue(value.at(head.path("violations").get(0).path("pointer").asText()).asText().matches("P0[YMWD]"), "a period of zero"),
                        () -> assertFalse(list(value.path("repositories")).stream().map(r -> r.path("alias").asText()).toList()
                                .contains(value.at(head.path("violations").get(1).path("pointer").asText()).asText())),
                        () -> assertTrue(Duration.parse(value.path("web").path("session").path("idle-timeout").asText())
                                .compareTo(Duration.parse(value.path("web").path("session").path("max-lifetime").asText())) > 0),
                        () -> assertEquals(3, changeCount(diff("9f3c2b8"))),
                        () -> assertEquals(HEAD, diff("9f3c2b8").path("from").asText()),
                        () -> assertEquals(valueOf(HEAD), read.path("value"), "the form shows the applied configuration"));
                assertConsistentHistory("rejected", "admin-configuration-history-rejected.json", "admin-configuration-rejected.json", CategoryAdminTest.IDS);
                assertEquals("REJECTED", list(get(client, CONFIG + "/history").path("commits")).getFirst().path("status").asText());
                assertEquals(3, get(client, CONFIG + "/diff?to=9f3c2b8").path("sections").get(0).path("changes").size());
                assertEquals("c4d8e02", answer(client, "PUT", CONFIG, 200, "SAVED").path("commit").asText());
                assertEquals("configuration-saved-rejected", stateOf(client));
                var history = list(get(client, CONFIG + "/history").path("commits"));
                assertAll(
                        () -> assertEquals(List.of("c4d8e02", "9f3c2b8", HEAD), history.stream().limit(3).map(r -> r.path("commit").asText()).toList()),
                        () -> assertEquals(List.of("APPLIED", "REJECTED", "SUPERSEDED"), history.stream().limit(3).map(r -> r.path("status").asText()).toList(),
                                "the rejected head stays in the history"),
                        () -> assertEquals("INVALID", history.get(1).path("reason").asText()),
                        () -> assertEquals("9f3c2b8", get(client, CONFIG + "/diff?to=c4d8e02").path("from").asText(), "the save is on top of the rejected head"),
                        () -> assertEquals("CURRENT", get(client, CONFIG).path("state").asText()));
                assertConsistentHistory("saved-rejected", "admin-configuration-history-saved-rejected.json", "admin-configuration-saved-rejected.json",
                        CategoryAdminTest.IDS);
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }

        @Test
        @DisplayName("configuration-rejected-unsigned: the same head rejected as UNSIGNED, no violation, and its diff is read")
        void shouldRejectTheUnsignedHead() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-rejected-unsigned");
                var head = get(client, CONFIG).path("head");
                assertAll(
                        () -> assertEquals("9f3c2b8", head.path("commit").asText()),
                        () -> assertEquals("UNSIGNED", head.path("reason").asText()),
                        () -> assertEquals("REJECTED", head.path("status").asText()),
                        () -> assertEquals(0, head.path("violations").size()),
                        () -> assertEquals("REJECTED_HEAD", get(client, CONFIG).path("state").asText()),
                        () -> assertEquals(data("admin-configuration-diff-9f3c2b8.json"), get(client, CONFIG + "/diff?to=9f3c2b8")));
                assertConsistentHistory("rejected-unsigned", "admin-configuration-history-rejected-unsigned.json",
                        "admin-configuration-rejected-unsigned.json", CategoryAdminTest.IDS);
                assertEquals("c4d8e02", answer(client, "PUT", CONFIG, 200, "SAVED").path("commit").asText());
                assertEquals("configuration-saved-rejected-unsigned", stateOf(client));
                var history = list(get(client, CONFIG + "/history").path("commits"));
                assertAll(
                        () -> assertEquals(List.of("APPLIED", "REJECTED"), history.stream().limit(2).map(r -> r.path("status").asText()).toList()),
                        () -> assertEquals("UNSIGNED", history.get(1).path("reason").asText(), "the rejected head stays in the history as it was"),
                        () -> assertEquals(data("admin-configuration-diff-c4d8e02.json"), get(client, CONFIG + "/diff?to=c4d8e02")));
                assertEquals(data("admin-configuration-saved-rejected.json"), get(client, CONFIG));
            }
        }

        @Test
        @DisplayName("configuration-newer-version-head: the head 3e7b1c0 was written by 0.2.0 and is skipped; d41c7a9 stays applied")
        void shouldSkipTheNewerHead() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-newer-version-head");
                var read = get(client, CONFIG);
                var head = read.path("head");
                assertAll(
                        () -> assertEquals("NEWER_VERSION_HEAD", read.path("state").asText()),
                        () -> assertEquals(HEAD, read.path("applied").path("commit").asText()),
                        () -> assertEquals("3e7b1c0", head.path("commit").asText()),
                        () -> assertEquals("0.2.0", head.path("applicationVersion").asText()),
                        () -> assertEquals("SKIPPED", head.path("status").asText()),
                        () -> assertEquals("NEWER_VERSION", head.path("reason").asText()),
                        () -> assertEquals("Noor Haddad", head.path("by").path("name").asText()),
                        () -> assertEquals(2, changeCount(get(client, CONFIG + "/diff?to=3e7b1c0"))),
                        () -> assertEquals(RUNNING, read.path("runningVersion").asText()),
                        () -> assertTrue(isNewerThan("0.2.0", RUNNING)));
                assertConsistentHistory("newer", "admin-configuration-history-newer.json", "admin-configuration-newer.json", CategoryAdminTest.IDS);
                assertEquals("SKIPPED", list(get(client, CONFIG + "/history").path("commits")).getFirst().path("status").asText());
                assertEquals("d5a1f37", answer(client, "PUT", CONFIG, 200, "SAVED").path("commit").asText());
                assertEquals("configuration-saved-newer", stateOf(client));
                var history = list(get(client, CONFIG + "/history").path("commits"));
                assertAll(
                        () -> assertEquals(List.of("d5a1f37", "3e7b1c0", HEAD), history.stream().limit(3).map(r -> r.path("commit").asText()).toList()),
                        () -> assertEquals(List.of("APPLIED", "SKIPPED", "SUPERSEDED"), history.stream().limit(3).map(r -> r.path("status").asText()).toList(),
                                "the changes of the newer version stay in the history"),
                        () -> assertEquals("3e7b1c0", get(client, CONFIG + "/diff?to=d5a1f37").path("from").asText()),
                        () -> assertEquals(List.of("/categories", "/rail", "/fetch/interval", "/directory/confirmation-interval"),
                                pointers(get(client, CONFIG + "/diff?to=d5a1f37")), "the two changes of 0.2.0 are left out, the category is added"));
                assertConsistentHistory("saved-newer", "admin-configuration-history-saved-newer.json", "admin-configuration-saved-newer.json",
                        CategoryAdminTest.IDS);
                assertEquals(valueOf(HEAD).path("fetch"), get(client, CONFIG).path("value").path("fetch"), "the value is the applied one, not the newer head's");
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }

        @Test
        @DisplayName("configuration-repositories-pending: isms-incidents-2027 is not served yet, isms-incidents-2018 is deleted since 2026-11-25")
        void shouldListThePendingRepositories() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-repositories-pending");
                var read = get(client, CONFIG);
                var served = list(read.path("repositories"));
                assertAll(
                        () -> assertEquals("6a41d9e", read.path("applied").path("commit").asText()),
                        () -> assertEquals(14, served.size()),
                        () -> assertEquals("NOT_YET_SERVED", served.get(13).path("state").asText()),
                        () -> assertEquals("isms-incidents-2027", served.get(13).path("alias").asText()),
                        () -> assertEquals("DELETED", served.stream().filter(r -> "isms-incidents-2018".equals(r.path("alias").asText()))
                                .findFirst().orElseThrow().path("state").asText()),
                        () -> assertEquals("2026-11-25", served.stream().filter(r -> "isms-incidents-2018".equals(r.path("alias").asText()))
                                .findFirst().orElseThrow().path("deletedOn").asText()),
                        () -> assertEquals(12, served.stream().filter(r -> "SERVED".equals(r.path("state").asText())).count()),
                        () -> assertEquals(1, changeCount(get(client, CONFIG + "/diff?to=6a41d9e"))),
                        () -> assertEquals("/repositories", get(client, CONFIG + "/diff?to=6a41d9e").path("sections").get(0).path("changes").get(0).path("pointer").asText()));
                assertConsistentHistory("pending", "admin-configuration-history-pending.json", "admin-configuration-pending.json", CategoryAdminTest.IDS);
                var status = list(get(client, "/api/v1/status").path("repositories")).stream().map(r -> r.path("alias").asText()).toList();
                assertAll(
                        () -> assertEquals(12, status.size()),
                        () -> assertFalse(status.contains("isms-incidents-2018"), "a deleted repository is no longer fetched"),
                        () -> assertFalse(status.contains("isms-incidents-2027"), "a repository that is not served yet is not fetched"),
                        () -> assertTrue(served.stream().filter(r -> "SERVED".equals(r.path("state").asText()))
                                .allMatch(r -> status.contains(r.path("alias").asText())), "every served repository is in the status"));
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
                assertEquals("configuration-repositories-pending", stateOf(client));
            }
        }

        @Test
        @DisplayName("configuration-git-unavailable: degraded status, isms-incidents-2026 and test-notes DOWN, the reads 200, the save 503")
        void shouldMeetAnUnreachableServer() {
            try (var client = start("config-admin")) {
                goTo(client, "configuration-git-unavailable");
                var status = get(client, "/api/v1/status");
                List<String> down = new ArrayList<>();
                status.path("repositories").forEach(r -> {
                    if ("DOWN".equals(r.path("fetch").asText())) {
                        down.add(r.path("alias").asText());
                    }
                });
                assertAll(
                        () -> assertTrue(status.path("degraded").asBoolean()),
                        () -> assertEquals(13, status.path("repositories").size()),
                        () -> assertEquals(List.of("isms-incidents-2026", "test-notes"), down),
                        () -> assertEquals(data("admin-configuration.json"), get(client, CONFIG)));
                answer(client, "PUT", CONFIG, 503, "GIT_UNAVAILABLE");
            }
        }
    }

    @Nested
    @DisplayName("the empty installation")
    class TheEmptyInstallation {

        @Test
        @DisplayName("new-installation reads an empty configuration; the first save answers 1a2b3c4 and applies three repositories, two rights, samm and isms")
        void shouldWriteTheFirstConfiguration() throws Exception {
            try (var client = start("new-installation")) {
                var empty = get(client, CONFIG);
                assertAll(
                        () -> assertEquals("EMPTY", empty.path("state").asText()),
                        () -> assertTrue(empty.path("applied").isNull() && empty.path("head").isNull()),
                        () -> assertEquals(0, empty.path("value").size()));
                var stream = new CategoryAdminStatesTest.Stream(client);
                // the default configuration asks the step-up for the first save: the person confirms, then the save is accepted
                // the editor sends the value of the first configuration with `head: null`; the mock does not read the body, the state decides
                var value = MockClient.MAPPER.writeValueAsString(data("admin-configuration-first.json").path("value"));
                var request = "{\"head\":null,\"value\":" + value + "}";
                var asked = client.change("PUT", CONFIG, request);
                assertAll(
                        () -> assertEquals(403, asked.statusCode()),
                        () -> assertEquals("STEP_UP_REQUIRED", json(asked).path("outcome").asText()),
                        () -> assertEquals("/api/v1/auth/login?step-up=mfa", json(asked).path("stepUp").asText()),
                        () -> assertEquals("first-configuration-stepped-up", stateOf(client)),
                        () -> assertEquals(data("admin-configuration-empty.json"), get(client, CONFIG), "nothing is written before the confirmation"));
                var saved = client.change("PUT", CONFIG, request);
                assertAll(
                        () -> assertEquals(200, saved.statusCode()),
                        () -> assertEquals("1a2b3c4", json(saved).path("commit").asText()),
                        () -> assertEquals("first-configuration-saved", stateOf(client)));
                assertEquals("1a2b3c4", stream.await("configuration-applied").path("commit").asText());
                var read = get(client, CONFIG);
                var categories = list(get(client, "/api/v1/admin/categories").path("categories"));
                assertAll(
                        () -> assertEquals(MockClient.MAPPER.readTree(value), read.path("value"), "what was saved is the value that was sent"),
                        () -> assertEquals("CURRENT", read.path("state").asText()),
                        () -> assertEquals("1a2b3c4", read.path("applied").path("commit").asText()),
                        () -> assertEquals(3, read.path("value").path("repositories").size()),
                        () -> assertEquals(2, read.path("value").path("rights").size()),
                        () -> assertEquals(List.of("samm", "isms"), ConfigurationAdminTest.switchedOn(read.path("value"))),
                        () -> assertEquals(List.of(), ConfigurationAdminTest.categoriesWithoutEntry(read),
                                "the two modules that are off keep their entries"),
                        () -> assertEquals(List.of(true, false, false, true), List.of(categories.getFirst().path("enabled").asBoolean(),
                                categories.get(1).path("enabled").asBoolean(), categories.get(2).path("enabled").asBoolean(),
                                categories.get(3).path("enabled").asBoolean())),
                        () -> assertEquals(1, list(get(client, CONFIG + "/history").path("commits")).size()),
                        () -> assertTrue(diff("1a2b3c4").path("from").isNull()),
                        () -> assertEquals(List.of("/repositories", "/rights", "/categories", "/rail", "/content-language"),
                                pointers(get(client, CONFIG + "/diff?to=1a2b3c4"))),
                        () -> assertEquals("en", read.path("value").path("content-language").asText(), "the first value names its content language"),
                        () -> assertEquals(apply(MockClient.MAPPER.createObjectNode(), diff("1a2b3c4")), read.path("value")),
                        () -> assertEquals(1, get(client, "/api/v1/session").path("rights").size(), "the rights of the session stay"));
                assertConsistentHistory("first", "admin-configuration-history-first.json", "admin-configuration-first.json", CategoryAdminTest.DELIVERED);
                var status = get(client, "/api/v1/status");
                assertEquals(List.of("samm-assessments", "isms-register", "isms-core"),
                        list(status.path("repositories")).stream().map(r -> r.path("alias").asText()).toList(),
                        "the shell reads the status again after configuration-applied: the served repositories are the ones of the value");
                assertEquals(read.path("value").path("repositories").findValuesAsText("alias"),
                        list(status.path("repositories")).stream().map(r -> r.path("alias").asText()).toList());
                assertNotFound(client, CONFIG + "/diff?to=1a2b3c4&from=0000000");
            }
        }

        @Test
        @DisplayName("has no fallback that saves: a state without a save of its own answers STEP_UP_REQUIRED, and the saved state answers NO_CHANGES")
        void shouldNotSaveWithoutTheConfirmation() {
            var fallback = IsmsTest.endpoints(IsmsTest.scenario("new-installation")).stream().filter(e -> e.state().isEmpty()
                    && "PUT".equals(e.method()) && CONFIG.equals(e.path())).findFirst().orElseThrow();
            assertEquals(403, fallback.answer().path("status").asInt());
            assertEquals("STEP_UP_REQUIRED", fallback.answer().path("body").path("outcome").asText());
            try (var client = start("new-installation")) {
                goTo(client, "first-configuration-saved");
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }

        @Test
        @DisplayName("first-configuration-invalid answers four violations; first-configuration-rejected-head reads EMPTY with an unsigned head, asks the step-up and saves on top of it")
        void shouldRefuseAndReadTheRejectedHead() {
            try (var client = start("new-installation")) {
                goTo(client, "first-configuration-invalid");
                var errors = answer(client, "PUT", CONFIG, 422, "VALIDATION").path("errors");
                assertEquals(List.of("DUPLICATE_ALIAS", "RESERVED_ALIAS", "PERIOD", "REFERENCE_NOT_FOUND"), codes(errors));
                goTo(client, "first-configuration-rejected-head");
                var read = get(client, CONFIG);
                var history = list(get(client, CONFIG + "/history").path("commits"));
                assertAll(
                        () -> assertEquals("EMPTY", read.path("state").asText()),
                        () -> assertTrue(read.path("applied").isNull()),
                        () -> assertEquals("REJECTED", read.path("head").path("status").asText()),
                        () -> assertEquals("UNSIGNED", read.path("head").path("reason").asText()),
                        () -> assertEquals(1, history.size()),
                        () -> assertEquals(read.path("head").path("commit"), history.getFirst().path("commit")),
                        () -> assertEquals("REJECTED", history.getFirst().path("status").asText()),
                        () -> assertEquals(0, read.path("value").size()));
                answer(client, "PUT", CONFIG, 403, "STEP_UP_REQUIRED");
                assertEquals("first-configuration-rejected-stepped-up", stateOf(client));
                assertEquals(read, get(client, CONFIG), "the reads are those of the rejected head until the save");
                assertEquals("7b3d9e1", answer(client, "PUT", CONFIG, 200, "SAVED").path("commit").asText());
                assertEquals("first-configuration-recovered", stateOf(client));
                var recovered = get(client, CONFIG);
                var after = list(get(client, CONFIG + "/history").path("commits"));
                var diff = get(client, CONFIG + "/diff?to=7b3d9e1");
                assertAll(
                        () -> assertEquals("CURRENT", recovered.path("state").asText()),
                        () -> assertEquals("7b3d9e1", recovered.path("applied").path("commit").asText()),
                        () -> assertEquals(List.of("7b3d9e1", "9f3c2b8"), after.stream().map(r -> r.path("commit").asText()).toList()),
                        () -> assertEquals(List.of("APPLIED", "REJECTED"), after.stream().map(r -> r.path("status").asText()).toList(),
                                "the rejected head stays in the history"),
                        () -> assertEquals("UNSIGNED", after.get(1).path("reason").asText()),
                        () -> assertEquals(List.of(true, false), after.stream().map(r -> r.path("head").asBoolean()).toList()),
                        () -> assertEquals("9f3c2b8", diff.path("from").asText(), "the save is on top of the rejected head"),
                        () -> assertEquals(after.getFirst().path("changes").asInt(), changeCount(diff)),
                        () -> assertEquals(recovered.path("value"), apply(MockClient.MAPPER.createObjectNode(), diff)),
                        () -> assertEquals(List.of("samm", "isms"), ConfigurationAdminTest.switchedOn(recovered.path("value"))),
                        () -> assertEquals(List.of(), ConfigurationAdminTest.categoriesWithoutEntry(recovered)));
                assertConsistentRead("admin-configuration-recovered.json", CategoryAdminTest.DELIVERED);
                assertEquals(3, get(client, "/api/v1/status").path("repositories").size());
                assertNotFound(client, CONFIG + "/diff?to=7b3d9e1&from=0000000");
                answer(client, "PUT", CONFIG, 409, "NO_CHANGES");
            }
        }
    }

    @Nested
    @DisplayName("the expired repositories")
    class TheExpiredRepositories {

        private static final String DELETION = "/api/v1/repositories/";

        private List<String> due(MockClient client) {
            return list(get(client, "/api/v1/due").path("items")).stream().map(i -> i.path("repository").asText()).toList();
        }

        @Test
        @DisplayName("the deletion of isms-incidents-2018 and then of pilot-notes empties the Due list; a second deletion answers 404")
        void shouldDeleteBoth() {
            try (var client = start("catalog-admin")) {
                assertEquals(List.of("isms-incidents-2018", "pilot-notes"), due(client));
                var deleted = answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 200, "DELETED");
                assertAll(
                        () -> assertEquals("isms-incidents-2018", deleted.path("alias").asText()),
                        () -> assertEquals("2026-11-26", deleted.path("deletedOn").asText()),
                        () -> assertEquals("repository-deletions.yaml", deleted.path("record").asText()),
                        () -> assertEquals("repository-deleted", stateOf(client)),
                        () -> assertEquals(List.of("pilot-notes"), due(client)));
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 404, "NOT_FOUND");
                assertEquals("pilot-notes", answer(client, "POST", DELETION + "pilot-notes/deletion", 200, "DELETED").path("alias").asText());
                assertEquals("repository-deleted-both", stateOf(client));
                assertEquals(List.of(), due(client));
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 404, "NOT_FOUND");
                answer(client, "POST", DELETION + "pilot-notes/deletion", 404, "NOT_FOUND");
            }
        }

        @Test
        @DisplayName("the deletion of pilot-notes first moves to repository-deleted-pilot, which lists isms-incidents-2018 and leads to repository-deleted-both")
        void shouldDeleteThePilotFirst() {
            try (var client = start("catalog-admin")) {
                answer(client, "POST", DELETION + "pilot-notes/deletion", 200, "DELETED");
                assertAll(
                        () -> assertEquals("repository-deleted-pilot", stateOf(client)),
                        () -> assertEquals(List.of("isms-incidents-2018"), due(client)));
                answer(client, "POST", DELETION + "pilot-notes/deletion", 404, "NOT_FOUND");
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 200, "DELETED");
                assertEquals("repository-deleted-both", stateOf(client));
                assertEquals(List.of(), due(client));
            }
        }

        @Test
        @DisplayName("refuses isms-incidents-2019 as NOT_EXPIRED with 2026-12-31, an unknown alias as 404, and asks the step-up before it deletes")
        void shouldRefuseAndAskTheStepUp() {
            try (var client = start("catalog-admin")) {
                assertEquals("2026-12-31", answer(client, "POST", DELETION + "isms-incidents-2019/deletion", 409, "NOT_EXPIRED").path("endsOn").asText());
                answer(client, "POST", DELETION + "nope/deletion", 404, "NOT_FOUND");
                assertEquals("ready", stateOf(client));
                goTo(client, "repository-deletion-step-up");
                assertEquals("/api/v1/auth/login?step-up=mfa",
                        answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 403, "STEP_UP_REQUIRED").path("stepUp").asText());
                assertEquals("repository-deletion-stepped-up", stateOf(client));
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 200, "DELETED");
                assertEquals("repository-deleted", stateOf(client));
            }
        }

        @Test
        @DisplayName("is a transition of ready and of the states of the deletion only: no other state answers DELETED while the repository stays due")
        void shouldNotDeleteWhereTheListWouldStay() {
            try (var client = start("catalog-admin")) {
                goTo(client, "service-created");
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 404, "MOCK_NO_ROUTE");
                assertEquals(List.of("isms-incidents-2018", "pilot-notes"), due(client));
                assertEquals("service-created", stateOf(client));
            }
            var scenario = IsmsTest.endpoints(IsmsTest.scenario("catalog-admin"));
            for (String alias : List.of("isms-incidents-2018", "pilot-notes")) {
                assertTrue(scenario.stream().noneMatch(e -> e.state().isEmpty() && "POST".equals(e.method())
                        && e.path().equals(DELETION + alias + "/deletion")), "the scenario has no route that answers for " + alias);
            }
        }

        @Test
        @DisplayName("git-unavailable refuses the deletion of both repositories with GIT_UNAVAILABLE, as it refuses every other write")
        void shouldRefuseTheDeletionWhileTheDirectoryIsDown() {
            try (var client = start("catalog-admin")) {
                goTo(client, "git-unavailable");
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 503, "GIT_UNAVAILABLE");
                answer(client, "POST", DELETION + "pilot-notes/deletion", 503, "GIT_UNAVAILABLE");
                assertEquals(List.of("isms-incidents-2018", "pilot-notes"), due(client));
                assertEquals("git-unavailable", stateOf(client));
            }
        }

        @Test
        @DisplayName("repository-deletion-git-unavailable refuses the deletion of either repository with GIT_UNAVAILABLE and leaves the Due list")
        void shouldMeetAnUnreachableServer() {
            try (var client = start("catalog-admin")) {
                goTo(client, "repository-deletion-git-unavailable");
                answer(client, "POST", DELETION + "isms-incidents-2018/deletion", 503, "GIT_UNAVAILABLE");
                answer(client, "POST", DELETION + "pilot-notes/deletion", 503, "GIT_UNAVAILABLE");
                assertEquals(List.of("isms-incidents-2018", "pilot-notes"), due(client));
                assertNotEquals("repository-deleted", stateOf(client));
            }
        }
    }

    @Test
    @DisplayName("compares versions by their numbers and sorts a -SNAPSHOT before its release (AUN-CONF-5)")
    void shouldOrderTheVersions() {
        assertAll(
                () -> assertTrue(isNewerThan("0.2.0", RUNNING)),
                () -> assertTrue(isNewerThan("0.1.0", "0.1.0-SNAPSHOT"), "a release is newer than its snapshot"),
                () -> assertFalse(isNewerThan("0.1.0-SNAPSHOT", "0.1.0")),
                () -> assertFalse(isNewerThan("0.1.0-SNAPSHOT", RUNNING), "the same version is not newer"),
                () -> assertFalse(isNewerThan("0.0.9", RUNNING), "an older version is not newer"),
                () -> assertFalse(isNewerThan("0.1.0", "0.1.1-SNAPSHOT")));
    }

    @Nested
    @DisplayName("the rights of the new profiles")
    class TheRights {

        @Test
        @DisplayName("are listed in GET /api/v1/session as rights on the repository configuration, the same in every state")
        void shouldListTheRights() {
            for (String profile : List.of("category-admin", "config-admin", "new-installation")) {
                try (var client = start(profile)) {
                    var before = get(client, "/api/v1/session").path("rights");
                    var states = IsmsTest.fieldNames(IsmsTest.scenario(profile).path("states"));
                    goTo(client, states.getLast());
                    var after = get(client, "/api/v1/session").path("rights");
                    assertAll(profile,
                            () -> assertEquals("configuration", before.get(0).path("repository").asText()),
                            () -> assertEquals(before, after));
                }
            }
        }
    }
}
