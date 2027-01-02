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
package de.cuioss.notary.audit.categories;

import de.cuioss.git.document.core.GitTreeEdit;
import de.cuioss.git.document.core.JGitRepositoryOperations;
import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.forms.AccessResult;
import de.cuioss.git.document.forms.CatalogResolver;
import de.cuioss.git.document.forms.Deadlines;
import de.cuioss.git.document.forms.DocumentDefinition;
import de.cuioss.git.document.forms.DocumentEntry;
import de.cuioss.git.document.forms.DocumentIndex;
import de.cuioss.git.document.forms.DocumentLayout;
import de.cuioss.git.document.forms.DocumentTransitions;
import de.cuioss.git.document.forms.LinkTargets;
import de.cuioss.git.document.forms.VerificationResult;
import de.cuioss.git.document.forms.YamlDocumentCodec;
import de.cuioss.git.document.store.AliasDocuments;
import de.cuioss.git.document.store.Attestation;
import de.cuioss.git.document.store.BinaryContent;
import de.cuioss.git.document.store.Caller;
import de.cuioss.git.document.store.DocumentKey;
import de.cuioss.git.document.store.PersonDirectory;
import de.cuioss.git.document.store.PersonEntry;
import de.cuioss.git.document.store.PersonQuery;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.SigningKeySource;
import de.cuioss.git.document.store.StoreConfiguration;
import de.cuioss.git.document.store.StoreIndex;
import de.cuioss.git.document.store.StoreOutcome;
import de.cuioss.git.document.store.StoreProviders;
import de.cuioss.git.document.store.StoreReferences;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.StoreResult;
import de.cuioss.git.document.store.StoreWriter;
import de.cuioss.git.document.store.TagCatalog;
import de.cuioss.git.document.store.TechnicalUser;
import org.eclipse.jgit.lib.CommitBuilder;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.PersonIdent;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.lib.TreeFormatter;
import org.eclipse.jgit.revwalk.RevWalk;
import org.eclipse.jgit.storage.file.FileRepositoryBuilder;
import org.eclipse.jgit.transport.UsernamePasswordCredentialsProvider;
import org.eclipse.jgit.treewalk.TreeWalk;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static de.cuioss.notary.audit.categories.ModuleDefinition.value;

/**
 * The document types of one module over a bare repository in a temporary directory, written through the library: a test
 * performs the transitions and the stage operations of a definition as the application will. Every catalog entry and
 * every person exists, every user holds every right, and the identity check answers what {@link #verified} says.
 */
final class ModuleStore implements AutoCloseable {

    private static final Instant NOW = Instant.parse("2026-11-26T10:00:00Z");
    private static final Caller AUTHOR = Caller.of("test-authority", "p-author");

    private final Map<String, DocumentDefinition> definitions = new HashMap<>();
    private final Map<String, DocumentTransitions> transitions = new HashMap<>();
    private final StoreWriter writer;
    private final Repository clone;
    private final StoreIndex<DocumentEntry> index;
    private boolean verified = true;

    private ModuleStore(ModuleDefinition module, Path temp) throws IOException {
        var remote = temp.resolve("remote.git");
        createRemote(remote);
        for (String kind : ModuleDefinition.MODULES.get(module.module())) {
            definitions.put(kind, module.document(kind));
        }
        var entry = new StoreRepository(module.module(), remote.toUri().toString(), "internal", null);
        var configuration = value(StoreConfiguration.from(Map.of(
                "save", Map.of("max-attempts", 3),
                "drafts", Map.of("expiry", "P30D"),
                "fetch", Map.of("interval", "PT10M"),
                "signing", Map.of("key", "test-key")), RemotePolicy.localOnly()));
        var gitDir = temp.resolve("clone.git");
        writer = value(StoreWriter.open(entry, gitDir,
                new TechnicalUser("store", null, new UsernamePasswordCredentialsProvider("store", "secret")),
                configuration, List.of(), new StoreProviders(new GeneratedKey(), new EveryPerson(), null),
                new JGitRepositoryOperations(RemotePolicy.localOnly()), Clock.fixed(NOW, ZoneOffset.UTC)));
        clone = new FileRepositoryBuilder().setGitDir(gitDir.toFile()).setMustExist(true).build();
        index = value(StoreIndex.open(writer, DocumentIndex.contributors(definitions.values())));
        var registry = value(RepositoryRegistry.of(List.of(entry), RemotePolicy.localOnly()));
        var targets = new LinkTargets(module.kinds(), Map.of(module.module(),
                value(AliasDocuments.of(registry, module.module(), Map.of(entry, index)))), new EveryEntry());
        definitions.forEach((kind, definition) -> transitions.put(kind, new DocumentTransitions(writer, clone,
                definition, targets, new EveryPerson(),
                request -> verified ? VerificationResult.VERIFIED : VerificationResult.NOT_VERIFIED,
                request -> AccessResult.GRANTED)));
    }

