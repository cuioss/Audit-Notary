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

import org.jspecify.annotations.Nullable;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicReference;

/**
 * The clock of the test server: it stands still at the instant it was set to. A clock of another zone made from it
 * ({@link #withZone}) is moved with it.
 */
final class MovableClock extends Clock {

    private final Instant start;
    private final ZoneId zone;
    private final AtomicReference<Instant> now;

    /**
     * @param start the instant the clock stands at until it is moved
     * @param zone  the zone
     */
    MovableClock(Instant start, ZoneId zone) {
        this(start, zone, new AtomicReference<>(start));
    }

    private MovableClock(Instant start, ZoneId zone, AtomicReference<Instant> now) {
        this.start = start;
        this.zone = zone;
        this.now = now;
    }

    /**
     * @param instant the instant the clock stands at from now on
     */
    void move(Instant instant) {
        now.set(instant);
    }

    /** Puts the clock back to its first instant. */
    void reset() {
        now.set(start);
    }

    @Override
    public ZoneId getZone() {
        return zone;
    }

    @Override
    public Clock withZone(ZoneId other) {
        return new MovableClock(start, other, now);
    }

    @Override
    public Instant instant() {
        return now.get();
    }

    /** Two clocks are equal when they are moved together and have the same zone. */
    @Override
    public boolean equals(@Nullable Object other) {
        return other instanceof MovableClock clock && now == clock.now && zone.equals(clock.zone);
    }

    @Override
    public int hashCode() {
        return 31 * System.identityHashCode(now) + zone.hashCode();
    }
}
