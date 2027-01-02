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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.JsonNode;
import de.cuioss.notary.audit.mock.scenario.ScenarioUser;

/**
 * Where the sessions and the event streams of an engine live when they are not its own
 * ({@link MockEngine#behind}): what a transition of a scenario and a control request do to them.
 */
public interface EngineEffects {

    /**
     * Whether the session of a request the scenario is about to answer still stands. The engine asks with its lock
     * held, so a transition or a control request that ends the sessions cannot run between the question and the act.
     *
     * @param request the request
     * @return {@code false} when its session has ended since the request was let in
     */
    boolean admits(MockRequest request);

    /**
     * Opens a session for the user of the scenario, at the end of a login.
     *
     * @param user the user of the active scenario
     * @return the value of the {@code Set-Cookie} header that carries the session
     */
    String startSession(ScenarioUser user);

    /**
     * Sends an event to every open event stream.
     *
     * @param event the event name
     * @param data  the event data
     */
    void publish(String event, JsonNode data);

    /**
     * Another scenario was chosen, or the same one again: what the scenario before sent no longer counts. Called with
     * the lock of the engine held, behind the last event of the scenario before and ahead of the first one of the new.
     */
    void scenarioChosen();

    /** Ends every open event stream; a client that reconnects opens a new one. */
    void endStreams();

    /** Ends every session. */
    void endSessions();

    /** Replaces every session by a new one of the same user, with another anti-CSRF token. */
    void replaceSessions();
}
