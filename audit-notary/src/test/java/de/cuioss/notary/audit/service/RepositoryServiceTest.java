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
package de.cuioss.notary.audit.service;

import de.cuioss.git.document.core.GitTreeEdit;
import de.cuioss.git.document.store.Attestation;
import de.cuioss.git.document.store.Caller;
import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.DraftQuery;
import de.cuioss.git.document.store.FileSigningKeySource;
import de.cuioss.git.document.store.PersonDirectory;
import de.cuioss.git.document.store.SaveResult;
import de.cuioss.git.document.store.StoreOutcome;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.Ulid;
import de.cuioss.git.document.store.VerifySignatures;
import de.cuioss.git.document.testing.HermeticGitConfiguration;
import de.cuioss.git.document.testing.LocalRemote;
import de.cuioss.git.document.testing.Remote;
import de.cuioss.notary.audit.SigningKeyFiles;
import de.cuioss.notary.audit.config.PlacementMap.Place;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.notary.audit.service.RepositoryService.ServiceResult;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import io.quarkus.runtime.ShutdownEvent;
import org.easymock.EasyMock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnableTestLogger
@HermeticGitConfiguration
@DisplayName("RepositoryService: local copies, fetch and readiness (AUN-CONF-2, AUN-OPS-2, AUN-GEN-6)")
class RepositoryServiceTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-11-26T10:00:00Z"), ZoneOffset.UTC);
    private static final Map<String, List<Place>> TWO_IN_ONE = Map.of(
            "samm", List.of(new Place("samm", "samm", null)), "isms", List.of(new Place("samm", "isms", null)));

    @TempDir
    private Path keyDirectory;

    /** The service over one repository that holds two content elements. */
    private ServiceResult<RepositoryService> create(Path remote, Path data) {
        return RepositoryService.create(StoreFixtures.configuration(List.of(local("samm", "file:" + remote)),
                TWO_IN_ONE, StoreSettings.DEFAULTS, SigningKeyFiles.in(keyDirectory).keys()), data, CLOCK);
    }

    /** What a writer answers to a read, {@code UNAVAILABLE} once it is closed. */
    private static Object answer(StoreWriter writer) {
        return writer.draftFinder().find(DraftQuery.of("p-alex")).outcome();
    }

    private static RepositorySettings local(String alias, String remote) {
        return new RepositorySettings(alias, remote, "restricted", null, null);
    }

    private static RepositorySettings https(String alias, String remote) {
        return new RepositorySettings(alias, remote, "restricted", null, "file:/run/secrets/git");
    }

    @Test
    @DisplayName("clones a local remote, stays present when the remote vanishes and reports the failed fetch")
    void cloneFetchDegrade(@Remote LocalRemote remote, @TempDir Path data) throws Exception {
        var remoteDir = Path.of(remote.uri().getPath());
        var created = create(remoteDir, data);
        var service = created.value();
        assertNotNull(service, created.detail());
        assertFalse(service.allPresent());

        service.refresh();

        assertTrue(service.allPresent());
        assertFalse(service.degraded());
        assertTrue(Files.isDirectory(service.gitDirectory("samm").orElseThrow()));
        assertTrue(service.gitDirectory("other").isEmpty(), "an alias that is not configured has no directory");
        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.INFO, "AUDIT-NOTARY-2");

        deleteTree(remoteDir);
        service.refresh();

        assertTrue(service.allPresent(), "a failed fetch keeps the local copy");
        assertTrue(service.degraded());
        assertEquals(List.of(new RepositoryState("samm", true, false)), service.states());
        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.WARN, "AUDIT-NOTARY-100");

        var restarted = create(remoteDir, data).value();
        assertNotNull(restarted);
        service.close();
        restarted.refresh();
        assertEquals(List.of(new RepositoryState("samm", true, false)), restarted.states(),
                "a copy kept on the volume is present at once but fetch-UP only after a fetch succeeds");
        restarted.close();
    }

    @Test
    @DisplayName("starts from its clones without the remote, reports degraded, and recovers when the remote is back")
    void recovers(@Remote LocalRemote remote, @TempDir Path data, @TempDir Path aside) throws Exception {
        var remoteDir = Path.of(remote.uri().getPath());
        try (var first = create(remoteDir, data).value()) {
            assertNotNull(first);
            first.refresh();
        }
        var moved = aside.resolve("moved.git");
        Files.move(remoteDir, moved);
        try (var service = create(remoteDir, data).value()) {
            assertNotNull(service);

            service.refresh();
            assertTrue(service.allPresent());
            assertTrue(service.degraded());
            assertTrue(service.writer("samm").isPresent(), "the clone is open for writing");

            Files.move(moved, remoteDir);
            service.refresh();
            assertEquals(List.of(new RepositoryState("samm", true, true)), service.states());
            assertFalse(service.degraded());
        }
    }

    @Test
    @DisplayName("opens one writer per entry over one clone, and a repository that could not be opened later")
    void writers(@Remote LocalRemote remote, @TempDir Path data, @TempDir Path aside) throws Exception {
        var remoteDir = Path.of(remote.uri().getPath());
        var moved = aside.resolve("moved.git");
        Files.move(remoteDir, moved);
        var service = create(remoteDir, data).value();
        assertNotNull(service);
        service.refresh();
        assertTrue(service.writer("samm").isEmpty());

        Files.move(moved, remoteDir);
        service.refresh();

        assertEquals("samm", service.writer("samm").map(StoreWriter::entry).orElseThrow().path());
        assertEquals("isms", service.writer("isms").map(StoreWriter::entry).orElseThrow().path());
        assertTrue(service.writer("threat-models").isEmpty(), "the placement map has no such entry");
        assertEquals(List.of(new RepositoryState("samm", true, true)), service.states());

        var writer = service.writer("samm").orElseThrow();
        assertEquals(StoreOutcome.OK, answer(writer));
        service.close();
        assertTrue(service.writer("samm").isEmpty());
        assertEquals(StoreOutcome.UNAVAILABLE, answer(writer), "the writer is closed");
    }

    @Test
    @DisplayName("a closed service opens nothing")
    void closed(@Remote LocalRemote remote, @TempDir Path data) {
        var service = create(Path.of(remote.uri().getPath()), data).value();
        assertNotNull(service);

        service.close();
        service.refresh();

        assertEquals(List.of(new RepositoryState("samm", false, false)), service.states());
        assertFalse(Files.exists(service.gitDirectory("samm").orElseThrow()));
    }

    @Test
    @DisplayName("the shutdown of the application closes the writers")
    void shutdown(@Remote LocalRemote remote, @TempDir Path data) {
        var lifecycle = new RepositoryLifecycle(StoreFixtures.configuration(
                List.of(local("samm", "file:" + Path.of(remote.uri().getPath()))), TWO_IN_ONE, StoreSettings.DEFAULTS,
                SigningKeyFiles.in(keyDirectory).keys()), data.toString(), CLOCK);
        var service = lifecycle.repositoryService();
        service.refresh();
        var writer = service.writer("samm").orElseThrow();

        lifecycle.onStop(new ShutdownEvent());

        assertEquals(StoreOutcome.UNAVAILABLE, answer(writer));
    }

    @Test
    @DisplayName("refuses the clone of another remote until the configuration names the remote of the clone again")
    void changedRemote(@Remote LocalRemote remote, @TempDir Path data, @TempDir Path aside) throws Exception {
        var remoteDir = Path.of(remote.uri().getPath());
        try (var first = create(remoteDir, data).value()) {
            assertNotNull(first);
            first.refresh();
        }
        try (var moved = create(aside.resolve("other.git"), data).value()) {
            assertNotNull(moved);
            moved.refresh();
            assertFalse(moved.allPresent());
            LogAsserts.assertLogMessagePresentContaining(TestLogLevel.WARN,
                    "clone: remote does not match the registry");
        }
        try (var back = create(remoteDir, data).value()) {
            assertNotNull(back);
            back.refresh();
            assertTrue(back.allPresent());
        }
    }

    @Test
    @DisplayName("saves through each writer of one clone, and the allowed signers accept the commits in the remote")
    void savesSigned(@Remote LocalRemote remote, @TempDir Path data) {
        var remoteDir = Path.of(remote.uri().getPath());
        var files = SigningKeyFiles.in(keyDirectory);
        PersonDirectory persons = EasyMock.createNiceMock(PersonDirectory.class);
        EasyMock.expect(persons.pseudonym("idp", "alex")).andReturn(StoreResult.ok("p-alex")).anyTimes();
        EasyMock.replay(persons);
        var created = RepositoryService.create(StoreFixtures.configuration(List.of(local("samm", "file:" + remoteDir)),
                        TWO_IN_ONE, StoreSettings.DEFAULTS, files.keys()), data, CLOCK,
                _ -> StoreResult.ok(new StoreProviders(new FileSigningKeySource(), persons, null)));
        try (var service = created.value()) {
            assertNotNull(service, created.detail());
            service.refresh();

            for (String element : List.of("samm", "isms")) {
                var reference = save(service.writer(element).orElseThrow(), element);

                assertEquals(VerifySignatures.VERIFIED, verify(remoteDir, files.allowedSigners(), reference), element);
                assertEquals(VerifySignatures.UNVERIFIED, verify(remoteDir, files.anchorSigners(), reference),
                        "another key does not verify it");
            }
        }
    }

    private static String save(StoreWriter writer, String element) {
        var caller = Caller.of("idp", "alex");
        var key = new DocumentKey(new DocumentCollection("notes", DocumentCollection.Kind.PER_DOCUMENT, element),
                Ulid.next());
        var draft = writer.draft(caller, key, List.<GitTreeEdit>of(new GitTreeEdit.Put(
                        key.collection().directory() + "/" + key.id() + ".txt", element.getBytes(StandardCharsets.UTF_8))),
                "Draft");
        assertTrue(draft.isOk(), draft::detail);
        assertInstanceOf(SaveResult.Saved.class, writer.save(caller, Attestation.empty(), key, Map.of(), "Save"));
        return StoreReferences.target(key);
    }

    private static int verify(Path repository, Path allowedSigners, String reference) {
        var output = new PrintStream(new ByteArrayOutputStream(), true, StandardCharsets.UTF_8);
        return VerifySignatures.run(new String[]{repository.toString(), allowedSigners.toString(), reference}, output,
                output);
    }

    @Test
    @DisplayName("keeps an unreachable repository absent and tries again")
    void unreachable(@TempDir Path data) {
        var service = create(data.resolve("nowhere.git"), data).value();
        assertNotNull(service);

        service.refresh();

        assertFalse(service.allPresent());
        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.WARN, "AUDIT-NOTARY-101");
    }

    @Test
    @DisplayName("admits local remotes and one https origin, and refuses a second origin")
    void policy() {
        assertTrue(RepositoryService.remotePolicy(List.of(local("a", "file:/x"))).isPresent());
        assertTrue(RepositoryService.remotePolicy(
                List.of(https("a", "https://git.example.org/a.git"), https("b", "https://git.example.org/b.git")))
                .isPresent());
        assertTrue(RepositoryService.remotePolicy(
                List.of(https("a", "https://git.example.org/a.git"), https("b", "https://other.example.org/b.git")))
                .isEmpty());
        assertNotNull(RepositoryService.create(StoreFixtures.withoutKeys(List.of(
                        https("a", "https://git.example.org/a.git"), https("b", "https://other.example.org/b.git"))),
                Path.of("target"), CLOCK).detail());
    }

    @Test
    @DisplayName("hands file: remotes to the library as absolute paths")
    void libraryRemote() {
        assertEquals(Path.of("/srv/x.git").toString(),
                RepositoryService.libraryRemote(local("x", "file:///srv/x.git")));
        assertEquals(Path.of("rel.git").toAbsolutePath().toString(),
                RepositoryService.libraryRemote(local("x", "file:rel.git")));
        assertEquals("https://git.example.org/a.git",
                RepositoryService.libraryRemote(https("a", "https://git.example.org/a.git")));
    }

    @Test
    @DisplayName("a failing refresh is logged and does not end the periodic fetch")
    void refreshSafely() {
        RepositoryService service = EasyMock.createMock(RepositoryService.class);
        service.refresh();
        EasyMock.expectLastCall().andThrow(new IllegalStateException("broken"));
        EasyMock.replay(service);

        RepositoryLifecycle.refreshSafely(service);

        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.WARN, "AUDIT-NOTARY-105");
        EasyMock.verify(service);
    }

    private static void deleteTree(Path root) throws IOException {
        try (Stream<Path> paths = Files.walk(root)) {
            for (Path path : paths.sorted(Comparator.reverseOrder()).toList()) {
                Files.delete(path);
            }
        }
    }
}
