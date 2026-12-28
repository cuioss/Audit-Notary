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

import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.fail;

@DisplayName("The additions: a row of the answers decides what the test server adds (AUN-TEST-1)")
class AdditionsTest {

    private static final String REQUEST = "/api/v1/session";
    private static final String METHOD = "GET";
    private static final String MESSAGES = "/api/v1/messages";
    private static final String WITH_ADDITIONS = "application with additions | ";

    private static ObjectNode own() {
        ObjectNode own = JsonNodeFactory.instance.objectNode().put("csrfToken", "own");
        own.putObject("user").put("name", "own").put("pseudonym", "own");
        return own;
    }

    private static ObjectNode scripted() {
        ObjectNode scripted = JsonNodeFactory.instance.objectNode().put("csrfToken", "scripted").put("extra", true);
        scripted.putObject("user").put("name", "scripted").putNull("pseudonym");
        scripted.putArray("rights").add("read");
        return scripted;
    }

    private static Answers row(String rest) {
        return Answers.parse(List.of(METHOD + " " + REQUEST + " | " + rest));
    }

    @Test
    @DisplayName("adds the members the row names, a member of a member too, and no other member of the scenario")
    void namedMembers() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "user.name, rights, absent, gone.inner"), METHOD,
                REQUEST, own(), AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"scripted\",\"pseudonym\":\"own\"},"
                + "\"rights\":[\"read\"]}", answer.toString());
    }

    @Test
    @DisplayName("adds the entries of a member written with a + behind those of the application, which stay")
    void addedEntries() {
        var own = own();
        own.putArray("rights").add("element");

        var answer = Additions.extended(row(WITH_ADDITIONS + "rights+"), METHOD, REQUEST, own, AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"own\",\"pseudonym\":\"own\"},"
                + "\"rights\":[\"element\",\"read\"]}", answer.toString());
    }

    @Test
    @DisplayName("a member written with a + takes the entries of the scenario alone when the application has none, and none of a member that is no list")
    void addedEntriesWithoutOwn() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "rights+, csrfToken+, absent+"), METHOD, REQUEST, own(),
                AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"own\",\"pseudonym\":\"own\"},"
                + "\"rights\":[\"read\"]}", answer.toString());
    }

    @Test
    @DisplayName("adds a member the scenario states as null")
    void nullMember() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "user.pseudonym"), METHOD, REQUEST, own(),
                AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"own\",\"pseudonym\":null}}", answer.toString());
    }

    @Test
    @DisplayName("leaves the answer of a row the application answers alone, and does not ask the scenario")
    void unchanged() {
        var answer = Additions.extended(row("application"), METHOD, REQUEST, own(),
                () -> fail("the scenario is not asked"));

        assertEquals(own(), answer);
    }

    @Test
    @DisplayName("names the additions of a row, and none for a row the application answers alone")
    void additionsOfARow() {
        assertEquals(List.of("redirect"), Additions.additions(row(WITH_ADDITIONS + "redirect"), METHOD, REQUEST));
        assertEquals(List.of(), Additions.additions(row("application"), METHOD, REQUEST));
        assertEquals(List.of(), Additions.additions(row(WITH_ADDITIONS + "redirect"), "POST", REQUEST));
    }

    @Test
    @DisplayName("the row of the messages names the addition the test server makes to them")
    void messagesRow() {
        assertEquals(List.of(Additions.FIXTURE_LABELS),
                Additions.additions(Answers.load(), METHOD, MESSAGES));
    }

    @Test
    @DisplayName("adds the labels to the messages when the row names them, and keeps a message of the application")
    void labelsAdded() {
        var answer = Additions.withAdditions(List.of(Additions.FIXTURE_LABELS), MESSAGES, Map.of("a", "own"),
                () -> Map.of("a", "label", "b", "label"));

        assertEquals(Map.of("a", "own", "b", "label"), answer);
    }

    @Test
    @DisplayName("leaves the messages alone when the row does not name the labels, and does not ask for them")
    void labelsNotNamed() {
        Map<String, String> body = Map.of("a", "own");

        assertSame(body, Additions.withAdditions(List.of("other"), MESSAGES, body, () -> fail("not asked")));
        assertSame(body, Additions.withAdditions(List.of(), MESSAGES, body, () -> fail("not asked")));
    }

    @Test
    @DisplayName("names the page after the logout when the row names the redirect")
    void redirectAdded() {
        var answer = Additions.withAdditions(List.of("redirect"), Additions.LOGOUT_REQUEST,
                Map.of("redirect", "/"), Map::of);

        assertEquals(Map.of("redirect", Additions.SIGNED_OUT), answer);
    }

    @Test
    @DisplayName("leaves the logout alone when the row does not name the redirect or the application sends none")
    void redirectNotNamed() {
        Map<String, String> body = Map.of("redirect", "/");
        Map<String, String> without = Map.of();

        assertSame(body, Additions.withAdditions(List.of("other"), Additions.LOGOUT_REQUEST, body, Map::of));
        assertSame(body, Additions.withAdditions(List.of(), Additions.LOGOUT_REQUEST, body, Map::of));
        assertSame(without, Additions.withAdditions(List.of("redirect"), Additions.LOGOUT_REQUEST, without, Map::of));
    }

    /** A record as an answer of the application has them: a text, a truth value, a list, a record, nothing. */
    private record Outer(String text, boolean flag, List<Inner> items, List<String> names, @Nullable String nothing) {
    }

    private record Inner(String name) {
    }

    @Test
    @DisplayName("writes a record of the application by its components, so a new component needs no change")
    void treeOfARecord() {
        var tree = Additions.tree(new Outer("a", true, List.of(new Inner("b")), List.of("c"), null));

        assertEquals("{\"text\":\"a\",\"flag\":true,\"items\":[{\"name\":\"b\"}],\"names\":[\"c\"],\"nothing\":null}",
                tree.toString());
    }

    @Test
    @DisplayName("refuses a value whose JSON form it does not know, and does not guess one")
    void treeOfAnUnknownType() {
        var value = new Object();

        assertThrows(IllegalStateException.class, () -> Additions.tree(value));
    }

    @Test
    @DisplayName("leaves the answer of a request without a row alone")
    void noRow() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "user.name"), METHOD, "/api/v1/other", own(),
                () -> fail("the scenario is not asked"));

        assertEquals(own(), answer);
    }
}
