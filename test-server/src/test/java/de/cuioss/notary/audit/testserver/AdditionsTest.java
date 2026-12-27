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
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.fail;

@DisplayName("The additions: a row of the answers decides what the test server adds (AUN-TEST-1)")
class AdditionsTest {

    private static final String REQUEST = "/api/v1/session";
    private static final String METHOD = "GET";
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
                Additions.additions(Answers.load(), METHOD, "/api/v1/messages"));
    }

    @Test
    @DisplayName("leaves the answer of a request without a row alone")
    void noRow() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "user.name"), METHOD, "/api/v1/other", own(),
                () -> fail("the scenario is not asked"));

        assertEquals(own(), answer);
    }
}
