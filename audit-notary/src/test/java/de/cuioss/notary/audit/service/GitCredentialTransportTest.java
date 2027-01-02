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

import de.cuioss.git.document.store.FileSigningKeySource;
import de.cuioss.git.document.store.PersonDirectory;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.testing.HermeticGitConfiguration;
import de.cuioss.git.document.testing.LocalRemote;
import de.cuioss.git.document.testing.Remote;
import de.cuioss.notary.audit.SigningKeyFiles;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.PlacementMap.Place;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.TestLoggerFactory;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import org.easymock.EasyMock;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnableTestLogger
@HermeticGitConfiguration
@DisplayName("The Git credential reaches the fetch and the push of a remote that asks for it (AUN-AUTH-5)")
class GitCredentialTransportTest {

    private static final String USER = "release-bot";
    private static final String TOKEN = "hunter2";
    /** The HTTP client of the JDK logs the headers of a request at debug level; GitCredentialLogTest checks its cap. */
    private static final String JDK_HTTP_LOGGER = "sun.net.www.protocol.http";

    @TempDir
    private Path directory;
    @TempDir
    private Path data;
    @TempDir
    private Path otherData;

    private RepositoryService service(HttpsRemote remote, String content, Path data) throws Exception {
        var file = Files.writeString(directory.resolve("git-credential"), content);
        var keys = SigningKeyFiles.in(directory.resolve("keys")).keys();
        var settings = new KeySettings(keys.signingKeyRef(), keys.allowedSigners(), keys.anchorKeyRef(),
                keys.anchorAllowedSigners(), "file:" + file);
        PersonDirectory persons = EasyMock.createNiceMock(PersonDirectory.class);
        EasyMock.expect(persons.pseudonym("idp", "alex")).andReturn(StoreResult.ok("p-alex")).anyTimes();
        EasyMock.replay(persons);
        var created = RepositoryService.create(StoreFixtures.configuration(
                        List.of(new RepositorySettings("samm", remote.url(), "restricted", null)),
                        Map.of("samm", List.of(new Place("samm", "samm", null))), StoreSettings.DEFAULTS, settings), data,
                Clock.fixed(Instant.parse("2026-11-26T10:00:00Z"), ZoneOffset.UTC),
                _ -> StoreResult.ok(new StoreProviders(new FileSigningKeySource(), persons, null)));
        var service = created.value();
        assertNotNull(service, created.detail());
        return service;
    }

    private static void assertNothingLogged() {
        var encoded = Base64.getEncoder().encodeToString((USER + ":").getBytes(StandardCharsets.UTF_8)).substring(0, 15);
        for (var logged : List.copyOf(TestLoggerFactory.getTestHandler().getRecords())) {
            if (!String.valueOf(logged.getLoggerName()).startsWith(JDK_HTTP_LOGGER)) {
                var text = logged.getMessage() + Arrays.toString(logged.getParameters()) + logged.getThrown();
                assertFalse(text.contains(TOKEN) || text.contains(USER) || text.contains(encoded),
                        () -> logged.getLoggerName() + ": " + text);
            }
        }
    }

    @Test
    @DisplayName("clones, fetches and pushes with it")
    void accepted(@Remote LocalRemote bare) throws Exception {
        try (var remote = new HttpsRemote(Path.of(bare.uri().getPath()), USER + ":" + TOKEN, directory);
             var service = service(remote, USER + ":" + TOKEN + "\n", data);
             var later = service(remote, USER + ":" + TOKEN, otherData)) {
            service.refresh();

            assertEquals(List.of(new RepositoryState("samm", true, true)), service.states());
            assertFalse(remote.services().contains("git-receive-pack"), remote.services().toString());

            StoreFixtures.save(service.writer("samm").orElseThrow(), "samm");

            assertTrue(remote.services().contains("git-receive-pack"), remote.services().toString());
            assertFalse(remote.services().contains("git-upload-pack"), "the remote held nothing to fetch so far");

            later.refresh();

            assertEquals(List.of(new RepositoryState("samm", true, true)), later.states());
            assertTrue(remote.services().contains("git-upload-pack"), remote.services().toString());
            assertTrue(remote.refused().stream().allMatch("none"::equals), "the server asked, and nothing else was sent");
            assertNothingLogged();
        }
    }

    @Test
    @DisplayName("a credential the remote refuses leaves the repository absent, and no record holds it")
    void refused(@Remote LocalRemote bare) throws Exception {
        try (var remote = new HttpsRemote(Path.of(bare.uri().getPath()), USER + ":another", directory);
             var service = service(remote, USER + ":" + TOKEN, data)) {
            service.refresh();

            assertFalse(service.allPresent());
            assertEquals(List.of(), remote.services());
            assertTrue(remote.refused().contains("Basic " + Base64.getEncoder()
                    .encodeToString((USER + ":" + TOKEN).getBytes(StandardCharsets.UTF_8))), "the remote saw the credential");
            LogAsserts.assertLogMessagePresentContaining(TestLogLevel.WARN, "AUDIT-NOTARY-101");
            assertNothingLogged();
        }
    }
}
