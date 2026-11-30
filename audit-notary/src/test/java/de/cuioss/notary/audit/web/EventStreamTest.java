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

import de.cuioss.notary.audit.service.RepositoryService;
import de.cuioss.notary.audit.service.RepositoryState;
import io.quarkus.runtime.ShutdownEvent;
import io.quarkus.runtime.StartupEvent;
import jakarta.ws.rs.sse.OutboundSseEvent;
import jakarta.ws.rs.sse.Sse;
import jakarta.ws.rs.sse.SseBroadcaster;
import jakarta.ws.rs.sse.SseEventSink;
import org.easymock.EasyMock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;

@DisplayName("EventStream: the status event and the keep-alive comment (AUN-WEB-9)")
class EventStreamTest {

    private RepositoryService repositories;
    private EventStream stream;
    private OutboundSseEvent event;
    private SseBroadcaster broadcaster;
    private Sse sse;

    @BeforeEach
    void setUp() {
        repositories = EasyMock.createMock(RepositoryService.class);
        stream = new EventStream(repositories, "test");
        event = EasyMock.createNiceMock(OutboundSseEvent.class);
        EasyMock.replay(event);
        broadcaster = EasyMock.createMock(SseBroadcaster.class);
        OutboundSseEvent.Builder builder = EasyMock.createNiceMock(OutboundSseEvent.Builder.class);
        EasyMock.expect(builder.name(EasyMock.anyString())).andReturn(builder).anyTimes();
        EasyMock.expect(builder.data(EasyMock.<Object>anyObject())).andReturn(builder).anyTimes();
        EasyMock.expect(builder.comment(EasyMock.anyString())).andReturn(builder).anyTimes();
        EasyMock.expect(builder.build()).andReturn(event).anyTimes();
        EasyMock.replay(builder);
        sse = EasyMock.createMock(Sse.class);
        EasyMock.expect(sse.newBroadcaster()).andReturn(broadcaster).anyTimes();
        EasyMock.expect(sse.newEventBuilder()).andReturn(builder).anyTimes();
        EasyMock.replay(sse);
    }

    private void status(boolean fetchUp) {
        EasyMock.reset(repositories);
        EasyMock.expect(repositories.states()).andReturn(List.of(new RepositoryState("samm", true, fetchUp))).anyTimes();
        EasyMock.replay(repositories);
    }

    private SseEventSink sink() {
        return EasyMock.createMock(SseEventSink.class);
    }

    @Test
    @DisplayName("a first connection registers and broadcasts the status, a second one with the same status is sent it alone")
    void register() {
        status(true);
        var first = sink();
        var second = sink();
        broadcaster.register(first);
        EasyMock.expect(broadcaster.broadcast(event)).andReturn(null);
        broadcaster.register(second);
        EasyMock.expect(second.send(event)).andReturn(null);
        EasyMock.replay(broadcaster, first, second);

        stream.register(first, sse);
        stream.register(second, sse);

        EasyMock.verify(broadcaster, second);
    }

    @Test
    @DisplayName("a tick broadcasts a changed status once and nothing while it stays the same")
    void tick() {
        status(true);
        var sink = sink();
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(event)).andReturn(null).times(2);
        EasyMock.replay(broadcaster, sink);
        stream.register(sink, sse);

        stream.tick();
        status(false);
        stream.tick();
        stream.tick();

        EasyMock.verify(broadcaster);
    }

    @Test
    @DisplayName("a tick without a connection changes nothing and does not fail")
    void tickWithoutConnection() {
        status(true);

        stream.tick();
        status(false);
        stream.tick();
    }

    @Test
    @DisplayName("the keep-alive comment goes to the connections, and to nobody without one")
    void keepAlive() {
        status(true);
        stream.keepAlive();
        var sink = sink();
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(event)).andReturn(null).times(2);
        EasyMock.replay(broadcaster, sink);
        stream.register(sink, sse);

        stream.keepAlive();

        EasyMock.verify(broadcaster);
    }

    @Test
    @DisplayName("stopping closes the broadcaster and the scheduler, and stopping a stream that never started is harmless")
    void startAndStop() {
        status(true);
        new EventStream(repositories, "test").onStop(new ShutdownEvent());
        var sink = sink();
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(event)).andReturn(null);
        broadcaster.close();
        EasyMock.replay(broadcaster, sink);
        stream.onStart(new StartupEvent());
        stream.register(sink, sse);

        stream.onStop(new ShutdownEvent());

        EasyMock.verify(broadcaster);
    }
}
