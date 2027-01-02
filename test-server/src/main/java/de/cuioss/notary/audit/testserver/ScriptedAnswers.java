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
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.runtime.CanonicalAddresses;
import de.cuioss.notary.audit.mock.runtime.EngineEffects;
import de.cuioss.notary.audit.mock.runtime.MessageCatalogue;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.mock.runtime.MockRequest;
import de.cuioss.notary.audit.mock.runtime.Timing;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import de.cuioss.notary.audit.mock.scenario.ScenarioUser;
import de.cuioss.notary.audit.security.RightsMapper;
import de.cuioss.notary.audit.web.Cookies;
import de.cuioss.tools.logging.CuiLogger;
import io.quarkus.runtime.StartupEvent;
import jakarta.annotation.PreDestroy;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import org.eclipse.microprofile.config.inject.ConfigProperty;

import java.util.Map;

/**
 * The scenario of {@code web-mock} inside the test server: its engine answers what the application does not answer
 * yet, and its sessions and event streams are those of the application ({@link LiveSessions}, {@link LiveStreams}).
 */
@ApplicationScoped
public class ScriptedAnswers implements EngineEffects {

    private static final CuiLogger LOGGER = new CuiLogger(ScriptedAnswers.class);

    private static final String STATUS_ROUTE = "GET /api/v1/status";

    private final ObjectMapper mapper = new ObjectMapper();
    private final MockEngine engine;
    private final MessageCatalogue catalogue;
    private final LiveSessions sessions;
    private final RightsMapper rightsMapper;
    private final LiveStreams streams;
    private final String origin;
    private final Timing timing;

    /**
     * @param scenario the scenario to start in, {@code audit-notary.test-server.scenario}: a name or
     *                 {@code name#state}
     * @param timing   how the delays of the scenario are played, {@code audit-notary.test-server.timing}
     * @param origin   the origin of the web app, {@code audit-notary.test-server.origin}
     * @param sessions the sessions of the test login
     * @param rights   the rights mapping of the application
     * @param streams  the open event streams
     * @throws IllegalArgumentException if the scenario or the timing is unknown
     */
    public ScriptedAnswers(@ConfigProperty(name = "audit-notary.test-server.scenario") String scenario,
            @ConfigProperty(name = "audit-notary.test-server.timing") String timing,
            @ConfigProperty(name = "audit-notary.test-server.origin") String origin, LiveSessions sessions,
            RightsMapper rights, LiveStreams streams) {
        this.sessions = sessions;
        this.rightsMapper = rights;
        this.streams = streams;
        this.origin = origin;
        this.timing = Timing.parse(timing)
                .orElseThrow(() -> new IllegalArgumentException("Unknown timing " + timing));
        ClassLoader classLoader = MockEngine.class.getClassLoader();
        var registry = new ScenarioRegistry(
                new ScenarioLoader(mapper, name -> ScenarioRegistry.readDataFile(classLoader, name)), classLoader);
        var initial = registry.resolve(scenario)
                .orElseThrow(() -> new IllegalArgumentException("No scenario named " + scenario));
        catalogue = MessageCatalogue.load(classLoader);
        engine = MockEngine.behind(initial, this.timing, mapper, registry, CanonicalAddresses.load(mapper, classLoader),
                catalogue, this);
    }

    void started(@Observes StartupEvent event) {
        LOGGER.info(TestServerLogMessages.INFO.STARTED, engine.current(), timing, origin);
    }

    @PreDestroy
    void close() {
        engine.close();
    }

    /**
     * @return the engine that scripts the answers
     */
    public MockEngine engine() {
        return engine;
    }

    /**
     * @param language {@code en} or {@code de}
     * @return the messages of the web app with the labels of the fixture categories of the scenarios; empty for
     *         another language
     */
    public Map<String, String> messages(String language) {
        return catalogue.messages(language).orElse(Map.of());
    }

    /**
     * The status as the scenario states it: the members of its route {@code GET /api/v1/status} in its current state.
     *
     * @return the body; empty when the scenario scripts no status
     */
    public ObjectNode status() {
        var reference = engine.reference();
        var scenario = reference.scenario();
        return scenario.state(reference.state()).flatMap(state -> scenario.route(state, STATUS_ROUTE))
                .map(route -> route.body().<JsonNode>deepCopy()).filter(JsonNode::isObject)
                .map(ObjectNode.class::cast).orElseGet(mapper::createObjectNode);
    }

    /**
     * The session as the scenario states it: the user, the rights and the two flags of the scenario in its current
     * state. The user is the one of the scenario and not the one of the login, because a switch of the scenario keeps
     * the sessions. So are the rights: those per content element as the application maps the groups of that user from
     * its configuration, and behind them those per repository the scenario scripts, which the scripted lenses read.
     *
     * @return the body
     */
    public ObjectNode session() {
        var reference = engine.reference();
        var scenario = reference.scenario();
        var state = scenario.state(reference.state()).orElseThrow();
        boolean firstLogin = scenario.firstLoginRequired(state);
        ObjectNode body = mapper.createObjectNode();
        var user = body.putObject("user");
        String pseudonym = scenario.user().pseudonym();
        if (firstLogin || pseudonym == null) {
            user.putNull("pseudonym");
        } else {
            user.put("pseudonym", pseudonym);
        }
        user.put("name", scenario.user().name());
        var rights = body.putArray("rights");
        rightsMapper.rightsOf(scenario.user().groups()).forEach((element, granted) -> {
            var actions = rights.addObject().put("element", element).putArray("actions");
            granted.forEach(action -> actions.add(action.wireName()));
        });
        scenario.rights().forEach(right -> {
            var actions = rights.addObject().put("repository", right.repository()).putArray("actions");
            right.actions().forEach(actions::add);
        });
        body.put("firstLoginRequired", firstLogin);
        body.put("directoryConfirmationDue", scenario.directoryConfirmationDue(state));
        return body;
    }

    @Override
    public boolean admits(MockRequest request) {
        return request.cookie(Cookies.SESSION).filter(sessions::live).isPresent();
    }

    @Override
    public String startSession(ScenarioUser user) {
        return sessions.open(user);
    }

    @Override
    public void scenarioChosen() {
        streams.scenarioChosen();
    }

    @Override
    public void publish(String event, JsonNode data) {
        streams.publish(event, data);
    }

    @Override
    public void endStreams() {
        streams.endAll();
    }

    @Override
    public void endSessions() {
        sessions.endAll();
    }

    @Override
    public void replaceSessions() {
        sessions.replaceAll();
    }
}
