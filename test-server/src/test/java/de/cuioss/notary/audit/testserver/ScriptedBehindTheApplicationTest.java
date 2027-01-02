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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.mock.runtime.CanonicalAddresses;
import de.cuioss.notary.audit.mock.runtime.EngineEffects;
import de.cuioss.notary.audit.mock.runtime.MessageCatalogue;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.mock.runtime.MockRequest;
import de.cuioss.notary.audit.mock.runtime.Timing;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import de.cuioss.notary.audit.mock.scenario.ScenarioUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The scripted answers behind the application: the session and the streams are asked of it (AUN-TEST-1)")
class ScriptedBehindTheApplicationTest {

    private static final String ACT = "/api/v1/catalogs/external";

    /** The effects an engine asks for, in their order. */
    private static final class Recorded implements EngineEffects {

        private final List<String> calls = new ArrayList<>();
        private boolean live = true;

        @Override
        public boolean admits(MockRequest request) {
            return live;
        }

        @Override
        public String startSession(ScenarioUser user) {
            return "";
        }

        @Override
        public void scenarioChosen() {
            calls.add("scenarioChosen");
        }

        @Override
        public void publish(String event, JsonNode data) {
            calls.add("publish");
        }

        @Override
        public void endStreams() {
            calls.add("endStreams");
        }

        @Override
        public void endSessions() {
            live = false;
            calls.add("endSessions");
        }

        @Override
        public void replaceSessions() {
            calls.add("replaceSessions");
        }
    }

    private static MockEngine engine(EngineEffects effects) {
        var mapper = new ObjectMapper();
        ClassLoader classLoader = MockEngine.class.getClassLoader();
        var registry = new ScenarioRegistry(
                new ScenarioLoader(mapper, name -> ScenarioRegistry.readDataFile(classLoader, name)), classLoader);
        return MockEngine.behind(registry.resolve("workshop").orElseThrow(), Timing.ORDERED, mapper, registry,
                CanonicalAddresses.load(mapper, classLoader), MessageCatalogue.load(classLoader), effects);
    }

    private static MockRequest request(String method, String path) {
        return new MockRequest(method, path, "", Map.of(), "{}");
    }

    @Test
    @DisplayName("a request whose session ended after it was let in is answered 401 and is no act")
    void sessionEndedSince() {
        var effects = new Recorded();
        try (var engine = engine(effects)) {
            assertEquals(200, engine.scripted(request("GET", "/api/v1/due")).status());
            assertEquals(200, engine.handle(request("POST", "/mock/sessions/clear")).status());

            var answer = engine.scripted(request("POST", ACT));

            assertEquals(401, answer.status());
            assertEquals("[]", engine.handle(request("GET", "/mock/acts")).bodyText());
        }
    }

    @Test
    @DisplayName("a switch of the scenario is announced ahead of its first event, and a change of the state is not")
    void scenarioChosen() {
        var effects = new Recorded();
        try (var engine = engine(effects)) {
            assertEquals(200, engine.handle(request("POST", "/mock/reset")).status());
            assertEquals(List.of("publish"), effects.calls);

            assertEquals(200, engine.handle(new MockRequest("POST", "/mock/scenario", "", Map.of(),
                    "{\"scenario\": \"degraded\"}")).status());

            assertEquals(List.of("publish", "scenarioChosen", "publish"), effects.calls.subList(0, 3));
        }
    }

    @Test
    @DisplayName("closing the engine ends the event streams of the application")
    void closeEndsTheStreams() {
        var effects = new Recorded();

        engine(effects).close();

        assertEquals(List.of("endStreams"), effects.calls);
    }
}
