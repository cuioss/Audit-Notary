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

import org.jspecify.annotations.Nullable;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import java.util.stream.IntStream;

/**
 * A place in a YAML or JSON file of the configuration: its value and the JSON Pointer that names it. Reading a value of the
 * wrong shape reports a violation at the place and answers empty, so one run names them all.
 *
 * @param file    the path of the file in the configuration directory
 * @param pointer the JSON Pointer of the place (RFC 6901)
 * @param value   the value as Jackson reads the file: a map, a list or a scalar; {@code null} when nothing is there
 * @param sink    receives the violations
 */
record YamlNode(String file, String pointer, @Nullable Object value, Consumer<Violation> sink) {

    void report(ViolationCode code, String rule) {
        sink.accept(new Violation(file, pointer, code, rule));
    }

    boolean isPresent() {
        return value != null;
    }

    boolean isMapping() {
        return value instanceof Map<?, ?>;
    }

    boolean isList() {
        return value instanceof List<?>;
    }

    YamlNode child(String key) {
        var child = value instanceof Map<?, ?> map ? map.get(key) : null;
        // RFC 6901, section 3: ~ and / are written ~0 and ~1 in a pointer.
        return new YamlNode(file, pointer + "/" + key.replace("~", "~0").replace("/", "~1"), child, sink);
    }

    /**
     * @return the keys; empty, with a violation, when there is no mapping
     */
    List<String> keys() {
        if (value instanceof Map<?, ?> map) {
            return map.keySet().stream().map(String::valueOf).toList();
        }
        reportShape("must be a mapping");
        return List.of();
    }

    /**
     * Reports every key outside a closed set.
     *
     * @param known the keys of the mapping
     */
    void allowKeys(Set<String> known) {
        keys().stream().filter(key -> !known.contains(key))
                .forEach(key -> child(key).report(ViolationCode.UNKNOWN_PROPERTY, "is no known key"));
    }

    /**
     * @return the entries; empty, with a violation, when there is no list
     */
    List<YamlNode> entries() {
        if (value instanceof List<?> list) {
            return IntStream.range(0, list.size())
                    .mapToObj(index -> new YamlNode(file, pointer + "/" + index, list.get(index), sink)).toList();
        }
        reportShape("must be a list");
        return List.of();
    }

    /**
     * @return whether the node is a text with white space around it, which {@link #text()} leaves out
     */
    boolean isPadded() {
        return value instanceof String text && !text.equals(text.trim());
    }

    /**
     * @return the text without surrounding white space; empty, with a violation, when there is none
     */
    Optional<String> text() {
        if (value instanceof String text && !text.isBlank()) {
            return Optional.of(text.trim());
        }
        reportShape("must be a non-empty string");
        return Optional.empty();
    }

    /**
     * @return the text, or empty when nothing is there; a value of another type is a violation
     */
    Optional<String> optionalText() {
        return isPresent() ? text() : Optional.empty();
    }

    /**
     * @return the boolean, {@code false} when nothing is there; a value of another type is a violation
     */
    boolean flag() {
        if (value instanceof Boolean flag) {
            return flag;
        }
        if (isPresent()) {
            report(ViolationCode.TYPE, "must be true or false");
        }
        return false;
    }

    /**
     * @param consumer receives every text of the tree with its place
     */
    void forEachText(BiConsumer<YamlNode, String> consumer) {
        switch (value) {
            case String text -> consumer.accept(this, text);
            case Map<?, ?> _ -> keys().forEach(key -> child(key).forEachText(consumer));
            case List<?> _ -> entries().forEach(entry -> entry.forEachText(consumer));
            case null, default -> {
                // Every other value holds no text.
            }
        }
    }

    private void reportShape(String rule) {
        if (isPresent()) {
            report(ViolationCode.TYPE, rule);
        } else {
            report(ViolationCode.REQUIRED, "is required");
        }
    }
}
