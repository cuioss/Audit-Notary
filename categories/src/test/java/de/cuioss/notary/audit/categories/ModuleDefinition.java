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

import de.cuioss.git.document.core.RemotePolicy;
import de.cuioss.git.document.forms.DocumentDefinition;
import de.cuioss.git.document.forms.DocumentTemplate;
import de.cuioss.git.document.forms.DocumentUnits;
import de.cuioss.git.document.forms.FormSchema;
import de.cuioss.git.document.forms.FormsResult;
import de.cuioss.git.document.forms.Kind;
import de.cuioss.git.document.forms.KindConfiguration;
import de.cuioss.git.document.forms.StageSet;
import de.cuioss.git.document.forms.YamlDocumentCodec;
import de.cuioss.git.document.store.RepositoryRegistry;
import de.cuioss.git.document.store.StoreRepository;
import de.cuioss.git.document.store.StoreResult;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * The category definition of a module as the library loads it: {@code kinds.yaml} through {@link KindConfiguration} and
 * the files of each kind through their parsers.
 *
 * @param module    the id of the module, which is the alias of its kinds as well
 * @param directory the directory of the definition
 * @param kinds     the loaded kinds
 */
record ModuleDefinition(String module, Path directory, KindConfiguration kinds) {

    /** The directory of all definitions, a resource of this module. */
    static final Path DEFINITIONS = Path.of("src/main/resources/categories");

    /** The modules with a definition, and the kinds of each in the order of {@code kinds.yaml}. */
    static final Map<String, List<String>> MODULES = Map.of(
            "samm", List.of("scope", "assessment"),
            "isms", List.of("policy", "isms-scope", "audit-report", "management-review", "risk"),
            "incident-reports", List.of("incident"));

    private static final Path EXAMPLES = Path.of("src/test/resources/examples");

    /** A schema that says nothing, to read any YAML or JSON file through the codec of the library. */
    private static final FormSchema ANYTHING = value(FormSchema.parse("anything.json", """
            {"$schema": "https://json-schema.org/draft/2020-12/schema", "type": "object"}
            """.getBytes(StandardCharsets.UTF_8)));

    static ModuleDefinition of(String module) {
        var directory = DEFINITIONS.resolve(module);
        return new ModuleDefinition(module, directory, value(load(module, directory)));
    }

    /** Loads the definition of a module from a directory, with the id of the module as the one alias. */
    static FormsResult<KindConfiguration> load(String module, Path directory) {
        return KindConfiguration.fromDirectory(directory, value(RepositoryRegistry.of(
                List.of(new StoreRepository(module, "file:///" + module + ".git", "internal", null)),
                RemotePolicy.localOnly())));
    }

    Kind kind(String id) {
        return kinds.find(id).orElseThrow(() -> new AssertionError(module + " has no kind " + id));
    }

    /** The definition of one kind, its files read and checked against each other by the library. */
    DocumentDefinition document(String id) {
        var kind = kind(id);
        var template = Objects.requireNonNull(kind.template(), "every kind of a module has a template");
        var stages = kind.stages();
        return value(DocumentDefinition.of(kind,
                value(FormSchema.parse(kind.schema(), read(directory.resolve(kind.schema())))),
                value(DocumentUnits.parse(kind.workflow(), read(directory.resolve(kind.workflow())))),
                stages == null ? StageSet.none() : value(StageSet.parse(stages, read(directory.resolve(stages)))),
                value(DocumentTemplate.parse(template, read(directory.resolve(template))))));
    }

    /** The complete example of a kind, its parts joined. */
    Map<String, Object> example(String id) {
        return tree(EXAMPLES.resolve(module).resolve(id + ".yaml"));
    }

    /** The output the template makes of the example of a kind. */
    String exampleOutput(String id) {
        return new String(read(EXAMPLES.resolve(module).resolve(id + ".adoc")), StandardCharsets.UTF_8);
    }

    /** Reads a YAML or JSON file into maps, lists and scalars. */
    static Map<String, Object> tree(Path file) {
        return value(new YamlDocumentCodec(ANYTHING).decode(read(file)));
    }

    static byte[] read(Path file) {
        try {
            return Files.readAllBytes(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static <T> T value(FormsResult<T> result) {
        if (!result.isOk()) {
            throw new AssertionError(result.outcome() + ": " + result.detail());
        }
        return Objects.requireNonNull(result.value());
    }

    static <T> T value(StoreResult<T> result) {
        if (!result.isOk()) {
            throw new AssertionError(result.outcome() + ": " + result.detail());
        }
        return Objects.requireNonNull(result.value());
    }
}
