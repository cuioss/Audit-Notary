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

import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Period;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnableTestLogger
@DisplayName("ConfigurationLoader: audit-notary.yaml and the boot rules (AUN-CONF-1, AUN-CONF-2)")
class ConfigurationLoaderTest {

    private static final String VALID = """
            repositories:
              - alias: samm-assessments
                remote: https://git.example.org/security/samm.git
                confidentiality: restricted
                retention: P10Y
                credential-ref: file:/run/secrets/git/token
              - alias: directory
                remote: file:/srv/git/directory.git
                confidentiality: strongly-restricted
                retention: unlimited
            rights:
              assessors:
                - repository: samm-assessments
                  actions: [read, edit]
              catalog-admins:
                - repository: directory
                  actions: [administer-catalogs]
            oidc:
              issuer: ${IDP_ISSUER:-https://idp.example.org/realms/audit-notary}
              client-id: ${CLIENT_ID}
              client-credential-ref: file:/run/secrets/oidc/client-secret
            web:
              origin: https://audit-notary.example.org
            content-language: en
            categories: [{id: samm}, {id: threat-models}, {id: incident-reports}, {id: isms}]
            """;

    private final ConfigurationLoader loader = new ConfigurationLoader(Map.of("CLIENT_ID", "audit-notary-web")::get);

    @TempDir
    private Path directory;

    private ConfigurationResult validate(String text) throws IOException {
        return validate(text, loader);
    }

