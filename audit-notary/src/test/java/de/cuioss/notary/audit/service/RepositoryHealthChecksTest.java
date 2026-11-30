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

import org.easymock.EasyMock;
import org.eclipse.microprofile.health.HealthCheckResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("Health checks: the fetch state per alias (AUN-OPS-2, AUN-GEN-6)")
class RepositoryHealthChecksTest {

    private static final RepositoryState ABSENT = new RepositoryState("absent", false, false);
    private static final RepositoryState FETCH_DOWN = new RepositoryState("kept", true, false);
    private static final RepositoryState UP = new RepositoryState("fresh", true, true);

    private static RepositoryService serviceWith(List<RepositoryState> states) {
        RepositoryService service = EasyMock.createMock(RepositoryService.class);
        EasyMock.expect(service.states()).andReturn(states);
        EasyMock.replay(service);
        return service;
    }

    @Test
    @DisplayName("describes a repository as absent, fetch-down or up")
    void describe() {
        assertEquals("ABSENT", RepositoriesHealthCheck.describe(ABSENT));
        assertEquals("FETCH_DOWN", RepositoriesHealthCheck.describe(FETCH_DOWN));
        assertEquals("UP", RepositoriesHealthCheck.describe(UP));
    }

    @Test
    @DisplayName("readiness is down while a repository has no local copy and names every state")
    void readinessDownWhileAbsent() {
        var response = new RepositoriesHealthCheck(serviceWith(List.of(ABSENT, FETCH_DOWN, UP))).call();

        assertEquals(HealthCheckResponse.Status.DOWN, response.getStatus());
        var data = response.getData().orElseThrow();
        assertEquals("ABSENT", data.get("absent"));
        assertEquals("FETCH_DOWN", data.get("kept"));
        assertEquals("UP", data.get("fresh"));
    }

    @Test
    @DisplayName("readiness stays up when every repository has a local copy, also after a failed fetch")
    void readinessUpAfterFailedFetch() {
        var response = new RepositoriesHealthCheck(serviceWith(List.of(FETCH_DOWN, UP))).call();

        assertEquals(HealthCheckResponse.Status.UP, response.getStatus());
    }

    @Test
    @DisplayName("git-remote is down while a fetch fails and names the fetch state per alias")
    void gitRemoteDownWhileFetchFails() {
        var response = new GitRemoteHealthCheck(serviceWith(List.of(FETCH_DOWN, UP))).call();

        assertEquals(HealthCheckResponse.Status.DOWN, response.getStatus());
        var data = response.getData().orElseThrow();
        assertEquals("DOWN", data.get("kept"));
        assertEquals("UP", data.get("fresh"));
    }

    @Test
    @DisplayName("git-remote is up while every fetch succeeds")
    void gitRemoteUp() {
        var response = new GitRemoteHealthCheck(serviceWith(List.of(UP))).call();

        assertEquals(HealthCheckResponse.Status.UP, response.getStatus());
        assertEquals("UP", response.getData().orElseThrow().get("fresh"));
    }
}
