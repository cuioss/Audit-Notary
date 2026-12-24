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

import java.io.IOException;

/**
 * Requests that fail, for the tests of {@link FailureHandler}: in a resource, and in a route in front of the gate and
 * on the management interface.
 */
@Path(FailingRequests.RESOURCE)
@ApplicationScoped
public class FailingRequests {

    static final String RESOURCE = "/api/v1/test-failure";
    static final String ROUTE = "/test-failure-route";
    static final String UPLOAD = "/test-failure-upload";
    static final String TEXT = "text of the exception";

    void register(@Observes Router router) {
        router.route(ROUTE).order(-300).handler(context -> {
            throw new IllegalStateException(TEXT);
        });
    }

    /** Reads a body and answers {@code 100 Continue} once it does. */
    void registerUpload(@Observes Router router) {
        router.route(UPLOAD).order(-300).handler(context -> {
            context.request().exceptionHandler(context::fail).handler(part -> { }).endHandler(end -> context.end());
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
