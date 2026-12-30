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

import java.util.List;
import java.util.Map;

/**
 * The content elements of the configuration (AUN-CONF-1): the switches, the rail, the content language, the states of
 * the module parts and the display descriptors.
 *
 * @param language the content language, {@code en} or {@code de}
 * @param elements the entries of {@code categories} in file order: every module and every document category
 * @param rail     the rail groups in file order; an element no group lists falls to its default place
 * @param parts    the states of the parts per module that has a module file, by the id of the part
 * @param displays the display descriptors per content element whose module file or category definition was read
 */
public record ContentSettings(String language, List<Element> elements, List<RailGroup> rail,
Map<String, Map<String, PartState>> parts, Map<String, DisplayDescriptor> displays) {

    /** The id of the rail group of the fixed lenses Catalogs, Reports and Settings; no group of {@code rail} has it. */
    public static final String REGISTERS = "registers";

    /** The languages the content language can have, the first being the proposed default. */
    public static final List<String> LANGUAGES = List.of("en", "de");

    /**
     * Copies the collections.
     *
     * @param language the content language
     * @param elements the content elements
     * @param rail     the rail groups
     * @param parts    the states of the parts
     * @param displays the display descriptors
     */
    public ContentSettings {
        elements = List.copyOf(elements);
        rail = List.copyOf(rail);
        parts = Map.copyOf(parts);
        displays = Map.copyOf(displays);
    }

    /**
     * One entry of {@code categories}.
     *
     * @param id           the id of the module or the document category
     * @param off          whether it is switched off
     * @param excludeKinds the document types a document category leaves out; empty for a module
     */
    public record Element(String id, boolean off, List<String> excludeKinds) {

        /**
         * Copies the list.
         *
         * @param id           the id
         * @param off          whether it is switched off
         * @param excludeKinds the document types left out
         */
        public Element {
            excludeKinds = List.copyOf(excludeKinds);
        }
    }

    /**
     * One group of {@code rail}.
     *
     * @param id      the id of the group
     * @param name    its name per language
     * @param entries the ids of its content elements in the order of the rail
     */
    public record RailGroup(String id, Map<String, String> name, List<String> entries) {

        /**
         * Copies the collections.
         *
         * @param id      the id
         * @param name    the name per language
         * @param entries the entries
         */
        public RailGroup {
            name = Map.copyOf(name);
            entries = List.copyOf(entries);
        }
    }
}
