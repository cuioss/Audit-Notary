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

import de.cuioss.git.document.forms.FormSchema;
import de.cuioss.git.document.forms.YamlDocumentCodec;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

import static de.cuioss.notary.audit.categories.ModuleDefinition.tree;
import static de.cuioss.notary.audit.categories.ModuleDefinition.value;

/**
 * The schemas and states the mock serves for the document types. The files are read from the sources of
 * {@code web-mock}, which this module does not depend on: it is the first of the reactor.
 */
final class MockData {

    /** The data files of the scripted answers. */
    static final Path DIRECTORY = Path.of("../web-mock/src/main/resources/scenarios/data");

    private MockData() {
    }

    /** The schema the mock serves for a kind. */
    static Map<String, Object> schema(String module, String kind) {
        return "samm".equals(module) ? sammSchema(kind)
                : map(byId(maps(tree(DIRECTORY.resolve("categories-" + module + "-schema.json")).get("kinds")), "id",
                kind).get("schema"));
    }

    /** The ids of the workflow states the mock serves for a kind, in their order. */
    static List<Object> states(String module, String kind) {
        var kinds = maps(tree(DIRECTORY.resolve("categories-" + module + "-states.json")).get("kinds"));
        return maps(byId(kinds, "id", kind).get("states")).stream().map(state -> state.get("id")).toList();
    }

    /** The mock serves the schemas of SAMM only as the files of its definition in the settings. */
    private static Map<String, Object> sammSchema(String kind) {
        return sammFile(kind + "/schema.json");
    }

    /** The states of a kind of SAMM in the definition the mock shows in the settings. */
    static Object sammStates(String kind) {
        return sammFile(kind + "/workflow.yaml").get("states");
    }

    private static Map<String, Object> sammFile(String path) {
        var files = maps(tree(DIRECTORY.resolve("admin-category-samm.json")).get("files"));
        var content = (String) byId(files, "path", path).get("content");
        var anything = value(FormSchema.parse("anything.json", "{\"type\": \"object\"}".getBytes(StandardCharsets.UTF_8)));
        return value(new YamlDocumentCodec(anything).decode(content.getBytes(StandardCharsets.UTF_8)));
    }

    /** The practices of the SAMM model the mock serves, in its order. */
    static List<Map<String, Object>> practices() {
        var functions = maps(tree(DIRECTORY.resolve("samm-model-v2.2.0.json")).get("functions"));
        return functions.stream().flatMap(function -> maps(function.get("practices")).stream()).toList();
    }

    private static Map<String, Object> byId(List<Map<String, Object>> entries, String key, String id) {
        return entries.stream().filter(entry -> id.equals(entry.get(key))).findFirst()
                .orElseThrow(() -> new AssertionError("the mock has no entry " + id));
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> map(Object value) {
        return (Map<String, Object>) value;
    }

    @SuppressWarnings("unchecked")
    static List<Map<String, Object>> maps(Object list) {
        return (List<Map<String, Object>>) list;
    }
}
