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

import de.cuioss.git.document.core.GitOutcome;
import de.cuioss.git.document.core.JGitRepositoryOperations;
import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.core.RepositoryOperations;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.tools.logging.CuiLogger;
import org.jspecify.annotations.Nullable;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.locks.ReentrantLock;

import static de.cuioss.notary.audit.AuditNotaryLogMessages.INFO;
import static de.cuioss.notary.audit.AuditNotaryLogMessages.WARN;

/**
 * Keeps a local bare copy of every configured repository below the data directory and fetches it (AUN-CONF-2,
 * AUN-OPS-2, AUN-GEN-6), through the {@code git-document-repository} libraries only (AUN-GEN-4).
 * <p>
 * A repository is <em>present</em> once a clone exists, whether made now or kept on the volume; a failed fetch later
 * keeps it present and marks only its fetch {@code DOWN}, so readiness stays {@code UP} while reads are served from
 * the last fetched state. Signing, anchoring and saving join with the save operation.
 */
public class RepositoryService {

    private static final CuiLogger LOGGER = new CuiLogger(RepositoryService.class);

    /** The directory below the data directory that holds the bare repositories. */
    public static final String REPOSITORIES_DIR = "repositories";

    private static final String HTTPS = "https://";
    private static final int HTTPS_PORT = 443;
    private static final List<String> FETCH_SPECS = List.of("+refs/heads/*:refs/heads/*", "+refs/tags/*:refs/tags/*",
            "+refs/notes/*:refs/notes/*");
    private static final List<String> PUSH_SPECS = List.of("refs/heads/main:refs/heads/main");

    private final RepositoryRegistry registry;
    private final RepositoryOperations operations;
    private final Path repositoriesDir;
    /** The fetch state per alias; guarded by the monitor of this service, which is never held during Git transport. */
    private final Map<String, RepositoryState> states = new LinkedHashMap<>();
    /** Keeps refreshes one at a time without blocking the readers of the state. */
    private final ReentrantLock refreshLock = new ReentrantLock();

    /**
     * @param registry      the validated repositories
     * @param operations    the Git operations of the library
     * @param dataDirectory the data directory, {@code /app/data} in the container
     */
    public RepositoryService(RepositoryRegistry registry, RepositoryOperations operations, Path dataDirectory) {
        this.registry = registry;
        this.operations = operations;
        this.repositoriesDir = dataDirectory.resolve(REPOSITORIES_DIR);
        registry.repositories().forEach(repository -> states.put(repository.alias(),
                new RepositoryState(repository.alias(), false, false)));
    }

    /**
     * Builds the registry and the operations for configured repositories.
     *
     * @param settings      the repositories of {@code audit-notary.yaml}
     * @param dataDirectory the data directory
     * @return the service, or the library's refusal of the repositories as detail
     */
    public static ServiceResult<RepositoryService> create(List<RepositorySettings> settings, Path dataDirectory) {
        var registered = register(settings);
        var value = registered.value();
        if (value == null) {
            return ServiceResult.refused(String.valueOf(registered.detail()));
        }
        return ServiceResult.ok(new RepositoryService(value.registry(), new JGitRepositoryOperations(value.policy()),
                dataDirectory));
    }

    /**
     * Hands the repositories to the library, which contacts no remote for it.
     *
     * @param settings the repositories
     * @return the registry and its policy, or the refusal as detail, which names no remote
     */
    static ServiceResult<Registration> register(List<RepositorySettings> settings) {
        try {
            var policy = remotePolicy(settings);
            if (policy.isEmpty()) {
                return ServiceResult.refused("the https remotes must share one origin");
            }
            var registry = RepositoryRegistry.of(settings.stream().map(RepositoryService::storeRepository).toList(),
                    policy.get());
            var value = registry.value();
            if (!registry.isOk() || value == null) {
                return ServiceResult.refused(String.valueOf(registry.detail()));
            }
            return ServiceResult.ok(new Registration(value, policy.get()));
        } catch (IllegalArgumentException _) {
            // Not handed on: the message of URI.create and of Path.of holds the text, which may carry a credential.
            return ServiceResult.refused("a remote cannot be read");
        }
    }

    /**
     * What the library made of the repositories.
     *
     * @param registry the registry
     * @param policy   the policy every remote satisfies
     */
    record Registration(RepositoryRegistry registry, RemotePolicy policy) {
    }

    /**
     * @param settings the repository
     * @return the entry for the registry of the library
     */
    static StoreRepository storeRepository(RepositorySettings settings) {
        return new StoreRepository(settings.alias(), libraryRemote(settings), settings.confidentiality(),
                settings.retention());
    }

    /**
     * The remote as the library takes it: an {@code https} URL unchanged, a {@code file:} URL as the absolute path of the
     * local bare repository (relative to the working directory).
     *
     * @param settings the repository
     * @return the remote for the library
     */
    static String libraryRemote(RepositorySettings settings) {
        if (!settings.isLocal()) {
            return settings.remote();
        }
        var path = settings.remote().substring("file:".length());
        while (path.startsWith("//")) {
            path = path.substring(1);
        }
        return Path.of(path).toAbsolutePath().normalize().toString();
    }

    /**
     * The policy of the library admits local repositories and at most one HTTPS origin.
     *
     * @param settings the repositories
     * @return the policy, or empty when the HTTPS remotes name more than one origin
     */
    static Optional<RemotePolicy> remotePolicy(List<RepositorySettings> settings) {
        var origins = settings.stream().map(RepositoryService::origin).flatMap(Optional::stream).distinct().toList();
        if (origins.isEmpty()) {
            return Optional.of(RemotePolicy.localOnly());
        }
        return origins.size() == 1 ? Optional.of(RemotePolicy.httpsOrigin(origins.getFirst())) : Optional.empty();
    }

