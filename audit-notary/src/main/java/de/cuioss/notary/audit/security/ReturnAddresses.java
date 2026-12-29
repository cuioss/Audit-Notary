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
package de.cuioss.notary.audit.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.enterprise.context.ApplicationScoped;
import org.jspecify.annotations.Nullable;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The check of the login's {@code return} (AUN-AUTH-1): a same-origin relative path that is an address of a fixed lens
 * of the web app or has the one form {@code /<element>/<type>/<id>} of every other address (AUN-WEB-3), with the query
 * the address admits; anything else becomes {@code /}. The addresses, the form and the query patterns are the ones the
 * web app routes with, {@code META-INF/audit-notary/canonical-addresses.json} of the {@code web-app} JAR. The check is
 * one of the form: it knows no content element and no type, so an address of the form that names none passes, and the
 * web app answers it as an unknown address.
 */
@ApplicationScoped
public class ReturnAddresses {

    /** The resource holding the canonical addresses. */
    public static final String RESOURCE = "META-INF/audit-notary/canonical-addresses.json";

    /** The address used for every refused value. */
    public static final String DEFAULT = "/";

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{([a-z][a-z0-9]*)}");
    private static final int DEFAULT_MAX_LENGTH = 512;
    /** The longest query string of an address (doc/specification/rest-api.adoc, Allowed Queries of an Address). */
    private static final int MAX_QUERY_LENGTH = 256;
    /** A pattern that matches nothing. */
    private static final String NOTHING = "(?!)";
    private static final String PATTERN = "pattern";
    private static final String QUERY = "query";

    private final int maxLength;
    private final List<Listed> listed;
    private final Map<String, Pattern> queries;
    private final Form form;

    /** An address of a fixed lens: its path and the query names it admits. */
    private record Listed(Pattern path, List<String> query) {
    }

    /**
     * The one form of every other address.
     *
     * @param element the pattern of the first segment
     * @param type    the pattern of a type
     * @param id      the pattern of an id
     * @param nesting the most pairs of a type and an id
     * @param taken   the first segments that are no content element
     * @param query   the query names an address of the form admits
     */
    private record Form(Pattern element, Pattern type, Pattern id, int nesting, Set<String> taken, List<String> query) {

        boolean matches(String path) {
            var segments = path.split("/", -1);
            if (segments.length < 2 || segments.length > 3 + 2 * nesting || !segments[0].isEmpty()
                    || !element.matcher(segments[1]).matches() || taken.contains(segments[1])) {
                return false;
            }
            int at = 2;
            for (; at + 1 < segments.length; at += 2) {
                if (!type.matcher(segments[at]).matches() || !id.matcher(segments[at + 1]).matches()) {
                    return false;
                }
            }
            return at == segments.length || type.matcher(segments[at]).matches();
        }
    }

    /**
     * Reads the canonical addresses from the class path.
     */
    public ReturnAddresses() {
        this(readResource());
    }

    /**
     * @param definition the content of {@code canonical-addresses.json}
     */
    ReturnAddresses(JsonNode definition) {
        var segment = definition.path("segment").asText();
        var params = definition.path("params");
        var compiled = new ArrayList<Listed>();
        var taken = new HashSet<String>();
        for (JsonNode address : definition.path("addresses")) {
            var pattern = address.path(PATTERN).asText();
            taken.add(firstSegment(pattern));
            compiled.add(new Listed(compile(pattern, segment, params), names(address.path(QUERY))));
        }
        definition.path("outsideShell").forEach(address -> taken.add(firstSegment(address.path(PATTERN).asText())));
        var rule = definition.path("rule");
        rule.path("reserved").forEach(name -> taken.add(name.asText()));
        var values = new HashMap<String, Pattern>();
        definition.path("queries").properties()
                .forEach(entry -> values.put(entry.getKey(), Pattern.compile(entry.getValue().asText())));
        this.maxLength = definition.path("maxLength").asInt(DEFAULT_MAX_LENGTH);
        this.listed = List.copyOf(compiled);
        this.queries = Map.copyOf(values);
        // A file without the rule has no address beside the listed ones.
        this.form = new Form(Pattern.compile(rule.isMissingNode() ? NOTHING : segment),
                Pattern.compile(rule.path("type").asText(NOTHING)), Pattern.compile(rule.path("id").asText(NOTHING)),
                rule.path("nesting").asInt(0), Set.copyOf(taken), names(rule.path(QUERY)));
    }

