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
package de.cuioss.notary.audit.web;

import de.cuioss.notary.audit.security.LoginIdentity;
import de.cuioss.notary.audit.security.SessionStore;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.RestAssured;
import io.restassured.response.ExtractableResponse;
import io.restassured.response.Response;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.ConfigProvider;
import org.jboss.logmanager.Level;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.logging.Logger;
import java.util.regex.Pattern;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@QuarkusTest
@DisplayName("No log line holds the query string of a request (AUN-DP-5)")
class QueryStringLogTest {

    private static final String MARKER = "typed-name-marker";
    private static final String FAILED = "AUDIT-NOTARY-202";
    private static final Pattern LOGGED_ID = Pattern
            .compile("id (\\p{XDigit}{8}(?:-\\p{XDigit}{4}){3}-\\p{XDigit}{12})(?![\\p{XDigit}-])");
    private static final String QUERY = "?q=" + MARKER;

    @Inject
    SessionStore sessions;

    private String sessionId;
    private RecordedLog log;

    @BeforeEach
    void openLog() {
        sessionId = sessions.open(new LoginIdentity("https://idp.example.org", "s", "Alex", List.of(), null, null)).id();
        log = RecordedLog.open(Level.DEBUG);
        // The checks for an absent text would hold as well for a log that records nothing at DEBUG.
        Logger.getLogger(QueryStringLogTest.class.getName()).log(Level.DEBUG, "probe");
        assertEquals(1, log.holding("probe").size());
    }

    @AfterEach
    void stop() {
        log.close();
    }

    @ParameterizedTest
    @ValueSource(strings = {FailingRequests.RESOURCE, FailingRequests.RESOURCE + "/io", FailingRequests.ROUTE})
    @DisplayName("a request that fails in a resource or in a route is answered with an id and logged by its path")
    void failure(String path) {
        var answer = get(path + QUERY);

        assertUnexpected(answer, path);
    }

    @Test
    @DisplayName("a failure on the management interface is answered and logged the same way")
    void managementFailure() {
        var port = Integer.parseInt(System.getProperty("quarkus.management.test-port", "9001"));

        var answer = given().port(port).get(FailingRequests.ROUTE + QUERY).then().extract();

        assertUnexpected(answer, FailingRequests.ROUTE);
    }

    @Test
    @DisplayName("the text of an exception that repeats a value of the query is not logged")
    void exceptionText() {
        var answer = get(FailingRequests.RESOURCE + "/echo" + QUERY);

        assertUnexpected(answer, FailingRequests.RESOURCE + "/echo");
        var entry = log.holding(FAILED).getFirst();
        assertTrue(entry.contains(IllegalArgumentException.class.getName()), entry);
        assertTrue(entry.contains("Caused by: ") && entry.contains(IllegalStateException.class.getName()), entry);
        assertTrue(entry.contains(FailingRequests.class.getName() + ".echo("), entry);
    }

    @Test
    @DisplayName("a query that cannot be decoded is refused and not logged")
    void malformedQuery() throws Exception {
        var answer = raw("GET /api/v1/messages" + QUERY + "% HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n");

        assertTrue(answer.startsWith("HTTP/1.1 400 "), answer);
        assertEquals(List.of(), log.holding(MARKER));
    }

    @Test
    @DisplayName("a refused request is not logged with its query")
    void refused() {
        given().get("/api/v1/due" + QUERY).then().statusCode(401);
        given().cookie(Cookies.SESSION, sessionId).post("/api/v1/auth/logout" + QUERY).then().statusCode(403);
        given().cookie(Cookies.SESSION, sessionId).get("/api/v1/nothing" + QUERY).then().statusCode(404);
        given().cookie(Cookies.SESSION, sessionId).get(FailingRequests.RESOURCE + "/number" + QUERY).then()
                .statusCode(404);

        assertEquals(1, log.holding("AUDIT-NOTARY-102").size());
        assertEquals(List.of(), log.holding(MARKER));
    }

    @Test
    @DisplayName("the metrics of an address below /q/ do not log its query")
    void ignoredByMetrics() {
        get("/q/nothing" + QUERY);

        assertEquals(List.of(), log.holding(MARKER));
    }

