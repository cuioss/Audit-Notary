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

import org.jspecify.annotations.Nullable;

import java.io.Serial;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Set;

/**
 * An exception as the log may hold it: the types and the stack traces of the exception and its causes, without their
 * texts. The text of an exception can repeat a value of the request, such as a name typed into a query parameter
 * (AUN-DP-5).
 */
final class LoggedFailure extends Exception {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * @param failure the exception to log
     */
    LoggedFailure(Throwable failure) {
        this(failure, Collections.newSetFromMap(new IdentityHashMap<>()));
    }

    private LoggedFailure(Throwable failure, Set<Throwable> seen) {
        super(failure.getClass().getName(), cause(failure, seen), false, true);
        setStackTrace(failure.getStackTrace());
    }

    /** The causes of an exception can form a circle; it ends at the first one seen before. */
    private static @Nullable LoggedFailure cause(Throwable failure, Set<Throwable> seen) {
        seen.add(failure);
        var cause = failure.getCause();
        return cause == null || seen.contains(cause) ? null : new LoggedFailure(cause, seen);
    }

    /**
     * @return the type of the exception it stands for
     */
    @Override
    public String toString() {
        return String.valueOf(getMessage());
    }
}
