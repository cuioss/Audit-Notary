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

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Checks a module file {@code modules/<id>.yaml} against the declaration of its module
 * ({@code doc/specification/configuration.adoc}, Module Files and Validation).
 *
 * @param descriptors checks the display descriptors
 */
record ModuleFileReader(DescriptorReader descriptors) {

    private static final String MODULE_KEY = "module";
    private static final String PARTS_KEY = "parts";
    private static final String SETTINGS_KEY = "settings";
    private static final String CATALOGS_KEY = "catalogs";
    private static final String LABELS_KEY = "labels";
    private static final String STATE = "state";
    private static final String VERSION = "version";
    private static final String FUNCTIONS_KEY = "functions";
    private static final String PRACTICES_KEY = "practices";
    private static final String SWITCHED_OFF = "an entry is switched off and not removed";
    private static final Set<String> KEYS = Set.of(MODULE_KEY, DescriptorReader.DISPLAY_KEY, PARTS_KEY, SETTINGS_KEY, CATALOGS_KEY, LABELS_KEY,
            DescriptorReader.OWNER_KEY);
    private static final Set<String> PART_KEYS = Set.of(DescriptorReader.ID, STATE, DescriptorReader.NAME);
    private static final Set<String> MODEL_KEYS = Set.of(VERSION, "source", "checksum", "default", "variants");
    private static final Set<String> FUNCTION_KEYS = Set.of(DescriptorReader.ID, DescriptorReader.NAME,
            DescriptorReader.OFF, PRACTICES_KEY);
    private static final Set<String> PRACTICE_KEYS = Set.of(DescriptorReader.ID, DescriptorReader.NAME,
            DescriptorReader.OFF);
    private static final Set<String> VALUE_KEYS = with(DescriptorReader.MEMBERS, DescriptorReader.ID);
    private static final Set<String> ENTRY_KEYS = with(VALUE_KEYS, DescriptorReader.OFF);

    private static Set<String> with(Set<String> keys, String key) {
        var all = new HashSet<>(keys);
        all.add(key);
        return Set.copyOf(all);
    }

    /**
     * @param module   the declaration of the module
     * @param file     the mapping of its file
     * @param displays receives the display descriptor of the module, by its id
     * @return the states of its parts
     */
    Map<String, PartState> read(ModuleDeclaration module, YamlNode file, Map<String, DisplayDescriptor> displays) {
        file.allowKeys(KEYS);
        file.child(MODULE_KEY).text().filter(id -> !id.equals(module.id())).ifPresent(_ -> file.child(MODULE_KEY)
                .report(ViolationCode.ID_MISMATCH, "must equal the name of the file"));
        descriptors.display(file.child(DescriptorReader.DISPLAY_KEY))
                .ifPresent(display -> displays.put(module.id(), display));
        DescriptorReader.owner(file.child(DescriptorReader.OWNER_KEY));
        var states = parts(module, file.child(PARTS_KEY));
        settings(module, file.child(SETTINGS_KEY));
        catalogs(module, file.child(CATALOGS_KEY));
        labels(module, file.child(LABELS_KEY));
        return states;
    }

    private static Map<String, PartState> parts(ModuleDeclaration module, YamlNode node) {
        var declared = module.partsById();
        var listed = new LinkedHashMap<String, YamlNode>();
        var states = new HashMap<String, PartState>();
        for (YamlNode part : node.entries()) {
            part.allowKeys(PART_KEYS);
            var id = uniqueId(part, listed);
            if (id.isEmpty()) {
                continue;
            }
            if (!declared.containsKey(id)) {
                part.child(DescriptorReader.ID).report(ViolationCode.UNKNOWN_PART, "is no part of the module");
            }
            DescriptorReader.texts(part.child(DescriptorReader.NAME));
            part.child(STATE).text().ifPresent(text -> PartState.fromWireName(text).ifPresentOrElse(
                    state -> states.put(id, state),
                    () -> part.child(STATE).report(ViolationCode.ENUM, "must be used, shown or off")));
        }
        if (node.isList()) {
            declared.keySet().stream().filter(id -> !listed.containsKey(id)).forEach(id -> node
                    .report(ViolationCode.PART_MISSING, "must list the part " + id + ", with the state off to leave it out"));
        }
        declared.values().forEach(part -> refuseOffWhileReliedOn(part, listed, states));
        return states;
    }

