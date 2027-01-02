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

import de.cuioss.git.document.store.DocumentCollection;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.service.RepositoryService;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.Ref;
import org.eclipse.jgit.lib.RefUpdate;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.storage.file.FileRepositoryBuilder;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jspecify.annotations.Nullable;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.channels.FileChannel;
import java.nio.channels.OverlappingFileLockException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Clock;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;

/**
 * The bare repositories behind the configuration of the test server ({@code test-server/README.adoc}, The
 * Repositories). Each start makes new signing keys and new repositories below the data directory, each with a first
 * commit signed by the test key, and a switch of the scenario puts them back to that state.
 */
@ApplicationScoped
public class TestRepositories {

    private static final String REMOTES = "remotes";
    private static final String KEY_DIRECTORY = "keys";
    private static final String SEED = "seed";
    /**
     * What the store keeps in a clone alone, beside what it mirrors from the remote: drafts, uploads and the marks of
     * a save or an anchoring under way, whose names the library does not publish.
     */
    private static final List<String> LOCAL = List.of(StoreReferences.DRAFTS, StoreReferences.APPLIED,
            StoreReferences.UPLOADS, "refs/applying/", "refs/anchoring/");

    private final Path data;
    /** Locked while this server uses the data directory. */
    private final FileChannel lock;
    private final TestKeys keys;
    /** The references of each remote as they are restored, by its configured alias. */
    private final Map<String, Map<String, ObjectId>> seeds = new LinkedHashMap<>();
    /** The repositories whose remote was put back and that the application has not fetched since. */
    private final Set<String> unfetched = new TreeSet<>();

    /**
     * Removes what an earlier start left in the data directory and makes the keys.
     *
     * @param data the data directory of the application, {@code audit-notary.data.dir}
     * @throws IllegalStateException if another test server uses the directory; nothing is removed then
     */
    @Inject
    public TestRepositories(@ConfigProperty(name = "audit-notary.data.dir") String data) {
        this(Path.of(data));
    }

    TestRepositories(Path data) {
        this.data = data.toAbsolutePath();
        this.lock = lock(this.data);
        for (String directory : List.of(REMOTES, KEY_DIRECTORY, SEED, RepositoryService.REPOSITORIES_DIR)) {
            delete(this.data.resolve(directory));
        }
        this.keys = TestKeys.in(this.data.resolve(KEY_DIRECTORY));
    }

