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
package de.cuioss.notary.audit.service;

import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.DisplayDescriptor;
import de.cuioss.notary.audit.config.ModuleRegistry;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import org.jspecify.annotations.Nullable;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Builds the rail of a user from the configuration applied last and the user's rights (AUN-WEB-3;
 * {@code doc/specification/rest-api.adoc}, the row of {@code GET /api/v1/rail};
 * {@code doc/specification/configuration.adoc}, The Rail).
 * <ul>
 * <li>A content element that {@code categories} switches off, or that the user may not read, has no entry.</li>
 * <li>The groups and their entries follow {@code rail}. An element no group lists is not off: a module falls to the
 * end of the first group, a document category to the end of the group {@code documents}, and to the end of the first
 * group when the configuration has no group of that id.</li>
 * <li>The fixed lenses keep their places: <em>Due</em> heads the first group; <em>Catalogs</em>, <em>Reports</em> and,
 * last, <em>Settings</em> form the last group, {@code registers}. A configuration without a group has that group
 * alone, which then holds every entry.</li>
 * <li>A group without an entry is absent.</li>
 * </ul>
 * The rail is navigation only: it guards nothing, and every request about a content element asks
 * {@link ContentAccess} itself.
 */
@ApplicationScoped
public class RailService {

    /** The group a document category falls to that no group lists. */
    static final String DOCUMENTS = "documents";

    private final AppliedContent applied;
    private final ContentAccess access;

    /**
     * @param applied the content elements of the configuration applied last
     * @param access  the rights per content element
     */
    @Inject
    public RailService(AppliedContent applied, ContentAccess access) {
        this.applied = applied;
        this.access = access;
    }

    /**
     * @param groups the user's groups
     * @return the groups of the rail in their order, each with at least one entry
     */
    public List<Group> railOf(Collection<String> groups) {
        var content = applied.content();
        var shown = shown(content, groups);
        List<Group> rail = new ArrayList<>();
        for (var group : content.rail()) {
            rail.add(new Group(group.id(), group.name(), null, listed(group.entries(), shown)));
        }
        var registers = new Group(ContentSettings.REGISTERS, Map.of(), "shell.group.registers", new ArrayList<>());
        var first = rail.isEmpty() ? registers : rail.getFirst();
        var documents = rail.stream().filter(group -> DOCUMENTS.equals(group.id())).findFirst().orElse(first);
        // What is left in `shown` is listed by no group and falls to its default place.
        shown.values().forEach(entry -> (entry.source() == Source.MODULE ? first : documents).entries().add(entry));
        first.entries().addFirst(Entry.lens("due", "/"));
        registers.entries().addAll(List.of(Entry.lens("catalogs", "/catalogs"), Entry.lens("reports", "/reports"),
                Entry.lens("settings", "/settings")));
        rail.add(registers);
        return rail.stream().filter(group -> !group.entries().isEmpty())
                .map(group -> new Group(group.id(), group.name(), group.nameKey(), List.copyOf(group.entries())))
                .toList();
    }

    /** The entries of the switched-on elements the user may read, by their id, in the order of {@code categories}. */
    private Map<String, Entry> shown(ContentSettings content, Collection<String> groups) {
        Map<String, Entry> shown = new LinkedHashMap<>();
        for (var element : content.elements()) {
            var display = content.displays().get(element.id());
            if (!element.off() && display != null && access.mayRead(groups, element.id())) {
                var source = ModuleRegistry.find(element.id()).isPresent() ? Source.MODULE : Source.CATEGORY;
                shown.put(element.id(), new Entry(element.id(), source, display, "/" + element.id()));
            }
        }
        return shown;
    }

    /** Takes the elements a group lists out of the shown ones, in the order of the group. */
    private static List<Entry> listed(List<String> ids, Map<String, Entry> shown) {
        List<Entry> entries = new ArrayList<>();
        for (var id : ids) {
            var entry = shown.remove(id);
            if (entry != null) {
                entries.add(entry);
            }
        }
        return entries;
    }

    /** What an entry of the rail opens. */
    public enum Source {
        /** A fixed lens of the release. */
        LENS,
        /** A module. */
        MODULE,
        /** A document category. */
        CATEGORY
    }

    /**
     * One group of the rail.
     *
     * @param id      the id of the group
     * @param name    its name per language; empty for the group of the fixed lenses
     * @param nameKey the key of its name in the release's catalogue, for the group of the fixed lenses; else
     *                {@code null}
     * @param entries its entries in the order of the rail
     */
    public record Group(String id, Map<String, String> name, @Nullable String nameKey, List<Entry> entries) {
    }

    /**
     * One entry of the rail.
     *
     * @param element the id of the lens or the content element
     * @param source  what the entry opens
     * @param display the display descriptor of a content element; {@code null} for a fixed lens, whose texts and
     *                icon are those of the release
     * @param address the canonical address the entry opens
     */
    public record Entry(String element, Source source, @Nullable DisplayDescriptor display, String address) {

        static Entry lens(String id, String address) {
            return new Entry(id, Source.LENS, null, address);
        }
    }
}
