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
package de.cuioss.notary.audit.testserver;

import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.service.RepositoryService;
import de.cuioss.notary.audit.web.StatusResource;
import jakarta.enterprise.context.ApplicationScoped;


import tools.jackson.databind.json.JsonMapper;

/**
 * What a switch of the scenario puts back to its state after the start: the clock, the chosen configuration and the
 * repositories; and the status the application answers from then on.
 */
@ApplicationScoped
public class StartState {

    private final MovableClock clock;
    private final ChosenContent content;
    private final TestRepositories repositories;
    private final RepositoryService service;
    private final AuditNotaryConfiguration configuration;
    private final StatusResource status;
    private final JsonMapper mapper;

    /**
     * @param clock         the clock of the application
     * @param content       the configuration a test chose
     * @param repositories  the repositories of the test server
     * @param service       the repositories as the application has them open
     * @param configuration the configuration of the application
     * @param status        the status of the application
     * @param mapper        the JSON mapper of the application, with the members the scenario adds
     */
    public StartState(MovableClock clock, ChosenContent content, TestRepositories repositories,
            RepositoryService service, AuditNotaryConfiguration configuration, StatusResource status,
            JsonMapper mapper) {
        this.clock = clock;
        this.content = content;
        this.repositories = repositories;
        this.service = service;
        this.configuration = configuration;
        this.status = status;
        this.mapper = mapper;
    }

    /** Puts all of it back. */
    void restore() {
        clock.reset();
        content.reset();
        repositories.reset(service, configuration);
    }

    /** @return the body of {@code GET /api/v1/status} */
    String status() {
        return mapper.writeValueAsString(status.status());
    }
}
