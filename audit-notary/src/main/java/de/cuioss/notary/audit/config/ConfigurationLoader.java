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
import org.jspecify.annotations.Nullable;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.SequencedSet;
import java.util.function.Consumer;
import java.util.function.UnaryOperator;
import java.util.stream.Collectors;

import static de.cuioss.notary.audit.AuditNotaryLogMessages.ERROR;
import static de.cuioss.notary.audit.AuditNotaryLogMessages.INFO;
import static de.cuioss.notary.audit.AuditNotaryLogMessages.WARN;

/**
 * Loads and validates the configuration directory: {@code audit-notary.yaml}, the module files and the definitions of
 * the document categories (AUN-CONF-1, AUN-CONF-2), and with them the service-level settings of the signing keys
 * (AUN-CONF-3).
 * <p>
 * The placeholders of {@code audit-notary.yaml} are resolved from the environment first; then every rule runs and every
 * violation is collected, so one run names them all. Which keys and rules are built is stated in
 * {@code doc/specification/configuration.adoc}, State of the Bootstrap.
 */
public class ConfigurationLoader {

    private static final CuiLogger LOGGER = new CuiLogger(ConfigurationLoader.class);

    /** The name of the policy file in the configuration directory. */
    public static final String FILE_NAME = "audit-notary.yaml";

    private final UnaryOperator<String> environment;
    private final RepositoryRules repositoryRules;
    private final @Nullable ServiceLevel serviceLevel;

    /**
     * A loader of the configuration directory alone: it asks for no service-level setting, and the configuration has
     * {@link KeySettings#NONE}.
     *
     * @param environment     the environment the placeholders are resolved from
     * @param repositoryRules the rules of the Git library on the repositories
     */
    public ConfigurationLoader(UnaryOperator<String> environment, RepositoryRules repositoryRules) {
        this(environment, repositoryRules, null);
    }

    /**
     * @param environment     the environment the placeholders are resolved from
     * @param repositoryRules the rules of the Git library on the repositories
     * @param serviceLevel    the service-level settings, which are read and checked with the directory; {@code null}
     *                        to read the directory alone
     */
    public ConfigurationLoader(UnaryOperator<String> environment, RepositoryRules repositoryRules,
            @Nullable ServiceLevel serviceLevel) {
        this.environment = environment;
        this.repositoryRules = repositoryRules;
        this.serviceLevel = serviceLevel;
    }

    /**
     * @param repositoryRules the rules of the Git library on the repositories
     * @param serviceLevel    the service-level settings
     * @return a loader of the directory and the service level, reading the placeholders from the process environment
     */
    public static ConfigurationLoader fromProcessEnvironment(RepositoryRules repositoryRules,
            ServiceLevel serviceLevel) {
        return new ConfigurationLoader(System::getenv, repositoryRules, serviceLevel);
    }

    /**
     * @param repositoryRules the rules of the Git library on the repositories
     * @return a loader of the directory alone, reading the placeholders from the process environment
     */
    public static ConfigurationLoader fromProcessEnvironment(RepositoryRules repositoryRules) {
        return new ConfigurationLoader(System::getenv, repositoryRules);
    }

    /**
     * Reads the configuration directory and logs one ERROR record per violation and one WARN record per warning.
     *
     * @param directory the configuration directory
     * @return the configuration or the violations, and the warnings
     */
    public ConfigurationResult load(Path directory) {
        var result = read(directory);
        for (Violation warning : result.warnings()) {
            LOGGER.warn(WARN.CONFIGURATION_WARNING, warning.place(), warning.rule(), warning.code());
        }
        for (Violation violation : result.violations()) {
            LOGGER.error(ERROR.CONFIGURATION_VIOLATION, violation.place(), violation.rule(), violation.code());
        }
        var configuration = result.configuration();
        if (configuration != null) {
            LOGGER.info(INFO.CONFIGURATION_LOADED, directory, configuration.repositories().size());
        }
        return result;
    }

    /**
     * Reads the configuration directory without logging.
     *
     * @param directory the configuration directory
     * @return the configuration or the violations, and the warnings
     */
    public ConfigurationResult read(Path directory) {
        var findings = new ArrayList<Violation>();
        var files = new ConfigurationFiles(directory, findings::add);
        var tree = files.parse(FILE_NAME);
        if (tree.isEmpty()) {
            keys(StoreSettings.DEFAULTS, findings::add);
            return new ConfigurationResult(null, findings, List.of());
        }
        var root = new YamlNode(FILE_NAME, "", resolvePlaceholders(tree.get(), findings::add), findings::add);
        var unresolved = findings.stream().filter(finding -> finding.code() == ViolationCode.PLACEHOLDER)
                .map(Violation::pointer).collect(Collectors.toUnmodifiableSet());
        var policy = new PolicyReader(root, repositoryRules, unresolved);
        var repositories = policy.repositories();
        var oidc = policy.oidc();
        var web = policy.web();
        var fetchInterval = policy.fetchInterval();
        var store = new StoreReader(root).read();
        var contentReader = new ContentReader(root, files, SharedNames.fromClassPath());
        var content = contentReader.read();
        var elements = root.child("categories").isList() ? elementIds(content) : null;
        var rights = policy.rights(elements);
        var placement = new PlacementReader(root, repositoryRules, policy.aliases().orElse(null), elements,
                contentReader::documentTypes, unresolved).read();
        var keys = keys(store, findings::add);

        var warnings = findings.stream().filter(Violation::isWarning).toList();
        var violations = findings.stream().filter(finding -> !finding.isWarning()).toList();
        if (!violations.isEmpty() || oidc.isEmpty() || web.isEmpty()) {
            return new ConfigurationResult(null, violations, warnings);
        }
        return new ConfigurationResult(new AuditNotaryConfiguration(repositories, rights, oidc.get(), web.get(),
                fetchInterval, content, placement, store, keys), List.of(), warnings);
    }

    private KeySettings keys(StoreSettings store, Consumer<Violation> sink) {
        return serviceLevel == null ? KeySettings.NONE : serviceLevel.read(store, sink);
    }

    /** The ids in the order of categories, so that the violations of the content elements come in that order. */
    private static SequencedSet<String> elementIds(ContentSettings content) {
        var ids = new LinkedHashSet<String>();
        content.elements().forEach(element -> ids.add(element.id()));
        return Collections.unmodifiableSequencedSet(ids);
    }

    private Object resolvePlaceholders(Map<String, Object> tree, Consumer<Violation> sink) {
        new YamlNode(FILE_NAME, "", tree, sink).forEachText((node, text) -> {
            var unresolved = new ArrayList<String>();
            Placeholders.resolve(text, environment, unresolved);
            unresolved.forEach(name -> node.report(ViolationCode.PLACEHOLDER,
                    "the placeholder ${" + name + "} has no value and no default"));
        });
        return Placeholders.resolveTree(tree, environment, new ArrayList<>());
    }
}
