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

import de.cuioss.git.document.core.GitTreeEdit;
import de.cuioss.git.document.core.JGitRepositoryOperations;
import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.store.Attestation;
import de.cuioss.git.document.store.BinaryContent;
import de.cuioss.git.document.store.Caller;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.FileSigningKeySource;
import de.cuioss.git.document.store.PersonDirectory;
import de.cuioss.git.document.store.PersonEntry;
import de.cuioss.git.document.store.PersonQuery;
import de.cuioss.git.document.store.SaveResult;
import de.cuioss.git.document.store.StoreConfiguration;
import de.cuioss.git.document.store.StoreOutcome;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.TechnicalUser;
import org.eclipse.jgit.transport.UsernamePasswordCredentialsProvider;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Writes the data of the test server into a remote: a {@code git-store} writer with a clone of its own, beside the one
 * of the application, which signs with the same test key.
 */
final class SeedWriter implements AutoCloseable {

    private static final RemotePolicy POLICY = RemotePolicy.localOnly();
    private static final Caller CALLER = Caller.of("test-server", "seed");

    private final StoreWriter writer;

    private SeedWriter(StoreWriter writer) {
        this.writer = writer;
    }

    /**
     * @param remote the bare repository to write into
     * @param clone  the directory of the clone
     * @param keys   the test keys
     * @param clock  the clock of the commits
     * @return the writer
     * @throws IllegalStateException if the repository cannot be opened
     */
    static SeedWriter open(Path remote, Path clone, TestKeys keys, Clock clock) {
        var configuration = value(StoreConfiguration.from(Map.of("save", Map.of("max-attempts", 3),
                "drafts", Map.of("expiry", "P30D"), "fetch", Map.of("interval", "PT1H"),
                "signing", Map.of("key", keys.signingKey().toString())), POLICY));
        var user = new TechnicalUser("Audit Notary test server", null,
                new UsernamePasswordCredentialsProvider("none", "none"));
        return new SeedWriter(value(StoreWriter.open(
                new StoreRepository("seed", remote.toAbsolutePath().toString(), "internal", null), clone, user,
                configuration, List.of(), new StoreProviders(new FileSigningKeySource(), new Persons(), null),
                new JGitRepositoryOperations(POLICY), clock)));
    }

    /**
     * Reads what was changed in the remote by another writer, or put back.
     *
     * @throws IllegalStateException if the remote cannot be fetched
     */
    void refresh() {
        value(writer.fetch());
    }

    /**
     * Saves one text as a signed commit and pushes it.
     *
     * @param key  the document
     * @param text the content of its one file
     * @throws IllegalStateException if the save is refused
     */
    void save(DocumentKey key, String text) {
        value(writer.draft(CALLER, key,
                List.<GitTreeEdit>of(new GitTreeEdit.Put(path(key), text.getBytes(StandardCharsets.UTF_8))), "Seed"));
        var saved = writer.save(CALLER, Attestation.empty(), key, Map.of(), "Seed");
        if (!(saved instanceof SaveResult.Saved)) {
            throw new IllegalStateException("The seed was not saved: " + saved);
        }
    }

    /**
     * @param key a document
     * @return the path of its one file
     */
    static String path(DocumentKey key) {
        return key.collection().directory() + "/" + key.id() + ".txt";
    }

    @Override
    public void close() {
        writer.close();
    }

    /** The value of a result; the library names in its detail no content and no key. */
    static <V> V value(StoreResult<V> result) {
        var value = result.value();
        if (value == null) {
            throw new IllegalStateException("The seed cannot be written: " + result.outcome() + ", " + result.detail());
        }
        return value;
    }

    /** A person directory that takes the subject for the pseudonym: no person entry exists in the seed. */
    private static final class Persons implements PersonDirectory {

        @Override
        public String id() {
            return "test-server";
        }

        @Override
        public StoreResult<String> pseudonym(String authority, String subject) {
            return StoreResult.ok(subject);
        }

        @Override
        public StoreResult<PersonEntry> entry(String pseudonym) {
            return StoreResult.ok(new PersonEntry.FormerMember(pseudonym, Set.of()));
        }

        @Override
        public StoreResult<List<PersonEntry.Member>> find(PersonQuery query) {
            return StoreResult.ok(List.of());
        }

        @Override
        public StoreResult<BinaryContent> image(String pseudonym) {
            return StoreResult.of(StoreOutcome.UNAVAILABLE, "no images");
        }
    }
}
