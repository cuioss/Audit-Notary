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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.scenario.Right;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * The built-in handler {@code rail}: the answer of {@code GET /api/v1/rail}, built from the configuration, the display
 * descriptors of the content elements and the rights of the user (doc/specification/rest-api.adoc, the row of the
 * request; doc/specification/configuration.adoc, <em>The Rail</em>).
 * <ul>
 * <li>An element that {@code categories} switches off, or none of whose repositories the user may read, has no
 * entry.</li>
 * <li>The groups and their entries follow {@code rail.groups}. An element no group lists is not off: a module falls to
 * the end of the first group, a document category to the end of the group {@code documents}.</li>
 * <li>The fixed lenses keep their places: <em>Due</em> heads the first group; <em>Catalogs</em>, <em>Reports</em> and,
 * last, <em>Settings</em> form the last group.</li>
 * <li>A group without an entry is absent.</li>
 * </ul>
 * The data file holds {@code {"configuration": {"categories": [...], "rail": {"groups": [...]}}, "elements":
 * [{"element", "source", "address", "repositories": [...], "display"}]}}; a repository of a year is written
 * {@code isms-incidents-<year>}, as in the answers of the categories.
 */
final class Rail {

    private static final String READ = "read";
    private static final String GROUPS = "groups";
    private static final String ENTRIES = "entries";
    private static final String ELEMENT = "element";
    private static final String SOURCE = "source";
    private static final String DISPLAY = "display";
    private static final String ADDRESS = "address";
    private static final String NAME = "name";
    /** The group a document category falls to that no group lists; it always exists. */
    private static final String DOCUMENTS = "documents";
    private static final String MODULE = "module";
    private static final String YEAR = "<year>";
    private static final String FOUR_DIGITS = "\\d{4}";

    private static final JsonNodeFactory NODES = JsonNodeFactory.instance;

    private Rail() {
    }

    /**
     * Answers the rail.
     *
     * @param data   the data file of the route
     * @param rights the rights of the user
     * @return the body {@code {"groups": [...]}}
     */
    static ObjectNode answer(JsonNode data, List<Right> rights) {
        var configuration = data.path("configuration");
        var shown = shownElements(configuration.path("categories"), data.path("elements"), rights);
        List<ObjectNode> groups = new ArrayList<>();
        for (var group : configuration.path("rail").path(GROUPS)) {
            groups.add(group(group.path("id").asText(), group.path(NAME), listed(group.path(ENTRIES), shown)));
        }
        // What is left in `shown` is listed by no group and falls to its default place.
        for (var element : shown.values()) {
            var group = MODULE.equals(element.path(SOURCE).asText()) ? groups.getFirst() : documents(groups);
            entries(group).add(element);
        }
        entries(groups.getFirst()).insert(0, lens("due", "/"));
        groups.add(group("registers", NODES.textNode("shell.group.registers"),
                List.of(lens("catalogs", "/catalogs"), lens("reports", "/reports"), lens("settings", "/settings"))));
        var body = NODES.objectNode();
        var answered = body.putArray(GROUPS);
        groups.stream().filter(group -> !entries(group).isEmpty()).forEach(answered::add);
        return body;
    }

    /** The entries of the switched-on elements the user may read, by their id, in the order of {@code categories}. */
    private static Map<String, ObjectNode> shownElements(JsonNode categories, JsonNode elements, List<Right> rights) {
        Map<String, ObjectNode> shown = new LinkedHashMap<>();
        for (var category : categories) {
            if (category.path("off").asBoolean(false)) {
                continue;
            }
            for (var element : elements) {
                if (element.path(ELEMENT).equals(category.path("id")) && readable(element, rights)) {
                    shown.put(category.path("id").asText(), entry(element));
                }
            }
        }
        return shown;
    }

    /** Whether the user may read at least one repository of an element. */
    private static boolean readable(JsonNode element, List<Right> rights) {
        for (var repository : element.path("repositories")) {
            var alias = aliasOf(repository.asText());
            if (rights.stream().anyMatch(right -> right.actions().contains(READ)
                    && alias.matcher(right.repository()).matches())) {
                return true;
            }
        }
        return false;
    }

    /** The pattern of the aliases a repository of the data file stands for. */
    private static Pattern aliasOf(String repository) {
        if (!repository.endsWith(YEAR)) {
            return Pattern.compile(Pattern.quote(repository));
        }
        return Pattern.compile(Pattern.quote(repository.substring(0, repository.length() - YEAR.length())) + FOUR_DIGITS);
    }

    /** Takes the elements a group lists out of the shown ones, in the order of the group. */
    private static List<ObjectNode> listed(JsonNode ids, Map<String, ObjectNode> shown) {
        List<ObjectNode> entries = new ArrayList<>();
        for (var id : ids) {
            var element = shown.remove(id.asText());
            if (element != null) {
                entries.add(element);
            }
        }
        return entries;
    }

    private static ObjectNode documents(List<ObjectNode> groups) {
        return groups.stream().filter(group -> DOCUMENTS.equals(group.path("id").asText())).findFirst()
                .orElseThrow(() -> new IllegalStateException("the rail of the data file has no group " + DOCUMENTS));
    }

    private static ObjectNode group(String id, JsonNode name, List<ObjectNode> entries) {
        var group = NODES.objectNode().put("id", id);
        group.set(NAME, name);
        group.putArray(ENTRIES).addAll(entries);
        return group;
    }

    private static ArrayNode entries(ObjectNode group) {
        return group.withArray(ENTRIES);
    }

    private static ObjectNode entry(JsonNode element) {
        var entry = NODES.objectNode();
        for (String member : List.of(ELEMENT, SOURCE, DISPLAY, ADDRESS)) {
            entry.set(member, element.path(member));
        }
        return entry;
    }

    /** A fixed lens: its name and its description are keys of the release's catalogue. */
    private static ObjectNode lens(String id, String address) {
        var lens = NODES.objectNode().put(ELEMENT, id).put(SOURCE, "lens");
        lens.putObject(DISPLAY).put(NAME, "lens." + id).put("description", "lens." + id + ".description")
                .put("icon", "lens-" + id).put("color", "grey");
        return lens.put(ADDRESS, address);
    }
}
