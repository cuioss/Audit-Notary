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
import de.cuioss.notary.audit.config.KeyRules;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.ServiceLevel;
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
import java.util.Optional;

/**
 * What the test server gives the application in place of its own: the configuration with the origin of the dev server,
 * the keys and the repositories of this start ({@link TestRepositories}), and the clock, which
 * stands at the day of the scenarios until a test moves it.
 */
@ApplicationScoped
public class Surroundings {

    /** The time of the test server: the day every scenario of {@code web-mock} is written for. */
    public static final Instant NOW = Instant.parse("2026-11-26T10:00:00Z");

    private final Path directory;
    private final URI origin;
    private final RepositoryRules repositoryRules;
    private final KeyRules keyRules;
    private final TestRepositories repositories;
    private final MovableClock clock = new MovableClock(NOW, ZoneOffset.UTC);

    /**
     * @param directory       the configuration directory, {@code audit-notary.config.dir}
     * @param origin          the origin of the web app as the browser sees it, {@code audit-notary.test-server.origin}
     * @param repositoryRules the rules of the Git library on the repositories
     * @param keyRules        the rules of the Git library on the signing keys
     * @param repositories    the keys and the repositories of this start
     */
    public Surroundings(@ConfigProperty(name = "audit-notary.config.dir") String directory,
            @ConfigProperty(name = "audit-notary.test-server.origin") URI origin, RepositoryRules repositoryRules,
            KeyRules keyRules, TestRepositories repositories) {
        this.directory = Path.of(directory);
        this.origin = origin;
        this.repositoryRules = repositoryRules;
        this.keyRules = keyRules;
        this.repositories = repositories;
    }

    /**
     * The configuration of {@code audit-notary.yaml} with the origin of the dev server in place of the one the file
     * names: the rules of the file ask for {@code https}, and the dev server speaks {@code http} on a loopback address.
     * The repositories are created here, before the application can ask for one.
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
        var settings = repositories.keys().settings();
        var result = ConfigurationLoader.fromProcessEnvironment(repositoryRules,
                new ServiceLevel(name -> Optional.ofNullable(settings.get(name)), keyRules)).load(directory);
        var read = result.configuration();
        if (!result.isValid() || read == null) {
            throw new InvalidConfigurationException(result.violations().size());
        }
        var web = new WebSettings(origin, read.web().idleTimeout(), read.web().maxLifetime());
        return new AuditNotaryConfiguration(repositories.create(read.repositories(), clock), read.rights(), read.oidc(), web, read.fetchInterval(),
                read.content(), read.placement(), read.store(), read.keys());
    }

    /**
     * The clock, as the type with which the test server moves it; the application takes it as its {@link Clock}.
     *
     * @return a clock that stands at {@link #NOW} until it is moved
     */
    @Produces
    @Alternative
    @Priority(1)
    // @Singleton, not @ApplicationScoped: the clock is a type of the JDK and is used directly, without a client proxy.
    @Singleton
    MovableClock clock() {
        return clock;
    }
}
