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

import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.Ulid;
import de.cuioss.git.document.store.VerifySignatures;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.service.RepositoryService;
import de.cuioss.notary.audit.service.RepositoryState;
import io.quarkus.test.junit.QuarkusTest;
import jakarta.inject.Inject;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.storage.file.FileRepositoryBuilder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.HashMap;
import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@QuarkusTest
@DisplayName("The repositories of the test server: made at the start, put back by a switch of the scenario (AUN-TEST-1)")
class TestRepositoriesTest {

    /** A repository that takes the new incident reports, and the one of the year before, which takes none. */
    private static final String CURRENT = "isms-incidents-2026";
    private static final String EARLIER = "isms-incidents-2025";
    private static final String DRAFT = StoreReferences.DRAFTS + "p-test/notes/one";

    @Inject
    TestRepositories repositories;

    @Inject
    RepositoryService service;

    @Inject
    AuditNotaryConfiguration configuration;

    @Inject
    Clock clock;

    @TempDir
    Path directory;

    @BeforeEach
    void open() {
        // The refresh of the start runs in the background; this one waits for it.
        service.refresh();
    }

    private static Map<String, String> references(Path gitDirectory) throws IOException {
        try (Repository repository = new FileRepositoryBuilder().setGitDir(gitDirectory.toFile()).setBare().build()) {
            Map<String, String> references = new HashMap<>();
            repository.getRefDatabase().getRefs()
                    .forEach(reference -> references.put(reference.getName(), reference.getObjectId().name()));
            return references;
        }
    }

    /** Leaves a draft in the clone, where the store keeps the drafts alone. */
    private static void draft(Path clone) throws IOException {
        try (Repository repository = new FileRepositoryBuilder().setGitDir(clone.toFile()).setBare().build()) {
            var update = repository.updateRef(DRAFT);
            update.setNewObjectId(repository.resolve(StoreReferences.MAIN));
            update.update();
        }
    }

    private static void switchScenario() {
        given().contentType("application/json").body(Map.of("scenario", "workshop")).post("/mock/scenario").then()
                .statusCode(200);
    }

    @Test
    @DisplayName("the application has every repository of the configuration open, and its first commit is signed")
    void everyRepository() {
        assertEquals(configuration.repositories().stream()
                .map(repository -> new RepositoryState(repository.alias(), true, true)).toList(), service.states());
        assertFalse(configuration.repositories().isEmpty());
        var output = new PrintStream(PrintStream.nullOutputStream(), true, StandardCharsets.UTF_8);
        for (var repository : configuration.repositories()) {
            assertEquals(VerifySignatures.VERIFIED, VerifySignatures.run(
                            new String[]{repositories.remote(repository.alias()).toString(),
                                    repositories.keys().allowedSigners().toString(), StoreReferences.MAIN}, output, output),
                    repository.alias());
        }
    }

    @Test
    @DisplayName("a switch of the scenario undoes a change of a repository, in the remote and in the clone")
    void reset() throws Exception {
        for (String alias : new String[]{CURRENT, EARLIER}) {
            switchScenario();
            var remote = repositories.remote(alias);
            var clone = service.gitDirectory(alias).orElseThrow();
            var remoteBefore = references(remote);
            var cloneBefore = references(clone);
            var key = new DocumentKey(new DocumentCollection("notes", DocumentCollection.Kind.PER_DOCUMENT),
                    Ulid.next());
            var main = new DocumentKey(new DocumentCollection("seed", DocumentCollection.Kind.MAIN), "second");
            try (var writer = SeedWriter.open(remote, directory.resolve(alias), repositories.keys(), clock)) {
                writer.save(key, "a new document");
                writer.save(main, "a change of main");
            }
            service.refresh();
            assertTrue(references(clone).containsKey(StoreReferences.target(key)), "the application has the change");
            assertNotEquals(cloneBefore.get(StoreReferences.MAIN), references(clone).get(StoreReferences.MAIN));
            draft(clone);
            assertTrue(references(clone).containsKey(DRAFT));

            switchScenario();

            assertEquals(remoteBefore, references(remote), alias);
            assertEquals(cloneBefore, references(clone), alias);
            assertNull(references(clone).get(StoreReferences.target(key)));
        }
    }

    /** The one of the year before comes first in the configuration, and only the current one has a writer to fetch. */
    @ParameterizedTest
    @CsvSource({EARLIER + "," + CURRENT, CURRENT + "," + EARLIER})
    @DisplayName("a repository that could not be fetched is named, the others are put back, the next switch fetches it")
    void failedFetch(String failing, String other) throws Exception {
        switchScenario();
        var seeds = new HashMap<String, Map<String, String>>();
        for (String alias : new String[]{failing, other}) {
            seeds.put(alias, references(service.gitDirectory(alias).orElseThrow()));
            try (var writer = SeedWriter.open(repositories.remote(alias), directory.resolve(alias), repositories.keys(),
                         clock)) {
                writer.save(new DocumentKey(new DocumentCollection("seed", DocumentCollection.Kind.MAIN), "second"),
                        "a change of main");
            }
        }
        service.refresh();
        var clone = service.gitDirectory(failing).orElseThrow();
        var lock = Files.createFile(clone.resolve(StoreReferences.MAIN + ".lock"));

        try {
            var failure = assertThrows(IllegalStateException.class, () -> repositories.reset(service, configuration));

            assertEquals(seeds.get(other), references(service.gitDirectory(other).orElseThrow()));
            assertNotEquals(seeds.get(failing), references(clone));
            assertEquals("The application did not fetch the repositories [" + failing + "]", failure.getMessage());
        } finally {
            Files.delete(lock);
        }
        switchScenario();

        assertEquals(seeds.get(failing), references(clone));
        assertFalse(service.degraded(), "the recovery is recorded");
    }

    @Test
    @DisplayName("a second server on the same data directory is refused before it removes anything")
    void sameDirectory() throws Exception {
        var remote = repositories.remote(CURRENT);
        var before = references(remote);
        var data = remote.getParent().getParent();

        assertThrows(IllegalStateException.class, () -> new TestRepositories(data));

        assertEquals(before, references(remote));
    }

    @Test
    @DisplayName("the data directory is free again when its server has ended")
    void releasedDirectory() {
        var data = directory.resolve("data");
        new TestRepositories(data).release();
        var next = new TestRepositories(data);

        assertTrue(Files.exists(next.keys().signingKey()));
        next.release();
    }
}
