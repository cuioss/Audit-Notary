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
package de.cuioss.notary.audit.service;

import de.cuioss.git.document.store.TypedLink;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.ViolationCode;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Asks the {@code git-document-repository} library what it refuses in {@code repositories}, so that the validation
 * reports it with its place and the application does not end at its start (AUN-CONF-1). Every answer comes from the
 * conversion {@link RepositoryService#create} uses, and no text names a remote, which may carry a credential.
 */
@ApplicationScoped
public class LibraryRepositoryRules implements RepositoryRules {

    /**
     * The first segment of a catalog link is no alias
     * (GDR-STORE-28, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28).
     */
    @Override
    public boolean isReservedAlias(String alias) {
        return TypedLink.CATALOGS.equals(alias);
    }

    @Override
    public List<Finding> remotes(List<Remote> remotes) {
        var findings = new ArrayList<Finding>();
        var readable = new ArrayList<Remote>();
        for (Remote remote : remotes) {
            if (RepositoryService.register(List.of(settings(remote))).value() == null) {
                findings.add(new Finding(remote.pointer(), ViolationCode.PATTERN,
                        "cannot be read as the address of a Git repository, or carries a user or a password"));
            } else {
                readable.add(remote);
            }
        }
        findings.addAll(duplicates(readable));
        secondOrigin(readable).ifPresent(findings::add);
        return findings;
    }

    /**
     * An entry has no path here, so its content lies at the root of the repository, which the library lets no other
     * entry share (GDR-STORE-30, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-30).
     */
    private static List<Finding> duplicates(List<Remote> remotes) {
        var findings = new ArrayList<Finding>();
        Map<String, Remote> known = new HashMap<>();
        for (Remote remote : remotes) {
            var first = known.putIfAbsent(RepositoryService.storeRepository(settings(remote)).physical(), remote);
            if (first != null) {
                findings.add(new Finding(remote.pointer(), ViolationCode.DUPLICATE_REMOTE,
                        "names the same repository as " + first.pointer()));
            }
        }
        return findings;
    }

    /**
     * The library admits one HTTPS origin, or local repositories only
     * (GDR-CORE-2, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-core.adoc#GDR-CORE-2).
     */
    private static Optional<Finding> secondOrigin(List<Remote> remotes) {
        if (remotes.isEmpty()) {
            return Optional.empty();
        }
        var first = remotes.getFirst();
        var origin = RepositoryService.origin(settings(first));
        return remotes.stream().filter(remote -> !RepositoryService.origin(settings(remote)).equals(origin)).findFirst()
                .map(remote -> new Finding(remote.pointer(), ViolationCode.REMOTE_ORIGIN, "has another origin than "
                        + first.pointer() + ": every remote has one https origin, or every remote is a file: URL"));
    }

    @Override
    public Optional<String> refusal(List<RepositorySettings> repositories) {
        var registered = RepositoryService.register(repositories);
        return registered.value() == null ? Optional.of(String.valueOf(registered.detail())) : Optional.empty();
    }

    /** The remote as an entry of its own; what else an entry holds does not count here. */
    private static RepositorySettings settings(Remote remote) {
        return new RepositorySettings("remote", remote.url(), "restricted", null, null);
    }
}