    @ParameterizedTest
    @ValueSource(strings = {"io.quarkus.micrometer.runtime.binder.RequestMetricInfo",
            "io.quarkus.vertx.http.runtime.ForwardedParser", "io.quarkus.vertx.http.runtime.cors.CORSFilter"})
    @DisplayName("a logger that writes addresses under other settings keeps its level when the level of the log is lowered")
    void cappedLogger(String name) {
        assertTrue(Logger.getLogger("io.quarkus.vertx.http.runtime.StaticResourcesRecorder").isLoggable(Level.DEBUG));
        assertFalse(Logger.getLogger(name).isLoggable(Level.DEBUG));
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("a client that closes the connection while it sends is no error, and is logged once when it is reported twice")
    void closedByClient(boolean reset) throws Exception {
        closeWhileSending(FailingRequests.UPLOAD, reset);

        // The route reports the failure twice and then logs this line: both reports are handled when it is there.
        // The exception handler of the route has itself been called twice for one reset connection in a run of this
        // test, so the line is there once or twice, and the failure is reported two or four times.
        assertFalse(log.awaitHolding(FailingRequests.REPORTED_TWICE).isEmpty());
        assertEquals(1, log.holding("The client closed the connection of POST " + FailingRequests.UPLOAD).size());
        assertEquals(List.of(), log.holding(FAILED));
        assertEquals(List.of(), log.holding(MARKER));
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("a connection the client closed is no error when the writer of a JSON answer wraps its exception")
    void closedByClientWrapped(boolean reset) throws Exception {
        closeWhileSending(FailingRequests.WRAPPED, reset);

        assertFalse(log.awaitHolding(FailingRequests.REPORTED_WRAPPED).isEmpty());
        assertEquals(1, log.holding("The client closed the connection of POST " + FailingRequests.WRAPPED).size());
        assertEquals(List.of(), log.holding(FAILED));
        assertEquals(List.of(), log.holding(MARKER));
    }

    /** Sends the head and a part of the body of a POST, waits for {@code 100 Continue} and closes the connection. */
    private static void closeWhileSending(String path, boolean reset) throws IOException {
        try (var socket = new Socket("localhost", RestAssured.port)) {
            socket.getOutputStream().write(("POST " + path + QUERY
                    + " HTTP/1.1\r\nHost: localhost\r\nContent-Length: 10\r\n\r\nabc").getBytes(StandardCharsets.US_ASCII));
            // Read to the end: bytes left unread would turn the orderly close into a reset.
            var proceed = "HTTP/1.1 100 Continue\r\n\r\n";
            assertEquals(proceed, new String(socket.getInputStream().readNBytes(proceed.length()), StandardCharsets.US_ASCII));
            // A linger time of zero closes with a TCP reset (java.net.Socket#setSoLinger).
            socket.setSoLinger(reset, 0);
        }
    }

    @Test
    @DisplayName("the access log is off")
    void accessLog() {
        assertFalse(ConfigProvider.getConfig().getValue("quarkus.http.access-log.enabled", Boolean.class));
    }

    private ExtractableResponse<Response> get(String address) {
        return given().cookie(Cookies.SESSION, sessionId).get(address).then().extract();
    }

    /** A request an HTTP client refuses to send. */
    private static String raw(String request) throws IOException {
        try (var socket = new Socket("localhost", RestAssured.port)) {
            socket.getOutputStream().write(request.getBytes(StandardCharsets.US_ASCII));
            return new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private void assertUnexpected(ExtractableResponse<Response> answer, String path) {
        assertEquals(List.of(), log.holding(MARKER));
        assertEquals(500, answer.statusCode());
        assertEquals("application/json", answer.contentType());
        assertEquals("no-store", answer.header("Cache-Control"));
        assertEquals(Set.of("outcome", "id"), answer.jsonPath().getMap("").keySet());
        assertEquals("UNEXPECTED", answer.path("outcome"));
        var records = log.holding(FAILED);
        assertEquals(1, records.size(), records.toString());
        assertTrue(records.getFirst().startsWith("SEVERE "), records.getFirst());
        assertTrue(records.getFirst().contains("GET " + path + " "), records.getFirst());
        var id = LOGGED_ID.matcher(records.getFirst());
        assertTrue(id.find(), records.getFirst());
        assertEquals(id.group(1), answer.path("id"));
        assertFalse(records.getFirst().contains(FailingRequests.TEXT), records.getFirst());
    }
}