    private ConfigurationResult validate(String text, ConfigurationLoader reader) throws IOException {
        ExampleConfiguration.copyTo(directory);
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), text);
        return reader.read(directory);
    }

    private static boolean hasViolation(ConfigurationResult result, String pointer, ViolationCode code) {
        return result.violations().stream().anyMatch(violation -> ConfigurationLoader.FILE_NAME.equals(violation.file())
                && violation.pointer().equals(pointer) && violation.code() == code);
    }

    @Test
    @DisplayName("reads a valid configuration with placeholders and defaults")
    void valid() throws Exception {
        var result = validate(VALID);

        assertTrue(result.isValid(), result.violations().toString());
        var configuration = result.configuration();
        assertNotNull(configuration);
        assertEquals(2, configuration.repositories().size());
        assertEquals(Period.ofYears(10), configuration.repositories().getFirst().retention());
        assertNull(configuration.repositories().get(1).retention());
        assertTrue(configuration.repositories().get(1).isLocal());
        assertEquals("https://idp.example.org/realms/audit-notary", configuration.oidc().issuer());
        assertEquals("audit-notary-web", configuration.oidc().clientId());
        assertEquals("groups", configuration.oidc().groupsClaim());
        assertEquals(Duration.ofMinutes(30), configuration.web().idleTimeout());
        assertEquals(Duration.ofHours(8), configuration.web().maxLifetime());
        assertEquals("https://audit-notary.example.org", configuration.web().originHeaderValue());
        assertEquals(Duration.ofMinutes(5), configuration.fetchInterval());
        assertEquals(Set.of(Action.ADMINISTER_CATALOGS),
                configuration.rights().get("catalog-admins").getFirst().actions());
    }

    @Test
    @DisplayName("writes the own origin as the browser sends it: lower case, without the default port")
    void originForm() throws Exception {
        var result = validate(VALID.replace("origin: https://audit-notary.example.org",
                "origin: HTTPS://Audit-Notary.Example.org:443"));

        assertTrue(result.isValid(), result.violations().toString());
        assertEquals("https://audit-notary.example.org", result.configuration().web().originHeaderValue());
        var custom = validate(VALID.replace("origin: https://audit-notary.example.org", "origin: https://Example.org:8443"));
        assertEquals("https://example.org:8443", custom.configuration().web().originHeaderValue());
        var ipv6 = validate(VALID.replace("origin: https://audit-notary.example.org",
                "origin: 'https://[0:0:0:0:0:0:0:1]:443'"));
        assertEquals("https://[::1]", ipv6.configuration().web().originHeaderValue());
    }

    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({"[0:0:0:0:0:0:0:1],[::1]", "[2001:DB8:0:0:1:0:0:1],[2001:db8::1:0:0:1]",
            "[2001:db8:0:1:1:1:1:1],[2001:db8:0:1:1:1:1:1]", "[::],[::]", "[1:0:0:0:0:0:0:0],[1::]",
            "[0:0:1:0:0:0:2:3],[0:0:1::2:3]", "[::ffff:192.0.2.1],[::ffff:c000:201]", "Example.ORG,example.org",
            "192.0.2.1,192.0.2.1"})
    @DisplayName("writes a host as the browser serializes it (URL Standard, IPv6 serializer)")
    void browserHost(String host, String expected) {
        assertEquals(expected, WebSettings.browserHost(host));
    }

    @Test
    @DisplayName("an unresolved placeholder without default is a violation")
    void unresolvedPlaceholder() throws Exception {
        var result = validate(VALID, new ConfigurationLoader(_ -> null));

        assertFalse(result.isValid());
        assertTrue(hasViolation(result, "/oidc/client-id", ViolationCode.PLACEHOLDER));
        assertTrue(result.violations().stream().anyMatch(violation -> violation.rule().contains("${CLIENT_ID}")));
    }

    @Nested
    @DisplayName("refuses")
    class Refusals {

        @ParameterizedTest(name = "{0}")
        @CsvSource(delimiter = '|', value = {
                "an alias outside [a-z0-9-]|alias: samm-assessments|alias: Samm_Assessments|/repositories/0/alias|PATTERN",
                "a second repository with one alias|alias: directory|alias: samm-assessments|/repositories/1/alias|DUPLICATE_ALIAS",
                "an ssh remote|remote: https://git.example.org/security/samm.git|remote: ssh://git@x/y.git|/repositories/0/remote|PATTERN",
                "an unknown confidentiality|confidentiality: restricted|confidentiality: secret|/repositories/0/confidentiality|ENUM",
                "a retention that is no period|retention: P10Y|retention: ten years|/repositories/0/retention|PERIOD",
                "an https remote without credential|credential-ref: file:/run/secrets/git/token|credential-ref:|/repositories/0/credential-ref|REQUIRED",
                "a secret value instead of a reference|credential-ref: file:/run/secrets/git/token|credential-ref: hunter2|/repositories/0/credential-ref|PATTERN",
                "a right on an unknown repository|- repository: samm-assessments|- repository: nowhere|/rights/assessors/0/repository|REFERENCE_NOT_FOUND",
                "an unknown action|actions: [read, edit]|actions: [read, delete]|/rights/assessors/0/actions/1|ENUM",
                "an action with a space|actions: [read, edit]|actions: [read, \" edit\"]|/rights/assessors/0/actions/1|ENUM",
                "an issuer that is no https URI|issuer: ${IDP_ISSUER:-https://idp.example.org/realms/audit-notary}|issuer: http://idp|/oidc/issuer|PATTERN",
                "an origin with a path|origin: https://audit-notary.example.org|origin: https://audit-notary.example.org/app|/web/origin|PATTERN",
                "a vault reference before the Vault adapter|client-credential-ref: file:/run/secrets/oidc/client-secret|client-credential-ref: vault:secret/audit-notary/oidc|/oidc/client-credential-ref|PATTERN",
                "a placeholder that names no environment variable|client-id: ${CLIENT_ID}|client-id: ${client.id}|/oidc/client-id|PLACEHOLDER",
                "a fetch interval that is no duration|web:|fetch: {interval: PT0S}~web:|/fetch/interval|PERIOD",
                "a fetch that is no mapping|web:|fetch: soon~web:|/fetch|TYPE"})
        void rule(String name, String original, String replacement, String pointer, ViolationCode code) throws Exception {
            assertTrue(VALID.contains(original), name);

            var result = validate(VALID.replace(original, replacement.replace('~', '\n')));

            assertFalse(result.isValid(), name);
            assertTrue(hasViolation(result, pointer, code), name + ": " + result.violations());
        }

        @Test
        @DisplayName("a document without the required sections, naming each")
        void missingSections() throws Exception {
            var result = validate("fetch:\n  interval: nonsense\n");

            assertFalse(result.isValid());
            for (String key : new String[]{"/repositories", "/rights", "/oidc", "/web", "/content-language"}) {
                assertTrue(hasViolation(result, key, ViolationCode.REQUIRED), key + ": " + result.violations());
            }
            assertTrue(hasViolation(result, "/fetch/interval", ViolationCode.PERIOD), result.violations().toString());
        }

        @Test
        @DisplayName("an idle timeout longer than the session lifetime")
        void idleLongerThanLifetime() throws Exception {
            var result = validate(VALID.replace("content-language:",
                    "  session:\n    idle-timeout: PT9H\n    max-lifetime: PT8H\ncontent-language:"));

            assertTrue(hasViolation(result, "/web/session/idle-timeout", ViolationCode.SESSION_LIFETIME));
        }

        @Test
        @DisplayName("a document that is no mapping")
        void noMapping() throws Exception {
            assertTrue(hasViolation(validate("- just\n- a list\n"), "", ViolationCode.TYPE));
            assertTrue(hasViolation(validate("# nothing\n"), "", ViolationCode.TYPE));
        }

        @ParameterizedTest(name = "{0}")
        @CsvSource(delimiter = '|', value = {
                "no list of repositories|repositories:|ignored:|/repositories REQUIRED",
                "repositories that are no list|repositories:|repositories: none~ignored:|/repositories TYPE",
                "a repository that is left out|confidentiality: restricted|confidentiality: secret|/repositories/0/confidentiality ENUM"})
        @DisplayName("once what cannot be read, and not the rights that name it")
        void rightsOfUnreadableRepositories(String name, String original, String replacement, String expected)
                throws Exception {
            assertTrue(VALID.contains(original), name);

            var result = validate(VALID.replace(original, replacement.replace('~', '\n')));

            assertEquals(List.of(expected), result.violations().stream()
                    .map(violation -> violation.pointer() + " " + violation.code()).toList(), name);
        }

        @Test
        @DisplayName("lists that are empty or hold no mapping")
        void lists() throws Exception {
            var empty = validate("repositories: []\nrights: {a: [{repository: x, actions: []}]}\n");
            assertTrue(hasViolation(empty, "/repositories", ViolationCode.MIN_ITEMS));
            assertTrue(hasViolation(empty, "/rights/a/0/actions", ViolationCode.MIN_ITEMS));
            var scalars = validate("repositories: [x]\nrights: {a: [x]}\noidc: x\nweb: x\n");
            for (String pointer : new String[]{"/repositories/0", "/rights/a/0", "/oidc", "/web"}) {
                assertTrue(hasViolation(scalars, pointer, ViolationCode.TYPE), pointer + ": " + scalars.violations());
            }
        }
    }

    @Nested
    @DisplayName("loads from a directory")
    class Loading {

        @Test
        @DisplayName("and logs one ERROR record per violation")
        void logsViolations() throws Exception {
            Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), "repositories: []\n");

            var result = loader.load(directory);

            assertFalse(result.isValid());
            LogAsserts.assertLogMessagePresentContaining(TestLogLevel.ERROR,
                    "AUDIT-NOTARY-200: Invalid configuration at audit-notary.yaml#/repositories: must be a non-empty list (MIN_ITEMS)");
        }

        @Test
        @DisplayName("reports a missing file and invalid YAML")
        void missingAndBroken() throws Exception {
            assertTrue(hasViolation(loader.load(directory), "", ViolationCode.FILE_NOT_FOUND));
            Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), "a: [unclosed\n");
            assertTrue(hasViolation(loader.load(directory), "", ViolationCode.SYNTAX));
        }

        @Test
        @DisplayName("and logs the loaded configuration")
        void logsSuccess() throws Exception {
            ExampleConfiguration.copyTo(directory);
            Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), VALID);

            assertTrue(loader.load(directory).isValid());
            LogAsserts.assertLogMessagePresentContaining(TestLogLevel.INFO, "AUDIT-NOTARY-1");
        }
    }
}
