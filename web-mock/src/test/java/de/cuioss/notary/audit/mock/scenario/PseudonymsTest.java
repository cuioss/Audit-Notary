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
package de.cuioss.notary.audit.mock.scenario;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The pseudonyms of the scenario files and their expansion to the form of the library")
class PseudonymsTest {

    @ParameterizedTest(name = "{0}")
    @DisplayName("expands a short form wherever it stands for itself")
    @CsvSource(delimiter = '|', quoteCharacter = '`', textBlock = """
            p-4c1a9e | p-01JZP0000000000000004C1A9E
            "pseudonym": "p-000000" | "pseudonym": "p-01JZP000000000000000000000"
            GET /api/v1/directory/persons/p-ffffff | GET /api/v1/directory/persons/p-01JZP000000000000000FFFFFF
            ["p-2b7f10","p-9e33a1"] | ["p-01JZP0000000000000002B7F10","p-01JZP0000000000000009E33A1"]
            ?person=p-61c0d4&page=2 | ?person=p-01JZP00000000000000061C0D4&page=2
            """)
    void shouldExpand(String text, String expanded) {
        assertEquals(expanded, Pseudonyms.expand(text));
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("leaves the name of a data file, a longer id and every other text as they are")
    @ValueSource(strings = {"directory-person-p-2b7f10-former.json", "step-123456", "p-12345", "p-1234567", "p-123456z",
            "p-4C1A9E", "p-01JZP0000000000000004C1A9E", ""})
    void shouldLeave(String text) {
        assertEquals(text, Pseudonyms.expand(text));
    }

    @Test
    @DisplayName("keeps the order of the short forms")
    void shouldKeepTheOrder() {
        var ordered = List.of("p-000000", "p-0a11ce", "p-2b7f10", "p-9e33a1", "p-a7e341", "p-e08a52", "p-ffffff");

        var expanded = ordered.stream().map(Pseudonyms::expand).toList();

        assertEquals(expanded.stream().sorted().distinct().toList(), expanded);
    }
}
