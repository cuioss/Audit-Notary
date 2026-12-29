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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The check of a login's {@code return} against the one table of cases its three readers share,
 * {@code web-app/src/test/return-cases.json}: {@code checkReturn} of the web app, {@code ReturnAddresses} of the server
 * and {@code CanonicalAddresses} of the mock accept exactly the same addresses (doc/specification/web-app.adoc,
 * AUN-WEB-3; doc/specification/authentication.adoc, AUN-AUTH-1).
 */
@DisplayName("CanonicalAddresses against the shared table of cases")
class ReturnCasesTest {

    private static final Path TABLE = Path.of("../web-app/src/test/return-cases.json");
    private static final String FALLBACK = "/";

    private final CanonicalAddresses addresses = CanonicalAddresses.load(new ObjectMapper(),
            ReturnCasesTest.class.getClassLoader());

    private static List<String> cases(boolean accepted) {
        try {
            JsonNode table = new ObjectMapper().readTree(TABLE.toFile());
            List<String> values = new ArrayList<>();
            for (JsonNode entry : table.path("cases")) {
                if (entry.path("accepted").asBoolean() == accepted) {
                    values.add(entry.path("return").asText());
                }
            }
            return values;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static List<String> accepted() {
        return cases(true);
    }

    static List<String> refused() {
        return cases(false);
    }

    @Test
    @DisplayName("holds cases of both kinds")
    void holdsBoth() {
        assertTrue(accepted().size() > 10, "accepted cases");
        assertTrue(refused().size() > 10, "refused cases");
    }

    @ParameterizedTest
    @MethodSource("accepted")
    @DisplayName("accepts a return the table accepts, unchanged")
    void accepts(String value) {
        assertEquals(value, addresses.checkReturn(value), "an accepted return is answered unchanged");
    }

    @ParameterizedTest
    @MethodSource("refused")
    @DisplayName("answers / for a return the table refuses")
    void refuses(String value) {
        assertEquals(FALLBACK, addresses.checkReturn(value), "a refused return is answered as the start page");
    }
}
