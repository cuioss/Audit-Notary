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

import org.jspecify.annotations.Nullable;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.UnaryOperator;

/**
 * The service-level settings of the signing keys and of the Git credential (AUN-CONF-3): where they are read from, and their rules. The place
 * of a violation is the name of the setting, and no text holds its value.
 *
 * @param settings answers the value of a setting by its name, empty when it is not set
 * @param rules    the rules on the files the settings name
 */
public record ServiceLevel(Function<String, Optional<String>> settings, KeyRules rules) {

    private static final String FILE = "file:";

    /**
     * The settings of the process without a running Quarkus: a system property comes before the variable of the
     * environment, as Quarkus reads them
     * (https://quarkus.io/guides/config-reference#configuration-sources).
     *
     * @param environment the environment
     * @param rules       the rules on the files the settings name
     * @return the service level
     */
    public static ServiceLevel ofProcess(UnaryOperator<@Nullable String> environment, KeyRules rules) {
        return new ServiceLevel(name -> Optional.ofNullable(System.getProperty(name))
                .or(() -> Optional.ofNullable(environment.apply(variable(name)))), rules);
    }

    /** The variable of a setting: every character outside letters, digits and {@code _} becomes {@code _}. */
    static String variable(String name) {
        return name.replaceAll("\\W", "_").toUpperCase(Locale.ROOT);
    }

    /**
     * Reads the settings and runs every rule; the files are read only when nothing is wrong with the settings.
     *
     * @param store the settings of the store, which say whether the anchor key is used
     * @param https whether a remote is an {@code https} URL, which asks for the Git credential
     * @param sink  receives the violations
     * @return the settings
     */
    KeySettings read(StoreSettings store, boolean https, Consumer<Violation> sink) {
        var found = new ArrayList<Violation>();
        var signingKey = reference(KeySettings.SIGNING_KEY_REF, found);
        var allowedSigners = required(KeySettings.ALLOWED_SIGNERS, found);
        String anchorKey = null;
        String anchorSigners = null;
        if (store.anchoring() == StoreSettings.Anchoring.SIGNED) {
            anchorKey = reference(KeySettings.ANCHOR_KEY_REF, found).orElse(null);
            anchorSigners = required(KeySettings.ANCHOR_ALLOWED_SIGNERS, found).orElse(null);
            if (anchorKey != null && anchorKey.equals(signingKey.orElse(null))) {
                found.add(sameKey());
            }
        }
        var gitCredential = https ? reference(KeySettings.GIT_CREDENTIAL_REF, found).orElse(null) : null;
        var keys = new KeySettings(signingKey.orElse(null), allowedSigners.orElse(null), anchorKey, anchorSigners,
                gitCredential);
        if (found.isEmpty()) {
            found.addAll(rules.unusable(keys, store));
        }
        found.forEach(sink);
        return keys;
    }

    /**
     * @return the violation of an anchor key that is the commit-signing key
     */
    public static Violation sameKey() {
        return violation(KeySettings.ANCHOR_KEY_REF, ViolationCode.PATTERN,
                "must name another key than " + KeySettings.SIGNING_KEY_REF);
    }

    /**
     * @param setting the name of the setting
     * @param code    the code
     * @param rule    what is wrong, without the value
     * @return the violation of a setting
     */
    public static Violation violation(String setting, ViolationCode code, String rule) {
        return new Violation(setting, "", code, rule);
    }

    private Optional<String> required(String setting, List<Violation> found) {
        var value = settings.apply(setting).map(String::strip).filter(text -> !text.isEmpty());
        if (value.isEmpty()) {
            found.add(violation(setting, ViolationCode.REQUIRED, "is required"));
        }
        return value;
    }

    private Optional<String> reference(String setting, List<Violation> found) {
        var value = required(setting, found);
        if (value.isPresent() && (!value.get().startsWith(FILE) || value.get().length() == FILE.length())) {
            found.add(violation(setting, ViolationCode.PATTERN, value.get().startsWith("kms:")
                    ? "kms: references are not supported yet (the KMS adapter is not built); use file:<path>"
                    : "must be a reference: file:<path>"));
        }
        return value;
    }
}
