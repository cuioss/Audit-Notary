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
}
