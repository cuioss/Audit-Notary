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

import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.TypedLink;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.ViolationCode;
import jakarta.enterprise.context.ApplicationScoped;
import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/**
 * Asks the {@code git-document-repository} library what it refuses in the configuration, so that the validation
 * reports it with its place and the application does not end at its start (AUN-CONF-1).
 * <ul>
 * <li>{@link #isReservedAlias}, {@link #remotes} and {@link #refusal} ask about {@code repositories}. Every answer
 * on a remote comes from the conversion {@link RepositoryService#create} uses, and no text names a remote, which may
 * carry a credential.</li>
 * <li>{@link #placements} asks about the entries of {@code placement}: the form of a path, the overlap of two paths
 * of one repository and the days of the entries of one subject. It builds a registry of the library from the entries
 * and names no value in a text.</li>
 * <li>{@link #inForce} asks which entry of one subject takes new content at an instant, by the days of its
 * entries.</li>
 * </ul>
 */
@ApplicationScoped
public class LibraryRepositoryRules implements RepositoryRules {

    /**
     * The detail of an entry the registry refuses names its position and the rule, and never a value
     * (GDR-STORE-30, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-30).
     */
    private static final Pattern REFUSED_ENTRY = Pattern.compile("repositories\\[(\\d{1,9})]: (.+)");
    private static final String INVALID_PATH = "invalid path";
    private static final String DUPLICATE_DAY = "duplicate alias";
    private static final String OVERLAP = "a path that overlaps the path of an earlier entry of the same repository";
    private static final String NO_START = "a rollover of an alias without the repository it starts with";
    private static final String PLACEMENT = "/placement";
    private static final String KEY_AS_PATH = "has a key that cannot serve as the path, which the Git library takes as "
            + "segments of [a-z0-9-]+, separated by /: the entry needs a path";
    private static final String UNFORESEEN = "is refused by the Git library: ";
    /** The start of a remote that stands for a repository of the map: a local path, which no policy contacts. */
    private static final String REMOTE = "/placement/repository-";
    /** A class for the entries the library is asked about; it compares none. */
    private static final String ANY_CLASS = "restricted";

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
        return new RepositorySettings("remote", remote.url(), ANY_CLASS, null, null);
    }

    /**
     * The library is asked again without the entry it refused, until it takes the rest, so that one run names the
     * refusal of every entry. A refusal that names no entry of the list is reported at the map and ends the asking
     * ({@link #refuse}). An entry is one of its repositories, under an alias that stands for what the entry places and
     * a remote that stands for the alias of the repository: a placement is compared by the alias of its repository,
     * never by its remote (AUN-CONF-1, Placement).
     */
    @Override
    public List<Finding> placements(List<Placement> placements, Set<String> withoutStart) {
        var findings = new ArrayList<Finding>();
        var open = new ArrayList<>(placements);
        var incomplete = new HashSet<>(withoutStart);
        while (!open.isEmpty()) {
            var registry = RepositoryRegistry.of(storeRepositories(open), RemotePolicy.localOnly());
            if (registry.isOk()) {
                break;
            }
            refuse(open, String.valueOf(registry.detail()), findings, incomplete);
        }
        return findings;
    }

    /**
     * Turns a refusal into the violation of the entry it names and takes out of the list what it refuses.
     *
     * @param open     the entries the library was asked about; without the refused ones afterwards, and empty when the
     *                 refusal names none of them, so that the library is not asked again
     * @param detail   the detail of the refusal
     * @param findings   receives the violation
     * @param incomplete the subjects whose entry without a day is not in the list, unread or taken out for a refusal
     *                   of its own, which this call may add to
     */
    static void refuse(List<Placement> open, String detail, List<Finding> findings, Set<String> incomplete) {
        var refused = REFUSED_ENTRY.matcher(detail);
        var index = refused.matches() ? Integer.parseInt(refused.group(1)) : open.size();
        if (index >= open.size()) {
            findings.add(new Finding(PLACEMENT, ViolationCode.PATTERN, UNFORESEEN + detail));
            open.clear();
            return;
        }
        var entry = open.get(index);
        var problem = refused.group(2);
        if (!NO_START.equals(problem)) {
            findings.add(finding(entry, problem));
            if (entry.from() == null) {
                incomplete.add(entry.subject());
            }
            open.remove(index);
            return;
        }
        if (!incomplete.contains(entry.subject())) {
            // The entry it starts with is neither unread nor taken out for a refusal of its own, so it has none.
            findings.add(finding(entry, problem));
        }
        // Without its start every entry of the subject is refused in turn, so they leave together.
        open.removeIf(other -> other.subject().equals(entry.subject()));
    }

    private static Finding finding(Placement entry, String problem) {
        return switch (problem) {
            case INVALID_PATH -> new Finding(entry.pathPointer(), ViolationCode.PATTERN, entry.hasDefaultPath()
                    ? KEY_AS_PATH : "is no path the Git library takes: segments of [a-z0-9-]+, separated by /");
            case OVERLAP -> new Finding(entry.pointer(), ViolationCode.PATH_OVERLAP,
                    "has a path that is equal to, inside or around the path of an earlier entry of the same repository");
            case DUPLICATE_DAY -> new Finding(entry.pointer(), ViolationCode.ROLLOVER_DAY,
                    "has the from day of an earlier entry of the same element, or none as that one");
            case NO_START -> new Finding(entry.pointer(), ViolationCode.ROLLOVER_DAY,
                    "is from a day on, and the element has no entry without a from day to start with");
            default -> new Finding(entry.pointer(), ViolationCode.PATTERN, UNFORESEEN + problem);
        };
    }

    private static List<StoreRepository> storeRepositories(List<Placement> placements) {
        Map<String, String> aliases = new HashMap<>();
        Map<String, String> remotes = new HashMap<>();
        return placements.stream().map(entry -> new StoreRepository(
                aliases.computeIfAbsent(entry.subject(), _ -> "subject-" + aliases.size()),
                remotes.computeIfAbsent(entry.repository(), _ -> REMOTE + remotes.size()),
                entry.path(), ANY_CLASS, null, entry.from())).toList();
    }

    /**
     * The registry answers the repository that takes new content at an instant; a day begins in UTC
     * (GDR-STORE-31, https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-31).
     */
    @Override
    public OptionalInt inForce(List<@Nullable LocalDate> days, Instant at) {
        var alias = "subject";
        var entries = IntStream.range(0, days.size()).mapToObj(index -> new StoreRepository(alias,
                REMOTE + index, "", ANY_CLASS, null, days.get(index))).toList();
        var registry = RepositoryRegistry.of(entries, RemotePolicy.localOnly()).value();
        if (registry == null) {
            return OptionalInt.empty();
        }
        var current = registry.current(alias, at);
        return current.isPresent() ? OptionalInt.of(entries.indexOf(current.get())) : OptionalInt.empty();
    }
}
