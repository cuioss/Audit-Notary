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

import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.config.AuditNotaryConfiguration;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.mock.runtime.MockRequest;
import de.cuioss.notary.audit.mock.runtime.MockResponse;
import de.cuioss.notary.audit.security.UserSession;
import de.cuioss.notary.audit.service.RepositoryService;
import de.cuioss.notary.audit.web.Cookies;
import de.cuioss.notary.audit.web.RequestGate;
import de.cuioss.tools.logging.CuiLogger;
import io.vertx.core.buffer.Buffer;
import io.vertx.core.http.HttpMethod;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.ext.web.Router;
import io.vertx.ext.web.RoutingContext;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import org.jspecify.annotations.Nullable;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.BiFunction;

/**
 * The routes of the test server, around those of the application. Before the gate of the application
 * ({@code RequestGate}, order -150), a browser whose session a scenario replaced gets the new one. Behind the gate,
 * each request of {@code /api/v1} goes to whoever its row of {@link Answers} names: on to the application, to the
 * scenario, or to the test login. The control routes {@code /mock/*} and the form login {@code /j_security_check} lie
 * outside {@code /api/v1} and go to the engine of the scenario.
 */
@ApplicationScoped
public class TestServerRoutes {

    /** The outcome of a request that matches no row of {@link Answers}. */
    public static final String NO_ROW = "TEST_SERVER_NO_ROW";

    /** The path of the form login. */
    public static final String SECURITY_CHECK = "/j_security_check";

    /**
     * The header every answer of a control route carries, by which a client tells the test server from the standalone
     * mock of web-mock, whatever the scenario. Its value is the origin the test server was started for, the only one
     * whose state-changing requests the application lets in.
     */
    public static final String MARK = "X-Audit-Notary-Test-Server";

    static final String EVENTS_REQUEST = "/api/v1/events";
    private static final String RAIL_REQUEST = "/api/v1/rail";

    /** The control route that chooses the configuration of the application; the test server alone has it. */
    public static final String CONFIGURATION = "/mock/configuration";

    /** The control route that moves the clock of the application; the test server alone has it. */
    public static final String CLOCK = "/mock/clock";

    private static final String INSTANT = "instant";
    private static final String SCENARIO = "/mock/scenario";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static final CuiLogger LOGGER = new CuiLogger(TestServerRoutes.class);

    private static final int BEFORE_GATE = -160;
    private static final int BEHIND_GATE = -140;
    private static final String COOKIE = "Cookie";
    private static final String CONTENT_TYPE = "Content-Type";
    private static final String JSON = "application/json";
    private static final String CACHE_CONTROL = "Cache-Control";
    private static final String NO_STORE = "no-store";

    private final Answers answers = Answers.load();
    private final ScriptedAnswers scripted;
    private final LiveSessions sessions;
    private final LiveStreams streams;
    private final String ownOrigin;
    private final ChosenContent content;
    private final MovableClock clock;
    private final Runnable resetRepositories;

    /**
     * @param scripted      the scenario
     * @param sessions      the sessions of the test login
     * @param streams       the open event streams
     * @param configuration the configuration of the application, for its origin
     * @param content       the configuration a test chose
     * @param repositories  the repositories a switch of the scenario puts back
     * @param service       the repositories as the application has them open
     * @param clock         the clock of the application
     */
    public TestServerRoutes(ScriptedAnswers scripted, LiveSessions sessions, LiveStreams streams,
            AuditNotaryConfiguration configuration, ChosenContent content, TestRepositories repositories,
            RepositoryService service, MovableClock clock) {
        this.clock = clock;
        this.resetRepositories = () -> repositories.reset(service, configuration);
        this.content = content;
        this.scripted = scripted;
        this.sessions = sessions;
        this.streams = streams;
        this.ownOrigin = configuration.web().originHeaderValue();
    }

    void register(@Observes Router router) {
        router.route(EVENTS_REQUEST).order(BEFORE_GATE).handler(context -> stream(router, context));
        router.route("/api/v1/*").order(BEFORE_GATE).handler(this::replacedSession);
        router.route("/api/v1/*").order(BEHIND_GATE).handler(this::api);
        router.route(CONFIGURATION).order(BEHIND_GATE).handler(this::configuration);
        router.route(CLOCK).order(BEHIND_GATE).handler(this::clock);
        router.route("/mock/*").order(BEHIND_GATE).handler(context -> {
            context.response().putHeader(MARK, ownOrigin);
            if (SCENARIO.equals(context.normalizedPath()) && context.request().method() == HttpMethod.POST) {
                answer(context, this::switched);
            } else {
                answer(context, MockEngine::handle);
            }
        });
        router.route(SECURITY_CHECK).order(BEHIND_GATE).handler(this::securityCheck);
    }

