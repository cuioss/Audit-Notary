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
import de.cuioss.notary.audit.config.StoreSettings;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import io.smallrye.config.SmallRyeConfigBuilder;
import org.eclipse.microprofile.config.Config;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

@EnableTestLogger
@DisplayName("The start and the signing keys: a key the Git library cannot use refuses it (AUN-CONF-3)")
class LibraryKeyRulesTest {

    private static final String SECRET = "hunter2-not-a-key";

    @TempDir
    private Path directory;
    private SigningKeyFiles files;

    @BeforeEach
    void keys() {
        files = SigningKeyFiles.in(directory.resolve("keys"));
    }

    private List<String> places(KeySettings keys) {
        return new LibraryKeyRules().unusable(keys, StoreSettings.DEFAULTS).stream()
                .map(violation -> violation.place() + " " + violation.code()).toList();
    }

    private ConfigurationProducer producer(Map<String, String> settings) throws Exception {
        ExampleConfiguration.copyTo(directory);
        Config config = new SmallRyeConfigBuilder().withDefaultValues(settings).build();
        return new ConfigurationProducer(directory.toString(), new LibraryRepositoryRules(), new LibraryKeyRules(),
                config);
    }

    @Test
    @DisplayName("takes usable keys")
    void usable() throws Exception {
        assertEquals(List.of(), places(files.keys()));
        assertEquals(files.keys(), producer(files.settings()).configuration().keys());
    }

    @Test
    @DisplayName("refuses the start without a signing key and names the setting")
    void missing() throws Exception {
        var settings = new HashMap<>(files.settings());
        settings.remove(KeySettings.SIGNING_KEY_REF);
        var producer = producer(settings);

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at " + KeySettings.SIGNING_KEY_REF + ": is required (REQUIRED)");
    }

    @Test
    @DisplayName("refuses the start with a signing key that cannot be read, without its path")
    void unreadable() throws Exception {
        Files.delete(files.signingKey());
        var producer = producer(files.settings());

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "Invalid configuration at "
                + KeySettings.SIGNING_KEY_REF + ": names a file that cannot be read (FILE_NOT_FOUND)");
        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, files.signingKey().toString());
    }

    @Test
    @DisplayName("refuses the start with a file that holds no key, without its content")
    void malformed() throws Exception {
        Files.writeString(files.signingKey(), SECRET);
        var producer = producer(files.settings());

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at " + KeySettings.SIGNING_KEY_REF + ": names a file the Git library cannot use");
        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, SECRET);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"allowed-signers,audit-notary.signing.allowed-signers",
            "anchor-key,audit-notary.anchor.signed-key-ref",
            "anchor-allowed-signers,audit-notary.anchor.signed-allowed-signers"})
    @DisplayName("names the setting of each other file, missing or malformed, and never its content")
    void otherFiles(String file, String setting) throws Exception {
        var path = directory.resolve("keys").resolve(file);
        Files.writeString(path, SECRET);
        var malformed = new LibraryKeyRules().unusable(files.keys(), StoreSettings.DEFAULTS);
        assertEquals(List.of(setting + " PATTERN"), places(files.keys()));
        assertFalse(malformed.getFirst().rule().contains(SECRET), malformed.toString());
        assertFalse(malformed.getFirst().rule().contains(path.toString()), malformed.toString());

        Files.delete(path);
        assertEquals(List.of(setting + " FILE_NOT_FOUND"), places(files.keys()));
    }

    @Test
    @DisplayName("refuses one key in two files")
    void sameKey() throws Exception {
        Files.copy(files.signingKey(), directory.resolve("copy"));
        var keys = new KeySettings(files.keys().signingKeyRef(), files.keys().allowedSigners(),
                "file:" + directory.resolve("copy"), files.keys().anchorAllowedSigners(), null);

        assertEquals(List.of(KeySettings.ANCHOR_KEY_REF + " PATTERN"), places(keys));
    }

    @Test
    @DisplayName("the refusal of the file and of the service level are reported together")
    void together() throws Exception {
        var producer = producer(Map.of());
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "interval: PT1H", "interval: no");

        assertThrows(InvalidConfigurationException.class, producer::configuration);
        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.ERROR, "the configuration has 5 violation(s)");
    }
}