    /**
     * The origin of a remote in one spelling: the host in lower case, without the default port, as the policy of the
     * library compares it. Only the authority is read, so the path may hold what {@link URI} refuses and the library
     * takes, such as a space.
     *
     * @param settings the repository
     * @return the origin; empty for a local repository
     * @throws IllegalArgumentException if the remote is neither local nor an {@code https} URL, or names no host
     */
    static Optional<URI> origin(RepositorySettings settings) {
        if (settings.isLocal()) {
            return Optional.empty();
        }
        var remote = settings.remote();
        if (!remote.startsWith(HTTPS)) {
            throw new IllegalArgumentException("the remote is no https URL");
        }
        var end = HTTPS.length();
        while (end < remote.length() && "/?#".indexOf(remote.charAt(end)) < 0) {
            end++;
        }
        var uri = URI.create(remote.substring(0, end));
        if (uri.getHost() == null) {
            throw new IllegalArgumentException("the remote names no host");
        }
        var port = uri.getPort() == -1 || uri.getPort() == HTTPS_PORT ? "" : ":" + uri.getPort();
        return Optional.of(URI.create(HTTPS + uri.getHost().toLowerCase(Locale.ROOT) + port));
    }

    /**
     * Makes sure every repository has a local copy: an existing one is opened, a missing one is cloned. A repository
     * whose clone fails stays absent; the next refresh tries again. Refreshes run one at a time; the state stays
     * readable while a clone or fetch waits for the remote.
     */
    public void refresh() {
        refreshLock.lock();
        try {
            for (StoreRepository repository : registry.repositories()) {
                var gitDir = repositoriesDir.resolve(repository.alias() + ".git");
                if (isPresent(repository.alias())) {
                    fetch(repository, gitDir);
                } else {
                    cloneOrOpen(repository, gitDir);
                }
            }
        } finally {
            refreshLock.unlock();
        }
    }

    private synchronized boolean isPresent(String alias) {
        var known = states.get(alias);
        return known != null && known.present();
    }

    private synchronized void recordState(RepositoryState state) {
        states.put(state.alias(), state);
    }

    private void cloneOrOpen(StoreRepository repository, Path gitDir) {
        var existed = Files.isDirectory(gitDir);
        var result = operations.cloneIfMissing(
                new RepositoryOperations.CloneInput(gitDir, repository.remote(), PUSH_SPECS, null, false));
        if (result.outcome() == GitOutcome.OK) {
            LOGGER.info(INFO.REPOSITORY_READY, repository.alias());
            // A fresh clone has reached the remote; an existing one is opened without it, so its fetch state stays
            // DOWN until the fetch below succeeds.
            recordState(new RepositoryState(repository.alias(), true, !existed));
            fetch(repository, gitDir);
        } else {
            LOGGER.warn(WARN.CLONE_FAILED, repository.alias(), result.outcome(), result.detail());
            recordState(new RepositoryState(repository.alias(), false, false));
        }
    }

    private void fetch(StoreRepository repository, Path gitDir) {
        // prune false: a reference the remote no longer advertises stays in the local copy, as before.
        var result = operations.fetch(new RepositoryOperations.FetchInput(gitDir, "origin", FETCH_SPECS, null, false));
        boolean up = result.outcome() == GitOutcome.OK;
        if (!up) {
            LOGGER.warn(WARN.FETCH_FAILED, repository.alias(), result.outcome(), result.detail());
        }
        recordState(new RepositoryState(repository.alias(), true, up));
    }

    /**
     * @return the state of every repository, in configuration order
     */
    public synchronized List<RepositoryState> states() {
        return new ArrayList<>(states.values());
    }

    /**
     * @return whether every repository has a local copy (the readiness check {@code repositories})
     */
    public boolean allPresent() {
        return allPresent(states());
    }

    /**
     * @return whether a repository's last fetch failed (the degraded state of AUN-GEN-6)
     */
    public boolean degraded() {
        return degraded(states());
    }

    /**
     * @param snapshot the states from one call of {@link #states()}
     * @return whether every repository of the snapshot has a local copy
     */
    public static boolean allPresent(List<RepositoryState> snapshot) {
        return snapshot.stream().allMatch(RepositoryState::present);
    }

    /**
     * @param snapshot the states from one call of {@link #states()}
     * @return whether a repository of the snapshot failed its last fetch
     */
    public static boolean degraded(List<RepositoryState> snapshot) {
        return snapshot.stream().anyMatch(state -> !state.fetchUp());
    }

    /**
     * @param alias an alias
     * @return the local git directory of a configured repository
     */
    public Optional<Path> gitDirectory(String alias) {
        return registry.repositories().stream().map(StoreRepository::alias).filter(alias::equals).findFirst()
                .map(name -> repositoriesDir.resolve(name + ".git"));
    }

    /**
     * The result of {@link #create(List, Path)}.
     *
     * @param value  the service, or {@code null} when refused
     * @param detail the reason of a refusal
     * @param <V>    the value type
     */
    public record ServiceResult<V>(@Nullable V value, @Nullable String detail) {

        static <V> ServiceResult<V> ok(V value) {
            return new ServiceResult<>(value, null);
        }

        static <V> ServiceResult<V> refused(String detail) {
            return new ServiceResult<>(null, detail);
        }
    }
}