    /**
     * Switches the scenario and, when the switch succeeded, puts the clock back, chooses the default configuration
     * again, puts the repositories back and, for a scenario that scripts no status, lets the status of the application
     * into the event streams: before the answer is written, so that what a test does after the answer is not undone.
     */
    private MockResponse switched(MockEngine engine, MockRequest request) {
        var response = engine.handle(request);
        if (response.status() == 200) {
            clock.reset();
            content.reset();
            resetRepositories.run();
            if (scripted.status().isEmpty()) {
                streams.statusOfTheApplication();
            }
        }
        return response;
    }

    /**
     * Gives the request the groups of the user of the current scenario, as the session and the status are answered for
     * that user: a session that a switch of the scenario keeps then reads the rail of the new user.
     */
    private void asUserOfTheScenario(RoutingContext context) {
        if (context.get(RequestGate.SESSION_KEY) instanceof UserSession session) {
            var groups = scripted.engine().reference().scenario().user().groups();
            context.put(RequestGate.SESSION_KEY, new UserSession(session.id(), session.issuer(), session.subject(),
                    session.name(), groups, session.authTime(), session.acr(), session.csrfToken(), session.created(),
                    session.lastAccess()));
        }
    }

    /** Sends the request of an event stream through the routes once more, answered through a {@link StreamResponse}. */
    private static void stream(Router router, RoutingContext context) {
        if (context.response() instanceof StreamResponse) {
            context.next();
        } else {
            router.handle(StreamResponse.answering(context.request()));
        }
    }

    /**
     * Gives a browser that still sends the cookie of a replaced session the session that replaced it: the request goes
     * on with the new cookie, and the answer sets it.
     */
    void replacedSession(RoutingContext context) {
        var header = context.request().getHeader(COOKIE);
        sessionCookie(header).ifPresent(old -> sessions.successor(old).ifPresent(next -> {
            var prefix = Cookies.SESSION + "=";
            context.request().headers().set(COOKIE, header.replace(prefix + old, prefix + next));
            context.response().headers().add("Set-Cookie", Cookies.sessionCookie(next));
        }));
        context.next();
    }

    private static Optional<String> sessionCookie(@Nullable String header) {
        if (header == null) {
            return Optional.empty();
        }
        var prefix = Cookies.SESSION + "=";
        return Arrays.stream(header.split(";")).map(String::strip).filter(cookie -> cookie.startsWith(prefix))
                .map(cookie -> cookie.substring(prefix.length())).findFirst();
    }

    /**
     * The control route of the configurations: {@code GET} answers the chosen one and the names, {@code POST} with
     * {@code {"configuration": "<name>"}} chooses one and answers the same; a name no configuration has is answered
     * {@code 404}, and nothing changes.
     */
    void configuration(RoutingContext context) {
        context.response().putHeader(MARK, ownOrigin);
        var method = context.request().method();
        if (method == HttpMethod.GET) {
            writeConfiguration(context, 200);
        } else if (method == HttpMethod.POST) {
            context.request().body().onSuccess(body -> writeConfiguration(context, choose(body) ? 200 : 404))
                    .onFailure(context::fail);
            context.request().resume();
        } else {
            context.response().setStatusCode(405).putHeader(CACHE_CONTROL, NO_STORE).end();
        }
    }

    /**
     * The control route of the clock: {@code GET} answers the instant it stands at, {@code POST} with
     * {@code {"instant": "<ISO 8601 instant>"}} moves it there and answers the same; a body without an instant is
     * answered {@code 400}, and nothing changes.
     */
    void clock(RoutingContext context) {
        context.response().putHeader(MARK, ownOrigin);
        var method = context.request().method();
        if (method == HttpMethod.GET) {
            writeClock(context, 200);
        } else if (method == HttpMethod.POST) {
            context.request().body().onSuccess(body -> writeClock(context, move(body) ? 200 : 400))
                    .onFailure(context::fail);
            context.request().resume();
        } else {
            context.response().setStatusCode(405).putHeader(CACHE_CONTROL, NO_STORE).end();
        }
    }

    private boolean move(Buffer body) {
        try {
            clock.move(Instant.parse(MAPPER.readTree(body.getBytes()).path(INSTANT).asText()));
            return true;
        } catch (IOException | DateTimeParseException _) {
            return false;
        }
    }

    private void writeClock(RoutingContext context, int status) {
        var body = MAPPER.createObjectNode().put(INSTANT, clock.instant().toString());
        context.response().setStatusCode(status).putHeader(CONTENT_TYPE, JSON).putHeader(CACHE_CONTROL, NO_STORE)
                .end(body.toString());
    }

