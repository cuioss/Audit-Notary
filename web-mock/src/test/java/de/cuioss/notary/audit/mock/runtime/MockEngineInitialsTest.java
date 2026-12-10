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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

/**
 * The initials of a name as the person list derives them (doc/specification/rest-api.adoc, the row of
 * {@code GET /api/v1/directory/persons}): the same words as the web app reads, whatever blank separates them.
 */
@DisplayName("The initials of a person name in the mock engine")
class MockEngineInitialsTest {

    @Test
    @DisplayName("are the first letter of the first and of the last word, upper case")
    void shouldTakeTheFirstAndTheLastWord() {
        assertAll(
                () -> assertEquals("ZM", MockEngine.initials("Zoë Müller")),
                () -> assertEquals("AC", MockEngine.initials("ada  van   Checkout")),
                () -> assertEquals("M", MockEngine.initials("Madonna")),
                () -> assertEquals("", MockEngine.initials("   ")));
    }

    @Test
    @DisplayName("treat the no-break space and the em space as the blank between two words")
    void shouldSplitAtUnicodeBlanks() {
        assertAll(
                () -> assertEquals("ZM", MockEngine.initials("Zoë Müller")),
                () -> assertEquals("ZM", MockEngine.initials("Zoë Müller")),
                () -> assertEquals("ZM", MockEngine.initials(" Zoë Müller ")));
    }

    @Test
    @DisplayName("read the blanks of JavaScript: the byte-order mark separates two words, the next-line control does not")
    void shouldReadTheBlanksOfJavaScript() {
        assertAll(
                () -> assertEquals("ZM", MockEngine.initials("Zoë\uFEFFMüller")),
                () -> assertEquals("ZM", MockEngine.initials("\uFEFFZoë Müller\uFEFF")),
                () -> assertEquals("Z", MockEngine.initials("Zoë\u0085Müller")));
    }

    @Test
    @DisplayName("keep the control characters U+001C to U+001F as part of the word, as the web app does")
    void shouldKeepControlCharactersInTheWord() {
        assertAll(
                () -> assertNotEquals("ZM", MockEngine.initials("\u001CZoë Müller\u001C")),
                () -> assertEquals("\u001CM", MockEngine.initials("\u001CZoë Müller\u001C")),
                () -> assertEquals("ZM", MockEngine.initials(" Zoë Müller ")));
    }
}
