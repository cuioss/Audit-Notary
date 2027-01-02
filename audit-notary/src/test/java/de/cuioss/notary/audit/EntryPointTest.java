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
package de.cuioss.notary.audit;

import de.cuioss.notary.audit.config.ExampleConfiguration;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.net.ServerSocket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

@EnableTestLogger
@DisplayName("The command-line modes of the binary (AUN-OPS-1, AUN-CONF-1)")
class EntryPointTest {

    private static final Path MODELS = Path.of("src/main/resources/META-INF/audit-notary/samm/models/v2.2.0");

    /** The service level; the files it names do not exist, and the offline validation does not read them. */
    private static final Map<String, String> ENVIRONMENT = Map.of(
            "AUDIT_NOTARY_SIGNING_KEY_REF", "file:/run/secrets/signing-key",
            "AUDIT_NOTARY_SIGNING_ALLOWED_SIGNERS", "/run/secrets/allowed-signers",
            "AUDIT_NOTARY_ANCHOR_SIGNED_KEY_REF", "file:/run/secrets/anchor-key",
            "AUDIT_NOTARY_ANCHOR_SIGNED_ALLOWED_SIGNERS", "/run/secrets/anchor-allowed-signers",
            "AUDIT_NOTARY_GIT_CREDENTIAL_REF", "file:/run/secrets/git-credential");

    @Test
    @DisplayName("--validate-config answers 1 without a signing key and names the setting")
    void validateSigningKey(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var environment = new HashMap<>(ENVIRONMENT);
        environment.remove("AUDIT_NOTARY_SIGNING_KEY_REF");

        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()},
                environment::get));
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at audit-notary.signing.key-ref: is required (REQUIRED)");
    }

    @Test
    @DisplayName("--validate-config asks for the Git credential with an https remote only, and does not read its file")
    void validateGitCredential(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var environment = new HashMap<>(ENVIRONMENT);
        environment.remove("AUDIT_NOTARY_GIT_CREDENTIAL_REF");
        String[] arguments = {ConfigValidation.FLAG, directory.toString()};
        assertEquals(0, ConfigValidation.run(arguments, environment::get), "every remote is a file: URL");

        ExampleConfiguration.replace(directory.resolve("audit-notary.yaml"),
                "remote: file:target/test-remotes/samm-assessments.git", "remote: https://git.example.org/a.git");

        assertEquals(0, ConfigValidation.run(arguments, ENVIRONMENT::get), "the file does not exist");
        assertEquals(1, ConfigValidation.run(arguments, environment::get));
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR,
                "Invalid configuration at audit-notary.git.credential-ref: is required (REQUIRED)");
    }

    @Test
    @DisplayName("--health-probe answers 0 for a listening port and 1 for a closed one")
    void healthProbe() throws Exception {
        int port;
        try (var server = new ServerSocket(0)) {
            port = server.getLocalPort();
            assertEquals(0, HealthProbe.probe(port));
        }
        assertEquals(1, HealthProbe.probe(port));
    }

    @Test
    @DisplayName("--validate-config answers 0, 1, or 2 without a directory")
    void validateConfig(@TempDir Path directory) throws Exception {
        assertEquals(2, ConfigValidation.run(new String[]{ConfigValidation.FLAG}, _ -> null));
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));
        ExampleConfiguration.copyTo(directory);
        assertEquals(0, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"two entries with one remote,https://git.example.org/a.git,directory,https://git.example.org/a,remote,DUPLICATE_REMOTE",
            "the alias catalogs,https://git.example.org/a.git,catalogs,https://git.example.org/b.git,alias,RESERVED_ALIAS",
            "two https origins,https://git.example.org/a.git,directory,https://other.example.org/b.git,remote,REMOTE_ORIGIN"})
    @DisplayName("--validate-config answers 1 for repositories the Git library refuses")
    void validateRepositories(String name, String first, String alias, String remote, String key, String code,
            @TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        ExampleConfiguration.replace(directory.resolve("audit-notary.yaml"),
                "    remote: file:target/test-remotes/samm-assessments.git\n", """
                    remote: %s
                    confidentiality: restricted
                    retention: unlimited
                  - alias: %s
                    remote: %s
                """.formatted(first, alias, remote));

        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get), name);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "AUDIT-NOTARY-200");
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "#/repositories/1/" + key + ": ");
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "(" + code + ")");
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "without placement|*|``|#/placement: |REQUIRED",
            "an unknown alias|samm|samm: {repository: nowhere}|#/placement/samm/repository: |REFERENCE_NOT_FOUND",
            "a missing element|isms|``|#/placement/isms: |ENTRY_MISSING",
            "an element the configuration does not have|+|nothing: {repository: samm-assessments}|#/placement/nothing: |UNKNOWN_CATEGORY",
            "overlapping paths|isms|isms: {repository: samm-assessments, path: samm/isms}|#/placement/isms: |PATH_OVERLAP",
            "a dated entry for catalogs|catalogs|catalogs: {repository: samm-assessments, path: catalogs, from: 2027-01-01}|#/placement/catalogs/from: |NO_ROLLOVER"})
    @DisplayName("--validate-config answers 1 for a wrong placement map, with the code at its pointer")
    void validatePlacement(String name, String key, String entry, String place, String code, @TempDir Path directory)
            throws Exception {
        ExampleConfiguration.copyTo(directory);
        ExampleConfiguration.place(directory.resolve("audit-notary.yaml"), key, "``".equals(entry) ? "" : "  " + entry + "\n");

        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get), name);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "AUDIT-NOTARY-200");
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, place);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "(" + code + ")");
    }

    @Test
    @DisplayName("--validate-config answers 0 for a warning and 1 for an error of a module file")
    void validateModuleFile(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var file = directory.resolve("modules/samm.yaml");
        ExampleConfiguration.replace(file, "icon: lens-samm", "icon: nothing");
        assertEquals(0, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));
        ExampleConfiguration.replace(file, "color: blue", "color: nothing");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));
    }

    @Test
    @DisplayName("--validate-config answers 1 for a misspelt label field and for a module file without its labels")
    void validateLabels(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var file = directory.resolve("modules/samm.yaml");
        ExampleConfiguration.replace(file, "  scope.subject:", "  scope.subjekt:");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));

        var text = Files.readString(file);
        Files.writeString(file, text.substring(0, text.indexOf("labels:")) + "labels: {}\n");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "a changed word in the original|en|you understand the|you know the|en.json#/functions/0/practices/0/streams/0/questions/0/text: |MODEL_ORIGINAL_CHANGED",
            "a missing id in a translation|de|\"id\": \"governance\",|``|de.json#/functions/0: |MODEL_STRUCTURE"})
    @DisplayName("--validate-config answers 1 for a wrong SAMM model file, with its place, and 0 without the translation")
    void validateSammModel(String name, String language, String original, String replacement, String place, String code,
            @TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var models = Files.createDirectories(directory.resolve("modules/samm/models/v2.2.0"));
        Files.copy(MODELS.resolve("en.json"), models.resolve("en.json"));
        assertEquals(0, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get));

        var file = models.resolve(language + ".json");
        Files.copy(MODELS.resolve(language + ".json"), file, StandardCopyOption.REPLACE_EXISTING);
        ExampleConfiguration.replace(file, original, "``".equals(replacement) ? "" : replacement);

        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, ENVIRONMENT::get), name);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, "modules/samm/models/v2.2.0/" + place);
        LogAsserts.assertLogMessagePresentContaining(TestLogLevel.ERROR, "(" + code + ")");
    }
}
