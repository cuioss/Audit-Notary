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

import de.cuioss.git.document.core.JGitRepositoryOperations;
import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.core.RepositoryOperations;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.StoreConfiguration;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.TechnicalUser;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.KeySettings;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.Violation;
import de.cuioss.tools.logging.CuiLogger;
import org.jspecify.annotations.Nullable;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Function;

import static de.cuioss.notary.audit.AuditNotaryLogMessages.INFO;
import static de.cuioss.notary.audit.AuditNotaryLogMessages.WARN;

/**
 * Keeps a local bare copy of every configured repository below the data directory, open for writing, and fetches it
 * (AUN-CONF-2, AUN-OPS-2, AUN-GEN-6), through the {@code git-document-repository} libraries only (AUN-GEN-4).
 * <p>
 * Each entry of the placement map has a {@link StoreWriter} of its own ({@link RegistryEntries}); the writers of one
 * repository share its local copy. A writer signs with the commit-signing key, and every fetch and push carries the one
 * Git credential ({@link GitCredential}). The content of a person entry or a
 * catalog is not read here.
 * <p>
 * A repository is <em>present</em> once its writers are open, over a clone made now or kept on the volume; a failed
 * fetch later keeps it present and marks only its fetch {@code DOWN}, so readiness stays {@code UP} while reads are
 * served from the last fetched state. A repository that could not be opened is tried again by the next refresh.
 * <p>
 * Nothing is anchored and no draft expires yet: the writers hold what both need, and no schedule is registered.
 */
public class RepositoryService implements AutoCloseable {

    private static final CuiLogger LOGGER = new CuiLogger(RepositoryService.class);

    /** The directory below the data directory that holds the bare repositories. */
    public static final String REPOSITORIES_DIR = "repositories";

    private static final String HTTPS = "https://";
    private static final int HTTPS_PORT = 443;
    /** The committer of every commit of the application. */
    private static final String COMMITTER = "Audit Notary";
    /** How long a shutdown waits for a refresh that is under way. */
    private static final long CLOSE_WAIT_SECONDS = 10;

    private final RegistryEntries entries;
    private final RepositoryRegistry registry;
    private final Opening opening;
    private final Path repositoriesDir;
    /** The fetch state per alias; guarded by the monitor of this service, which is never held during Git transport. */
    private final Map<String, RepositoryState> states = new LinkedHashMap<>();
    /** The open writers by their entry; guarded by the monitor of this service. */
    private final Map<StoreRepository, StoreWriter> writers = new HashMap<>();
    /** Whether the service is closed and opens nothing more; guarded by the monitor of this service. */
    private boolean closed;
    /** Keeps refreshes one at a time without blocking the readers of the state. */
    private final ReentrantLock refreshLock = new ReentrantLock();

    private RepositoryService(RegistryEntries entries, RepositoryRegistry registry, Opening opening,
            Path dataDirectory) {
        this.entries = entries;
        this.registry = registry;
        this.opening = opening;
        this.repositoriesDir = dataDirectory.resolve(REPOSITORIES_DIR);
        entries.byRepository().keySet().forEach(alias -> states.put(alias, new RepositoryState(alias, false, false)));
    }

    /**
     * What every writer is opened with.
     *
     * @param user          the technical user
     * @param configuration the configuration of the library
     * @param providers     the signing key source, the person directory and the anchor provider
     * @param operations    the Git operations of the library
     * @param clock         the clock of every commit
     */
    private record Opening(TechnicalUser user, StoreConfiguration configuration, StoreProviders providers,
    RepositoryOperations operations, Clock clock) {

        StoreResult<StoreWriter> open(StoreRepository entry, Path gitDir) {
            // No collection is declared: each area declares its own when the application serves it.
            return StoreWriter.open(entry, gitDir, user, configuration, List.of(), providers, operations, clock);
        }
    }

    /**
     * Builds the registry, the operations and the providers for a configuration. It contacts no remote.
     *
     * @param configuration the validated configuration
     * @param dataDirectory the data directory, {@code /app/data} in the container
     * @param clock         the clock of the application
     * @return the service, or the library's refusal as detail, which names no value
     */
    public static ServiceResult<RepositoryService> create(AuditNotaryConfiguration configuration, Path dataDirectory,
            Clock clock) {
        return create(configuration, dataDirectory, clock, StoreProviders::load);
    }

