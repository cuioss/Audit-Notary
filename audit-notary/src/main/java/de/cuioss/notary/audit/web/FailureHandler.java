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

import de.cuioss.tools.logging.CuiLogger;
import io.quarkus.security.AuthenticationException;
import io.quarkus.security.ForbiddenException;
import io.quarkus.security.UnauthorizedException;
import io.quarkus.vertx.http.ManagementInterface;
import io.vertx.core.http.HttpClosedException;
import io.vertx.core.http.HttpServerResponse;
import io.vertx.core.http.StreamResetException;
import io.vertx.ext.web.Router;
import io.vertx.ext.web.RoutingContext;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;

import tools.jackson.core.exc.JacksonIOException;

import java.io.IOException;
import java.util.Arrays;
import java.util.UUID;
import java.util.concurrent.RejectedExecutionException;
import java.util.function.Consumer;

import static de.cuioss.notary.audit.AuditNotaryLogMessages.ERROR;

/**
 * Answers a request that ended with an exception nothing else handled (AUN-WEB-9), and logs it by its path, never with
 * its query string (AUN-DP-5).
 * <p>
 * One failure route on each router is enough: Quarkus REST hands an exception that no mapper takes to the routing
 * context, as a route or a filter that throws does
 * (<a href="https://github.com/quarkusio/quarkus/blob/4.0.2.1/extensions/resteasy-reactive/rest/runtime/src/main/java/io/quarkus/resteasy/reactive/server/runtime/QuarkusResteasyReactiveRequestContext.java#L80-L116">
 * {@code QuarkusResteasyReactiveRequestContext}, lines 80 to 116</a>). The route runs before the error handler of
 * Quarkus, which is the last one and logs the whole address.
 */
@ApplicationScoped
public class FailureHandler {

    private static final CuiLogger LOGGER = new CuiLogger(FailureHandler.class);

    /**
     * Before the last two failure routes: the one of Quarkus REST for security exceptions and the error handler of
     * Quarkus.
     */
    private static final int ORDER = Integer.MAX_VALUE - 2;

    /** The key under which a routing context holds that the closed connection of its request is logged. */
    private static final String CLOSED_CONNECTION_LOGGED = FailureHandler.class.getName() + ".closedConnectionLogged";

    /** The socket of a request in Netty; it is on the stack only while it reads or writes, never while a handler runs. */
    private static final String SERVER_SOCKET = "io.netty.channel.socket.nio.NioSocketChannel";

    void register(@Observes Router router) {
        router.route().order(ORDER).failureHandler(this::handle);
    }

    void registerManagement(@Observes ManagementInterface management) {
        register(management.router());
    }

    void handle(RoutingContext context) {
        var failure = context.failure();
        if (failure == null || isSecurityDecision(failure)) {
            // A status without an exception, and a 401 or 403 of Quarkus Security: Quarkus answers and logs no address.
            context.next();
            return;
        }
        var method = context.request().method();
        var path = context.normalizedPath();
        if (isClosedByClient(context, failure)) {
            // One closed connection can be reported more than once, by each handler that learns of it: one record.
            if (context.get(CLOSED_CONNECTION_LOGGED) == null) {
                context.put(CLOSED_CONNECTION_LOGGED, Boolean.TRUE);
                LOGGER.debug("The client closed the connection of %s %s", method, path);
            }
            // No id: an id names a record an operator can find.
            answer(context, response -> response.setStatusCode(500).end());
            return;
        }
        var id = UUID.randomUUID().toString();
        LOGGER.error(new LoggedFailure(failure), ERROR.REQUEST_FAILED, method, path, id);
        answer(context, response -> response.setStatusCode(status(context, failure))
                .putHeader("Content-Type", "application/json").putHeader("Cache-Control", "no-store")
                .end(ApiAnswers.unexpected(id)));
    }

    private static boolean isSecurityDecision(Throwable failure) {
        return failure instanceof UnauthorizedException || failure instanceof ForbiddenException
                || failure instanceof AuthenticationException;
    }

    /**
     * An {@link IOException} alone does not tell a closed connection from a failed read of the application: it is one
     * when the connection is closed, when Vert.x names the closed connection or stream as its cause, or when the socket
     * of the request threw it, which happens before Vert.x marks the connection closed. The writer of a JSON answer
     * wraps the {@link IOException} of the stream it writes to in a {@link JacksonIOException} ("used to wrap
     * low-level I/O issues that are reported (as IOException) on reading and writing content", Javadoc of
     * {@code tools.jackson.core.exc.JacksonIOException}, jackson-core 3.1.4), so the cause of that one decides.
     */
    private static boolean isClosedByClient(RoutingContext context, Throwable failure) {
        if (failure instanceof HttpClosedException || failure instanceof StreamResetException) {
            return true;
        }
        if (failure instanceof JacksonIOException && failure.getCause() != null) {
            return isClosedByClient(context, failure.getCause());
        }
        return failure instanceof IOException && (context.response().closed() || isThrownBySocket(failure)
                || failure.getCause() != null && isClosedByClient(context, failure.getCause()));
    }

    private static boolean isThrownBySocket(Throwable failure) {
        return Arrays.stream(failure.getStackTrace()).anyMatch(frame -> SERVER_SOCKET.equals(frame.getClassName()));
    }

    private static void answer(RoutingContext context, Consumer<HttpServerResponse> writer) {
        var response = context.response();
        if (response.ended() || response.closed()) {
            return;
        }
        if (response.headWritten()) {
            response.end();
            return;
        }
        writer.accept(response);
    }

    private static int status(RoutingContext context, Throwable failure) {
        if (failure instanceof RejectedExecutionException) {
            return 503;
        }
        return context.statusCode() >= 400 ? context.statusCode() : 500;
    }
}
