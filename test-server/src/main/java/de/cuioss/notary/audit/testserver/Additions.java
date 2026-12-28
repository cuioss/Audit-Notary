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
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.testserver.Answers.Row;
import de.cuioss.notary.audit.testserver.Answers.Who;
import de.cuioss.notary.audit.web.MessagesResource;
import de.cuioss.notary.audit.web.SessionResource.SessionBody;
import de.cuioss.notary.audit.web.StatusResource;
import de.cuioss.notary.audit.web.StatusResource.Status;
import io.quarkus.jackson.JsonMapperBuilderCustomizer;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import org.jboss.resteasy.reactive.server.ServerResponseFilter;
import org.jspecify.annotations.Nullable;

import java.lang.reflect.RecordComponent;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.function.Supplier;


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
    static final String LOGOUT_REQUEST = "/api/v1/auth/logout";

    /** The page the web app shows after a logout without an identity provider (doc/specification/rest-api.adoc). */
    static final String SIGNED_OUT = "/signed-out";

    /** The name of the addition to the messages in its row of {@link Answers}. */
    static final String FIXTURE_LABELS = "the labels of the fixture categories";

    private static final String REDIRECT = "redirect";
    private static final String GET = "GET";
    private static final String SESSION_REQUEST = "/api/v1/session";
    /** The mark of a member whose entries the scenario adds to those of the application. */
    private static final String ADDED_ENTRIES = "+";

    private final ScriptedAnswers scripted;
    private final Answers answers = Answers.load();

    /**
     * @param scripted the scenario
     */
    public Additions(ScriptedAnswers scripted) {
        this.scripted = scripted;
    }

    @Override
    public void customize(JsonMapper.Builder builder) {
        var module = new SimpleModule("audit-notary-test-server");
        module.addSerializer(Status.class, new TreeWriter<>(Status.class, status -> extended(answers, GET,
                StatusResource.PATH, (ObjectNode) tree(status), scripted::status)));
        module.addSerializer(SessionBody.class, new TreeWriter<>(SessionBody.class, session -> extended(answers, GET,
                SESSION_REQUEST, (ObjectNode) tree(session), scripted::session)));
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
        var language = request.getUriInfo().getQueryParameters().getFirst("lang");
        response.setEntity(withAdditions(additions(answers, request.getMethod(), path), path, body,
                () -> scripted.messages(language == null ? "en" : language)));
    }

    /**
     * The body of the messages or of the logout with the addition its row names.
     *
     * @param members the additions the row of the request names
     * @param path    the path of the request
     * @param body    the answer of the application
     * @param labels  the labels of the fixture categories, asked for only when they are added
     * @return the body to send: {@code body} itself when the row names no addition to it
     */
    static Object withAdditions(List<String> members, String path, Map<?, ?> body,
            Supplier<Map<String, String>> labels) {
        if (MessagesResource.PATH.equals(path) && members.contains(FIXTURE_LABELS)) {
            Map<Object, Object> messages = new TreeMap<>(body);
            labels.get().forEach(messages::putIfAbsent);
            return messages;
        }
        if (LOGOUT_REQUEST.equals(path) && members.contains(REDIRECT) && body.containsKey(REDIRECT)) {
            return Map.of(REDIRECT, SIGNED_OUT);
        }
        return body;
    }

    /**
     * The answer of the application with the members its row adds.
     *
     * @param answers  the rows
     * @param method   the method of the request
     * @param path     the path of the request
     * @param own      the answer of the application
     * @param scripted the answer of the scenario, asked for only when the row adds members
     * @return {@code own}, with every member the row names that the scenario carries, and for a member written with
     *         a {@code +} the entries of the scenario behind those of the application; unchanged when the row is not
     *         {@code application with additions}
     */
    static ObjectNode extended(Answers answers, String method, String path, ObjectNode own,
            Supplier<? extends JsonNode> scripted) {
        var members = additions(answers, method, path);
        if (!members.isEmpty()) {
            var source = scripted.get();
            members.forEach(member -> copy(own, source, member));
        }
        return own;
    }

    /** The members the row of a request adds; empty when the application answers it unchanged or no row matches. */
    static List<String> additions(Answers answers, String method, String path) {
        return answers.find(method, path).filter(row -> row.who() == Who.APPLICATION_WITH_ADDITIONS)
                .map(Row::members).orElse(List.of());
    }

    /**
     * Copies one member, named with a dot for a member of a member, when the scenario carries it; of a member written
     * with a {@code +} the entries are added.
     */
    private static void copy(ObjectNode own, JsonNode scripted, String member) {
        int dot = member.indexOf('.');
        if (dot < 0 && member.endsWith(ADDED_ENTRIES)) {
            var name = member.substring(0, member.length() - ADDED_ENTRIES.length());
            if (scripted.get(name) instanceof ArrayNode entries) {
                var target = own.get(name) instanceof ArrayNode list ? list : own.putArray(name);
                target.addAll(entries);
            }
            return;
        }
        if (dot < 0) {
            var value = scripted.get(member);
            if (value != null) {
                own.set(member, value);
            }
            return;
        }
        var name = member.substring(0, dot);
        var inner = scripted.get(name);
        if (inner != null) {
            var target = own.get(name) instanceof ObjectNode object ? object : own.putObject(name);
            copy(target, inner, member.substring(dot + 1));
        }
    }

    /**
     * The tree of a value of an answer of the application: a record as an object of its components, by their names, so
     * a component the application adds is written without a change here.
     *
     * @param value a record, a collection, a text, a truth value or {@code null}
     * @return the tree
     * @throws IllegalStateException for a value of another type: the test server does not know how the application
     *                               writes it
     */
    static JsonNode tree(@Nullable Object value) {
        var nodes = JsonNodeFactory.instance;
        return switch (value) {
            case null -> nodes.nullNode();
            case String text -> nodes.textNode(text);
            case Boolean flag -> nodes.booleanNode(flag);
            case Collection<?> items -> {
                var array = nodes.arrayNode();
                items.forEach(item -> array.add(tree(item)));
                yield array;
            }
            case Record answer -> {
                var object = nodes.objectNode();
                for (RecordComponent component : answer.getClass().getRecordComponents()) {
                    object.set(component.getName(), tree(read(component, answer)));
                }
                yield object;
            }
            default -> throw new IllegalStateException("No JSON form is known for " + value.getClass().getName());
        };
    }

    private static @Nullable Object read(RecordComponent component, Record answer) {
        try {
            return component.getAccessor().invoke(answer);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException("Cannot read " + component.getName() + " of "
                    + answer.getClass().getName(), e);
        }
    }

    /**
     * Writes a value as the tree a function makes of it. The tree is one of the scenario's JSON library, another than
     * the one that writes the answers of the application, so it is written as its text.
     */
    private static final class TreeWriter<T> extends StdSerializer<T> {

        private final Function<T, ? extends JsonNode> tree;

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
