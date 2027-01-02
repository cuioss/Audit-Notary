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

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

import static de.cuioss.notary.audit.categories.MockData.map;

/**
 * Compares the schema of a definition with the one the mock serves, field by field. Each difference is one line that
 * starts with the JSON Pointer of the field, {@code *} standing for the entries of a list: a field or a schema of the
 * entries only one of the two has, a field only one of the two asks for, and any other keyword with another value, which
 * covers the types, the value sets, the catalogs and the limits. A field only one side has is named once, without the
 * fields below it.
 */
final class SchemaDifferences {

    private static final String PROPERTIES = "properties";
    private static final String REQUIRED = "required";
    private static final String ITEMS = "items";
    private static final String DEFINITION = "definition";
    private static final String REFERENCE = "$ref";

    private final Map<String, Object> root;
    private final Set<String> found = new TreeSet<>();

    private SchemaDifferences(Map<String, Object> root) {
        this.root = root;
    }

    static Set<String> between(Map<String, Object> definition, Map<String, Object> mock) {
        var differences = new SchemaDifferences(definition);
        differences.compare("", definition, mock);
        return differences.found;
    }

    private void compare(String pointer, Map<String, Object> declared, Map<String, Object> mock) {
        var definition = resolved(declared);
        var fields = fields(definition);
        var mockFields = fields(mock);
        for (String name : union(fields.keySet(), mockFields.keySet())) {
            var field = pointer + "/" + name;
            if (!mockFields.containsKey(name)) {
                found.add(field + ": only in the " + DEFINITION);
            } else if (!fields.containsKey(name)) {
                found.add(field + ": only in the mock");
            } else {
                compare(field, map(fields.get(name)), map(mockFields.get(name)));
            }
        }
        mandatory(pointer, definition, mock);
        if (definition.containsKey(ITEMS) != mock.containsKey(ITEMS)) {
            found.add(pointer + "/*: only in the " + (definition.containsKey(ITEMS) ? DEFINITION : "mock"));
        } else if (definition.containsKey(ITEMS)) {
            compare(pointer + "/*", map(definition.get(ITEMS)), map(mock.get(ITEMS)));
        }
        for (String keyword : union(definition.keySet(), mock.keySet())) {
            if (!Set.of(PROPERTIES, REQUIRED, ITEMS, "$defs").contains(keyword)
                    && !Objects.equals(definition.get(keyword), mock.get(keyword))) {
                found.add("%s %s: %s, in the mock %s".formatted(pointer, keyword, definition.get(keyword),
                        mock.get(keyword)));
            }
        }
    }

    /** Every name only one side requires, also a name without a field; a field only one side has is named already. */
    private void mandatory(String pointer, Map<String, Object> definition, Map<String, Object> mock) {
        var fields = fields(definition).keySet();
        var mockFields = fields(mock).keySet();
        for (String name : union(required(definition), required(mock))) {
            boolean asked = required(definition).contains(name);
            if (asked != required(mock).contains(name) && fields.contains(name) == mockFields.contains(name)) {
                found.add(pointer + "/" + name + ": mandatory only in the " + (asked ? DEFINITION : "mock"));
            }
        }
    }

    /** A schema with the keywords of the schema of {@code $defs} it refers to. */
    private Map<String, Object> resolved(Map<String, Object> schema) {
        if (!(schema.get(REFERENCE) instanceof String reference)) {
            return schema;
        }
        Map<String, Object> target = root;
        for (String segment : reference.substring("#/".length()).split("/")) {
            target = map(target.get(segment));
        }
        var joined = new LinkedHashMap<>(schema);
        joined.remove(REFERENCE);
        joined.putAll(target);
        return joined;
    }

    private static Map<String, Object> fields(Map<String, Object> schema) {
        return schema.containsKey(PROPERTIES) ? map(schema.get(PROPERTIES)) : Map.of();
    }

    private static Set<String> required(Map<String, Object> schema) {
        return schema.get(REQUIRED) instanceof List<?> names
                ? names.stream().map(String::valueOf).collect(Collectors.toSet()) : Set.of();
    }

    private static Set<String> union(Set<String> first, Set<String> second) {
        Set<String> all = new HashSet<>(first);
        all.addAll(second);
        return all;
    }
}