    private static Pattern compile(String pattern, String segment, JsonNode params) {
        Matcher matcher = PLACEHOLDER.matcher(pattern);
        var regex = new StringBuilder();
        int last = 0;
        while (matcher.find()) {
            regex.append(Pattern.quote(pattern.substring(last, matcher.start())));
            var own = params.path(matcher.group(1));
            regex.append('(').append(own.isMissingNode() ? segment : own.asText()).append(')');
            last = matcher.end();
        }
        regex.append(Pattern.quote(pattern.substring(last)));
        return Pattern.compile(regex.toString());
    }

    private static List<String> names(JsonNode array) {
        var names = new ArrayList<String>();
        array.forEach(name -> names.add(name.asText()));
        return List.copyOf(names);
    }

    /** The first segment of an address pattern; empty for the start page. */
    private static String firstSegment(String pattern) {
        var segments = pattern.split("/");
        return segments.length > 1 ? segments[1] : "";
    }

    private static JsonNode readResource() {
        try (InputStream in = ReturnAddresses.class.getClassLoader().getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException(RESOURCE + " is missing from the class path");
            }
            return new ObjectMapper().readTree(in);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Checks a {@code return}: a path that starts with a single {@code /}, holds no backslash and no control character,
     * is not longer than the file allows and is an address of a fixed lens or has the one form, optionally followed by a
     * query whose every name the address admits, each once, with a value of its pattern. A fragment, a trailing slash, a
     * name the address does not admit, a bad or repeated value and a malformed escape are refused.
     *
     * @param value the {@code return} of the login request, possibly {@code null}
     * @return the value when it passes, otherwise {@code /}
     */
    public String check(@Nullable String value) {
        if (value == null || value.length() > maxLength || !value.startsWith("/") || value.startsWith("//")
                || value.contains("\\") || value.chars().anyMatch(Character::isISOControl)) {
            return DEFAULT;
        }
        int mark = value.indexOf('?');
        var admitted = admittedQuery(mark < 0 ? value : value.substring(0, mark));
        if (admitted.isEmpty()) {
            return DEFAULT;
        }
        if (mark < 0) {
            return value;
        }
        var query = value.substring(mark + 1);
        if (query.isEmpty() || query.length() > MAX_QUERY_LENGTH || query.indexOf('#') >= 0) {
            return DEFAULT;
        }
        return queryPasses(admitted.get(), query) ? value : DEFAULT;
    }

    /** The query names a path admits: those of the listed address it is, or those of the form it has; empty for neither. */
    private Optional<List<String>> admittedQuery(String path) {
        for (Listed address : listed) {
            if (address.path().matcher(path).matches()) {
                return Optional.of(address.query());
            }
        }
        return form.matches(path) ? Optional.of(form.query()) : Optional.empty();
    }

    private boolean queryPasses(List<String> admitted, String query) {
        Set<String> seen = new HashSet<>();
        for (String pair : query.split("&", -1)) {
            int equals = pair.indexOf('=');
            if (equals <= 0 || !pairPasses(admitted, pair.substring(0, equals), pair.substring(equals + 1), seen)) {
                return false;
            }
        }
        return true;
    }

    private boolean pairPasses(List<String> admitted, String rawName, String rawValue, Set<String> seen) {
        String name;
        String value;
        try {
            name = decode(rawName);
            value = decode(rawValue);
        } catch (IllegalArgumentException _) {
            return false;
        }
        var allowed = queries.get(name);
        return admitted.contains(name) && allowed != null && allowed.matcher(value).matches() && seen.add(name);
    }

    /** Percent-decodes once; a {@code +} stays a plus. */
    private static String decode(String text) {
        return URLDecoder.decode(text.replace("+", "%2B"), StandardCharsets.UTF_8);
    }
}
