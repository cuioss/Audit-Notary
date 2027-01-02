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
import jakarta.enterprise.context.ApplicationScoped;

/**
 * What a switch of the scenario puts back to its state after the start: the clock, the chosen configuration and the
 * repositories.
 */
@ApplicationScoped
public class StartState {

    private final MovableClock clock;
    private final ChosenContent content;
    private final TestRepositories repositories;
    private final RepositoryService service;
    private final AuditNotaryConfiguration configuration;

    /**
     * @param clock         the clock of the application
     * @param content       the configuration a test chose
     * @param repositories  the repositories of the test server
     * @param service       the repositories as the application has them open
     * @param configuration the configuration of the application
     */
    public StartState(MovableClock clock, ChosenContent content, TestRepositories repositories,
            RepositoryService service, AuditNotaryConfiguration configuration) {
        this.clock = clock;
        this.content = content;
        this.repositories = repositories;
        this.service = service;
        this.configuration = configuration;
    }

    /** Puts all of it back. */
    void restore() {
        clock.reset();
        content.reset();
        repositories.reset(service, configuration);
    }
}
