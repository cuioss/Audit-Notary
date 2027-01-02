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

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

/**
 * The comparison of a SAMM model file with the official original this release ships
 * ({@code doc/specification/category-samm.adoc}, Editing and The Structural Rule). Both files have the members of the
 * original and, in every list, its entries in its order. The original has its values as well; a translation has other
 * texts.
 */
enum SammModelRule {

    /** An official original: nothing differs. The order of the members and the white space between them are free. */
    ORIGINAL(ViolationCode.MODEL_ORIGINAL_CHANGED),
    /** A translation: every text differs and is not empty, and nothing else differs but the language. */
    TRANSLATION(ViolationCode.MODEL_STRUCTURE);

    private static final String LANGUAGE = "language";
    /** What names an entry of a list: a stream has a letter, every other entry with a name of its own an id. */
    private static final List<String> ENTRY_KEYS = List.of("id", "letter");
    /**
     * The members that hold a text of the model; every other one holds an id or a value a translation keeps. The check
     * of the model files of the mock reads this list and the next one from this source.
     */
    private static final Set<String> TEXTS = Set.of("name", "description", "activity", "text", "quality", "attribution");
    /** The terms that stay untranslated: product names and abbreviations. */
    private static final Set<String> TERMS = Set.of("OWASP", "SAMM", "OWASP SAMM");
    /**
     * The characters a text shows nothing for: the format characters, such as a zero-width space, and the letters, the
     * marks and the reserved code points of the property {@code Default_Ignorable_Code_Point} of Unicode 18.0
     * (https://www.unicode.org/Public/UCD/latest/ucd/DerivedCoreProperties.txt).
     */
    private static final Pattern INVISIBLE = Pattern.compile("[\\p{Cf}\\x{34F}\\x{115F}\\x{1160}\\x{17B4}\\x{17B5}"
            + "\\x{180B}-\\x{180F}\\x{2065}\\x{3164}\\x{FE00}-\\x{FE0F}\\x{FFA0}\\x{FFF0}-\\x{FFF8}\\x{E0000}-\\x{E0FFF}]");
    private static final Pattern WHITE_SPACE = Pattern.compile("[\\p{Z}\\p{Cc}]+");

    private final ViolationCode code;

    SammModelRule(ViolationCode code) {
        this.code = code;
    }

    /**
     * Reports every place where a file breaks the rule.
     *
     * @param file     the file
     * @param language the language the file is named by, which its member {@code language} names as well
     * @param original the official original
     */
    void check(YamlNode file, String language, JsonNode original) {
        original.properties().forEach(member -> {
            if (LANGUAGE.equals(member.getKey())) {
                if (!language.equals(file.child(LANGUAGE).value())) {
                    file.child(LANGUAGE).report(code, "must be " + language + ", the language the file is named by");
                }
            } else {
                member(file, member.getKey(), member.getValue());
            }
        });
        unknownMembers(file, original);
    }

    private void compare(YamlNode node, String member, JsonNode original) {
        if (original.isObject()) {
            if (node.isMapping()) {
                original.properties().forEach(entry -> member(node, entry.getKey(), entry.getValue()));
                unknownMembers(node, original);
            } else {
                node.report(code, "must be an object, as in the original");
            }
        } else if (original.isArray()) {
            if (node.isList()) {
                list(node, member, original);
            } else {
                node.report(code, "must be a list, as in the original");
            }
        } else {
            value(node, member, original);
        }
    }

    private void member(YamlNode node, String name, JsonNode original) {
        var child = node.child(name);
        if (child.isPresent()) {
            compare(child, name, original);
        } else {
            child.report(code, "is missing, the original has it");
        }
    }

    private void unknownMembers(YamlNode node, JsonNode original) {
        node.keys().stream().filter(key -> !original.has(key))
                .forEach(key -> node.child(key).report(code, "is no member of the original"));
    }

    private void list(YamlNode node, String member, JsonNode original) {
        var keys = original.valueStream().map(SammModelRule::entryKey).toList();
        var entries = node.entries();
        if (keys.contains("")) {
            // The entries have no name of their own, as the answers of a question: each is compared by its place.
            if (entries.size() == original.size()) {
                IntStream.range(0, entries.size())
                        .forEach(index -> compare(entries.get(index), member, original.get(index)));
            } else {
                node.report(code, "must have " + original.size() + " entries, as in the original");
            }
            return;
        }
        var found = new LinkedHashMap<String, YamlNode>();
        for (YamlNode entry : entries) {
            var key = entryKey(entry);
            if (!keys.contains(key)) {
                entry.report(code, "is no entry of the original");
            } else if (found.putIfAbsent(key, entry) != null) {
                entry.report(code, "is listed twice");
            }
        }
        keys.stream().filter(key -> !found.containsKey(key))
                .forEach(key -> node.report(code, "must have the entry " + key + " of the original"));
        if (!List.copyOf(found.keySet()).equals(keys.stream().filter(found::containsKey).toList())) {
            node.report(code, "must have its entries in the order of the original");
        }
        for (int index = 0; index < keys.size(); index++) {
            var entry = found.get(keys.get(index));
            if (entry != null) {
                compare(entry, member, original.get(index));
            }
        }
    }

    private static String entryKey(JsonNode entry) {
        return ENTRY_KEYS.stream().map(entry::path).filter(JsonNode::isTextual).map(JsonNode::textValue).findFirst()
                .orElse("");
    }

    private static String entryKey(YamlNode entry) {
        return ENTRY_KEYS.stream().map(key -> entry.child(key).value()).filter(String.class::isInstance)
                .map(String.class::cast).findFirst().orElse("");
    }

    private void value(YamlNode node, String member, JsonNode original) {
        if (this == TRANSLATION && TEXTS.contains(member)) {
            var text = node.value() instanceof String value ? visible(value) : "";
            if (text.codePoints().noneMatch(Character::isLetterOrDigit)) {
                node.report(code, "must be a non-empty text");
            } else if (text.equals(visible(original.textValue())) && !TERMS.contains(text)) {
                node.report(code, "is the text of the original and not translated");
            }
        } else if (!isSame(node, original)) {
            node.report(code, "differs from the original");
        }
    }

    /** The text as a reader sees it: no invisible characters, and one plain space for every run of white space. */
    private static String visible(String text) {
        return WHITE_SPACE.matcher(INVISIBLE.matcher(text).replaceAll("")).replaceAll(" ").strip();
    }

    private static boolean isSame(YamlNode node, JsonNode original) {
        return switch (node.value()) {
            case String text -> original.isTextual() && text.equals(original.textValue());
            case Number number -> original.isNumber() && Double.compare(number.doubleValue(), original.doubleValue()) == 0;
            case null, default -> false;
        };
    }
}
