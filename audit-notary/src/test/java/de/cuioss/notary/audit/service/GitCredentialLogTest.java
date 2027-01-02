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
package de.cuioss.notary.audit.service;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.RestAssured;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.HttpURLConnection;
import java.net.URI;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.logging.Handler;
import java.util.logging.Level;
import java.util.logging.LogRecord;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@QuarkusTest
@DisplayName("The HTTP client that carries the Git credential logs no header, also when the level of the log is lowered (AUN-AUTH-5)")
class GitCredentialLogTest {

    private static final String MARKER = "credential-marker";

    private final Logger root = Logger.getLogger("");
    private final Level previous = root.getLevel();
    private final List<String> records = new CopyOnWriteArrayList<>();
    private final Handler handler = new Handler() {
        @Override
        public void publish(LogRecord entry) {
            records.add(entry.getLoggerName() + ": " + entry.getMessage());
        }

        @Override
        public void flush() {
            // Nothing is buffered.
        }

        @Override
        public void close() {
            // Nothing is held open.
        }
    };

    @BeforeEach
    void openLog() {
        handler.setLevel(Level.ALL);
        root.setLevel(Level.ALL);
        root.addHandler(handler);
    }

    @AfterEach
    void closeLog() {
        root.removeHandler(handler);
        root.setLevel(previous);
    }

    @Test
    @DisplayName("a request with an Authorization header leaves no record of it")
    void authorization() throws Exception {
        // The check for an absent text would hold as well for a log that records nothing at this level.
        Logger.getLogger(GitCredentialLogTest.class.getName()).log(Level.FINEST, "probe");
        assertTrue(records.stream().anyMatch(entry -> entry.endsWith("probe")));
        // JGit sends its requests through this client of the JDK, unless another one is set.
        var connection = (HttpURLConnection) URI.create("http://localhost:" + RestAssured.port + "/api/v1/status").toURL()
                .openConnection();
        connection.setRequestProperty("Authorization", "Basic " + MARKER);

        assertEquals(200, connection.getResponseCode());

        connection.disconnect();
        assertEquals(List.of(), records.stream().filter(entry -> entry.contains(MARKER)).toList());
    }
}
