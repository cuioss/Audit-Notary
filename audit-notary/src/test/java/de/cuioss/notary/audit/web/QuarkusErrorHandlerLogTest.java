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

import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import org.jboss.logmanager.Level;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The control of {@link QueryStringLogTest}: the application without {@link FailureHandler}. It fails when Quarkus no
 * longer logs the query string, and then the handler has lost this reason.
 */
@QuarkusTest
@TestProfile(QuarkusErrorHandlerLogTest.WithoutFailureHandler.class)
@DisplayName("Without the failure handler Quarkus logs the query string (AUN-DP-5)")
class QuarkusErrorHandlerLogTest {

    private static final String MARKER = "typed-name-marker";

    @Test
    @DisplayName("the error handler of Quarkus logs the whole address")
    void logsQueryString() {
        try (var log = RecordedLog.open(Level.INFO)) {
            given().get(FailingRequests.ROUTE + "?q=" + MARKER).then().statusCode(500);

            var records = log.holding(MARKER);
            assertEquals(1, records.size(), records.toString());
            assertTrue(records.getFirst().startsWith("ERROR io.quarkus.vertx.http.runtime.QuarkusErrorHandler "),
                    records.getFirst());
        }
    }

    /** The application without the bean {@link FailureHandler}. */
    public static class WithoutFailureHandler implements QuarkusTestProfile {

        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("quarkus.arc.exclude-types", FailureHandler.class.getName());
        }
    }
}
