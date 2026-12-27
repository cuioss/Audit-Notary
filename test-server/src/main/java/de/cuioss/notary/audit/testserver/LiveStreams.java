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
import io.vertx.core.http.HttpServerResponse;
import jakarta.enterprise.context.ApplicationScoped;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * The open event streams of the application, {@code GET /api/v1/events}. The application answers the request and sends
 * its own events; the events a scenario scripts are written into the same responses, each as one frame, and a
 * scenario that ends the streams closes their connections.
 */
@ApplicationScoped
public class LiveStreams {

    private final Set<HttpServerResponse> open = ConcurrentHashMap.newKeySet();
    private final AtomicLong ids = new AtomicLong();

    /**
     * Remembers the response of an event stream the application is about to answer.
     *
     * @param response the response
     */
    public void track(HttpServerResponse response) {
        open.removeIf(HttpServerResponse::closed);
        open.add(response);
    }

    /**
     * Sends an event to every open stream whose head the application has written.
     *
     * @param event the event name
     * @param data  the event data
     */
    public void publish(String event, JsonNode data) {
        String frame = "id: scripted-" + ids.incrementAndGet() + "\nevent: " + event + "\ndata: " + data + "\n\n";
        open.removeIf(HttpServerResponse::closed);
        open.stream().filter(response -> response.headWritten() && !response.ended())
                .forEach(response -> response.write(frame));
    }

    /** Closes the connection of every open stream; a client that reconnects opens a new one. */
    public void endAll() {
        Set.copyOf(open).forEach(response -> {
            open.remove(response);
            if (!response.closed()) {
                response.reset();
            }
        });
    }

    /**
     * @return the number of streams that are open
     */
    public int count() {
        open.removeIf(HttpServerResponse::closed);
        return open.size();
    }
}
