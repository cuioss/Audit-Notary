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

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.DeserializationFeature;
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
     * {@code YAMLParser.Feature.PARSE_BOOLEAN_LIKE_WORDS_AS_STRINGS}, jackson-dataformat-yaml). A key written twice and a
     * second document are refused: without the two features the later value overwrites the earlier one, and no check is
     * made for what follows the first document (Javadoc of {@code DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY}
     * and {@code DeserializationFeature.FAIL_ON_TRAILING_TOKENS}, jackson-databind).
     */
    private static final ObjectMapper MAPPER = new ObjectMapper(new YAMLFactory()
            .enable(YAMLParser.Feature.PARSE_BOOLEAN_LIKE_WORDS_AS_STRINGS))
            .enable(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY, DeserializationFeature.FAIL_ON_TRAILING_TOKENS);

    void report(String file, ViolationCode code, String rule) {
        sink.accept(new Violation(file, "", code, rule));
    }

    /**
     * @return the names of the module files without their ending, in alphabetical order; empty, with a violation, when
     * the directory cannot be read
     */
    Optional<List<String>> moduleFiles() {
        return names(MODULES, path -> Files.isRegularFile(path) && path.toString().endsWith(YAML))
                .map(names -> names.stream().map(name -> name.substring(0, name.length() - YAML.length())).toList());
    }

    /**
     * @return the names of the directories of the document categories, in alphabetical order; empty, with a violation,
     * when the directory that holds them cannot be read
     */
    Optional<List<String>> categoryDirectories() {
        return names(CATEGORIES, Files::isDirectory);
    }

    /** A name with a leading dot belongs to the file system or a tool, not to the configuration. */
    private Optional<List<String>> names(String parent, Predicate<Path> filter) {
        var path = directory.resolve(parent);
        if (!Files.isDirectory(path)) {
            return Optional.of(List.of());
        }
        // Without the permission to search the directory its names are listed, and the type of none can be read (Javadoc
        // of FileSystemProvider.checkAccess, EXECUTE).
        if (!Files.isExecutable(path)) {
            return unreadable(parent);
        }
        try (var children = Files.list(path)) {
            return Optional.of(children.filter(filter).map(child -> child.getFileName().toString())
                    .filter(name -> !name.startsWith(".")).sorted().toList());
        } catch (IOException | UncheckedIOException _) {
            // A directory that fails while it is read throws from the stream (Javadoc of Files.list).
            return unreadable(parent);
        }
    }

    private Optional<List<String>> unreadable(String parent) {
        report(parent, ViolationCode.FILE_NOT_FOUND, "the directory cannot be read");
        return Optional.empty();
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
    Optional<Map<String, Object>> parse(String file) {
        var path = directory.resolve(file);
        if (!Files.isRegularFile(path)) {
            report(file, ViolationCode.FILE_NOT_FOUND, "the file is missing");
            return Optional.empty();
        }
        if (!Files.isReadable(path)) {
            report(file, ViolationCode.FILE_NOT_FOUND, "the file cannot be read");
            return Optional.empty();
        }
        JsonNode tree;
        try {
            if (hasAlias(path)) {
                report(file, ViolationCode.SYNTAX, "the file uses a YAML alias, which is not supported");
                return Optional.empty();
            }
            tree = MAPPER.readTree(path.toFile());
        } catch (IOException _) {
            report(file, ViolationCode.SYNTAX, "the file is no valid YAML, repeats a key or holds a second document");
            return Optional.empty();
        }
        if (tree.isObject()) {
            return Optional.of(MAPPER.convertValue(tree, new TypeReference<>() {
            }));
        }
        report(file, ViolationCode.TYPE, "the document is no mapping");
        return Optional.empty();
    }

    /**
     * Jackson reads an alias as the text of its anchor's name, so a tree no longer shows it (method {@code nextToken} of
     * https://github.com/FasterXML/jackson-dataformats-text/blob/jackson-dataformats-text-2.21.9/yaml/src/main/java/com/fasterxml/jackson/dataformat/yaml/YAMLParser.java).
     */
    private static boolean hasAlias(Path path) throws IOException {
        try (var parser = MAPPER.getFactory().createParser(path.toFile())) {
            while (parser.nextToken() != null) {
                if (parser instanceof YAMLParser yaml && yaml.isCurrentAlias()) {
                    return true;
                }
            }
        }
        return false;
    }

    private static void refusePlaceholders(YamlNode root) {
        root.forEachText((node, text) -> {
            if (text.contains("${")) {
                node.report(ViolationCode.PLACEHOLDER, "must hold no placeholder");
            }
        });
    }
}
