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

import de.cuioss.notary.audit.config.Action;
import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.config.ContentSettings.Element;
import de.cuioss.notary.audit.config.ContentSettings.RailGroup;
import de.cuioss.notary.audit.config.DisplayDescriptor;
import de.cuioss.notary.audit.config.RightSettings;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

@DisplayName("RailService: the rail of a user from the configuration and the rights (AUN-WEB-3, AUN-AUTH-2)")
class RailServiceTest {

    private static final String REGISTERS = "registers: catalogs reports settings";
    private static final String READERS = "readers";
    private static final List<String> ALL = List.of("samm", "threat-models", "isms", "notes", "minutes");
    private static final DisplayDescriptor DISPLAY = new DisplayDescriptor(Map.of("en", "Name", "de", "Name"),
            Map.of("en", "Text", "de", "Text"), "kind-document", "grey");

    private static final List<RailGroup> GROUPS = List.of(group("work", "samm", "threat-models", "isms"),
            group("documents", "notes", "minutes"));

    private static RailGroup group(String id, String... entries) {
        return new RailGroup(id, Map.of("en", id, "de", id), List.of(entries));
    }

    private static Element on(String id) {
        return new Element(id, false, List.of());
    }

    private static Element off(String id) {
        return new Element(id, true, List.of());
    }

    private static List<Element> allOn() {
        return ALL.stream().map(RailServiceTest::on).toList();
    }

    /** The groups {@code readers} may read the elements named; every element named in {@code described} has a descriptor. */
    private static RailService service(List<Element> elements, List<RailGroup> groups, List<String> readable,
            List<String> described) {
        var displays = new HashMap<String, DisplayDescriptor>();
        described.forEach(id -> displays.put(id, DISPLAY));
        var content = new ContentSettings("en", elements, groups, Map.of(), displays);
        var rights = readable.stream().map(id -> new RightSettings(id, Set.of(Action.READ))).toList();
        return new RailService(() -> content, new ContentAccess(Map.of(READERS, rights)));
    }

    private static RailService service(List<Element> elements, List<RailGroup> groups) {
        return service(elements, groups, ALL, ALL);
    }

    /** The groups of a rail, each as {@code id: element element}. */
    private static String drawn(List<RailService.Group> rail) {
        return rail.stream().map(group -> group.id() + ": " + group.entries().stream().map(RailService.Entry::element)
                .collect(Collectors.joining(" "))).collect(Collectors.joining(" | "));
    }

    private static String drawn(RailService service) {
        return drawn(service.railOf(List.of(READERS)));
    }

    @Test
    @DisplayName("the groups and their entries stand in the order of the configuration, between the fixed lenses")
    void order() {
        assertEquals("work: due samm threat-models isms | documents: notes minutes | " + REGISTERS,
                drawn(service(allOn(), GROUPS)));
    }

    @Test
    @DisplayName("another order of the groups and the entries is answered as it is, with Due at the head of the first group")
    void reordered() {
        var groups = List.of(group("documents", "minutes", "notes"), group("work", "isms", "samm", "threat-models"));

        assertEquals("documents: due minutes notes | work: isms samm threat-models | " + REGISTERS,
                drawn(service(allOn(), groups)));
    }

    @Test
    @DisplayName("a document category stands among the modules where a group lists it")
    void categoryAmongModules() {
        var groups = List.of(group("work", "samm", "notes", "threat-models", "isms"), group("documents", "minutes"));

        assertEquals("work: due samm notes threat-models isms | documents: minutes | " + REGISTERS,
                drawn(service(allOn(), groups)));
    }

    @Test
    @DisplayName("a module and a document category that are switched off have no entry")
    void switchedOff() {
        var elements = List.of(on("samm"), off("threat-models"), on("isms"), off("notes"), on("minutes"));

        assertEquals("work: due samm isms | documents: minutes | " + REGISTERS, drawn(service(elements, GROUPS)));
    }

    @Test
    @DisplayName("an element the user may not read has no entry, and a group without an entry is absent")
    void unreadable() {
        var service = service(allOn(), GROUPS, List.of("samm"), ALL);

        assertAll(
                () -> assertEquals("work: due samm | " + REGISTERS, drawn(service)),
                () -> assertEquals("work: due | " + REGISTERS, drawn(service.railOf(List.of("visitors")))),
                () -> assertEquals("work: due | " + REGISTERS, drawn(service.railOf(List.of()))));
    }

