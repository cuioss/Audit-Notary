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
package de.cuioss.notary.audit.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("ViolationCode: the codes of the register (rest-api.adoc, The Codes of a Violation)")
class ViolationCodeTest {

    private static String register() throws IOException {
        var text = Files.readString(Path.of("../doc/specification/rest-api.adoc"));
        var start = text.indexOf("[#_configuration_codes]");
        return text.substring(start, text.indexOf("[#_content_requests]", start));
    }

    @ParameterizedTest
    @EnumSource
    @DisplayName("each is a row of the register with its severity")
    void row(ViolationCode code) throws Exception {
        var row = Pattern.compile("^\\|[^|]*`" + code + "`[^|]*\\|[^|]*\\|`(\\w+)`$", Pattern.MULTILINE).matcher(register());

        assertTrue(row.find(), "the register has no row for " + code);
        assertEquals(code.severity().name().toLowerCase(Locale.ROOT), row.group(1));
    }
}
