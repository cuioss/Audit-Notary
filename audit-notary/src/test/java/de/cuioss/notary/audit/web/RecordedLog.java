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

import org.jboss.logmanager.formatters.PatternFormatter;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.TimeUnit;
import java.util.logging.Handler;
import java.util.logging.Level;
import java.util.logging.LogRecord;
import java.util.logging.Logger;

/**
 * Collects the records of every logger from {@link #open(Level)} to {@link #close()}, each as the text a log file holds:
 * level, logger, message and stack trace. The HTTP client of the tests is left out.
 */
final class RecordedLog extends Handler implements AutoCloseable {

    /** The HTTP client of REST Assured logs the addresses the tests ask for in the same process. */
    private static final String TEST_CLIENT = "org.apache.http.";

    private final PatternFormatter formatter = new PatternFormatter("%p %c %s%e");
    private final List<String> records = new CopyOnWriteArrayList<>();
    private final Logger root = Logger.getLogger("");
    private final Level previous = root.getLevel();

    private RecordedLog(Level level) {
        setLevel(Level.ALL);
        root.setLevel(level);
        root.addHandler(this);
    }

    static RecordedLog open(Level level) {
        return new RecordedLog(level);
    }

    /**
     * @param part a text
     * @return the records that hold it
     */
    List<String> holding(String part) {
        return records.stream().filter(entry -> entry.contains(part)).toList();
    }

    /**
     * Waits for a record that is written after the client has its answer.
     *
     * @param part a text
     * @return the records that hold it; empty after ten seconds without one
     */
    synchronized List<String> awaitHolding(String part) throws InterruptedException {
        var deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10);
        while (holding(part).isEmpty() && System.nanoTime() < deadline) {
            wait(100);
        }
        return holding(part);
    }

    @Override
    public synchronized void publish(LogRecord entry) {
        if (!String.valueOf(entry.getLoggerName()).startsWith(TEST_CLIENT)) {
            records.add(formatter.format(entry));
            notifyAll();
        }
    }

    @Override
    public void flush() {
        // Nothing is buffered.
    }

    @Override
    public void close() {
        root.removeHandler(this);
        root.setLevel(previous);
    }
}
