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

import de.cuioss.tools.logging.CuiLogger;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.inject.Produces;
import jakarta.inject.Singleton;
import org.eclipse.microprofile.config.Config;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.nio.file.Path;

import static de.cuioss.notary.audit.AuditNotaryLogMessages.ERROR;

/**
 * Loads the configuration from {@code audit-notary.config.dir} and the service level once and provides it
 * (AUN-CONF-1, AUN-CONF-3). An invalid
 * configuration stops the boot: every violation was logged as one ERROR record, and the producer fails. A warning is
 * logged as one WARN record and stops nothing.
 */
@ApplicationScoped
public class ConfigurationProducer {

    private static final CuiLogger LOGGER = new CuiLogger(ConfigurationProducer.class);

    private final Path directory;
    private final RepositoryRules repositoryRules;
    private final ServiceLevel serviceLevel;

    /**
     * @param directory       the configuration directory, {@code audit-notary.config.dir}
     * @param repositoryRules the rules of the Git library on the repositories
     * @param keyRules        the rules of the Git library on the signing keys
     * @param settings        the settings of the process, for the service level
     */
    public ConfigurationProducer(@ConfigProperty(name = "audit-notary.config.dir", defaultValue = "config") String directory,
            RepositoryRules repositoryRules, KeyRules keyRules, Config settings) {
        this.directory = Path.of(directory);
        this.repositoryRules = repositoryRules;
        this.serviceLevel = new ServiceLevel(name -> settings.getOptionalValue(name, String.class), keyRules);
    }

    /**
     * @return the validated configuration
     * @throws InvalidConfigurationException if the configuration has a violation
     */
    @Produces
    // @Singleton, not @ApplicationScoped: a record is final and cannot stand behind the client proxy of a normal scope.
    @Singleton
    public AuditNotaryConfiguration configuration() {
        var result = ConfigurationLoader.fromProcessEnvironment(repositoryRules, serviceLevel).load(directory);
        var configuration = result.configuration();
        if (!result.isValid() || configuration == null) {
            LOGGER.error(ERROR.BOOT_STOPPED, result.violations().size());
            throw new InvalidConfigurationException(result.violations().size());
        }
        return configuration;
    }
}
