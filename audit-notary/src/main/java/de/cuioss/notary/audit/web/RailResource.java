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
package de.cuioss.notary.audit.web;

import de.cuioss.notary.audit.config.ContentSettings;
import de.cuioss.notary.audit.security.UserSession;
import de.cuioss.notary.audit.service.RailService;
import io.vertx.ext.web.RoutingContext;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * {@code GET /api/v1/rail} (AUN-WEB-3, AUN-WEB-9): the entries of the rail, the bottom bar, the command palette and
 * the go-to keys for the user of the session, in the order of the configuration.
 */
@Path("/api/v1/rail")
public class RailResource {

    private final RailService rail;

    /**
     * @param rail builds the rail
     */
    public RailResource(RailService rail) {
        this.rail = rail;
    }

    /**
     * @param context the routing context holding the session the gate found
     * @return the rail of the user
     */
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public RailBody rail(@Context RoutingContext context) {
        UserSession session = context.get(RequestGate.SESSION_KEY);
        return new RailBody(rail.railOf(session.groups()).stream().map(RailResource::group).toList());
    }

    private static GroupBody group(RailService.Group group) {
        var nameKey = group.nameKey();
        return new GroupBody(group.id(), nameKey == null ? texts(group.name()) : nameKey,
                group.entries().stream().map(RailResource::entry).toList());
    }

    private static EntryBody entry(RailService.Entry entry) {
        return new EntryBody(entry.element(), entry.source().name().toLowerCase(Locale.ROOT), display(entry),
                entry.address());
    }

    /** A fixed lens names the keys of its texts in the release's catalogue in place of the texts. */
    private static DisplayBody display(RailService.Entry entry) {
        var display = entry.display();
        if (display == null) {
            var key = "lens." + entry.element();
            return new DisplayBody(key, key + ".description", "lens-" + entry.element(), "grey");
        }
        return new DisplayBody(texts(display.name()), texts(display.description()), display.icon(), display.color());
    }

    /** The texts in the order of the languages, so that the answer is written the same way every time. */
    private static Map<String, String> texts(Map<String, String> byLanguage) {
        var texts = new LinkedHashMap<String, String>();
        ContentSettings.LANGUAGES.stream().filter(byLanguage::containsKey)
                .forEach(language -> texts.put(language, byLanguage.get(language)));
        return texts;
    }

    /**
     * The body of the rail.
     *
     * @param groups the groups in the order of the rail
     */
    public record RailBody(List<GroupBody> groups) {
    }

    /**
     * One group.
     *
     * @param id      the id of the group
     * @param name    its name per language, or for the group of the fixed lenses the key of its name in the release's
     *                catalogue
     * @param entries its entries
     */
    public record GroupBody(String id, Object name, List<EntryBody> entries) {
    }

    /**
     * One entry.
     *
     * @param element the id of the lens or the content element
     * @param source  {@code lens}, {@code module} or {@code category}
     * @param display the display descriptor
     * @param address the canonical address the entry opens
     */
    public record EntryBody(String element, String source, DisplayBody display, String address) {
    }

    /**
     * The display descriptor of an entry.
     *
     * @param name        the name per language, or for a fixed lens the key of its name in the release's catalogue
     * @param description the description per language, or for a fixed lens the key of its description
     * @param icon        the name of the icon
     * @param color       the colour
     */
    public record DisplayBody(Object name, Object description, String icon, String color) {
    }
}
