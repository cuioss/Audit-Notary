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
package de.cuioss.notary.audit.testserver;

import de.cuioss.tools.logging.LogRecord;
import de.cuioss.tools.logging.LogRecordModel;
import lombok.experimental.UtilityClass;

/**
 * The {@link LogRecord} holder of the test server. Identifiers carry the prefix {@value #PREFIX} and follow the CUI
 * ranges: INFO 1-99, WARN 100-199, ERROR 200-299. The catalogue is {@code test-server/doc/LogMessages.adoc}. No record
 * carries a session id or an anti-CSRF token.
 */
@UtilityClass
public final class TestServerLogMessages {

    /** The prefix of every identifier of the test server. */
    public static final String PREFIX = "TEST_SERVER";

    /** Messages at level INFO. */
    @UtilityClass
    public static final class INFO {

        /** The test server answers: the scenario reference, the timing and the origin of the web app. */
        public static final LogRecord STARTED = LogRecordModel.builder()
                .template("Test server listening with scenario %s, timing %s, for the web app at %s")
                .prefix(PREFIX)
                .identifier(1)
                .build();
    }

    /** Messages at level WARN. */
    @UtilityClass
    public static final class WARN {

        /** A request matched no row of the answers: the method and the path. */
        public static final LogRecord NO_ROW = LogRecordModel.builder()
                .template("No row of answers.txt for %s %s")
                .prefix(PREFIX)
                .identifier(100)
                .build();
    }

    /** Messages at level ERROR. */
    @UtilityClass
    public static final class ERROR {

        /** A scripted answer failed: the method and the path. */
        public static final LogRecord SCRIPTED_ANSWER_FAILED = LogRecordModel.builder()
                .template("The scripted answer of %s %s failed")
                .prefix(PREFIX)
                .identifier(200)
                .build();
    }
}
