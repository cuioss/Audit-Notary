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

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The configuration directory of the tests, {@code src/test/resources/config}: valid, with the module files of the
 * examples of {@code doc/concepts/configurable-content.adoc}.
 */
public final class ExampleConfiguration {

    /** The directory. */
    public static final Path DIRECTORY = Path.of("src/test/resources/config");

    /**
     * An {@code audit-notary.yaml} with two {@code https} repositories, of which one holds every content element; it
     * needs the variable {@code CLIENT_ID}.
     */
    public static final String VALID = """
            repositories:
              - alias: samm-assessments
                remote: https://git.example.org/security/samm.git
                confidentiality: restricted
                retention: P10Y
                credential-ref: file:/run/secrets/git/token
              - alias: directory
                remote: https://git.example.org/security/directory.git
                confidentiality: strongly-restricted
                retention: unlimited
                credential-ref: file:/run/secrets/git/token
            placement:
              configuration: {repository: samm-assessments}
              catalogs: {repository: directory}
              persons: {repository: directory}
              samm: {repository: samm-assessments}
              threat-models: {repository: samm-assessments}
              incident-reports: {repository: samm-assessments}
              isms: {repository: samm-assessments}
            rights:
              assessors:
                - element: samm
                  actions: [read, edit]
              catalog-admins:
                - element: catalogs
                  actions: [administer-catalogs]
              category-admins:
                - element: configuration
                  actions: [administer-categories]
            oidc:
              issuer: ${IDP_ISSUER:-https://idp.example.org/realms/audit-notary}
              client-id: ${CLIENT_ID}
              client-credential-ref: file:/run/secrets/oidc/client-secret
            web:
              origin: https://audit-notary.example.org
            content-language: en
            categories: [{id: samm}, {id: threat-models}, {id: incident-reports}, {id: isms}]
            """;

    /** An {@code audit-notary.yaml} with a local repository; {@code %s} is the file of the client secret. */
    public static final String LOGIN = """
            repositories:
              - {alias: directory, remote: "file:/srv/directory.git", confidentiality: restricted, retention: unlimited}
            placement:
              configuration: {repository: directory}
              catalogs: {repository: directory}
              persons: {repository: directory}
              samm: {repository: directory}
              threat-models: {repository: directory}
              incident-reports: {repository: directory}
              isms: {repository: directory}
            rights: {}
            oidc:
              issuer: https://idp.example.org/realms/audit-notary/
              client-id: audit-notary-web
              client-credential-ref: file:%s
            web:
              origin: https://audit-notary.example.org:8443
            content-language: de
            categories: [{id: samm}, {id: threat-models}, {id: incident-reports}, {id: isms}]
            """;

    private ExampleConfiguration() {
        // utility
    }

    /**
     * @param target the directory that receives a copy of every file
     * @throws IOException if a file cannot be copied
     */
    public static void copyTo(Path target) throws IOException {
        try (var files = Files.walk(DIRECTORY)) {
            for (Path file : files.filter(Files::isRegularFile).toList()) {
                var copy = target.resolve(DIRECTORY.relativize(file).toString());
                Files.createDirectories(copy.getParent());
                Files.copy(file, copy, StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }

    /**
     * Replaces the first occurrence of a text of a file.
     *
     * @param file        the file
     * @param original    the text, which the file must hold
     * @param replacement the new text
     * @throws IOException if the file cannot be read or written
     */
    public static void replace(Path file, String original, String replacement) throws IOException {
        var text = Files.readString(file);
        var start = text.indexOf(original);
        assertTrue(start >= 0, () -> file + " does not hold: " + original);
        Files.writeString(file, text.substring(0, start) + replacement + text.substring(start + original.length()));
    }

    /**
     * Changes {@code placement} of the {@code audit-notary.yaml} of the directory.
     *
     * @param file  the file
     * @param key   the key of the entry to replace; {@code +} to add an entry, {@code *} to replace the whole key
     * @param entry the lines that take its place, each ending with a line feed; empty to remove it
     * @throws IOException if the file cannot be read or written
     */
    public static void place(Path file, String key, String entry) throws IOException {
        var text = Files.readString(file);
        var start = text.indexOf("placement:\n");
        var end = text.indexOf("oidc:", start);
        assertTrue(start >= 0 && end > start, () -> file + " has no placement before its login");
        var block = text.substring(start, end);
        String changed;
        if ("*".equals(key)) {
            changed = entry;
        } else if ("+".equals(key)) {
            changed = block + entry;
        } else {
            var line = block.lines().filter(candidate -> candidate.startsWith("  " + key + ":")).findFirst();
            assertTrue(line.isPresent(), () -> file + " places no " + key);
            changed = block.replace(line.get() + "\n", entry);
        }
        Files.writeString(file, text.substring(0, start) + changed + text.substring(end));
    }
}
