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
package de.cuioss.notary.audit.integration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("Management interface of the native image (AUN-OPS-2, AUN-GEN-5, AUN-GEN-6)")
class HealthIT {

    private static final String ALIAS = "- alias: ";

    @Test
    @DisplayName("liveness and readiness are UP once the repositories are cloned")
    void ready() {
        assertEquals(200, Stack.request().get(Stack.MANAGEMENT + "/q/health/live").statusCode());
        var ready = Stack.request().get(Stack.MANAGEMENT + "/q/health/ready");
        assertEquals(200, ready.statusCode(), ready.asString());
        assertEquals("UP", ready.jsonPath().getString("checks.find { it.name == 'repositories' }.status"));
    }

    /**
     * A repository is present only once its writers are open, which takes the commit-signing key, and the start refuses
     * a key it cannot use: so a stack that is ready has opened each of them with its key.
     */
    @Test
    @DisplayName("the native image has opened every configured repository with its signing key")
    void everyRepositoryOpen() throws Exception {
        List<String> configured;
        try (var lines = Files.lines(Path.of("src/main/docker/audit-notary-config/audit-notary.yaml"))) {
            configured = lines.map(String::strip).filter(line -> line.startsWith(ALIAS))
                    .map(line -> line.substring(ALIAS.length())).toList();
        }
        assertFalse(configured.isEmpty(), "the configuration of the stack names its repositories");

        var open = Stack.request().get(Stack.MANAGEMENT + "/q/health/ready").jsonPath()
                .<String, String>getMap("checks.find { it.name == 'repositories' }.data");

        assertEquals(configured.stream().collect(Collectors.toMap(Function.identity(), _ -> "UP")), open);
    }

    @Test
    @DisplayName("the fetch state is UP and the metrics are on the management port, not on 8443")
    void gitRemoteAndMetrics() {
        assertEquals("UP", Stack.request().get(Stack.MANAGEMENT + "/q/health/group/git-remote").jsonPath()
                .getString("status"));
        var metrics = Stack.request().get(Stack.MANAGEMENT + "/q/metrics");
        assertEquals(200, metrics.statusCode());
        assertTrue(metrics.asString().contains("jvm_") || metrics.asString().contains("process_"));
        assertTrue(Stack.request().get(Stack.BASE + "/q/metrics").statusCode() >= 300);
    }

    @Test
    @DisplayName("the status answers without login and is not degraded")
    void status() {
        var status = Stack.request().get(Stack.BASE + "/api/v1/status");
        assertEquals(200, status.statusCode());
        assertFalse(status.jsonPath().getBoolean("degraded"));
        assertEquals(2, status.jsonPath().getList("repositories").size());
    }
}