    /**
     * @param configuration the validated configuration
     * @param dataDirectory the data directory
     * @param clock         the clock of the application
     * @param providers     selects the providers of the library
     * @return the service, or the library's refusal as detail
     */
    static ServiceResult<RepositoryService> create(AuditNotaryConfiguration configuration, Path dataDirectory,
            Clock clock, Function<StoreConfiguration, StoreResult<StoreProviders>> providers) {
        var registered = register(configuration.repositories());
        var registration = registered.value();
        if (registration == null) {
            return ServiceResult.refused(String.valueOf(registered.detail()));
        }
        var entries = RegistryEntries.of(configuration.repositories(), configuration.placement());
        var placed = RepositoryRegistry.of(entries.all(), registration.policy());
        var configured = StoreSetup.configuration(configuration.store(), configuration.keys(),
                configuration.fetchInterval(), registration.policy());
        var registry = placed.value();
        var store = configured.value();
        if (registry == null || store == null) {
            return ServiceResult.refused(String.valueOf(registry == null ? placed.detail() : configured.detail()));
        }
        var selected = providers.apply(store);
        var selection = selected.value();
        if (selection == null) {
            return ServiceResult.refused(String.valueOf(selected.detail()));
        }
        // The file was read by the rules of the start already; it can have changed since.
        var reading = GitCredential.read(configuration.keys().gitCredentialRef());
        var credential = reading.credential();
        if (credential == null) {
            return ServiceResult.refused(KeySettings.GIT_CREDENTIAL_REF + " "
                    + Optional.ofNullable(reading.violation()).map(Violation::rule).orElse(""));
        }
        var opening = new Opening(new TechnicalUser(COMMITTER, null, credential), store, selection,
                new JGitRepositoryOperations(registration.policy()), clock);
        return ServiceResult.ok(new RepositoryService(entries, registry, opening, dataDirectory));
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
     * Makes sure every repository is open for writing: an existing local copy is opened, a missing one is cloned. A
     * repository that could not be opened stays absent; the next refresh tries again. Refreshes run one at a time; the
     * state stays readable while a clone or fetch waits for the remote. A closed service does nothing.
     */
    public void refresh() {
        refreshLock.lock();
        try {
            entries.byRepository().forEach(this::refresh);
        } finally {
            refreshLock.unlock();
        }
    }

    private void refresh(String alias, List<StoreRepository> placed) {
        if (isClosed()) {
            return;
        }
        if (isPresent(alias) || open(alias, placed)) {
            fetch(alias, placed.getFirst());
        }
    }

    private synchronized boolean isClosed() {
        return closed;
    }

    private synchronized boolean isPresent(String alias) {
        var known = states.get(alias);
        return known != null && known.present();
    }

    private synchronized void recordState(RepositoryState state) {
        states.put(state.alias(), state);
    }

    private synchronized Optional<StoreWriter> writer(StoreRepository entry) {
        return Optional.ofNullable(writers.get(entry));
    }

    /** Keeps an opened writer; one that was opened while the service closed is closed at once. */
    private synchronized boolean keep(StoreRepository entry, StoreWriter writer) {
        if (closed) {
            writer.close();
            return false;
        }
        writers.put(entry, writer);
        return true;
    }

    /**
     * Opens the writers of a repository that are not open yet. The first one clones the repository when there is no
     * local copy; the others share it.
     */
    private boolean open(String alias, List<StoreRepository> placed) {
        var gitDir = gitDir(alias);
        var existed = Files.isDirectory(gitDir);
        for (StoreRepository entry : placed) {
            if (writer(entry).isEmpty()) {
                var opened = opening.open(entry, gitDir);
                var writer = opened.value();
                if (writer == null) {
                    LOGGER.warn(WARN.CLONE_FAILED, alias, outcome(opened), opened.detail());
                    return false;
                }
                if (!keep(entry, writer)) {
                    return false;
                }
            }
        }
        LOGGER.info(INFO.REPOSITORY_READY, alias);
        // A fresh clone has reached the remote; an existing one is opened without it, so its fetch state stays DOWN
        // until the fetch that follows succeeds.
        recordState(new RepositoryState(alias, true, !existed));
        return true;
    }

    /** One fetch serves every writer of the repository, because they share its local copy. */
    private void fetch(String alias, StoreRepository entry) {
        var writer = writer(entry);
        if (writer.isEmpty()) {
            return;
        }
        var result = writer.get().fetch();
        if (!result.isOk()) {
            LOGGER.warn(WARN.FETCH_FAILED, alias, outcome(result), result.detail());
        }
        recordState(new RepositoryState(alias, true, result.isOk()));
    }

    private static String outcome(StoreResult<?> result) {
        return result.outcome() instanceof StoreResult.PassedOn(var git) ? git.name() : result.outcome().toString();
    }

    private Path gitDir(String alias) {
        return repositoriesDir.resolve(alias + ".git");
    }

    /**
     * The writer that takes the new content of a key of the placement map now.
     *
     * @param key the id of a content element, {@code <element>/<document type>}, {@code configuration},
     *            {@code catalogs} or {@code persons}
     * @return the writer; empty for a key the map does not have, and while no writer of its entry could be opened
     */
    public Optional<StoreWriter> writer(String key) {
        return Optional.ofNullable(entries.aliases().get(key))
                .flatMap(alias -> registry.current(alias, opening.clock().instant())).flatMap(this::writer);
    }

    /**
     * Closes every writer. A refresh that is under way is waited for a short time; the writers are closed also when it
     * has not ended by then, as at a remote that does not answer. The service opens nothing afterwards.
     */
    @Override
    public void close() {
        var open = end();
        var idle = false;
        try {
            idle = refreshLock.tryLock(CLOSE_WAIT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException _) {
            Thread.currentThread().interrupt();
        }
        try {
            open.forEach(StoreWriter::close);
        } finally {
            if (idle) {
                refreshLock.unlock();
            }
        }
    }

    private synchronized List<StoreWriter> end() {
        closed = true;
        var open = List.copyOf(writers.values());
        writers.clear();
        return open;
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
        return entries.byRepository().containsKey(alias) ? Optional.of(gitDir(alias)) : Optional.empty();
    }

    /**
     * The result of {@link #create(AuditNotaryConfiguration, Path, Clock)}.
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
