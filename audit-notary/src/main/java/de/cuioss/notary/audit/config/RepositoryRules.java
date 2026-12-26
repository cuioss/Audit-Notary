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

import java.util.List;
import java.util.Optional;

/**
 * The rules of the Git library on the list {@code repositories}, as the validation asks for them (AUN-CONF-1). The
 * {@code service} package implements them, because it is the only one that uses the library (AUN-GEN-4).
 */
public interface RepositoryRules {

    /**
     * Rules that find nothing, for a reader that reports no violation itself.
     */
    RepositoryRules NONE = new RepositoryRules() {
        @Override
        public boolean isReservedAlias(String alias) {
            return false;
        }

        @Override
        public List<Finding> remotes(List<Remote> remotes) {
            return List.of();
        }

        @Override
        public Optional<String> refusal(List<RepositorySettings> repositories) {
            return Optional.empty();
        }
    };

    /**
     * Says whether the library keeps an alias for itself.
     *
     * @param alias the alias, of the form the validation asks for
     * @return whether no repository may take it
     */
    boolean isReservedAlias(String alias);

    /**
     * Checks the remotes, each alone and all against each other.
     *
     * @param remotes the {@code https} and {@code file:} remotes of the list, in the order of the file
     * @return what the library refuses, with the place of the remote; no text names a remote
     */
    List<Finding> remotes(List<Remote> remotes);

    /**
     * Asks the library for its answer to a list in which no rule found anything.
     *
     * @param repositories the repositories in the order of the file
     * @return the reason of a refusal, which names no remote; empty when the library takes the list
     */
    Optional<String> refusal(List<RepositorySettings> repositories);

    /**
     * A remote and its place.
     *
     * @param pointer the JSON Pointer of the remote in {@code audit-notary.yaml}
     * @param url     the remote as it is written
     */
    record Remote(String pointer, String url) {
    }

    /**
     * What a rule refuses.
     *
     * @param pointer the JSON Pointer of the refused remote
     * @param code    the code of the register
     * @param rule    the rule, without the remote
     */
    record Finding(String pointer, ViolationCode code, String rule) {
    }
}
