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

import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import io.quarkus.security.AuthenticationFailedException;
import io.quarkus.security.ForbiddenException;
import io.quarkus.security.UnauthorizedException;
import io.vertx.core.Future;
import io.vertx.core.http.HttpClosedException;
import io.vertx.core.http.HttpMethod;
import io.vertx.core.http.HttpServerRequest;
import io.vertx.core.http.HttpServerResponse;
import io.vertx.core.http.StreamResetException;
import io.vertx.ext.web.RoutingContext;
import org.easymock.EasyMock;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

import tools.jackson.core.exc.JacksonIOException;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.RejectedExecutionException;
import java.util.stream.Stream;

import static org.easymock.EasyMock.anyString;
import static org.easymock.EasyMock.expect;
import static org.easymock.EasyMock.startsWith;

@EnableTestLogger(debug = FailureHandler.class)
@DisplayName("The answer to a request nothing else handled (AUN-WEB-9, AUN-DP-5)")
class FailureHandlerTest {

    private static final String RECORD = "AUDIT-NOTARY-202: Request GET /persons failed unexpectedly, id ";

    private final RoutingContext context = EasyMock.createMock(RoutingContext.class);
    private final HttpServerRequest request = EasyMock.createNiceMock(HttpServerRequest.class);
    private final HttpServerResponse response = EasyMock.createMock(HttpServerResponse.class);
    private final FailureHandler handler = new FailureHandler();
    private final Map<String, Object> data = new HashMap<>();

    @BeforeEach
    void openRequest() {
        expect(request.method()).andStubReturn(HttpMethod.GET);
        expect(context.request()).andStubReturn(request);
        expect(context.response()).andStubReturn(response);
        expect(context.normalizedPath()).andStubReturn("/persons");
        // The data of the routing context, which holds that a closed connection is logged.
        expect(context.get(anyString())).andStubAnswer(() -> data.get(EasyMock.<String> getCurrentArgument(0)));
        expect(context.put(anyString(), EasyMock.anyObject())).andStubAnswer(() -> {
            data.put(EasyMock.getCurrentArgument(0), EasyMock.getCurrentArgument(1));
            return context;
        });
    }

    static Stream<Throwable> closed() {
        return Stream.of(new HttpClosedException("closed"), new StreamResetException(8), new IOException("reset"));
    }

    @ParameterizedTest
    @MethodSource("closedCause")
    @DisplayName("a closed connection is no error before Vert.x marks it closed, and an answer names no id")
    void closedAsCause(Throwable cause) {
        expect(response.setStatusCode(500)).andReturn(response);
        expect(response.end()).andReturn(Future.succeededFuture());

        handle(new IOException(new IOException(cause)), 500, false, false);

        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, FailureHandler.class);
    }

    static Stream<Throwable> closedCause() {
        return Stream.of(new HttpClosedException("closed"), new StreamResetException(8));
    }

    @ParameterizedTest
    @MethodSource("closed")
    @DisplayName("a connection the client closed is no error and gets no answer")
    void closedByClient(Throwable failure) {
        handle(failure, 500, true, false);

        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, FailureHandler.class);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.DEBUG,
                "The client closed the connection of GET /persons");
    }

    @Test
    @DisplayName("a closed connection that is reported twice is logged once")
    void closedReportedTwice() {
        handle(new HttpClosedException("closed"), 500, true, false);

        handler.handle(context);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.DEBUG,
                "The client closed the connection of GET /persons");
    }

    @Test
    @DisplayName("a closed connection is no error when the writer of a JSON answer wraps its exception")
    void closedBehindTheJsonWriter() {
        handle(JacksonIOException.construct(new IOException("closed")), 500, true, false);

        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, FailureHandler.class);
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.DEBUG,
                "The client closed the connection of GET /persons");
    }

    @Test
    @DisplayName("a JSON answer that fails on an open connection stays an error")
    void jsonWriterFailsOnOpenConnection() {
        expectAnswer(500);

        handle(JacksonIOException.construct(new IOException("defect")), 500, false, false);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, RECORD);
    }

    @Test
    @DisplayName("a defect stays an error when the client has gone")
    void defectAfterClose() {
        handle(new IllegalStateException("x"), 500, true, false);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, RECORD);
    }

    @Test
    @DisplayName("an answer that has begun is ended")
    void headWritten() {
        expect(response.end()).andReturn(Future.succeededFuture());

        handle(new IOException("read"), 500, false, true);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, RECORD);
    }

    @ParameterizedTest
    @CsvSource({"400,400", "500,500", "-1,500"})
    @DisplayName("the status of the failed request is kept")
    void status(int failed, int answered) {
        expectAnswer(answered);

        handle(new IllegalArgumentException("x"), failed, false, false);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, RECORD);
    }

    @Test
    @DisplayName("an exhausted worker pool answers 503")
    void rejected() {
        expectAnswer(503);

        handle(new RejectedExecutionException("full"), 500, false, false);

        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.ERROR, RECORD);
    }

    static Stream<Throwable> decided() {
        return Stream.of(new UnauthorizedException(), new ForbiddenException(), new AuthenticationFailedException());
    }

    @ParameterizedTest
    @MethodSource("decided")
    @DisplayName("a decision of Quarkus Security is left to Quarkus")
    void securityDecision(Throwable failure) {
        assertPassedOn(failure);
    }

    @Test
    @DisplayName("a status without an exception is left to Quarkus")
    void statusOnly() {
        assertPassedOn(null);
    }

    private void assertPassedOn(Throwable failure) {
        expect(context.failure()).andStubReturn(failure);
        context.next();
        EasyMock.expectLastCall().once();
        EasyMock.replay(context, request, response);

        handler.handle(context);

        EasyMock.verify(context, response);
        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, FailureHandler.class);
    }

    private void expectAnswer(int status) {
        expect(response.setStatusCode(status)).andReturn(response);
        expect(response.putHeader(anyString(), anyString())).andReturn(response).times(2);
        expect(response.end(startsWith("{\"outcome\":\"UNEXPECTED\",\"id\":\""))).andReturn(Future.succeededFuture());
    }

    private void handle(Throwable failure, int status, boolean closed, boolean headWritten) {
        expect(context.failure()).andStubReturn(failure);
        expect(context.statusCode()).andStubReturn(status);
        expect(response.ended()).andStubReturn(false);
        expect(response.closed()).andStubReturn(closed);
        expect(response.headWritten()).andStubReturn(headWritten);
        EasyMock.replay(context, request, response);

        handler.handle(context);

        EasyMock.verify(response);
    }
}
