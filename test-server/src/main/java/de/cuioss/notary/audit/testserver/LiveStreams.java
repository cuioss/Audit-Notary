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
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.HttpServerResponse;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The open event streams of the application, {@code GET /api/v1/events}. The application answers the request and sends
 * its own events; the events a scenario scripts are written into the same responses, each as one frame, and a
 * scenario that ends the streams ends their responses.
 */
@ApplicationScoped
public class LiveStreams {

    private final Map<HttpServerResponse, HttpConnection> connections = new ConcurrentHashMap<>();
    private final Set<HttpServerResponse> open = connections.keySet();
    private final AtomicLong ids = new AtomicLong();

    /**
     * Remembers the response of an event stream the application is about to answer.
     *
     * @param request the request of the stream
     */
    public void track(HttpServerRequest request) {
        open.removeIf(LiveStreams::over);
        connections.put(request.response(), request.connection());
    }

    /**
     * Sends an event to every open stream whose head the application has written.
     *
     * @param event the event name
     * @param data  the event data
     */
    public void publish(String event, JsonNode data) {
        String frame = "id: scripted-" + ids.incrementAndGet() + "\nevent: " + event + "\ndata: " + data + "\n\n";
        open.removeIf(LiveStreams::over);
        open.stream().filter(HttpServerResponse::headWritten).forEach(response -> {
            try {
                response.write(frame);
            } catch (IllegalStateException _) {
                // The application ended the stream between the check and the write: it gets no event.
                open.remove(response);
            }
        });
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
