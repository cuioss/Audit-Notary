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

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;

/**
 * The rules of the Git library on the list {@code repositories} and on the entries of {@code placement}, as the
 * validation asks for them (AUN-CONF-1). The {@code service} package implements them, because it is the only one that
 * uses the library (AUN-GEN-4).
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

        @Override
        public List<Finding> placements(List<Placement> placements, Set<String> withoutStart) {
            return List.of();
        }

        @Override
        public OptionalInt inForce(List<@Nullable LocalDate> days, Instant at) {
            return OptionalInt.empty();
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
     * Checks the entries of {@code placement}: the form of each path, the paths of one repository against each other,
     * and the days of the entries of one element.
     *
     * @param placements   the entries in the order in which a later one is refused for an earlier one
     * @param withoutStart the subjects with an entry that could not be read and may be the one without a day; that
     *                     such a subject has no entry to start with is not reported
     * @return what the library refuses, with the place of the entry; no text names a value
     */
    List<Finding> placements(List<Placement> placements, Set<String> withoutStart);

    /**
     * Says which entry of one element takes the new documents at an instant.
     *
     * @param days the day of each entry of the element; {@code null} for the entry it starts with
     * @param at   the instant
     * @return the position of the entry in {@code days}; empty when the library names none
     */
    OptionalInt inForce(List<@Nullable LocalDate> days, Instant at);

    /**
     * A remote and its place.
     *
     * @param pointer the JSON Pointer of the remote in {@code audit-notary.yaml}
     * @param url     the remote as it is written
     */
    record Remote(String pointer, String url) {
    }

    /**
     * One entry of {@code placement} and its place.
     *
     * @param pointer     the JSON Pointer of the entry in {@code audit-notary.yaml}
     * @param pathPointer the JSON Pointer of its path, or of the entry when the path is its default
     * @param subject     what the entry places; the entries of one subject follow each other by their days
     * @param repository  the alias of its repository
     * @param path        the path in the repository
     * @param from        the day from which the entry is in force; {@code null} for the entry its subject starts with
     */
    record Placement(String pointer, String pathPointer, String subject, String repository, String path,
    @Nullable LocalDate from) {

        /**
         * @return whether the entry names no path of its own: its path is its default, or the fixed directory of the
         *         person entries
         */
        public boolean hasDefaultPath() {
            return pathPointer.equals(pointer);
        }
    }

    /**
     * What a rule refuses.
     *
     * @param pointer the JSON Pointer of the refused remote or entry
     * @param code    the code of the register
     * @param rule    the rule, without the remote
     */
    record Finding(String pointer, ViolationCode code, String rule) {
    }
}
