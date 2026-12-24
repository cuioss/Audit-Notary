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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

@DisplayName("An exception in the log holds types and stack traces, no text (AUN-DP-5)")
class LoggedFailureTest {

    @Test
    @DisplayName("the exception and its cause keep type and stack trace")
    void typesAndStackTraces() {
        var cause = new NumberFormatException("typed text");
        var failure = new IllegalStateException("typed text", cause);

        var logged = new LoggedFailure(failure);

        assertEquals("java.lang.IllegalStateException", logged.toString());
        assertArrayEquals(failure.getStackTrace(), logged.getStackTrace());
        assertNotNull(logged.getCause());
        assertEquals("java.lang.NumberFormatException", logged.getCause().toString());
        assertArrayEquals(cause.getStackTrace(), logged.getCause().getStackTrace());
        assertNull(logged.getCause().getCause());
    }

    @Test
    @DisplayName("a circle of causes ends")
    void circle() {
        var first = new IllegalStateException("a");
        var second = new IllegalArgumentException("b", first);
        first.initCause(second);

        var logged = new LoggedFailure(first);

        assertEquals("java.lang.IllegalArgumentException", logged.getCause().toString());
        assertNull(logged.getCause().getCause());
    }
}