    static ModuleStore open(String module, Path temp) {
        try {
            return new ModuleStore(ModuleDefinition.of(module), temp);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Lets every later identity check succeed or fail. */
    void verified(boolean answer) {
        verified = answer;
    }

    DocumentKey key(String kind, String id) {
        return new DocumentKey(definitions.get(kind).kind().documentCollection(), id);
    }

    /** Performs a transition that also writes the document: its data and its narrative fragments. */
    DocumentTransitions.Result perform(String kind, DocumentKey key, String transition, Map<String, ?> data,
            Map<String, String> narrative) {
        return transitions.get(kind).perform(AUTHOR, Attestation.empty(), key, transition,
                change(kind, key, data, narrative));
    }

    DocumentTransitions.Result perform(String kind, DocumentKey key, String transition) {
        return transitions.get(kind).perform(AUTHOR, Attestation.empty(), key, transition, unchanged(transition));
    }

    DocumentTransitions.Result complete(String kind, DocumentKey key, String stage) {
        return transitions.get(kind).complete(AUTHOR, Attestation.empty(), key, stage, unchanged(stage));
    }

    DocumentTransitions.Result reopen(String kind, DocumentKey key, String stage) {
        return transitions.get(kind).reopen(AUTHOR, Attestation.empty(), key, stage, unchanged(stage));
    }

    List<Deadlines.Tracked> deadlines(String kind, Instant at) {
        return value(new Deadlines(definitions.get(kind)).statuses(index, clone, at));
    }

    /** The generated output of a document at the commit of a transition. */
    String output(String kind, DocumentTransitions.Result.Performed performed) {
        var definition = definitions.get(kind);
        var path = value(new DocumentLayout(definition.kind(), definition.schema()).output(performed.key().id()));
        try (var walk = new RevWalk(clone);
             var file = TreeWalk.forPath(clone, path,
                     walk.parseCommit(ObjectId.fromString(performed.commitId())).getTree())) {
            return new String(clone.open(file.getObjectId(0)).getBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static DocumentTransitions.Change unchanged(String message) {
        return DocumentTransitions.Change.of(List.of(), message);
    }

    private DocumentTransitions.Change change(String kind, DocumentKey key, Map<String, ?> data,
            Map<String, String> narrative) {
        var definition = definitions.get(kind);
        var layout = new DocumentLayout(definition.kind(), definition.schema());
        var codec = new YamlDocumentCodec(definition.schema());
        var split = layout.split(data);
        List<GitTreeEdit> edits = new ArrayList<>();
        edits.add(new GitTreeEdit.Put(value(layout.document(key.id())), codec.encode(split.document())));
        split.parts().forEach((part, content) -> edits.add(
                new GitTreeEdit.Put(value(layout.part(key.id(), part)), codec.part(part).encode(content))));
        narrative.forEach((name, text) -> edits.add(
                new GitTreeEdit.Put(value(layout.narrative(key.id(), name)), text.getBytes(StandardCharsets.UTF_8))));
        return DocumentTransitions.Change.of(edits, "Edit");
    }

    /** A bare repository whose branch {@code main}, which a release merges into, holds an empty first commit. */
    private static void createRemote(Path directory) throws IOException {
        try (var remote = new FileRepositoryBuilder().setGitDir(directory.toFile()).setBare().build()) {
            remote.create(true);
            try (var inserter = remote.newObjectInserter()) {
                var commit = new CommitBuilder();
                commit.setTreeId(inserter.insert(new TreeFormatter()));
                commit.setAuthor(new PersonIdent("fixture", ""));
                commit.setCommitter(new PersonIdent("fixture", ""));
                commit.setMessage("Seed main");
                var update = remote.updateRef(StoreReferences.MAIN);
                update.setNewObjectId(inserter.insert(commit));
                inserter.flush();
                update.update();
            }
        }
    }

    @Override
    public void close() {
        index.close();
        clone.close();
        writer.close();
    }

    /** Catalogs in which every entry exists; {@code topic} is the one catalog of tags. */
    private static final class EveryEntry implements CatalogResolver {

        private static final String TOPIC = "topic";

        @Override
        public StoreResult<Boolean> resolve(String catalog, String id) {
            return StoreResult.ok(true);
        }

        @Override
        public Optional<TagCatalog> tagCatalog(String catalog) {
            return TOPIC.equals(catalog)
                    ? Optional.of(new TagCatalog(TOPIC, Set.of(TagCatalog.Carrier.DOCUMENTS),
                    TagCatalog.Cardinality.MANY))
                    : Optional.empty();
        }
    }

    /** A directory in which every pseudonym is a member, and the subject of a caller is the pseudonym. */
    private static final class EveryPerson implements PersonDirectory {

        @Override
        public String id() {
            return "every-person";
        }

        @Override
        public StoreResult<String> pseudonym(String authority, String subject) {
            return StoreResult.ok(subject);
        }

        @Override
        public StoreResult<PersonEntry> entry(String pseudonym) {
            return StoreResult.ok(new PersonEntry.Member(pseudonym, pseudonym, Set.of(), List.of(), null, null));
        }

        @Override
        public StoreResult<List<PersonEntry.Member>> find(PersonQuery query) {
            return StoreResult.of(StoreOutcome.NOT_SUPPORTED, "no search");
        }

        @Override
        public StoreResult<BinaryContent> image(String pseudonym) {
            return StoreResult.of(StoreOutcome.NOT_SUPPORTED, "no images");
        }
    }

    /** Signs with an Ed25519 key generated for the test. */
    private static final class GeneratedKey implements SigningKeySource {

        private static final String TYPE = "ssh-ed25519";
        private static final int KEY_BYTES = 32;

        private final KeyPair pair;

        GeneratedKey() {
            try {
                pair = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        public String id() {
            return "generated";
        }

        @Override
        public StoreResult<byte[]> sign(String keyReference, byte[] data) {
            try {
                var signature = Signature.getInstance("Ed25519");
                signature.initSign(pair.getPrivate());
                signature.update(data);
                return StoreResult.ok(signature.sign());
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
        }

        /**
         * The public key as an OpenSSH line: the encoded key ends with the 32 bytes of the key itself
         * (<a href="https://www.rfc-editor.org/rfc/rfc8410#section-4">RFC 8410, section 4</a>).
         */
        @Override
        public StoreResult<String> publicKey(String keyReference) {
            byte[] encoded = pair.getPublic().getEncoded();
            byte[] type = TYPE.getBytes(StandardCharsets.US_ASCII);
            var blob = new ByteArrayOutputStream();
            try (var out = new DataOutputStream(blob)) {
                out.writeInt(type.length);
                out.write(type);
                out.writeInt(KEY_BYTES);
                out.write(Arrays.copyOfRange(encoded, encoded.length - KEY_BYTES, encoded.length));
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            return StoreResult.ok(TYPE + " " + Base64.getEncoder().encodeToString(blob.toByteArray()));
        }
    }
}