    private static void refuseOffWhileReliedOn(ModulePart part, Map<String, YamlNode> listed,
            Map<String, PartState> states) {
        if (states.getOrDefault(part.id(), PartState.OFF) == PartState.OFF) {
            return;
        }
        part.relies().stream().sorted().filter(id -> states.get(id) == PartState.OFF)
                .forEach(id -> listed.get(id).child(STATE).report(ViolationCode.PART_REQUIRED,
                        "cannot be off while the part " + part.id() + " relies on it"));
    }

    /** The id of an entry of a list, or an empty text when there is none or another entry has it. */
    private static String uniqueId(YamlNode entry, Map<String, YamlNode> listed) {
        return uniqueText(entry, DescriptorReader.ID, listed);
    }

    private static String uniqueText(YamlNode entry, String key, Map<String, YamlNode> listed) {
        if (!entry.isMapping()) {
            return "";
        }
        var id = entry.child(key).text().orElse("");
        if (!id.isEmpty() && listed.putIfAbsent(id, entry) != null) {
            entry.child(key).report(ViolationCode.DUPLICATE_ENTRY, "is listed twice");
            return "";
        }
        return id;
    }

    private static void settings(ModuleDeclaration module, YamlNode node) {
        node.allowKeys(module.settings());
        if (node.isMapping() && ModuleRegistry.SAMM.equals(module.id())) {
            tailoring(node.child(ModuleRegistry.TAILORING), models(node.child(ModuleRegistry.MODELS)).orElse(null));
        }
    }

    /** The versions the list pins; empty, with a violation, when there is no list. */
    private static Optional<Set<String>> models(YamlNode node) {
        var listed = new LinkedHashMap<String, YamlNode>();
        for (YamlNode model : node.entries()) {
            model.allowKeys(MODEL_KEYS);
            var version = uniqueText(model, VERSION, listed);
            if (version.isEmpty()) {
                continue;
            }
            if (!ModuleRegistry.SAMM_VERSIONS.containsKey(version)) {
                model.child(VERSION).report(ViolationCode.ENUM, "is no SAMM model version of this release");
            }
            model.child("source").text();
            model.child("checksum").text();
            model.child("default").flag();
            model.child("variants").entries().forEach(YamlNode::text);
        }
        return node.isList() ? Optional.of(listed.keySet()) : Optional.empty();
    }

    /** Checks the tailoring; {@code pinned} is {@code null} when {@code models} is no list. */
    private static void tailoring(YamlNode node, @Nullable Set<String> pinned) {
        var listed = new LinkedHashMap<String, YamlNode>();
        for (YamlNode tailoring : node.entries()) {
            tailoring.allowKeys(Set.of(VERSION, FUNCTIONS_KEY));
            var version = uniqueText(tailoring, VERSION, listed);
            if (version.isEmpty()) {
                continue;
            }
            if (pinned != null && !pinned.contains(version)) {
                tailoring.child(VERSION).report(ViolationCode.REFERENCE_NOT_FOUND, "names no version of models");
            }
            var functions = ModuleRegistry.SAMM_VERSIONS.get(version);
            if (functions != null) {
                functions(tailoring.child(FUNCTIONS_KEY), functions);
            }
        }
        if (pinned != null) {
            requireEntries(node, pinned, listed.keySet(), SWITCHED_OFF);
        }
    }

