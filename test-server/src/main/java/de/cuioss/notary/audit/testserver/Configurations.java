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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import com.fasterxml.jackson.dataformat.yaml.YAMLParser;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.PlacementMap;
import de.cuioss.notary.audit.config.RepositoryRules;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.lang.reflect.RecordComponent;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * The configurations of the test server a test chooses by name: the configuration directory, named {@link #DEFAULT},
 * and those of {@code configurations.yaml}, each the directory with some top-level keys of some of its files replaced
 * ({@code test-server/README.adoc}, The Configurations). All are read and validated once, by the loader of the
 * application.
 *
 * @param contents the content elements of each configuration by its name, the default first
 */
public record Configurations(Map<String, ContentSettings> contents) {

    /** The name of the configuration of the directory itself. */
    public static final String DEFAULT = "default";

    private static final String ID = "id";

    /**
     * Reads a file as the application reads it ({@code ConfigurationFiles}): a word as {@code off} stays the text it is,
     * so that a file written back states what it stated.
     */
    private static final ObjectMapper YAML = new ObjectMapper(new YAMLFactory()
            .enable(YAMLParser.Feature.PARSE_BOOLEAN_LIKE_WORDS_AS_STRINGS));

    /**
     * Keeps the order of the names.
     *
     * @param contents the content elements by the name of their configuration
     */
    public Configurations {
        contents = Collections.unmodifiableMap(new LinkedHashMap<>(contents));
    }

    /**
     * @param directory the configuration directory
     * @param named     the file that names the other configurations
     * @param work      a directory of the server's own, below which each configuration is written before it is read
     * @param rules     the rules of the Git library on the repositories
     * @return the configurations
     * @throws IllegalStateException if a configuration is not valid, names a file the directory does not hold, or
     *                               differs from the directory in more than its content elements
     */
    public static Configurations load(Path directory, Path named, Path work, RepositoryRules rules) {
        var loader = ConfigurationLoader.fromProcessEnvironment(rules);
        var base = valid(DEFAULT, loader, directory);
        Map<String, ContentSettings> contents = new LinkedHashMap<>();
        contents.put(DEFAULT, base.content());
        try {
            var variants = YAML.readTree(named.toFile());
            for (var variant : variants.properties()) {
                var name = variant.getKey();
                if (DEFAULT.equals(name)) {
                    throw refused(name, "is the directory " + directory);
                }
                contents.put(name, content(name, variant.getValue(), new Directories(directory, work), loader, base));
            }
        } catch (IOException e) {
            throw new UncheckedIOException("The configurations of " + named + " cannot be read", e);
        }
        return new Configurations(contents);
    }

    /**
     * @param name the name of a configuration
     * @return its content elements; empty for a name no configuration has
     */
    public Optional<ContentSettings> content(String name) {
        return Optional.ofNullable(contents.get(name));
    }

    /**
     * @return the names, the default first
     */
    public List<String> names() {
        return List.copyOf(contents.keySet());
    }

    /** The configuration directory, and the directory below which a configuration is written. */
    private record Directories(Path configuration, Path work) {
    }

    private static ContentSettings content(String name, JsonNode files, Directories directories,
            ConfigurationLoader loader, AuditNotaryConfiguration base) throws IOException {
        Files.createDirectories(directories.work());
        var copy = Files.createTempDirectory(directories.work(), "configuration-");
        try {
            if (!files.isObject()) {
                throw refused(name, "names no files");
            }
            copy(directories.configuration(), copy);
            for (var file : files.properties()) {
                replaceKeys(name, copy, file.getKey(), file.getValue());
            }
            var read = valid(name, loader, copy);
            var changed = changedBesideContent(base, read);
            if (!changed.isEmpty()) {
                throw refused(name, "changes more than the content elements: " + changed);
            }
            return read.content();
        } finally {
            delete(copy);
        }
    }

    private static IllegalStateException refused(String name, String reason) {
        return new IllegalStateException("The configuration " + name + " " + reason);
    }

    /**
     * The parts of a configuration, beside its content elements, that differ from those of the directory: every
     * component of the record is compared, the content by its language alone and the placement by its entries.
     */
    private static List<String> changedBesideContent(AuditNotaryConfiguration base, AuditNotaryConfiguration read) {
        List<String> changed = new ArrayList<>();
        for (RecordComponent part : AuditNotaryConfiguration.class.getRecordComponents()) {
            if (!Objects.equals(compared(part, base), compared(part, read))) {
                changed.add(part.getName());
            }
        }
        return changed;
    }

    /** What is compared of a part of a configuration. */
    private static Object compared(RecordComponent part, AuditNotaryConfiguration configuration) {
        try {
            return switch (part.getAccessor().invoke(configuration)) {
                case ContentSettings content -> content.language();
                case PlacementMap placement -> placement.entries();
                case Object other -> other;
            };
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("The part " + part.getName() + " of a configuration cannot be read", e);
        }
    }

    private static void replaceKeys(String name, Path copy, String file, JsonNode keys) throws IOException {
        var path = copy.resolve(file).normalize();
        if (!path.startsWith(copy) || !Files.isRegularFile(path)) {
            throw refused(name, "names " + file + ", which is no file of the configuration directory");
        }
        if (!(YAML.readTree(path.toFile()) instanceof ObjectNode tree)) {
            throw refused(name, "names " + file + ", which is no mapping");
        }
        if (!keys.isObject()) {
            throw refused(name, "names no keys of " + file);
        }
        for (var key : keys.properties()) {
            if (tree.get(key.getKey()) instanceof ArrayNode entries && key.getValue() instanceof ObjectNode byId) {
                replaceEntries(name, file + "#/" + key.getKey(), entries, byId);
            } else {
                tree.set(key.getKey(), key.getValue());
            }
        }
        YAML.writeValue(path.toFile(), tree);
    }

    /**
     * Replaces entries of a list by their id: the list of the directory keeps its entries and their order, and each
     * entry a configuration names is the id with the members written there.
     */
    private static void replaceEntries(String name, String list, ArrayNode entries, ObjectNode byId) {
        for (var replacement : byId.properties()) {
            var place = -1;
            for (int index = 0; index < entries.size(); index++) {
                if (replacement.getKey().equals(entries.get(index).path(ID).asText())) {
                    place = index;
                }
            }
            if (place < 0 || !(replacement.getValue() instanceof ObjectNode members)) {
                throw refused(name, "names the entry " + replacement.getKey() + " of " + list
                        + ", which the list does not have or which is given no mapping");
            }
            var entry = YAML.createObjectNode().put(ID, replacement.getKey());
            entry.setAll(members);
            entries.set(place, entry);
        }
    }

    private static AuditNotaryConfiguration valid(String name, ConfigurationLoader loader, Path directory) {
        var result = loader.load(directory);
        var read = result.configuration();
        if (!result.isValid() || read == null) {
            throw refused(name, "is not valid: " + result.violations());
        }
        return read;
    }

    private static void copy(Path from, Path to) throws IOException {
        try (var paths = Files.walk(from)) {
            for (var source : paths.toList()) {
                var target = to.resolve(from.relativize(source).toString());
                if (Files.isDirectory(source)) {
                    Files.createDirectories(target);
                } else {
                    Files.copy(source, target);
                }
            }
        }
    }

    private static void delete(Path directory) throws IOException {
        try (var paths = Files.walk(directory)) {
            for (var path : paths.sorted(Comparator.reverseOrder()).toList()) {
                Files.delete(path);
            }
        }
    }
}
