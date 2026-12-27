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

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Checks what the module files and the category definitions have in common: names per language, the display descriptor
 * ({@code doc/concepts/choices-and-catalogs.adoc}, The Display Descriptor) and the owner.
 *
 * @param icons the names of the closed icon set
 */
record DescriptorReader(Set<String> icons) {

    static final String ID = "id";
    static final String OFF = "off";
    static final String NAME = "name";
    static final String DISPLAY_KEY = "display";
    static final String OWNER_KEY = "owner";
    private static final String COLOR = "color";
    /** The members of a display descriptor. */
    static final Set<String> MEMBERS = Set.of(NAME, "description", "icon", COLOR);

    /** The closed set of {@code doc/concepts/choices-and-catalogs.adoc}, The Colours. */
    private static final Set<String> COLORS = Set.of("grey", "blue", "orange", "green", "yellow", "pink");
    /**
     * A reference to an entry of the teams or the roles; the id is the one of a catalog entry, of which {@code new} and
     * {@code schema} are none ({@code doc/specification/rest-api.adoc}, Directory and Catalog Requests).
     */
    private static final Pattern OWNER_REFERENCE =
            Pattern.compile("catalogs/(team|role)/(?!(?:new|schema)$)[a-z0-9][a-z0-9-]{0,63}");

    /**
     * Checks the four members of a descriptor; the caller checks the keys, because an entry of a list holds others
     * beside them.
     *
     * @param node the mapping that holds the members
     */
    void descriptor(YamlNode node) {
        texts(node.child(NAME));
        texts(node.child("description"));
        node.child("icon").text().filter(icon -> !icons.contains(icon)).ifPresent(_ -> node.child("icon")
                .report(ViolationCode.ICON_UNKNOWN, "names no icon of the icon set, so no icon is drawn"));
        node.child(COLOR).text().filter(color -> !COLORS.contains(color)).ifPresent(_ -> node.child(COLOR)
                .report(ViolationCode.ENUM, "must be grey, blue, orange, green, yellow or pink"));
    }

    /**
     * Checks the display descriptor of a file.
     *
     * @param node the value of {@code display}
     */
    void display(YamlNode node) {
        node.allowKeys(MEMBERS);
        if (node.isMapping()) {
            descriptor(node);
        }
    }

    /**
     * @param node a text per language
     * @return the texts; a language without one is a violation
     */
    static Map<String, String> texts(YamlNode node) {
        var texts = new HashMap<String, String>();
        node.allowKeys(Set.copyOf(ContentSettings.LANGUAGES));
        if (node.isMapping()) {
            ContentSettings.LANGUAGES.forEach(language -> node.child(language).text()
                    .ifPresent(text -> texts.put(language, text)));
        }
        return texts;
    }

    /**
     * @param node the optional value of {@code owner}
     */
    static void owner(YamlNode node) {
        node.optionalText().filter(owner -> !OWNER_REFERENCE.matcher(owner).matches())
                .ifPresent(_ -> node.report(ViolationCode.PATTERN, "must be catalogs/team/<id> or catalogs/role/<id>"));
    }
}
