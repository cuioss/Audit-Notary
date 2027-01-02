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

import io.quarkus.vertx.http.runtime.filters.AbstractResponseWrapper;
import io.vertx.core.Future;
import io.vertx.core.buffer.Buffer;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.HttpServerResponse;
import io.vertx.core.internal.http.HttpServerRequestInternal;
import io.vertx.core.internal.http.HttpServerRequestWrapper;
import org.jspecify.annotations.Nullable;

import java.nio.charset.StandardCharsets;

/**
 * The response of an event stream as the application sees it. The application writes its own events through it, one
 * frame per write, and the events of the scenario go past it. Once the scenario has sent an event {@code status}, the
 * status of the application is left out, so that the stream keeps the status the scenario scripts until another scenario
 * is chosen.
 */
final class StreamResponse extends AbstractResponseWrapper {

    /** The event that carries the status of the application. */
    private static final String STATUS_EVENT = "status";
    private static final String EVENT_FIELD = "event:";

    private final Object order = new Object();
    /** Whether the status of the application is left out. */
    private boolean statusScripted;
    /** Whether the stream shows a status of a scenario that is no longer played. */
    private boolean statusOutdated;
    /** The last status of the application, sent or left out: the application sends one again only when it changes. */
    private @Nullable Buffer applicationStatus;

    private StreamResponse(HttpServerResponse response) {
        super(response);
    }

    /**
     * @param request the request of an event stream
     * @return the same request, answered through a {@link StreamResponse}
     */
    static HttpServerRequest answering(HttpServerRequest request) {
        var response = new StreamResponse(request.response());
        return new HttpServerRequestWrapper((HttpServerRequestInternal) request) {
            @Override
            public HttpServerResponse response() {
                return response;
            }
        };
    }

    /**
     * Writes an event of the scenario.
     *
     * @param id    the id of the event
     * @param event the event name
     * @param data  the event data, on one line
     */
    void writeScripted(String id, String event, String data) {
        synchronized (order) {
            if (STATUS_EVENT.equals(event)) {
                statusScripted = true;
                statusOutdated = false;
            }
            super.write("id: " + id + "\nevent: " + event + "\ndata: " + data + "\n\n");
        }
    }

    /** Lets the status of the application through again, until the new scenario sends one. */
    void scenarioChosen() {
        synchronized (order) {
            statusOutdated |= statusScripted;
            statusScripted = false;
        }
    }

    /** Sends the last status of the application when the stream still shows the one of the scenario before. */
    void statusOfTheApplication() {
        synchronized (order) {
            if (statusOutdated && applicationStatus != null) {
                statusOutdated = false;
                super.write(applicationStatus.copy());
            }
        }
    }

    /** Writes a frame of the application, unless it is a status the scenario scripts. */
    @Override
    public Future<Void> write(Buffer frame) {
        synchronized (order) {
            if (isStatus(frame)) {
                applicationStatus = frame.copy();
                if (statusScripted) {
                    return Future.succeededFuture();
                }
                statusOutdated = false;
            }
            return super.write(frame);
        }
    }

    private static boolean isStatus(Buffer frame) {
        return frame.toString(StandardCharsets.UTF_8).lines().filter(line -> line.startsWith(EVENT_FIELD))
                .anyMatch(line -> STATUS_EVENT.equals(line.substring(EVENT_FIELD.length()).strip()));
    }
}
