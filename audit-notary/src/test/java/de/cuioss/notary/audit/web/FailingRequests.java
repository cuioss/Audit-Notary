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

import io.quarkus.vertx.http.ManagementInterface;
import io.vertx.ext.web.Router;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.QueryParam;
import tools.jackson.core.exc.JacksonIOException;

import java.io.IOException;
import java.util.logging.Logger;

/**
 * Requests that fail, for the tests of {@link FailureHandler}: in a resource, and in a route in front of the gate and
 * on the management interface.
 */
@Path(FailingRequests.RESOURCE)
@ApplicationScoped
public class FailingRequests {

    private static final Logger LOGGER = Logger.getLogger(FailingRequests.class.getName());

    static final String RESOURCE = "/api/v1/test-failure";
    static final String ROUTE = "/test-failure-route";
    static final String UPLOAD = "/test-failure-upload";
    static final String WRAPPED = "/test-failure-wrapped";
    static final String REPORTED_TWICE = "the failure of the upload was reported twice";
    static final String REPORTED_WRAPPED = "the wrapped failure was reported";
    static final String TEXT = "text of the exception";

    void register(@Observes Router router) {
        router.route(ROUTE).order(-300).handler(context -> {
            throw new IllegalStateException(TEXT);
        });
    }

    /**
     * Reads a body and answers {@code 100 Continue} once it does. A failure of the request is reported to the routing
     * context twice, as two handlers of one closed connection do, and then {@link #REPORTED_TWICE} is logged with the
     * path of the request. The route answers the path and every path below it, so a test can give each of its requests
     * a path of its own and tell its line from the line of an earlier request that is reported late.
     */
    void registerUpload(@Observes Router router) {
        router.route(UPLOAD + "*").order(-300).handler(context -> {
            context.request().exceptionHandler(failure -> {
                context.fail(failure);
                context.fail(failure);
                LOGGER.info(REPORTED_TWICE + " " + context.normalizedPath());
            }).endHandler(_ -> context.end()).resume();
            context.response().writeContinue();
        });
    }

    /**
     * Fails as a JSON answer does whose connection the client closed while it was written: the writer wraps the
     * {@link IOException} of the closed connection. The line {@link #REPORTED_WRAPPED} names the path as the upload
     * does.
     */
    void registerWrapped(@Observes Router router) {
        router.route(WRAPPED + "*").order(-300).handler(context -> {
            context.request().exceptionHandler(failure -> {
                context.fail(JacksonIOException.construct(new IOException(failure)));
                LOGGER.info(REPORTED_WRAPPED + " " + context.normalizedPath());
            }).endHandler(_ -> context.end()).resume();
            context.response().writeContinue();
        });
    }

    void registerManagement(@Observes ManagementInterface management) {
        management.router().route(ROUTE).order(-300).handler(context -> {
            throw new IllegalStateException(TEXT);
        });
    }

    @GET
    public String state() {
        throw new IllegalStateException(TEXT);
    }

    @GET
    @Path("/io")
    public String io() throws IOException {
        throw new IOException(TEXT);
    }

    @GET
    @Path("/echo")
    public String echo(@QueryParam("q") String typed) {
        throw new IllegalArgumentException("not valid: " + typed, new IllegalStateException(typed));
    }

    @GET
    @Path("/number")
    public String number(@QueryParam("q") int number) {
        return String.valueOf(number);
    }
}
