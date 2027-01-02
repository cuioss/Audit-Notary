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
package de.cuioss.notary.audit.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Period;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The signing keys of the service level and the settings of the store (AUN-CONF-1, AUN-CONF-3)")
class ServiceLevelTest {

    private static final Map<String, String> SETTINGS = Map.of(KeySettings.SIGNING_KEY_REF, "file:/run/secrets/sign",
            KeySettings.ALLOWED_SIGNERS, "/run/secrets/signers", KeySettings.ANCHOR_KEY_REF, "file:/run/secrets/anchor",
            KeySettings.ANCHOR_ALLOWED_SIGNERS, "/run/secrets/anchor-signers");

    @TempDir
    private Path directory;

    private ConfigurationResult read(String sections, Map<String, String> settings) throws Exception {
        return read(sections, settings, KeyRules.UNREAD);
    }

    private ConfigurationResult read(String sections, Map<String, String> settings, KeyRules rules) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var file = directory.resolve(ConfigurationLoader.FILE_NAME);
        Files.writeString(file, Files.readString(file) + "\n" + sections);
        return new ConfigurationLoader(_ -> null, RepositoryRules.NONE,
                new ServiceLevel(name -> Optional.ofNullable(settings.get(name)), rules)).read(directory);
    }

    private static Map<String, String> with(String setting, String value) {
        var changed = new HashMap<>(SETTINGS);
        if (value == null) {
            changed.remove(setting);
        } else {
            changed.put(setting, value);
        }
        return changed;
    }

    private static List<String> places(ConfigurationResult result) {
        return result.violations().stream().map(violation -> violation.place() + " " + violation.code()).toList();
    }

    @Test
    @DisplayName("without the sections the defaults of the specification count")
    void defaults() throws Exception {
        var configuration = read("", SETTINGS).configuration();

        assertNotNull(configuration);
        assertEquals(new StoreSettings(3, Period.ofDays(30), StoreSettings.Anchoring.SIGNED, Duration.ofDays(1),
                Period.ofMonths(12)), configuration.store());
        assertEquals(new KeySettings("file:/run/secrets/sign", "/run/secrets/signers", "file:/run/secrets/anchor",
                "/run/secrets/anchor-signers", null), configuration.keys());
    }

    @Test
    @DisplayName("reads the sections; without an anchor no anchor key is asked for")
    void sections() throws Exception {
        var configuration = read("""
                save: {max-attempts: 20}
                drafts: {expiry: P2W}
                anchor: {provider: none, checkpoint-interval: PT12H}
                directory: {persons: {provider: git}, confirmation-interval: P6M}
                """, Map.of(KeySettings.SIGNING_KEY_REF, "file:/k", KeySettings.ALLOWED_SIGNERS, "/s"))
                .configuration();

        assertNotNull(configuration);
        assertEquals(new StoreSettings(20, Period.ofWeeks(2), StoreSettings.Anchoring.NONE, Duration.ofHours(12),
                Period.ofMonths(6)), configuration.store());
        assertEquals(new KeySettings("file:/k", "/s", null, null, null), configuration.keys());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "save: {max-attempts: 0}|/save/max-attempts|MINIMUM",
            "save: {max-attempts: 21}|/save/max-attempts|MAXIMUM",
            "save: {max-attempts: 2.5}|/save/max-attempts|TYPE",
            "save: {max-attempts: many}|/save/max-attempts|TYPE",
            "save: [3]|/save|TYPE",
            "drafts: {expiry: P0D}|/drafts/expiry|PERIOD",
            "drafts: {expiry: P-1D}|/drafts/expiry|PERIOD",
            "drafts: {expiry: P101Y}|/drafts/expiry|PERIOD",
            "drafts: {expiry: P2000000000Y}|/drafts/expiry|PERIOD",
            "drafts: {expiry: a month}|/drafts/expiry|PERIOD",
            "anchor: {provider: rfc3161}|/anchor/provider|ENUM",
            "anchor: {provider: paper}|/anchor/provider|ENUM",
            "anchor: {checkpoint-interval: PT0S}|/anchor/checkpoint-interval|PERIOD",
            "anchor: {checkpoint-interval: P36526D}|/anchor/checkpoint-interval|PERIOD",
            "directory: {persons: {provider: ldap}}|/directory/persons/provider|ENUM",
            "directory: {confirmation-interval: yearly}|/directory/confirmation-interval|PERIOD"})
    @DisplayName("refuses a value of a section at its place")
    void refusedSection(String section, String pointer, String code) throws Exception {
        assertEquals(List.of(ConfigurationLoader.FILE_NAME + "#" + pointer + " " + code),
                places(read(section, SETTINGS)));
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"5", "''", "[signed]"})
    @DisplayName("asks for no anchor key with an anchor provider that is no text")
    void unusableProvider(String provider) throws Exception {
        var settings = new HashMap<>(SETTINGS);
        settings.remove(KeySettings.ANCHOR_KEY_REF);
        settings.remove(KeySettings.ANCHOR_ALLOWED_SIGNERS);

        assertEquals(List.of(ConfigurationLoader.FILE_NAME + "#/anchor/provider TYPE"),
                places(read("anchor: {provider: " + provider + "}", settings)));
    }

    @ParameterizedTest(name = "{0} = {1}")
    @CsvSource(nullValues = "unset", value = {
            "audit-notary.signing.key-ref,unset,REQUIRED",
            "audit-notary.signing.key-ref,' ',REQUIRED",
            "audit-notary.signing.key-ref,hunter2,PATTERN",
            "audit-notary.signing.key-ref,file:,PATTERN",
            "audit-notary.signing.key-ref,kms:hunter2,PATTERN",
            "audit-notary.signing.allowed-signers,unset,REQUIRED",
            "audit-notary.anchor.signed-key-ref,unset,REQUIRED",
            "audit-notary.anchor.signed-key-ref,file:/run/secrets/sign,PATTERN",
            "audit-notary.anchor.signed-allowed-signers,unset,REQUIRED"})
    @DisplayName("refuses a setting by its name and never repeats its value")
    void refusedSetting(String setting, String value, String code) throws Exception {
        var result = read("", with(setting, value));

        assertEquals(List.of(setting + " " + code), places(result));
        assertFalse(result.violations().getFirst().rule().contains("hunter2"), result.violations().toString());
    }

    /** The service level read with an {@code https} repository in the configuration. */
    private ConfigurationResult readWithHttps(String remote, Map<String, String> settings) throws Exception {
        ExampleConfiguration.copyTo(directory);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME),
                "remote: file:target/test-remotes/samm-assessments.git", "remote: " + remote);
        return new ConfigurationLoader(_ -> null, RepositoryRules.NONE,
                new ServiceLevel(name -> Optional.ofNullable(settings.get(name)), KeyRules.UNREAD)).read(directory);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(nullValues = "unset", value = {"unset,REQUIRED", "' ',REQUIRED", "hunter2,PATTERN", "file:,PATTERN",
            "bot:hunter2,PATTERN", "vault:hunter2,PATTERN"})
    @DisplayName("with an https remote it refuses the Git credential by its name and never repeats its value")
    void refusedGitCredential(String value, String code) throws Exception {
        var result = readWithHttps("https://git.example.org/a.git", with(KeySettings.GIT_CREDENTIAL_REF, value));

        assertEquals(List.of(KeySettings.GIT_CREDENTIAL_REF + " " + code), places(result));
        assertFalse(result.violations().getFirst().rule().contains("hunter2"), result.violations().toString());
    }

    @Test
    @DisplayName("takes the Git credential with an https remote, and neither asks for it nor keeps it without one")
    void gitCredential() throws Exception {
        var settings = with(KeySettings.GIT_CREDENTIAL_REF, "file:/run/secrets/git");

        var https = readWithHttps("https://git.example.org/a.git", settings).configuration();
        assertNotNull(https);
        assertEquals("file:/run/secrets/git", https.keys().gitCredentialRef());
        var local = read("", settings).configuration();
        assertNotNull(local);
        assertNull(local.keys().gitCredentialRef());
    }

    @Test
    @DisplayName("asks for the Git credential also with an https remote that has a violation of its own")
    void gitCredentialOfARefusedRemote() throws Exception {
        assertEquals(List.of(ConfigurationLoader.FILE_NAME + "#/repositories/0/remote PLACEHOLDER",
                KeySettings.GIT_CREDENTIAL_REF + " REQUIRED"), places(readWithHttps("https://${HOST}/a.git", SETTINGS)));
    }

    @Test
    @DisplayName("the settings are checked beside a file that is missing, and every one is reported")
    void missingFile() {
        var result = new ConfigurationLoader(_ -> null, RepositoryRules.NONE,
                new ServiceLevel(_ -> Optional.empty(), KeyRules.UNREAD)).read(directory);

        assertTrue(places(result).containsAll(List.of(KeySettings.SIGNING_KEY_REF + " REQUIRED",
                KeySettings.ALLOWED_SIGNERS + " REQUIRED", KeySettings.ANCHOR_KEY_REF + " REQUIRED",
                KeySettings.ANCHOR_ALLOWED_SIGNERS + " REQUIRED")), places(result).toString());
    }

    @Test
    @DisplayName("what the files refuse is a violation, and they are read only for settings without one")
    void files() throws Exception {
        KeyRules refusing = (_, _) -> List.of(
                ServiceLevel.violation(KeySettings.SIGNING_KEY_REF, ViolationCode.FILE_NOT_FOUND, "unreadable"));

        assertEquals(List.of(KeySettings.SIGNING_KEY_REF + " FILE_NOT_FOUND"), places(read("", SETTINGS, refusing)));
        assertEquals(List.of(KeySettings.ALLOWED_SIGNERS + " REQUIRED"),
                places(read("", with(KeySettings.ALLOWED_SIGNERS, null), refusing)));
    }

    @Test
    @DisplayName("without Quarkus a setting is read from its variable")
    void variable() {
        assertEquals("AUDIT_NOTARY_SIGNING_KEY_REF", ServiceLevel.variable(KeySettings.SIGNING_KEY_REF));
        var level = ServiceLevel.ofProcess(Map.of("AUDIT_NOTARY_SIGNING_KEY_REF", "file:/k")::get, KeyRules.UNREAD);

        assertEquals(Optional.of("file:/k"), level.settings().apply(KeySettings.SIGNING_KEY_REF));
        assertEquals(Optional.empty(), level.settings().apply(KeySettings.ANCHOR_KEY_REF));
    }
}
