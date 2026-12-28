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
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.InvalidConfigurationException;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.WebSettings;
import jakarta.annotation.Priority;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Alternative;
import jakarta.enterprise.inject.Produces;
import jakarta.inject.Singleton;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.net.URI;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

/**
 * What the test server gives the application in place of its own: the configuration with the origin of the dev server,
 * and the clock at the day of the scenarios.
 */
@ApplicationScoped
public class Surroundings {

    /** The time of the test server: the day every scenario of {@code web-mock} is written for. */
    public static final Instant NOW = Instant.parse("2026-11-26T10:00:00Z");

    private final Path directory;
    private final URI origin;
    private final RepositoryRules repositoryRules;

    /**
     * @param directory       the configuration directory, {@code audit-notary.config.dir}
     * @param origin          the origin of the web app as the browser sees it, {@code audit-notary.test-server.origin}
     * @param repositoryRules the rules of the Git library on the repositories
     */
    public Surroundings(@ConfigProperty(name = "audit-notary.config.dir") String directory,
            @ConfigProperty(name = "audit-notary.test-server.origin") URI origin, RepositoryRules repositoryRules) {
        this.directory = Path.of(directory);
        this.origin = origin;
        this.repositoryRules = repositoryRules;
    }

    /**
     * The configuration of {@code audit-notary.yaml} with the origin of the dev server in place of the one the file
     * names: the rules of the file ask for {@code https}, and the dev server speaks {@code http} on a loopback address.
     *
     * @return the configuration
     * @throws InvalidConfigurationException if the file has a violation
     */
    @Produces
    @Alternative
    @Priority(1)
    // @Singleton, not @ApplicationScoped: a record is final and cannot stand behind the client proxy of a normal scope.
    @Singleton
    public AuditNotaryConfiguration configuration() {
        var result = ConfigurationLoader.fromProcessEnvironment(repositoryRules).load(directory);
        var read = result.configuration();
        if (!result.isValid() || read == null) {
            throw new InvalidConfigurationException(result.violations().size());
        }
        var web = new WebSettings(origin, read.web().idleTimeout(), read.web().maxLifetime());
        return new AuditNotaryConfiguration(read.repositories(), read.rights(), read.oidc(), web, read.fetchInterval(),
                read.content(), read.placement());
    }

    /**
     * @return a clock that stands at {@link #NOW}
     */
    @Produces
    @Alternative
    @Priority(1)
    // @Singleton, not @ApplicationScoped: the clock is a type of the JDK and is used directly, without a client proxy.
    @Singleton
    public Clock clock() {
        return Clock.fixed(NOW, ZoneOffset.UTC);
    }
}
