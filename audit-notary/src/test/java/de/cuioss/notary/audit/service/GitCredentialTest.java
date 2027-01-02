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

import de.cuioss.notary.audit.SigningKeyFiles;
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.ConfigurationProducer;
import de.cuioss.notary.audit.config.ExampleConfiguration;
import de.cuioss.notary.audit.config.InvalidConfigurationException;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.notary.audit.config.ViolationCode;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.TestLoggerFactory;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import io.smallrye.config.SmallRyeConfigBuilder;
import org.eclipse.jgit.transport.CredentialItem;
import org.eclipse.jgit.transport.URIish;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnableTestLogger
@DisplayName("The Git credential: one line of a file, which no text repeats (AUN-AUTH-5, AUN-CONF-3)")
class GitCredentialTest {

    private static final String USER = "release-bot";
    private static final String TOKEN = "hunter2:with-a-colon";

    @TempDir
    private Path directory;
    private Path file;

    @BeforeEach
    void file() {
        file = directory.resolve("git-credential");
    }

    private GitCredential.Reading read(String content) throws Exception {
        Files.writeString(file, content);
        return GitCredential.read("file:" + file);
    }

    /** The producer of the configuration with an {@code https} remote and the credential in {@link #file}. */
    private ConfigurationProducer producer(Map<String, String> changed) throws Exception {
        ExampleConfiguration.copyTo(directory);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME),
                "remote: file:target/test-remotes/samm-assessments.git", "remote: https://git.example.org/a.git");
        var settings = new HashMap<>(SigningKeyFiles.in(directory.resolve("keys")).settings());
        settings.putAll(changed);
        return new ConfigurationProducer(directory.toString(), new LibraryRepositoryRules(), new LibraryKeyRules(),
                new SmallRyeConfigBuilder().withDefaultValues(settings).build());
    }

    private void assertNothingLogged() {
        for (var logged : List.copyOf(TestLoggerFactory.getTestHandler().getRecords())) {
            assertFalse(logged.getMessage().contains("hunter2") || logged.getMessage().contains(USER)
                    || logged.getMessage().contains(file.toString()), logged.getMessage());
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "\n", "\r\n"})
    @DisplayName("takes the user name up to the first colon and the token behind it, without the end of the line")
    void account(String lineEnd) throws Exception {
        var credential = read(USER + ":" + TOKEN + lineEnd).credential();

        assertNotNull(credential);
        var user = new CredentialItem.Username();
        var password = new CredentialItem.Password();
        assertTrue(credential.supports(user, password));
        assertTrue(credential.get(new URIish("https://git.example.org/a.git"), user, password));
        assertEquals(USER, user.getValue());
        assertArrayEquals(TOKEN.toCharArray(), password.getValue());
        assertFalse(credential.isInteractive());
        assertEquals("GitCredential", credential.toString());
    }

    @Test
    @DisplayName("without a reference there is no credential to send")
    void none() throws Exception {
        var credential = GitCredential.read(null).credential();

        assertSame(GitCredential.NONE, credential);
        assertNotNull(credential);
        var user = new CredentialItem.Username();
        assertFalse(credential.supports(user));
        assertFalse(credential.get(new URIish("https://git.example.org/a.git"), user));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "\n", "hunter2", ":hunter2", "release-bot:", "release-bot:\n", " :hunter2",
            "release-bot: hunter2", "release-bot:hunter2 ", " release-bot:hunter2", "release-bot:hunter2\n\n",
            "release-bot:hunter2\nrelease-bot:hunter2\n", "\nrelease-bot:hunter2", "release-bot:hun\u0000ter2", "\uFEFFrelease-bot:hunter2",
            "release-bot:hunter2\u200B"})
    @DisplayName("refuses another content than one line with a user name and a token, and does not repeat it")
    void malformed(String content) throws Exception {
        var reading = read(content);

        assertNull(reading.credential());
        var violation = reading.violation();
        assertNotNull(violation);
        assertEquals(KeySettings.GIT_CREDENTIAL_REF, violation.place());
        assertEquals(ViolationCode.PATTERN, violation.code());
        assertEquals("names a file that does not hold one line <user name>:<token>", violation.rule());
    }

    @Test
    @DisplayName("refuses a file that is no UTF-8 text, a directory and a path that is none")
    void unreadableContent() throws Exception {
        Files.write(file, new byte[]{'a', ':', (byte) 0xff});

        assertEquals(ViolationCode.PATTERN, code("file:" + file));
        assertEquals(ViolationCode.FILE_NOT_FOUND, code("file:" + directory));
        assertEquals(ViolationCode.FILE_NOT_FOUND, code("file:a\u0000b"));
    }

    private static ViolationCode code(String reference) {
        var violation = GitCredential.read(reference).violation();
        assertNotNull(violation);
        return violation.code();
    }

    @Test
    @DisplayName("the start takes a usable credential")
    void start() throws Exception {
        Files.writeString(file, USER + ":" + TOKEN + "\n");
        var reference = "file:" + file;

        var configuration = producer(Map.of(KeySettings.GIT_CREDENTIAL_REF, reference)).configuration();

        assertEquals(reference, configuration.keys().gitCredentialRef());
        assertNothingLogged();
    }

    @Test
    @DisplayName("the start refuses an https remote without the setting and names it")
    void missing() throws Exception {
        var producer = producer(Map.of());

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at " + KeySettings.GIT_CREDENTIAL_REF + ": is required (REQUIRED)");
    }

    @Test
    @DisplayName("the start refuses a file that cannot be read, without its path")
    void unreadable() throws Exception {
        var producer = producer(Map.of(KeySettings.GIT_CREDENTIAL_REF, "file:" + file));

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "Invalid configuration at "
                + KeySettings.GIT_CREDENTIAL_REF + ": names a file that cannot be read (FILE_NOT_FOUND)");
        assertNothingLogged();
    }

    @ParameterizedTest
    @ValueSource(strings = {":hunter2", "release-bot:", "release-bot hunter2"})
    @DisplayName("the start refuses a content without a user name or a token, and no record holds it")
    void malformedAtTheStart(String content) throws Exception {
        Files.writeString(file, content);
        var producer = producer(Map.of(KeySettings.GIT_CREDENTIAL_REF, "file:" + file));

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at " + KeySettings.GIT_CREDENTIAL_REF + ": names a file that does not hold");
        assertNothingLogged();
    }

    @Test
    @DisplayName("the repositories are refused when the file has changed since the start read it")
    void changedSinceTheStart() {
        var signing = SigningKeyFiles.in(directory.resolve("keys")).keys();
        var keys = new KeySettings(signing.signingKeyRef(), signing.allowedSigners(), signing.anchorKeyRef(),
                signing.anchorAllowedSigners(), "file:" + file);
        var created = RepositoryService.create(StoreFixtures.configuration(
                List.of(new RepositorySettings("samm", "https://git.example.org/a.git", "restricted", null)), Map.of(),
                StoreSettings.DEFAULTS, keys), directory, Clock.systemUTC());

        assertNull(created.value());
        assertEquals(KeySettings.GIT_CREDENTIAL_REF + " names a file that cannot be read", created.detail());
    }
}
