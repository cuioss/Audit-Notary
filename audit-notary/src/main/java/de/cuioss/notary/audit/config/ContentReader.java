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

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Reads and checks the content elements: {@code content-language}, {@code categories} and {@code rail} of
 * {@code audit-notary.yaml}, the module files and the definitions of the document categories
 * ({@code doc/specification/configuration.adoc}, Validation).
 */
final class ContentReader {

    private static final String CATEGORIES = "categories";
    private static final String EXCLUDE_KINDS = "exclude-kinds";
    private static final String ENTRIES = "entries";
    private static final Pattern GROUP_ID = Pattern.compile("[a-z0-9][a-z0-9-]{0,63}");

    private final YamlNode root;
    private final ConfigurationFiles files;
    private final SharedNames shared;
    /** The document types per document category, as the last {@link #read()} found them. */
    private final Map<String, Optional<Set<String>>> typesByCategory = new LinkedHashMap<>();

    /**
     * @param root   the mapping of {@code audit-notary.yaml}
     * @param files  the files beside it
     * @param shared the names shared with the web app
     */
    ContentReader(YamlNode root, ConfigurationFiles files, SharedNames shared) {
        this.root = root;
        this.files = files;
        this.shared = shared;
    }

    /**
     * @return the content elements; what could not be read is left out, and its violation reported
     */
    ContentSettings read() {
        var language = language();
        var definitions = new CategoryDefinitionReader(files, shared);
        typesByCategory.clear();
        var kinds = typesByCategory;
        var directories = files.categoryDirectories();
        var displays = new HashMap<String, DisplayDescriptor>();
        directories.orElse(List.of()).forEach(id -> kinds.put(id, definitions.read(id, displays)));
        var elements = elements(kinds, directories.isPresent());
        var parts = modules(elements, displays);
        return new ContentSettings(language, List.copyOf(elements.values()), rail(elements), parts, displays);
    }

    /**
     * @param element the id of a content element
     * @return the ids of its document types, of a module as the release declares them and of a document category as its
     *         definition lists them; empty when the definition could not be read or the id names no content element
     */
    Optional<Set<String>> documentTypes(String element) {
        return ModuleRegistry.find(element)
                .map(module -> module.parts().stream().filter(ModulePart::documentType).map(ModulePart::id)
                        .collect(Collectors.toUnmodifiableSet()))
                .or(() -> typesByCategory.getOrDefault(element, Optional.empty()));
    }

    private String language() {
        var node = root.child("content-language");
        var language = node.text();
        language.filter(value -> !ContentSettings.LANGUAGES.contains(value))
                .ifPresent(_ -> node.report(ViolationCode.ENUM, "must be en or de"));
        return language.orElse("");
    }

    /** The entries of {@code categories}; {@code complete} is false when the document categories could not be listed. */
    private Map<String, ContentSettings.Element> elements(Map<String, Optional<Set<String>>> kinds, boolean complete) {
        var node = root.child(CATEGORIES);
        var elements = new LinkedHashMap<String, ContentSettings.Element>();
        if (node.isPresent()) {
            node.entries().forEach(entry -> element(entry, kinds, complete, elements));
        }
        var known = new ArrayList<>(ModuleRegistry.MODULES.stream().map(ModuleDeclaration::id).toList());
        kinds.keySet().stream().filter(id -> !known.contains(id)).forEach(known::add);
        // Without the key every element is named; a value of another type has its own violation.
        if (!node.isPresent() || node.isList()) {
            known.stream().filter(id -> !elements.containsKey(id)).forEach(id -> node
                    .report(ViolationCode.CATEGORY_MISSING, "must list " + id + ", with off: true to switch it off"));
        }
        return elements;
    }

    private static void element(YamlNode entry, Map<String, Optional<Set<String>>> kinds, boolean complete,
            Map<String, ContentSettings.Element> elements) {
        entry.allowKeys(Set.of(DescriptorReader.ID, DescriptorReader.OFF, EXCLUDE_KINDS));
        if (!entry.isMapping()) {
            return;
        }
        var idNode = entry.child(DescriptorReader.ID);
        var id = idNode.text().orElse("");
        if (id.isEmpty()) {
            return;
        }
        if (complete && ModuleRegistry.find(id).isEmpty() && !kinds.containsKey(id)) {
            idNode.report(ViolationCode.UNKNOWN_CATEGORY, "is neither a module of this release nor a document category");
        }
        var excluded = excludedKinds(entry.child(EXCLUDE_KINDS), id, kinds.getOrDefault(id, Optional.empty()));
        var element = new ContentSettings.Element(id, entry.child(DescriptorReader.OFF).flag(), excluded);
        if (elements.putIfAbsent(id, element) != null) {
            idNode.report(ViolationCode.DUPLICATE_CATEGORY, "is listed twice");
        }
    }