    private static void functions(YamlNode node, Map<String, List<String>> functions) {
        var listed = new LinkedHashMap<String, YamlNode>();
        for (YamlNode function : node.entries()) {
            function.allowKeys(FUNCTION_KEYS);
            var id = uniqueId(function, listed);
            if (!id.isEmpty()) {
                function(function, functions.get(id));
            }
        }
        requireEntries(node, functions.keySet(), listed.keySet(), SWITCHED_OFF);
    }

    private static void function(YamlNode node, @Nullable List<String> practices) {
        node.child(DescriptorReader.NAME).text();
        if (practices == null) {
            node.child(DescriptorReader.ID).report(ViolationCode.ENUM, "is no business function of the version");
            return;
        }
        // Both are read, so that each reports its own violations.
        var off = node.child(DescriptorReader.OFF).flag();
        var practicesOff = practices(node.child(PRACTICES_KEY), practices);
        if (off || practicesOff) {
            node.report(ViolationCode.FUNCTION_EMPTY, "every security practice of the function is switched off");
        }
    }

    /** Checks the security practices of a business function and answers whether each of them is switched off. */
    private static boolean practices(YamlNode node, List<String> practices) {
        var listed = new LinkedHashMap<String, YamlNode>();
        var used = new HashSet<String>();
        for (YamlNode practice : node.entries()) {
            practice.allowKeys(PRACTICE_KEYS);
            var id = uniqueId(practice, listed);
            if (id.isEmpty()) {
                continue;
            }
            practice.child(DescriptorReader.NAME).text();
            if (!practices.contains(id)) {
                practice.child(DescriptorReader.ID).report(ViolationCode.ENUM, "is no security practice of the function");
            }
            if (!practice.child(DescriptorReader.OFF).flag()) {
                used.add(id);
            }
        }
        requireEntries(node, practices, listed.keySet(), SWITCHED_OFF);
        return !listed.isEmpty() && used.isEmpty();
    }

    private void catalogs(ModuleDeclaration module, YamlNode node) {
        if (node.value() instanceof List<?> list && list.isEmpty() && module.catalogs().isEmpty()) {
            // A module that offers no catalog may write an empty list.
            return;
        }
        node.allowKeys(module.catalogs().keySet());
        if (!node.isMapping()) {
            return;
        }
        module.catalogs().forEach((catalog, offered) -> {
            var entries = node.child(catalog);
            requireEntries(entries, offered, descriptorList(entries, ENTRY_KEYS).keySet(), SWITCHED_OFF);
        });
    }

    private void labels(ModuleDeclaration module, YamlNode node) {
        node.allowKeys(module.labels().keySet());
        if (!node.isMapping()) {
            return;
        }
        module.labels().forEach((field, values) -> {
            var entries = node.child(field);
            var listed = descriptorList(entries, VALUE_KEYS);
            listed.forEach((id, entry) -> {
                if (!values.contains(id)) {
                    entry.child(DescriptorReader.ID).report(ViolationCode.ENUM, "is no value of the field");
                }
            });
            requireEntries(entries, values, listed.keySet(), "a value of the field");
        });
    }

    private Map<String, YamlNode> descriptorList(YamlNode node, Set<String> keys) {
        var listed = new LinkedHashMap<String, YamlNode>();
        for (YamlNode entry : node.entries()) {
            entry.allowKeys(keys);
            if (!uniqueId(entry, listed).isEmpty()) {
                descriptors.descriptor(entry);
                if (keys.contains(DescriptorReader.OFF)) {
                    entry.child(DescriptorReader.OFF).flag();
                }
            }
        }
        return listed;
    }

    /** Names every entry a list lacks; a value that is no list has its own violation. */
    private static void requireEntries(YamlNode node, Collection<String> offered, Set<String> listed, String reason) {
        if (node.isList()) {
            offered.stream().filter(id -> !listed.contains(id))
                    .forEach(id -> node.report(ViolationCode.ENTRY_MISSING, "must list " + id + ", " + reason));
        }
    }
}