    /** Takes the directory for this server alone; the system gives it back when the process ends. */
    private static FileChannel lock(Path directory) {
        try {
            Files.createDirectories(directory);
            var channel = FileChannel.open(directory.resolve("lock"), StandardOpenOption.CREATE,
                    StandardOpenOption.WRITE);
            if (isTaken(channel)) {
                channel.close();
                throw new IllegalStateException("Another test server uses the data directory " + directory);
            }
            return channel;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static boolean isTaken(FileChannel channel) throws IOException {
        try {
            return channel.tryLock() == null;
        } catch (OverlappingFileLockException _) {
            return true;
        }
    }

    @PreDestroy
    void release() {
        try {
            lock.close();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * @return the test keys
     */
    TestKeys keys() {
        return keys;
    }

    /**
     * Creates the repositories.
     *
     * @param configured the repositories of the configuration
     * @param clock      the clock of the first commits
     * @return the same repositories, each with the remote that was created for it
     */
    List<RepositorySettings> create(List<RepositorySettings> configured, Clock clock) {
        var first = new DocumentKey(new DocumentCollection(SEED, DocumentCollection.Kind.MAIN), "first");
        return configured.stream().map(repository -> {
            var remote = remote(repository.alias());
            init(remote);
            try (var writer = SeedWriter.open(remote, data.resolve(SEED).resolve(repository.alias() + ".git"), keys,
                         clock)) {
                writer.save(first, "The repository " + repository.alias() + " of the test server.\n");
            }
            keep(repository.alias());
            return new RepositorySettings(repository.alias(), "file:" + remote, repository.confidentiality(),
                    repository.retention(), null);
        }).toList();
    }

    /**
     * @param alias the alias of a repository
     * @return the directory of its remote
     */
    Path remote(String alias) {
        return data.resolve(REMOTES).resolve(alias + ".git");
    }

    /**
     * Takes the state a remote has now as the one a reset restores.
     *
     * @param alias the alias of the repository
     */
    void keep(String alias) {
        try (var repository = open(remote(alias))) {
            seeds.put(alias, references(repository));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Puts every repository back: the references of the remote and of the clone of the application. The application
     * fetches the repositories whose remote had changed before this returns. A repository it cannot fetch does not
     * keep the others from being put back.
     *
     * @param service       the repositories of the application
     * @param configuration the configuration of the application
     * @throws IllegalStateException if the application could not fetch a repository; the next reset fetches it again
     */
    public synchronized void reset(RepositoryService service, AuditNotaryConfiguration configuration) {
        seeds.forEach((alias, seed) -> {
            try {
                service.gitDirectory(alias).filter(Files::isDirectory).ifPresent(TestRepositories::dropLocal);
                if (restore(remote(alias), seed)) {
                    unfetched.add(alias);
                }
                if (unfetched.contains(alias) && fetch(service, configuration, alias)) {
                    unfetched.remove(alias);
                }
            } catch (IOException e) {
                throw new UncheckedIOException("The repository " + alias + " was not put back", e);
            }
        });
        if (!unfetched.isEmpty()) {
            throw new IllegalStateException("The application did not fetch the repositories " + unfetched);
        }
    }

    /** The writers of a repository share its clone, so the fetch of one is enough. */
    private boolean fetch(RepositoryService service, AuditNotaryConfiguration configuration, String alias) {
        var remote = remote(alias).toString();
        var writer = configuration.placement().entries().keySet().stream().map(service::writer)
                .flatMap(Optional::stream).filter(open -> open.entry().remote().equals(remote)).findFirst();
        // A repository that takes no new content now, as the one of an earlier year, has no current writer.
        // The refresh also records the recovery of a repository whose last fetch failed.
        if (!writer.map(StoreWriter::fetch).map(StoreResult::isOk).orElse(false) || !isFetched(service, alias)) {
            service.refresh();
        }
        return isFetched(service, alias);
    }

    private static boolean isFetched(RepositoryService service, String alias) {
        return service.states().stream().anyMatch(state -> state.alias().equals(alias) && state.fetchUp());
    }

    private static void dropLocal(Path clone) {
        try (var repository = open(clone)) {
            for (String prefix : LOCAL) {
                for (Ref reference : repository.getRefDatabase().getRefsByPrefix(prefix)) {
                    move(repository, reference.getName(), null);
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Moves the references of a remote back; answers whether one had moved. */
    private static boolean restore(Path remote, Map<String, ObjectId> seed) throws IOException {
        try (var repository = open(remote)) {
            var now = references(repository);
            if (now.equals(seed)) {
                return false;
            }
            for (String name : now.keySet()) {
                if (!seed.containsKey(name)) {
                    move(repository, name, null);
                }
            }
            for (var wanted : seed.entrySet()) {
                if (!wanted.getValue().equals(now.get(wanted.getKey()))) {
                    move(repository, wanted.getKey(), wanted.getValue());
                }
            }
            return true;
        }
    }

    private static void move(Repository repository, String name, @Nullable ObjectId wanted)
            throws IOException {
        var update = repository.updateRef(name);
        update.setForceUpdate(true);
        RefUpdate.Result result;
        if (wanted == null) {
            result = update.delete();
        } else {
            update.setNewObjectId(wanted);
            result = update.update();
        }
        if (result != RefUpdate.Result.FORCED && result != RefUpdate.Result.NEW
                && result != RefUpdate.Result.NO_CHANGE && result != RefUpdate.Result.FAST_FORWARD) {
            throw new IOException("The reference " + name + " was not moved: " + result);
        }
    }

    private static Map<String, ObjectId> references(Repository repository) throws IOException {
        Map<String, ObjectId> references = new HashMap<>();
        for (Ref reference : repository.getRefDatabase().getRefsByPrefix(Constants.R_REFS)) {
            references.put(reference.getName(), reference.getObjectId());
        }
        return references;
    }

    private static Repository open(Path gitDirectory) throws IOException {
        return new FileRepositoryBuilder().setGitDir(gitDirectory.toFile()).setBare().setMustExist(true).build();
    }

    private static void init(Path gitDirectory) {
        try (var repository = new FileRepositoryBuilder().setGitDir(gitDirectory.toFile()).setBare().build()) {
            repository.create(true);
            // The branch of a new repository is the one of the store, whatever the Git configuration of the user says.
            repository.updateRef(Constants.HEAD).link(StoreReferences.MAIN);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void delete(Path directory) {
        if (!Files.exists(directory)) {
            return;
        }
        try (var paths = Files.walk(directory)) {
            for (Path path : (Iterable<Path>) paths.sorted(Comparator.reverseOrder())::iterator) {
                Files.delete(path);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