    @Test
    @DisplayName("a right without read shows no entry")
    void rightWithoutRead() {
        var content = new ContentSettings("en", allOn(), GROUPS, Map.of(), Map.of("samm", DISPLAY));
        var service = new RailService(() -> content, new ContentAccess(
                Map.of(READERS, List.of(new RightSettings("samm", Set.of(Action.EDIT, Action.APPROVE))))));

        assertEquals("work: due | " + REGISTERS, drawn(service));
    }

    @Test
    @DisplayName("an element no group lists is not off: a module ends the first group, a document category the group documents")
    void unlisted() {
        var groups = List.of(group("work", "samm"), group("documents", "minutes"));

        assertEquals("work: due samm threat-models isms | documents: minutes notes | " + REGISTERS,
                drawn(service(allOn(), groups)));
    }

    @Test
    @DisplayName("without a group documents an unlisted document category ends the first group")
    void unlistedWithoutDocuments() {
        assertEquals("work: due samm threat-models isms notes minutes | " + REGISTERS,
                drawn(service(allOn(), List.of(group("work", "samm")))));
    }

    @Test
    @DisplayName("a configuration without a group answers every entry in the group of the fixed lenses, Due first")
    void withoutGroups() {
        assertEquals("registers: due samm threat-models isms notes minutes catalogs reports settings",
                drawn(service(allOn(), List.of())));
    }

    @Test
    @DisplayName("an element two groups list stands in the first of them only")
    void listedTwice() {
        var groups = List.of(group("work", "notes"), group("documents", "notes", "isms"));
        var elements = List.of(on("isms"), on("notes"));

        assertEquals("work: due notes | documents: isms | " + REGISTERS, drawn(service(elements, groups)));
    }

    @Test
    @DisplayName("an element whose definition was not read has no entry")
    void withoutDescriptor() {
        var service = service(allOn(), GROUPS, ALL, List.of("samm", "notes"));

        assertEquals("work: due samm | documents: notes | " + REGISTERS, drawn(service));
    }

    @Test
    @DisplayName("an entry names its source, its descriptor and its address; a fixed lens has no descriptor of its own")
    void members() {
        var rail = service(allOn(), GROUPS).railOf(List.of(READERS));
        var work = rail.getFirst();
        var due = work.entries().getFirst();
        var samm = work.entries().get(1);
        var notes = rail.get(1).entries().getFirst();
        var registers = rail.getLast();

        assertAll(
                () -> assertEquals(Map.of("en", "work", "de", "work"), work.name()),
                () -> assertNull(work.nameKey()),
                () -> assertEquals("shell.group.registers", registers.nameKey()),
                () -> assertEquals(new RailService.Entry("due", RailService.Source.LENS, null, "/"), due),
                () -> assertEquals(new RailService.Entry("samm", RailService.Source.MODULE, DISPLAY, "/samm"), samm),
                () -> assertEquals(new RailService.Entry("notes", RailService.Source.CATEGORY, DISPLAY, "/notes"), notes),
                () -> assertEquals(List.of("/catalogs", "/reports", "/settings"),
                        registers.entries().stream().map(RailService.Entry::address).toList()),
                () -> assertEquals(Arrays.asList(null, null, null),
                        registers.entries().stream().map(RailService.Entry::display).toList()));
    }

    @Test
    @DisplayName("each read asks for the content applied last")
    void followsTheAppliedContent() {
        var contents = new ContentSettings[] {new ContentSettings("en", allOn(), GROUPS, Map.of(), Map.of("samm", DISPLAY))};
        var service = new RailService(() -> contents[0],
                new ContentAccess(Map.of(READERS, List.of(new RightSettings("samm", Set.of(Action.READ))))));
        var before = drawn(service);
        contents[0] = new ContentSettings("en", List.of(off("samm")), GROUPS, Map.of(), Map.of("samm", DISPLAY));

        assertAll(
                () -> assertEquals("work: due samm | " + REGISTERS, before),
                () -> assertEquals("work: due | " + REGISTERS, drawn(service)));
    }
}
