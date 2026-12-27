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
package de.cuioss.notary.audit.testserver;

import de.cuioss.notary.audit.security.LoginIdentity;
import de.cuioss.notary.audit.security.SessionStore;
import de.cuioss.notary.audit.web.Cookies;
import de.cuioss.notary.audit.mock.scenario.ScenarioUser;
import jakarta.enterprise.context.ApplicationScoped;

import java.time.Clock;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The sessions the test login opened in the session store of the application. The test server remembers them because
 * a scenario and a control route end or replace all of them, which the store offers for one session only.
 */
@ApplicationScoped
public class LiveSessions {

    /** The issuer of every identity of the test login; no identity provider stands behind it. */
    public static final String ISSUER = "test-server";

    private final SessionStore store;
    private final Clock clock;
    private final Map<String, LoginIdentity> open = new ConcurrentHashMap<>();
    private final Map<String, String> successors = new ConcurrentHashMap<>();

    /**
     * @param store the session store of the application
     * @param clock the clock of the application
     */
    public LiveSessions(SessionStore store, Clock clock) {
        this.store = store;
        this.clock = clock;
    }

    /**
     * Opens a session of the application for the user of a scenario.
     *
     * @param user the user
     * @return the value of the {@code Set-Cookie} header, the session cookie of the application
     */
    public String open(ScenarioUser user) {
        var pseudonym = user.pseudonym();
        var identity = new LoginIdentity(ISSUER, pseudonym == null ? user.name() : pseudonym, user.name(),
                user.groups(), clock.instant(), null);
        var session = store.open(identity);
        open.put(session.id(), identity);
        return Cookies.sessionCookie(session.id());
    }

    /** Ends every session the test login opened. */
    public void endAll() {
        open.keySet().forEach(store::close);
        open.clear();
        successors.clear();
    }

    /**
     * Replaces every session by a new one of the same user, as a login in another tab does: the old session ends, and
     * the browser that still sends its cookie gets the new one with {@link #successor(String)}.
     */
    public void replaceAll() {
        Map.copyOf(open).forEach((id, identity) -> {
            var next = store.open(identity);
            store.close(id);
            open.remove(id);
            open.put(next.id(), identity);
            successors.put(id, next.id());
        });
    }

    /**
     * @param id the id of a session
     * @return the id of the session that replaced it, or empty when it was not replaced
     */
    public Optional<String> successor(String id) {
        return Optional.ofNullable(successors.get(id));
    }
}
