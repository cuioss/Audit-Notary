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

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("TokenSheriffConfigSourceFactory: Token Sheriff's keys from audit-notary.yaml")
class TokenSheriffConfigSourceFactoryTest {

    @Test
    @DisplayName("derives client and issuer keys and reads the client secret from its file")
    void derives(@TempDir Path directory) throws Exception {
        var secret = directory.resolve("client-secret");
        ExampleConfiguration.copyTo(directory);
        Files.writeString(secret, "s3cret\n");
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), ExampleConfiguration.LOGIN.formatted(secret));

        var keys = TokenSheriffConfigSourceFactory.derive(directory, _ -> null);

        assertEquals("https://idp.example.org/realms/audit-notary/", keys.get("sheriff.client.issuer"));
        assertEquals("audit-notary-web", keys.get("sheriff.client.client-id"));
        assertEquals("s3cret", keys.get("sheriff.client.client-secret"));
        assertEquals("https://audit-notary.example.org:8443/api/v1/auth/callback", keys.get("sheriff.client.redirect-uri"));
        assertEquals("https://idp.example.org/realms/audit-notary/.well-known/openid-configuration",
                keys.get("sheriff.token.issuers.auditnotary.jwks.http.well-known-url"));
        assertEquals("audit-notary-web", keys.get("sheriff.token.issuers.auditnotary.expected-client-id"));
        assertEquals("true", keys.get("sheriff.token.issuers.auditnotary.enabled"));
    }

    @Test
    @DisplayName("an explicit JWKS address replaces the well-known discovery")
    void jwksUrl() {
        var keys = new LinkedHashMap<String, String>();
        keys.put("sheriff.token.issuers.auditnotary.jwks.http.well-known-url", "https://idp/.well-known");

        TokenSheriffConfigSourceFactory.useJwksUrl(keys, "https://keycloak:8443/certs");

        assertEquals(Map.of("sheriff.token.issuers.auditnotary.jwks.http.url", "https://keycloak:8443/certs"),
                keys);
    }

    @Test
    @DisplayName("reads a secret file without one trailing line break and keeps every other character")
    void secretFile(@TempDir Path directory) throws Exception {
        var file = directory.resolve("secret");
        Files.writeString(file, " s3cret \n");
        assertEquals(" s3cret ", TokenSheriffConfigSourceFactory.readSecret("file:" + file).orElseThrow());
        assertEquals("s\n", TokenSheriffConfigSourceFactory.withoutTrailingLineBreak("s\n\r\n"));
        assertEquals("s", TokenSheriffConfigSourceFactory.withoutTrailingLineBreak("s\r"));
        assertEquals("s", TokenSheriffConfigSourceFactory.withoutTrailingLineBreak("s"));
    }

    @ParameterizedTest
    @CsvSource({"directory, samm-assessments", "catalogs, directory"})
    @DisplayName("derives the keys also when only the Git library refuses the repositories, which stops the boot later")
    void repositoriesTheLibraryRefuses(String alias, String remote, @TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "rights:", """
                  - alias: %s
                    remote: file:target/test-remotes/%s
                    confidentiality: restricted
                    retention: unlimited
                rights:""".formatted(alias, remote));

        assertEquals("audit-notary-web",
                TokenSheriffConfigSourceFactory.derive(directory, _ -> null).get("sheriff.client.client-id"));
    }

    @Test
    @DisplayName("derives nothing from a missing or invalid file, and no secret from a vault reference")
    void nothing(@TempDir Path directory) throws Exception {
        assertTrue(TokenSheriffConfigSourceFactory.derive(directory, _ -> null).isEmpty());
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), "rights: {}\n");
        assertTrue(TokenSheriffConfigSourceFactory.derive(directory, _ -> null).isEmpty());
        assertTrue(TokenSheriffConfigSourceFactory.readSecret("vault:secret/x").isEmpty());
        assertTrue(TokenSheriffConfigSourceFactory.readSecret("file:" + directory.resolve("absent")).isEmpty());
    }
}
