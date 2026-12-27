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
import de.cuioss.git.document.core.RepositoryOperations;
import de.cuioss.git.document.store.Attestation;
import de.cuioss.git.document.store.BinaryContent;
import de.cuioss.git.document.store.Caller;
import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.PersonDirectory;
import de.cuioss.git.document.store.PersonEntry;
import de.cuioss.git.document.store.PersonQuery;
import de.cuioss.git.document.store.SaveResult;
import de.cuioss.git.document.store.SigningKeySource;
import de.cuioss.git.document.store.StoreConfiguration;
import de.cuioss.git.document.store.StoreOutcome;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.TechnicalUser;
import de.cuioss.git.document.store.Ulid;
import de.cuioss.git.document.testing.HermeticGitConfiguration;
import de.cuioss.git.document.testing.LocalRemote;
import de.cuioss.git.document.testing.Remote;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.Ref;
import org.eclipse.jgit.lib.RefUpdate;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.transport.UsernamePasswordCredentialsProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Measures what it costs to put fixed data back between two tests once the documents of the test server are real: a
 * seed of 200 documents with 3 revisions each in two local bare repositories, written through {@code git-store}, is
 * changed by a save, put back and read again. The reset moves the branches of the remote back to the commits of the
 * seed and lets the clone fetch. The test writes the durations to {@value #RESULT} and asserts that the data is back;
 * it sets no limit on a duration, which depends on the machine.
 * <p>
 * The seed takes about two minutes, so the test runs on demand only, with {@code -D}{@value #SWITCH}{@code =true}
 * (README.adoc, The Reset Measurement).
 */
@EnabledIfSystemProperty(named = ResetMeasurementTest.SWITCH, matches = "true")
@HermeticGitConfiguration
@DisplayName("The reset of seeded repositories: the data is back, and the time is measured")
class ResetMeasurementTest {

    /** The system property that turns the measurement on. */
    static final String SWITCH = "audit-notary.reset-measurement";

    /** The file of the measurements, below {@code target}. */
    static final String RESULT = "reset-measurement.txt";

    private static final int DOCUMENTS = 200;
    private static final int REVISIONS = 3;
    private static final int RESETS = 21;
    private static final RemotePolicy POLICY = RemotePolicy.localOnly();
    private static final DocumentCollection NOTES = new DocumentCollection("notes",
            DocumentCollection.Kind.PER_DOCUMENT);
    private static final Caller CALLER = Caller.of("test-server", "seeder");

    @Test
    @DisplayName("200 documents with 3 revisions in two repositories: a save is undone by the reset")
    void seedChangeResetRead(@Remote LocalRemote first, @Remote LocalRemote second, @TempDir Path data)
            throws IOException {
        var operations = new JGitRepositoryOperations(POLICY);
        var providers = new StoreProviders(new Signer(), new Persons(), null);
        try (var one = open("first", first, data, providers, operations);
                var two = open("second", second, data, providers, operations)) {
            long seedStarted = System.nanoTime();
            List<DocumentKey> keys = new ArrayList<>();
            for (int index = 0; index < DOCUMENTS; index++) {
                var key = new DocumentKey(NOTES, Ulid.next());
                keys.add(key);
                for (int revision = 1; revision <= REVISIONS; revision++) {
                    save(index % 2 == 0 ? one : two, key, content(index, revision));
                }
            }
            long seedMillis = (System.nanoTime() - seedStarted) / 1_000_000;
            Map<String, ObjectId> seedOfFirst = heads(first.repository());
            Map<String, ObjectId> seedOfSecond = heads(second.repository());
            var changed = keys.getFirst();
            var changedInSecond = keys.get(1);

            List<Long> micros = new ArrayList<>();
            for (int round = 0; round < RESETS; round++) {
                save(one, changed, "changed in round " + round);
                save(two, changedInSecond, "changed in round " + round);
                assertEquals("changed in round " + round, read(one, changed));

                long started = System.nanoTime();
                reset(first.repository(), seedOfFirst);
                reset(second.repository(), seedOfSecond);
                assertTrue(one.fetch().isOk());
                assertTrue(two.fetch().isOk());
                micros.add((System.nanoTime() - started) / 1_000);

                assertEquals(content(0, REVISIONS), read(one, changed));
                assertEquals(content(1, REVISIONS), read(two, changedInSecond));
            }

            var log = operations.log(data.resolve("first.git"), StoreReferences.target(changed), 10);
            assertEquals(REVISIONS, Objects.requireNonNull(log.value()).size(), "the document has its revisions");
            assertEquals(content(DOCUMENTS - 1, REVISIONS), read(two, keys.getLast()));
            List<Long> sorted = micros.stream().sorted().toList();
            String result = String.format(Locale.ROOT,
                    "documents=%d revisions=%d repositories=2 seed_ms=%d resets=%d reset_median_ms=%.1f reset_min_ms=%.1f reset_max_ms=%.1f%n",
                    DOCUMENTS, REVISIONS, seedMillis, RESETS, sorted.get(RESETS / 2) / 1000.0, sorted.getFirst() / 1000.0,
                    sorted.getLast() / 1000.0);
            Files.createDirectories(Path.of("target"));
            Files.writeString(Path.of("target", RESULT), result);
        }
    }

    private static String content(int index, int revision) {
        return "document " + index + ", revision " + revision;
    }

    private static StoreWriter open(String alias, LocalRemote remote, Path data, StoreProviders providers,
            RepositoryOperations operations) {
        Map<String, Object> tree = Map.of("save", Map.of("max-attempts", 3), "drafts", Map.of("expiry", "P30D"),
                "fetch", Map.of("interval", "PT5M"), "signing", Map.of("key", "test"));
        var configuration = StoreConfiguration.from(tree, POLICY);
        assertTrue(configuration.isOk(), configuration::detail);
        var user = new TechnicalUser("test-server", null, new UsernamePasswordCredentialsProvider("user", "none"));
        var opened = StoreWriter.open(new StoreRepository(alias, remote.uri().toString(), "internal", null),
                data.resolve(alias + ".git"), user, Objects.requireNonNull(configuration.value()), List.of(NOTES),
                providers, operations, Clock.systemUTC());
        assertTrue(opened.isOk(), opened::detail);
        return Objects.requireNonNull(opened.value());
    }

    private static String path(DocumentKey key) {
        return key.collection().directory() + "/" + key.id() + ".txt";
    }

    private static void save(StoreWriter writer, DocumentKey key, String content) {
        var draft = writer.draft(CALLER, key,
                List.<GitTreeEdit> of(new GitTreeEdit.Put(path(key), content.getBytes(StandardCharsets.UTF_8))),
                "Draft");
        assertTrue(draft.isOk(), draft::detail);
        assertInstanceOf(SaveResult.Saved.class,
                writer.save(CALLER, Attestation.empty(), key, Map.of(), "Save: " + content));
    }

    private static String read(StoreWriter writer, DocumentKey key) throws IOException {
        var opened = writer.binaries().open(key, path(key), StoreReferences.target(key));
        assertTrue(opened.isOk(), opened::detail);
        try (BinaryContent content = Objects.requireNonNull(opened.value())) {
            return new String(content.stream().readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static Map<String, ObjectId> heads(Repository remote) throws IOException {
        Map<String, ObjectId> heads = new HashMap<>();
        for (Ref ref : remote.getRefDatabase().getRefsByPrefix(Constants.R_HEADS)) {
            heads.put(ref.getName(), ref.getObjectId());
        }
        return heads;
    }

    /** Moves every branch of the remote back to its commit of the seed, and deletes a branch the seed does not have. */
    private static void reset(Repository remote, Map<String, ObjectId> seed) throws IOException {
        for (Ref ref : remote.getRefDatabase().getRefsByPrefix(Constants.R_HEADS)) {
            ObjectId wanted = seed.get(ref.getName());
            if (!ref.getObjectId().equals(wanted)) {
                RefUpdate update = remote.updateRef(ref.getName());
                update.setForceUpdate(true);
                if (wanted == null) {
                    update.delete();
                } else {
                    update.setNewObjectId(wanted);
                    update.update();
                }
            }
        }
    }

    /** Signs the commits with an Ed25519 key made for the test. */
    private static final class Signer implements SigningKeySource {

        private static final String ALGORITHM = "Ed25519";
        private static final int KEY_BYTES = 32;

        private final KeyPair pair;

        Signer() {
            try {
                pair = KeyPairGenerator.getInstance(ALGORITHM).generateKeyPair();
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        public String id() {
            return "test";
        }

        @Override
        public StoreResult<byte[]> sign(String keyReference, byte[] data) {
            try {
                var signature = Signature.getInstance(ALGORITHM);
                signature.initSign(pair.getPrivate());
                signature.update(data);
                return StoreResult.ok(signature.sign());
            } catch (GeneralSecurityException _) {
                return StoreResult.of(StoreOutcome.REFUSED, "signing failed");
            }
        }

        @Override
        public StoreResult<String> publicKey(String keyReference) {
            // The encoded public key ends with its 32 key bytes; the line is the one of an OpenSSH public key.
            byte[] encoded = pair.getPublic().getEncoded();
            byte[] type = "ssh-ed25519".getBytes(StandardCharsets.US_ASCII);
            byte[] blob = ByteBuffer.allocate(4 + type.length + 4 + KEY_BYTES).putInt(type.length).put(type)
                    .putInt(KEY_BYTES).put(encoded, encoded.length - KEY_BYTES, KEY_BYTES).array();
            return StoreResult.ok("ssh-ed25519 " + Base64.getEncoder().encodeToString(blob));
        }
    }

    /** A person directory that takes the subject for the pseudonym. */
    private static final class Persons implements PersonDirectory {

        @Override
        public String id() {
            return "test";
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