    /** The document types an entry leaves out; {@code known} is empty when the definition could not be read. */
    private static List<String> excludedKinds(YamlNode node, String id, Optional<Set<String>> known) {
        if (!node.isPresent()) {
            return List.of();
        }
        if (ModuleRegistry.find(id).isPresent()) {
            node.report(ViolationCode.UNKNOWN_PROPERTY, "a module switches its document types in modules/" + id + ".yaml");
            return List.of();
        }
        var excluded = new ArrayList<String>();
        for (YamlNode kind : node.entries()) {
            kind.text().ifPresent(name -> {
                excluded.add(name);
                if (known.isPresent() && !known.get().contains(name)) {
                    kind.report(ViolationCode.UNKNOWN_KIND, "is no document type of the category");
                }
            });
        }
        return excluded;
    }

    private Map<String, Map<String, PartState>> modules(Map<String, ContentSettings.Element> elements,
            Map<String, DisplayDescriptor> displays) {
        var reader = new ModuleFileReader(new DescriptorReader(shared.icons()));
        var listed = files.moduleFiles();
        if (listed.isEmpty()) {
            return Map.of();
        }
        var present = listed.get();
        present.stream().filter(id -> ModuleRegistry.find(id).isEmpty())
                .forEach(id -> files.report(moduleFile(id), ViolationCode.UNKNOWN_MODULE,
                        "this release knows no module of this name"));
        var parts = new HashMap<String, Map<String, PartState>>();
        for (ModuleDeclaration module : ModuleRegistry.MODULES) {
            var element = elements.get(module.id());
            // The file of a module that is switched off stays as it is; when it is there, it is checked as well.
            if (present.contains(module.id()) || element != null && !element.off()) {
                files.read(moduleFile(module.id()))
                        .ifPresent(file -> parts.put(module.id(), reader.read(module, file, displays)));
            }
        }
        new SammModelFiles(files).check();
        return parts;
    }

    private static String moduleFile(String id) {
        return ConfigurationFiles.MODULES + "/" + id + ConfigurationFiles.YAML;
    }

    private List<ContentSettings.RailGroup> rail(Map<String, ContentSettings.Element> elements) {
        var rail = root.child("rail");
        if (!rail.isPresent()) {
            return List.of();
        }
        rail.allowKeys(Set.of("groups"));
        var groups = new ArrayList<ContentSettings.RailGroup>();
        if (!rail.isMapping()) {
            return groups;
        }
        var known = root.child(CATEGORIES).isList() ? elements.keySet() : null;
        var ids = new HashSet<String>();
        var listed = new HashSet<String>();
        for (YamlNode group : rail.child("groups").entries()) {
            group.allowKeys(Set.of(DescriptorReader.ID, DescriptorReader.NAME, ENTRIES));
            if (group.isMapping()) {
                var id = groupId(group.child(DescriptorReader.ID), ids);
                var name = DescriptorReader.texts(group.child(DescriptorReader.NAME));
                groups.add(new ContentSettings.RailGroup(id, name, railEntries(group.child(ENTRIES), known, listed)));
            }
        }
        return groups;
    }

    private static String groupId(YamlNode node, Set<String> ids) {
        var id = node.text().orElse("");
        if (!id.isEmpty() && !GROUP_ID.matcher(id).matches()) {
            node.report(ViolationCode.PATTERN, "must match " + GROUP_ID);
        } else if (ContentSettings.REGISTERS.equals(id)) {
            node.report(ViolationCode.RESERVED_ID, "is the id of the group of the fixed lenses, choose another one");
        } else if (!id.isEmpty() && !ids.add(id)) {
            node.report(ViolationCode.DUPLICATE_GROUP, "is the id of another group");
        }
        return id;
    }

    /** The entries of a rail group; {@code known} is {@code null} when {@code categories} is no list. */
    private static List<String> railEntries(YamlNode node, @Nullable Set<String> known, Set<String> listed) {
        var entries = new ArrayList<String>();
        for (YamlNode entry : node.entries()) {
            entry.text().ifPresent(id -> {
                if (known != null && !known.contains(id)) {
                    entry.report(ViolationCode.UNKNOWN_CATEGORY, "names no content element of categories");
                } else if (!listed.add(id)) {
                    entry.report(ViolationCode.DUPLICATE_ENTRY, "is listed twice in the rail");
                } else {
                    entries.add(id);
                }
            });
        }
        return entries;
    }
}
