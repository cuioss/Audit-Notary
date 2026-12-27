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
import de.cuioss.notary.audit.web.MessagesResource;
import de.cuioss.notary.audit.web.SessionResource.SessionBody;
import de.cuioss.notary.audit.web.StatusResource.Status;
import io.quarkus.jackson.JsonMapperBuilderCustomizer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import org.jboss.resteasy.reactive.server.ServerResponseFilter;

import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;


import tools.jackson.core.JsonGenerator;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.module.SimpleModule;
import tools.jackson.databind.ser.std.StdSerializer;

/**
 * The members the test server adds to answers of the application, the rows {@code application with additions} of
 * {@link Answers}. The status and the session are extended where the application writes them as JSON, so the event
 * {@code status} of the event stream carries the same body as the request; the messages and the logout are extended
 * in the answer of their request.
 */
@ApplicationScoped
public class Additions implements JsonMapperBuilderCustomizer {

    /** The path of the logout. */
    static final String LOGOUT_PATH = "/api/v1/auth/logout";

    /** The page the web app shows after a logout without an identity provider (doc/specification/rest-api.adoc). */
    static final String SIGNED_OUT = "/signed-out";

    private static final String REDIRECT = "redirect";

    private final ScriptedAnswers scripted;

    /**
     * @param scripted the scenario
     */
    public Additions(ScriptedAnswers scripted) {
        this.scripted = scripted;
    }

    @Override
    public void customize(JsonMapper.Builder builder) {
        var module = new SimpleModule("audit-notary-test-server");
        module.addSerializer(Status.class, new TreeWriter<>(Status.class, scripted::status));
        module.addSerializer(SessionBody.class, new TreeWriter<>(SessionBody.class, scripted::session));
        builder.addModule(module);
    }

    /**
     * Adds the labels of the fixture categories to the messages, and names the page after the logout: the test login
     * has no identity provider whose logout the browser could go to.
     *
     * @param request  the request
     * @param response the answer of the application
     */
    @ServerResponseFilter
    public void extend(ContainerRequestContext request, ContainerResponseContext response) {
        if (response.getStatus() != 200 || !(response.getEntity() instanceof Map<?, ?> body)) {
            return;
        }
        var path = request.getUriInfo().getPath();
        if (MessagesResource.PATH.equals(path)) {
            var language = request.getUriInfo().getQueryParameters().getFirst("lang");
            Map<Object, Object> messages = new TreeMap<>(body);
            scripted.messages(language == null ? "en" : language).forEach(messages::putIfAbsent);
            response.setEntity(messages);
        } else if (LOGOUT_PATH.equals(path) && body.containsKey(REDIRECT)) {
            response.setEntity(Map.of(REDIRECT, SIGNED_OUT));
        }
    }

    /**
     * Writes a value as the tree a function makes of it. The tree is one of the scenario's JSON library, another than
     * the one that writes the answers of the application, so it is written as its text.
     */
    private static final class TreeWriter<T> extends StdSerializer<T> {

        private final transient Function<T, ? extends JsonNode> tree;

        TreeWriter(Class<T> type, Function<T, ? extends JsonNode> tree) {
            super(type);
            this.tree = tree;
        }

        @Override
        public void serialize(T value, JsonGenerator generator, SerializationContext context) {
            generator.writeRawValue(tree.apply(value).toString());
        }
    }
}
