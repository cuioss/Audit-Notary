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
import io.vertx.core.http.HttpConnection;
import io.vertx.core.http.HttpServerResponse;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The open event streams of the application, {@code GET /api/v1/events}. The application answers the request and sends
 * its own events; the events a scenario scripts are written into the same responses, each as one frame, and a
 * scenario that ends the streams ends their responses. A status the scenario has sent stays the status of the stream:
 * the one of the application is left out ({@link StreamResponse}) until a scenario is chosen that scripts none.
 */
@ApplicationScoped
public class LiveStreams {

    private final Map<StreamResponse, HttpConnection> connections = new ConcurrentHashMap<>();
    private final Set<StreamResponse> open = connections.keySet();
    private final AtomicLong ids = new AtomicLong();
    /** Orders the events of the scenarios with the release of the status, so that no release undoes a newer status. */
    private final Object sending = new Object();
    private long statusEvents;

    /**
     * Remembers the response of an event stream the application is about to answer.
     *
     * @param response   the response of the stream
     * @param connection its connection
     */
    void track(StreamResponse response, HttpConnection connection) {
        open.removeIf(LiveStreams::over);
        connections.put(response, connection);
    }

    /**
     * Sends an event to every open stream whose head the application has written.
     *
     * @param event the event name
     * @param data  the event data
     */
    public void publish(String event, JsonNode data) {
        synchronized (sending) {
            if (StreamResponse.STATUS_EVENT.equals(event)) {
                statusEvents++;
            }
            String id = "scripted-" + ids.incrementAndGet();
            open.removeIf(LiveStreams::over);
            open.stream().filter(HttpServerResponse::headWritten).forEach(response -> send(response, id, event, data));
        }
    }

    private void send(StreamResponse response, String id, String event, JsonNode data) {
        try {
            response.writeScripted(id, event, data.toString());
        } catch (IllegalStateException _) {
            // The application ended the stream between the check and the write: it gets no event.
            open.remove(response);
        }
    }

    /**
     * @return the number of events {@code status} the scenarios have sent
     */
    long statusEvents() {
        synchronized (sending) {
            return statusEvents;
        }
    }

    /**
     * Lets the status of the application into every open stream again, unless a scenario has sent one meanwhile.
     *
     * @param known the number of events {@code status} up to which the scenarios no longer count
     */
    void statusOfTheApplication(long known) {
        synchronized (sending) {
            if (statusEvents == known) {
                open.forEach(StreamResponse::statusOfTheApplication);
            }
        }
    }

    /**
     * Ends every open stream; a client that reconnects opens a new one. The response is ended, so that the client
     * reads the end of the stream, and its connection is closed then, so that the application drops the stream as it
     * drops one whose client has gone.
     */
    public void endAll() {
        Map.copyOf(connections).forEach((response, connection) -> {
            open.remove(response);
            try {
                if (!over(response)) {
                    response.end().onComplete(_ -> connection.close());
                }
            } catch (IllegalStateException _) {
                // The application ended the stream between the check and the end.
            }
        });
    }

    /**
     * @return the number of streams that are open
     */
    public int count() {
        open.removeIf(LiveStreams::over);
        return open.size();
    }

    private static boolean over(HttpServerResponse response) {
        return response.closed() || response.ended();
    }
}
