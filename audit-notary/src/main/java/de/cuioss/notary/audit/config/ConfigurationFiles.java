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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import com.fasterxml.jackson.dataformat.yaml.YAMLParser;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Consumer;
import java.util.function.Predicate;

/**
 * The files of the configuration directory, named by their path in it.
 *
 * @param directory the configuration directory
 * @param sink      receives the violations
 */
record ConfigurationFiles(Path directory, Consumer<Violation> sink) {

    static final String MODULES = "modules";
    static final String CATEGORIES = "categories";
    static final String YAML = ".yaml";

    /**
     * Reads {@code off} as a text, so that a module file writes {@code state: off} without quotes. Without the feature
     * Jackson reads yes, no, on and off as booleans (Javadoc of
     * {@code YAMLParser.Feature.PARSE_BOOLEAN_LIKE_WORDS_AS_STRINGS}, jackson-dataformat-yaml).
     */
    private static final ObjectMapper MAPPER = new ObjectMapper(new YAMLFactory()
            .enable(YAMLParser.Feature.PARSE_BOOLEAN_LIKE_WORDS_AS_STRINGS));

    void report(String file, ViolationCode code, String rule) {
        sink.accept(new Violation(file, "", code, rule));
    }

    /**
     * @return the names of the module files without their ending, in alphabetical order
     */
    List<String> moduleFiles() {
        return names(MODULES, path -> Files.isRegularFile(path) && path.toString().endsWith(YAML)).stream()
                .map(name -> name.substring(0, name.length() - YAML.length())).toList();
    }

    /**
     * @return the names of the directories of the document categories, in alphabetical order
     */
    List<String> categoryDirectories() {
        return names(CATEGORIES, Files::isDirectory);
    }

    /** A name with a leading dot belongs to the file system or a tool, not to the configuration. */
    private List<String> names(String parent, Predicate<Path> filter) {
        var path = directory.resolve(parent);
        if (!Files.isDirectory(path)) {
            return List.of();
        }
        try (var children = Files.list(path)) {
            return children.filter(filter).map(child -> child.getFileName().toString())
                    .filter(name -> !name.startsWith(".")).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Reads a file that takes no placeholder.
     *
     * @param file the path of the file
     * @return its mapping; empty, with a violation, when the file is missing or holds none
     */
    Optional<YamlNode> read(String file) {
        var root = parse(file).map(tree -> new YamlNode(file, "", tree, sink));
        root.ifPresent(ConfigurationFiles::refusePlaceholders);
        return root;
    }

    /**
     * @param file the path of the file
     * @return its mapping as maps, lists and scalars; empty, with a violation, when the file is missing or holds none
     */
    Optional<Map<?, ?>> parse(String file) {
        var path = directory.resolve(file);
        if (!Files.isRegularFile(path)) {
            report(file, ViolationCode.FILE_NOT_FOUND, "the file is missing");
            return Optional.empty();
        }
        JsonNode tree;
        try {
            tree = MAPPER.readTree(path.toFile());
        } catch (IOException _) {
            report(file, ViolationCode.SYNTAX, "the file is no valid YAML");
            return Optional.empty();
        }
        if (tree.isObject()) {
            return Optional.of(MAPPER.convertValue(tree, Map.class));
        }
        report(file, ViolationCode.TYPE, "the document is no mapping");
        return Optional.empty();
    }

    private static void refusePlaceholders(YamlNode node) {
        switch (node.value()) {
            case String text when text.contains("${") ->
                node.report(ViolationCode.PLACEHOLDER, "must hold no placeholder");
            case Map<?, ?> _ -> node.keys().forEach(key -> refusePlaceholders(node.child(key)));
            case List<?> _ -> node.entries().forEach(ConfigurationFiles::refusePlaceholders);
            case null, default -> {
                // Every other value holds no text.
            }
        }
    }
}
