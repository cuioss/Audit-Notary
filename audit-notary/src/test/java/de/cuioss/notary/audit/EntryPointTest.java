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
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.net.ServerSocket;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The command-line modes of the binary (AUN-OPS-1, AUN-CONF-1)")
class EntryPointTest {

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
        assertEquals(2, ConfigValidation.run(new String[]{ConfigValidation.FLAG}, name -> null));
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));
        ExampleConfiguration.copyTo(directory);
        assertEquals(0, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));
    }

    @Test
    @DisplayName("--validate-config answers 0 for a warning and 1 for an error of a module file")
    void validateModuleFile(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var file = directory.resolve("modules/samm.yaml");
        ExampleConfiguration.replace(file, "icon: lens-samm", "icon: nothing");
        assertEquals(0, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));
        ExampleConfiguration.replace(file, "color: blue", "color: nothing");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));
    }

    @Test
    @DisplayName("--validate-config answers 1 for a misspelt label field and for a module file without its labels")
    void validateLabels(@TempDir Path directory) throws Exception {
        ExampleConfiguration.copyTo(directory);
        var file = directory.resolve("modules/samm.yaml");
        ExampleConfiguration.replace(file, "  scope.subject:", "  scope.subjekt:");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));

        var text = Files.readString(file);
        Files.writeString(file, text.substring(0, text.indexOf("labels:")) + "labels: {}\n");
        assertEquals(1, ConfigValidation.run(new String[]{ConfigValidation.FLAG, directory.toString()}, name -> null));
    }
}
