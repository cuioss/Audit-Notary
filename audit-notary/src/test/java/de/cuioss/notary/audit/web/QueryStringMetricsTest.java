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
import jakarta.inject.Inject;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;

@QuarkusTest
@DisplayName("No metric holds the query string of a request (AUN-DP-5)")
class QueryStringMetricsTest {

    @Inject
    SessionStore sessions;

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/due", "/api/v1/no-resource"})
    @DisplayName("a request refused with 401, with a resource behind the address and without one")
    void refused(String address) throws IOException {
        assertCountedWithoutQuery(address, "401", "marker-refused",
                () -> given().get(address + "?q=marker-refused").then().statusCode(401));
    }

    @Test
    @DisplayName("a page of the web app answered with 200")
    void page() throws IOException {
        assertCountedWithoutQuery("/samm/payments", "200", "marker-page",
                () -> given().get("/samm/payments/?q=marker-page").then().statusCode(200));
    }

    @Test
    @DisplayName("the start page keeps the value Quarkus gives it")
    void startPage() throws IOException {
        assertCountedWithoutQuery("root", "200", "marker-start",
                () -> given().get("/?q=marker-start").then().statusCode(200));
    }

    @Test
    @DisplayName("a request that fails with 500 in a route")
    void failedRoute() throws IOException {
        assertCountedWithoutQuery(FailingRequests.ROUTE, "500", "marker-route",
                () -> given().get(FailingRequests.ROUTE + "?q=marker-route").then().statusCode(500));
    }

    @Test
    @DisplayName("a request that fails with 500 in a resource")
    void failedResource() throws IOException {
        var session = sessions.open(new LoginIdentity("https://idp.example.org", "s", "Alex", List.of(), null, null));

        assertCountedWithoutQuery(FailingRequests.RESOURCE, "500", "marker-resource",
                () -> given().cookie(Cookies.SESSION, session.id()).get(FailingRequests.RESOURCE + "?q=marker-resource")
                        .then().statusCode(500));
    }

    @Test
    @DisplayName("a request the client reset")
    void reset() throws IOException {
        assertCountedWithoutQuery(FailingRequests.UPLOAD, "", "marker-reset", () -> {
            try (var socket = new Socket("localhost", RestAssured.port)) {
                socket.getOutputStream().write(("POST " + FailingRequests.UPLOAD + "?q=marker-reset"
                        + " HTTP/1.1\r\nHost: localhost\r\nContent-Length: 10\r\n\r\nabc")
                        .getBytes(StandardCharsets.US_ASCII));
                socket.getInputStream().readNBytes("HTTP/1.1 100 Continue\r\n\r\n".length());
                // A linger time of zero closes with a TCP reset (java.net.Socket#setSoLinger).
                socket.setSoLinger(true, 0);
            }
        });
    }

    /** A request that may fail to be sent. */
    @FunctionalInterface
    private interface Request {
        void send() throws IOException;
    }

    /**
     * Sends a request and waits until one more is counted for its address, with or without the query. The count is
     * compared with the one before, because a request is counted after its answer was sent and another test may have
     * asked for the same address.
     */
    private static void assertCountedWithoutQuery(String uri, String status, String marker, Request request)
            throws IOException {
        var before = count(metrics(), uri, status, marker);

        request.send();

        var after = assertTimeoutPreemptively(Duration.ofSeconds(10), () -> {
            var metrics = metrics();
            while (count(metrics, uri, status, marker) <= before) {
                Thread.onSpinWait();
                metrics = metrics();
            }
            return metrics;
        }, () -> "no request was counted for " + uri);
        assertFalse(after.contains(marker), after);
    }

    private static double count(String metrics, String uri, String status, String marker) {
        return metrics.lines().filter(line -> line.startsWith("http_server_requests_seconds_count")
                || line.startsWith("http_server_requests_reset_total"))
                .filter(line -> line.contains("uri=\"" + uri + "\"") || line.contains(marker))
                .filter(line -> status.isEmpty() || line.contains("status=\"" + status))
                .mapToDouble(line -> Double.parseDouble(line.substring(line.lastIndexOf(' ') + 1))).sum();
    }

    private static String metrics() {
        var port = Integer.parseInt(System.getProperty("quarkus.management.test-port", "9001"));
        return given().port(port).get("/q/metrics").then().statusCode(200).extract().asString();
    }
}
