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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static de.cuioss.notary.audit.mock.MockClient.json;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The search-documents handler, over a tiny index")
class SearchDocumentsHandlerTest {

    @TempDir
    Path directory;

    private MockClient client;

    @BeforeEach
    void startMock() throws IOException {
        Path scenario = directory.resolve("tiny.json");
        Files.writeString(scenario, """
                {"format_version": 1, "name": "tiny", "user": {"pseudonym": "p-1", "name": "Alex"},
                 "rights": [{"repository": "docs", "actions": ["read"]}, {"repository": "other", "actions": ["edit"]}],
                 "start": "ready",
                 "routes": {"GET /api/v1/search": {"handler": "search-documents", "data_file": "search-tiny-index.json"}},
                 "states": {"ready": {}}}
                """);
        client = MockClient.start(scenario.toString()).login();
    }

    @AfterEach
    void stopMock() {
        client.close();
    }

    private JsonNode search(String query) {
        return json(client.get("/api/v1/search?q=" + query));
    }

    private static List<String> titles(JsonNode answer) {
        List<String> titles = new ArrayList<>();
        answer.path("results").forEach(hit -> titles.add(hit.path("title").asText()));
        return titles;
    }

    @Test
    @DisplayName("answers at most 20 hits and says that it truncated")
    void shouldTruncateAtTwenty() {
        var answer = search("item");
        assertAll(
                () -> assertEquals(20, answer.path("results").size()),
                () -> assertTrue(answer.path("truncated").asBoolean()),
                () -> assertEquals("item", answer.path("query").asText()));
    }

    @Test
    @DisplayName("orders by title regardless of case")
    void shouldOrderByTitleIgnoringCase() {
        assertEquals(List.of("ZZ-a", "zz-b", "zz-C"), titles(search("zz")));
    }

    @Test
    @DisplayName("matches the id as well as the title, in any case")
    void shouldMatchTheId() {
        var answer = search("QX-7");
        assertAll(
                () -> assertEquals(List.of("Zebra"), titles(answer)),
                () -> assertFalse(answer.path("truncated").asBoolean()),
                () -> assertEquals("QX-7", answer.path("query").asText()));
    }

    @Test
    @DisplayName("leaves out the repositories the rights grant no read on")
    void shouldLeaveOutRepositoriesWithoutRead() {
        assertAll(
                () -> assertEquals(List.of(), titles(search("hidden"))),
                () -> assertEquals(List.of("Item 01"), titles(search("item%2001"))));
    }

    @Test
    @DisplayName("applies the rules of the query in order: REQUIRED, MIN_LENGTH, MAX_LENGTH")
    void shouldCheckTheQuery() {
        var missing = json(client.get("/api/v1/search"));
        var blank = json(client.get("/api/v1/search?q="));
        var one = json(client.get("/api/v1/search?q=%20x%20"));
        var tooLong = json(client.get("/api/v1/search?q=" + "x".repeat(201)));
        assertAll(
                () -> assertEquals("REQUIRED", missing.path("errors").get(0).path("code").asText()),
                () -> assertEquals("MIN_LENGTH", blank.path("errors").get(0).path("code").asText()),
                () -> assertEquals("MIN_LENGTH", one.path("errors").get(0).path("code").asText()),
                () -> assertEquals("MAX_LENGTH", tooLong.path("errors").get(0).path("code").asText()),
                () -> assertEquals("/q", tooLong.path("errors").get(0).path("pointer").asText()));
    }

    @Test
    @DisplayName("takes a tag filter in place of q, counts an empty tag value as absent and refuses a tag no catalog declares")
    void shouldTakeATagFilterInPlaceOfTheQuery() {
        var emptyTag = json(client.get("/api/v1/search?tagAll="));
        var response = client.get("/api/v1/search?tagAll=catalogs%2Ftopic%2Fretention&tagAll=&tagNone=catalogs%2Fcompany%2Fgip");
        var refused = json(response);
        assertAll(
                () -> assertEquals("REQUIRED", emptyTag.path("errors").get(0).path("code").asText()),
                () -> assertEquals("/q", emptyTag.path("errors").get(0).path("pointer").asText()),
                () -> assertEquals(422, response.statusCode()),
                () -> assertEquals("VALIDATION", refused.path("outcome").asText()),
                () -> assertEquals(2, refused.path("errors").size()),
                () -> assertEquals("/tagAll/0", refused.path("errors").get(0).path("pointer").asText()),
                () -> assertEquals("REFERENCE_NOT_FOUND", refused.path("errors").get(0).path("code").asText()),
                () -> assertEquals("/tagNone/0", refused.path("errors").get(1).path("pointer").asText()),
                () -> assertEquals("REFERENCE_NOT_FOUND", refused.path("errors").get(1).path("code").asText()));
    }

    @Test
    @DisplayName("names an unknown tag by its position in the request, the empty values before it counted")
    void shouldKeepThePositionOfAnUnknownTagInTheRequest() {
        var refused = json(client.get("/api/v1/search?tagAll=&tagAll=catalogs%2Ftopic%2Fnope"));
        assertAll(
                () -> assertEquals(1, refused.path("errors").size()),
                () -> assertEquals("/tagAll/1", refused.path("errors").get(0).path("pointer").asText()),
                () -> assertEquals("REFERENCE_NOT_FOUND", refused.path("errors").get(0).path("code").asText()));
    }

    @Test
    @DisplayName("finds the tagged ISMS document, risk, threat models and incidents of the workshop by a topic tag, and tagNone drops them")
    void shouldFindTheTaggedDocumentsAcrossTheirRepositories() {
        var supplier = List.of("isms-core/01JZB1C3E5G7J9M1P3R5T7W9Y2", "threat-models/payment-api-checkout-flow",
                "isms-incidents-2026/01JZA2B4D6F8H0K2N4Q6S8V0X2");
        var keyManagement = List.of("isms-register/R-004", "isms-incidents-2026/01JZ9V7P9S1T3W5Y7A9C1E3G5J",
                "threat-models/identity-provider-login-flow", "test-notes/01JZ8Q4Y5N6V7X8B9C0D1E2F3G");
        try (var workshop = MockClient.start("workshop").login()) {
            assertAll(
                    () -> assertEquals(supplier, located(workshop, "tagAll=catalogs%2Ftopic%2Fsupplier")),
                    () -> assertEquals(keyManagement, located(workshop, "tagAll=catalogs%2Ftopic%2Fkey-management")),
                    () -> assertEquals(List.of("threat-models/payment-api-checkout-flow"),
                            located(workshop, "tagAll=catalogs%2Ftopic%2Fsupplier&tagAll=catalogs%2Ftopic%2Fretention")),
                    () -> assertDroppedByTagNone(workshop, supplier, "catalogs%2Ftopic%2Fsupplier"),
                    () -> assertDroppedByTagNone(workshop, keyManagement, "catalogs%2Ftopic%2Fkey-management"));
        }
    }

    private static List<String> located(MockClient client, String query) {
        var response = client.get("/api/v1/search?" + query);
        assertEquals(200, response.statusCode(), query);
        List<String> located = new ArrayList<>();
        json(response).path("results")
                .forEach(hit -> located.add(hit.path("repository").asText() + "/" + hit.path("id").asText()));
        return located;
    }

    private static void assertDroppedByTagNone(MockClient client, List<String> documents, String tag) {
        for (String document : documents) {
            String id = document.substring(document.indexOf('/') + 1);
            assertAll(document,
                    () -> assertEquals(List.of(document), located(client, "q=" + id)),
                    () -> assertEquals(List.of(), located(client, "q=" + id + "&tagNone=" + tag)));
        }
    }
}
