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

import de.cuioss.notary.audit.config.Action;
import de.cuioss.notary.audit.security.RightsMapper;
import de.cuioss.notary.audit.security.UserSession;
import io.vertx.ext.web.RoutingContext;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import org.jspecify.annotations.Nullable;

import java.util.List;

/**
 * {@code GET /api/v1/session} (AUN-WEB-9): the user, the rights and the anti-CSRF token. The pseudonym comes with the
 * person directory (AUN-DIR-2); until it is built the first login is not required and the pseudonym is {@code null}.
 */
@Path("/api/v1/session")
public class SessionResource {

    private final RightsMapper rights;

    /**
     * @param rights the rights mapping
     */
    public SessionResource(RightsMapper rights) {
        this.rights = rights;
    }

    /**
     * @param context the routing context holding the session the gate found
     * @return the session
     */
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public SessionBody session(@Context RoutingContext context) {
        UserSession session = context.get(RequestGate.SESSION_KEY);
        var mapped = rights.rightsOf(session.groups()).entrySet().stream()
                .map(entry -> new RightBody(entry.getKey(), entry.getValue().stream().map(Action::wireName).toList()))
                .toList();
        return new SessionBody(new UserBody(null, session.name()), mapped, session.csrfToken(), false);
    }

    /**
     * The body of the session.
     *
     * @param user               the user
     * @param rights             the rights per element
     * @param csrfToken          the anti-CSRF token
     * @param firstLoginRequired whether the own directory entry must be saved first
     */
    public record SessionBody(UserBody user, List<RightBody> rights, String csrfToken, boolean firstLoginRequired) {
    }

    /**
     * The user.
     *
     * @param pseudonym the pseudonym, {@code null} until the directory entry exists
     * @param name      the display name
     */
    public record UserBody(@Nullable String pseudonym, String name) {
    }

    /**
     * The actions on one element.
     *
     * @param element the id of a content element, {@code configuration} or {@code catalogs}
     * @param actions the actions
     */
    public record RightBody(String element, List<String> actions) {
    }
}
