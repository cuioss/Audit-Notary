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

import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.service.AppliedContent;
import io.quarkus.runtime.Startup;
import jakarta.annotation.Priority;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Alternative;
import jakarta.inject.Inject;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

/**
 * The content elements the application of the test server reads: those of the configuration a test chose by name, in
 * place of the ones the application read at its start. A switch of the scenario chooses the default again. The
 * configurations are read when the server starts, so that one that cannot be used stops the start.
 */
@ApplicationScoped
@Startup
@Alternative
@Priority(1)
public class ChosenContent implements AppliedContent {

    private final Configurations configurations;
    private final AtomicReference<String> chosen = new AtomicReference<>(Configurations.DEFAULT);

    /**
     * @param directory the configuration directory, {@code audit-notary.config.dir}
     * @param named     the file of the other configurations, {@code audit-notary.test-server.configurations}
     * @param data      the data directory of the application, {@code audit-notary.data.dir}
     * @param rules     the rules of the Git library on the repositories
     * @throws IllegalStateException if a configuration cannot be used
     */
    @Inject
    public ChosenContent(@ConfigProperty(name = "audit-notary.config.dir") String directory,
            @ConfigProperty(name = "audit-notary.test-server.configurations") String named,
            @ConfigProperty(name = "audit-notary.data.dir") String data, RepositoryRules rules) {
        this(Configurations.load(Path.of(directory), Path.of(named), Path.of(data, "configurations"), rules));
    }

    /**
     * @param configurations the configurations to choose from
     */
    ChosenContent(Configurations configurations) {
        this.configurations = configurations;
    }

    @Override
    public ContentSettings content() {
        return configurations.content(chosen.get()).orElseThrow();
    }

    /**
     * @param name the name of a configuration
     * @return whether there is one of that name; it is then the chosen one
     */
    public boolean choose(String name) {
        if (configurations.content(name).isEmpty()) {
            return false;
        }
        chosen.set(name);
        return true;
    }

    /** Chooses the default configuration. */
    public void reset() {
        chosen.set(Configurations.DEFAULT);
    }

    /**
     * @return the name of the chosen configuration
     */
    public String chosen() {
        return chosen.get();
    }

    /**
     * @return the names of the configurations, the default first
     */
    public List<String> names() {
        return configurations.names();
    }
}
