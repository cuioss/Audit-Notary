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

import de.cuioss.git.document.core.JGitRepositoryOperations;
import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.store.BinaryContent;
import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.Ulid;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.service.RepositoryService;
import de.cuioss.notary.audit.service.RepositoryState;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Measures what the reset of the repositories costs between two tests: a seed of 200 documents with 3 revisions each
 * in two repositories of the test server, written through {@code git-store}, is changed by a save in each, put back by
 * {@link TestRepositories#reset} and read again through the writers of the application. The test writes the durations
 * to {@value #RESULT} and asserts that the data is back; it sets no limit on a duration, which depends on the machine.
 * <p>
 * The seed takes about two minutes, so the test runs on demand only, with {@code -D}{@value #SWITCH}{@code =true}
 * (README.adoc, The Reset Measurement).
 */
@EnabledIfSystemProperty(named = ResetMeasurementTest.SWITCH, matches = "true")
@QuarkusTest
@DisplayName("The reset of seeded repositories: the data is back, and the time is measured")
class ResetMeasurementTest {

    /** The system property that turns the measurement on. */
    static final String SWITCH = "audit-notary.reset-measurement";

    /** The file of the measurements, below {@code target}. */
    static final String RESULT = "reset-measurement.txt";

    private static final int DOCUMENTS = 200;
    private static final int REVISIONS = 3;
    private static final int RESETS = 21;
    /** The aliases of the two repositories and a key of the placement map in each. */
    private static final String FIRST = "samm-assessments";
    private static final String FIRST_ELEMENT = "samm";
    private static final String SECOND = "isms-core";
    private static final String SECOND_ELEMENT = "isms";

    @Inject
    TestRepositories repositories;

    @Inject
    RepositoryService service;

    @Inject
    AuditNotaryConfiguration configuration;

    @Inject
    Clock clock;

    @Test
    @DisplayName("200 documents with 3 revisions in two repositories: a save is undone by the reset")
    void seedChangeResetRead(@TempDir Path data) throws Exception {
        service.refresh();
        var collection = new DocumentCollection("notes", DocumentCollection.Kind.PER_DOCUMENT);
        try (var one = seeder(FIRST, data); var two = seeder(SECOND, data)) {
            long seedStarted = System.nanoTime();
            List<DocumentKey> keys = new ArrayList<>();
            for (int index = 0; index < DOCUMENTS; index++) {
                var key = new DocumentKey(collection, Ulid.next());
                keys.add(key);
                for (int revision = 1; revision <= REVISIONS; revision++) {
                    (index % 2 == 0 ? one : two).save(key, content(index, revision));
                }
            }
            long seedMillis = (System.nanoTime() - seedStarted) / 1_000_000;
            repositories.keep(FIRST);
            repositories.keep(SECOND);
            service.refresh();
            var first = service.writer(FIRST_ELEMENT).orElseThrow();
            var second = service.writer(SECOND_ELEMENT).orElseThrow();
            var changed = keys.getFirst();
            var changedInSecond = keys.get(1);

            List<Long> micros = new ArrayList<>();
            for (int round = 0; round < RESETS; round++) {
                var text = "changed in round " + round;
                one.refresh();
                two.refresh();
                one.save(changed, text);
                two.save(changedInSecond, text);
                assertTrue(first.fetch().isOk());
                assertTrue(second.fetch().isOk());
                assertEquals(text, read(first, changed));
                assertEquals(text, read(second, changedInSecond));

                long started = System.nanoTime();
                repositories.reset(service, configuration);
                micros.add((System.nanoTime() - started) / 1_000);

                assertEquals(content(0, REVISIONS), read(first, changed));
                assertEquals(content(1, REVISIONS), read(second, changedInSecond));
            }

            var log = new JGitRepositoryOperations(RemotePolicy.localOnly())
                    .log(service.gitDirectory(FIRST).orElseThrow(), StoreReferences.target(changed), 10);
            assertEquals(1 + REVISIONS, Objects.requireNonNull(log.value()).size(),
                    "the document has its revisions on top of the first commit of the repository");
            List<Long> sorted = micros.stream().sorted().toList();
            String result = String.format(Locale.ROOT,
                    "documents=%d revisions=%d repositories=%d changed=2 seed_ms=%d resets=%d reset_median_ms=%.1f reset_min_ms=%.1f reset_max_ms=%.1f%n",
                    DOCUMENTS, REVISIONS, service.states().size(), seedMillis, RESETS, sorted.get(RESETS / 2) / 1000.0,
                    sorted.getFirst() / 1000.0, sorted.getLast() / 1000.0);
            Files.createDirectories(Path.of("target"));
            Files.writeString(Path.of("target", RESULT), result);
            assertEquals(service.states().stream().map(state -> new RepositoryState(state.alias(), true, true)).toList(),
                    service.states());
        }
    }

    private SeedWriter seeder(String alias, Path data) {
        return SeedWriter.open(repositories.remote(alias), data.resolve(alias + ".git"), repositories.keys(), clock);
    }

    private static String content(int index, int revision) {
        return "document " + index + ", revision " + revision;
    }

    private static String read(StoreWriter writer, DocumentKey key) throws IOException {
        var opened = writer.binaries().open(key, SeedWriter.path(key), StoreReferences.target(key));
        assertTrue(opened.isOk(), opened::detail);
        try (BinaryContent content = Objects.requireNonNull(opened.value())) {
            return new String(content.stream().readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
