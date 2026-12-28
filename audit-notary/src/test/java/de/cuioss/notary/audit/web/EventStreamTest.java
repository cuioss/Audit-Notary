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
import org.easymock.Capture;
import org.easymock.CaptureType;
import org.easymock.EasyMock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ScheduledExecutorService;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("EventStream: the status event and the keep-alive comment (AUN-WEB-9)")
class EventStreamTest {

    /** What the event builder was given for one event: its name, its payload and its comment. */
    private static final class Built {
        String name;
        Object data;
        String comment;
    }

    private RepositoryService repositories;
    private EventStream stream;
    private SseBroadcaster broadcaster;
    private Sse sse;
    /** The built events in the order they were built, each with what its builder received. */
    private final Map<OutboundSseEvent, Built> built = new IdentityHashMap<>();

    @BeforeEach
    void setUp() {
        built.clear();
        repositories = EasyMock.createMock(RepositoryService.class);
        stream = new EventStream(repositories, "test", JsonMapper.builder().build());
        broadcaster = EasyMock.createMock(SseBroadcaster.class);
        sse = EasyMock.createMock(Sse.class);
        EasyMock.expect(sse.newBroadcaster()).andReturn(broadcaster).anyTimes();
        EasyMock.expect(sse.newEventBuilder()).andAnswer(this::recordingBuilder).anyTimes();
        EasyMock.replay(sse);
    }

    /** A builder that records its arguments and builds an event of its own, so events can be told apart. */
    private OutboundSseEvent.Builder recordingBuilder() {
        var record = new Built();
        OutboundSseEvent event = EasyMock.createNiceMock(OutboundSseEvent.class);
        EasyMock.replay(event);
        built.put(event, record);
        OutboundSseEvent.Builder builder = EasyMock.createNiceMock(OutboundSseEvent.Builder.class);
        EasyMock.expect(builder.name(EasyMock.anyString())).andAnswer(() -> {
            record.name = (String) EasyMock.getCurrentArguments()[0];
            return builder;
        }).anyTimes();
        EasyMock.expect(builder.data(EasyMock.<Object>anyObject())).andAnswer(() -> {
            record.data = EasyMock.getCurrentArguments()[0];
            return builder;
        }).anyTimes();
        EasyMock.expect(builder.comment(EasyMock.anyString())).andAnswer(() -> {
            record.comment = (String) EasyMock.getCurrentArguments()[0];
            return builder;
        }).anyTimes();
        EasyMock.expect(builder.build()).andReturn(event).anyTimes();
        EasyMock.replay(builder);
        return builder;
    }

    private void status(boolean fetchUp) {
        EasyMock.reset(repositories);
        EasyMock.expect(repositories.states()).andReturn(List.of(new RepositoryState("samm", true, fetchUp))).anyTimes();
        EasyMock.replay(repositories);
    }

    private SseEventSink sink() {
        return EasyMock.createMock(SseEventSink.class);
    }

    private static Capture<OutboundSseEvent> captureAll() {
        return EasyMock.newCapture(CaptureType.ALL);
    }

    /** Asserts a status event with the given fetch state of the one repository. */
    private void assertStatusEvent(OutboundSseEvent event, String fetch) {
        var record = built.get(event);
        assertNotNull(record, "an event the stream built itself");
        assertEquals("status", record.name);
        assertNull(record.comment);
        var payload = String.valueOf(record.data);
        assertTrue(payload.contains("\"alias\":\"samm\"") && payload.contains("\"fetch\":\"" + fetch + "\""), payload);
        assertTrue(payload.contains("\"version\":\"test\""), payload);
    }

    private void assertKeepAlive(OutboundSseEvent event) {
        var record = built.get(event);
        assertNotNull(record, "an event the stream built itself");
        assertEquals("keepalive", record.comment);
        assertNull(record.name);
        assertNull(record.data);
    }

    private static ScheduledExecutorService schedulerOf(EventStream stream) throws ReflectiveOperationException {
        var field = EventStream.class.getDeclaredField("scheduler");
        field.setAccessible(true);
        return (ScheduledExecutorService) field.get(stream);
    }

    @Test
    @DisplayName("a first connection registers and broadcasts the status, a second one with the same status is sent it alone")
    void register() {
        status(true);
        var first = sink();
        var second = sink();
        var broadcast = captureAll();
        var sent = captureAll();
        broadcaster.register(first);
        EasyMock.expect(broadcaster.broadcast(EasyMock.capture(broadcast))).andReturn(null);
        broadcaster.register(second);
        EasyMock.expect(second.send(EasyMock.capture(sent))).andReturn(null);
        EasyMock.replay(broadcaster, first, second);

        stream.register(first, sse);
        stream.register(second, sse);

        EasyMock.verify(broadcaster, first, second);
        assertEquals(1, broadcast.getValues().size());
        assertStatusEvent(broadcast.getValue(), "UP");
        assertEquals(1, sent.getValues().size());
        assertStatusEvent(sent.getValue(), "UP");
    }

    @Test
    @DisplayName("a tick broadcasts a changed status once and nothing while it stays the same")
    void tick() {
        status(true);
        var sink = sink();
        var broadcast = captureAll();
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(EasyMock.capture(broadcast))).andReturn(null).times(2);
        EasyMock.replay(broadcaster, sink);
        stream.register(sink, sse);

        stream.tick();
        status(false);
        stream.tick();
        stream.tick();

        EasyMock.verify(broadcaster);
        assertStatusEvent(broadcast.getValues().getFirst(), "UP");
        assertStatusEvent(broadcast.getValues().get(1), "DOWN");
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
        var broadcast = captureAll();
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(EasyMock.capture(broadcast))).andReturn(null).times(2);
        EasyMock.replay(broadcaster, sink);
        stream.register(sink, sse);

        stream.keepAlive();

        EasyMock.verify(broadcaster);
        assertStatusEvent(broadcast.getValues().getFirst(), "UP");
        assertKeepAlive(broadcast.getValues().get(1));
    }

    @Test
    @DisplayName("stopping shuts the scheduler down and closes the broadcaster, and stopping a stream that never started is harmless")
    void startAndStop() throws Exception {
        status(true);
        var never = new EventStream(repositories, "test", JsonMapper.builder().build());
        never.onStop(new ShutdownEvent());
        assertNull(schedulerOf(never));
        var sink = sink();
        // The scheduled tick and keep-alive run after 5 and 15 seconds and may broadcast once more on a stalled machine,
        // so the test does not count broadcasts; what it asserts is the shutdown.
        broadcaster.register(sink);
        EasyMock.expect(broadcaster.broadcast(EasyMock.anyObject(OutboundSseEvent.class))).andReturn(null).atLeastOnce();
        broadcaster.close();
        EasyMock.replay(broadcaster, sink);
        stream.register(sink, sse);
        stream.onStart(new StartupEvent());
        var scheduler = schedulerOf(stream);
        assertNotNull(scheduler);
        assertFalse(scheduler.isShutdown());

        stream.onStop(new ShutdownEvent());

        assertTrue(scheduler.isShutdown());
        EasyMock.verify(broadcaster);
    }
}