    private boolean choose(Buffer body) {
        try {
            var name = MAPPER.readTree(body.getBytes()).path("configuration");
            return name.isTextual() && content.choose(name.asText());
        } catch (IOException _) {
            return false;
        }
    }

    private void writeConfiguration(RoutingContext context, int status) {
        var body = MAPPER.createObjectNode().put("configuration", content.chosen());
        content.names().forEach(body.putArray("configurations")::add);
        context.response().setStatusCode(status).putHeader(CONTENT_TYPE, JSON).putHeader(CACHE_CONTROL, NO_STORE)
                .end(body.toString());
    }

    /** Tells the sessions of the test login about a logout the application has answered. */
    private void afterLogout(RoutingContext context) {
        sessionCookie(context.request().getHeader(COOKIE)).ifPresent(id -> context.addEndHandler(_ -> {
            if (context.response().getStatusCode() == 200) {
                sessions.loggedOut(id);
            }
        }));
    }

    void api(RoutingContext context) {
        var method = context.request().method().name();
        var path = context.normalizedPath();
        var row = answers.find(method, path);
        if (row.isEmpty()) {
            LOGGER.warn(TestServerLogMessages.WARN.NO_ROW, method, path);
            context.response().setStatusCode(404).putHeader(CONTENT_TYPE, JSON).putHeader(CACHE_CONTROL, NO_STORE)
                    .end("{\"outcome\":\"" + NO_ROW + "\"}");
            return;
        }
        switch (row.get().who()) {
            case APPLICATION, APPLICATION_WITH_ADDITIONS -> {
                if (context.response() instanceof StreamResponse response) {
                    streams.track(response, context.request().connection());
                } else if (Additions.LOGOUT_REQUEST.equals(path)) {
                    afterLogout(context);
                } else if (RAIL_REQUEST.equals(path)) {
                    asUserOfTheScenario(context);
                }
                context.next();
            }
            case SCRIPTED -> answer(context, MockEngine::scripted);
            case TEST_LOGIN -> answer(context, MockEngine::handle);
        }
    }

    /** The form login: the origin must be the one of the application, as for every state-changing request of it. */
    void securityCheck(RoutingContext context) {
        var origin = context.request().getHeader("Origin");
        if (origin != null && !ownOrigin.equals(origin)) {
            context.response().setStatusCode(403).putHeader(CONTENT_TYPE, JSON).putHeader(CACHE_CONTROL, NO_STORE)
                    .end("{\"outcome\":\"CSRF_REJECTED\"}");
            return;
        }
        answer(context, MockEngine::handle);
    }

    /** Reads the body, lets the engine answer on a worker thread (it answers one request at a time, under a lock) and writes it. */
    private void answer(RoutingContext context,
            BiFunction<MockEngine, MockRequest, MockResponse> answerer) {
        var request = context.request();
        var path = context.normalizedPath();
        var engine = scripted.engine();
        if (declaredLength(request) > MockEngine.MAX_BODY_BYTES) {
            write(context, engine.bodyTooLarge(path));
            return;
        }
        request.body().onSuccess(body -> {
            if (body.length() > MockEngine.MAX_BODY_BYTES) {
                write(context, engine.bodyTooLarge(path));
                return;
            }
            var query = request.query();
            var scriptedRequest = new MockRequest(request.method().name(), path, query == null ? "" : query,
                    headers(request), body.toString(StandardCharsets.UTF_8));
            context.vertx().executeBlocking(() -> answerer.apply(engine, scriptedRequest), false)
                    .onSuccess(response -> write(context, response)).onFailure(failure -> {
                LOGGER.error(failure, TestServerLogMessages.ERROR.SCRIPTED_ANSWER_FAILED,
                        request.method().name(), path);
                context.fail(failure);
            });
        }).onFailure(context::fail);
        request.resume();
    }

    private static long declaredLength(HttpServerRequest request) {
        var header = request.getHeader("Content-Length");
        try {
            return header == null ? 0 : Long.parseLong(header.strip());
        } catch (NumberFormatException _) {
            return 0;
        }
    }

    private static Map<String, String> headers(HttpServerRequest request) {
        Map<String, String> headers = new LinkedHashMap<>();
        request.headers().forEach(header -> headers.putIfAbsent(header.getKey(), header.getValue()));
        return headers;
    }

    private static void write(RoutingContext context, MockResponse answer) {
        var response = context.response();
        if (response.ended() || response.closed()) {
            return;
        }
        response.setStatusCode(answer.status()).putHeader(CONTENT_TYPE, answer.contentType())
                .putHeader(CACHE_CONTROL, NO_STORE);
        answer.headers().forEach(header -> response.headers().add(header.getKey(), header.getValue()));
        response.end(Buffer.buffer(answer.body()));
    }
}
