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

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

@DisplayName("The clock of the test server stands still and can be moved")
class MovableClockTest {

    private static final Instant START = Instant.parse("2026-11-26T10:00:00Z");
    private static final Instant LATER = Instant.parse("2027-01-01T00:00:00Z");

    @Test
    @DisplayName("a clock of another zone is moved and put back with it")
    void zone() {
        var clock = new MovableClock(START, ZoneOffset.UTC);
        var berlin = clock.withZone(ZoneId.of("Europe/Berlin"));

        clock.move(LATER);
        assertEquals(LATER, berlin.instant());
        assertEquals(ZoneId.of("Europe/Berlin"), berlin.getZone());
        assertEquals(ZoneOffset.UTC, clock.getZone());

        clock.reset();
        assertEquals(START, berlin.instant());
    }

    @Test
    @DisplayName("two clocks are equal when they are moved together and have the same zone")
    void equality() {
        var clock = new MovableClock(START, ZoneOffset.UTC);

        assertEquals(clock, clock.withZone(ZoneOffset.UTC));
        assertEquals(clock.hashCode(), clock.withZone(ZoneOffset.UTC).hashCode());
        assertNotEquals(clock, clock.withZone(ZoneId.of("Europe/Berlin")));
        assertNotEquals(clock, new MovableClock(START, ZoneOffset.UTC));
    }
}
