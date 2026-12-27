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
package de.cuioss.notary.audit;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;
import jakarta.inject.Singleton;

import java.time.Clock;

/**
 * Provides the one clock of the application: every bean that needs the time takes it from here, so that the time of a
 * session, a login transaction and, later, a document is read in one place. In production it is the system clock in
 * UTC.
 */
@ApplicationScoped
public class ClockProducer {

    /**
     * @return the system clock in UTC
     */
    @Produces
    // @Singleton, not @ApplicationScoped: the clock is a type of the JDK and is used directly, without a client proxy.
    @Singleton
    public Clock clock() {
        return Clock.systemUTC();
    }
}
