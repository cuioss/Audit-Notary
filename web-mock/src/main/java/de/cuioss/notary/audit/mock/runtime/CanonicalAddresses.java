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
package de.cuioss.notary.audit.mock.runtime;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.jspecify.annotations.Nullable;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The canonical addresses of the web app (doc/specification/web-app.adoc, AUN-WEB-3), read from the class path
 * resource {@value #RESOURCE} of the {@code web-app} JAR, and the check of a login's {@code return} address
 * (doc/specification/authentication.adoc, AUN-AUTH-1). An address is one of a fixed lens, which the file lists, or has
 * the one form {@code /<element>/<type>/<id>} of the file's {@code rule}. The check is one of the form: it knows no
 * content element and no type.
 */
public final class CanonicalAddresses {

    /** The class path resource with the address patterns. */
    public static final String RESOURCE = "META-INF/audit-notary/canonical-addresses.json";

    /** The address a refused {@code return} value is replaced by. */
    public static final String FALLBACK = "/";

    /** The longest query string an address may carry (doc/specification/rest-api.adoc, Allowed Queries of an Address). */
    public static final int MAX_QUERY_LENGTH = 256;

    private static final Pattern PLACEHOLDER = Pattern.compile("\\{([a-z][a-z0-9]*)}");
    private static final int DEFAULT_MAX_LENGTH = 512;
    private static final String PATTERN = "pattern";
    private static final String QUERY = "query";
    /** The pattern that matches nothing, for a file without the rule. */
    private static final String NOTHING = "(?!)";

    private final List<Address> addresses;
    private final Map<String, Pattern> queries;
    private final Form form;
    private final int maxLength;

    private CanonicalAddresses(List<Address> addresses, Map<String, Pattern> queries, Form form, int maxLength) {
        this.addresses = List.copyOf(addresses);
        this.queries = Map.copyOf(queries);
        this.form = form;
        this.maxLength = maxLength;
    }

    /** A compiled address: its path pattern and the query names it admits. */
    private record Address(Pattern pattern, List<String> query) {
    }

    /**
     * The one form of an address that the file does not list.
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
            String[] segments = path.split("/", -1);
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
     * Reads the patterns from the class path.
     *
     * @param mapper      the JSON mapper
     * @param classLoader the class loader that holds {@value #RESOURCE}
     * @return the addresses
     * @throws IllegalStateException if the resource is missing
     */
    public static CanonicalAddresses load(ObjectMapper mapper, ClassLoader classLoader) {
        try (InputStream in = classLoader.getResourceAsStream(RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Missing class path resource " + RESOURCE
                        + "; the audit-notary-web-app JAR must be on the class path");
            }
            return of(mapper.readTree(in));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * Compiles the patterns of a parsed address file.
     *
     * @param root the parsed {@value #RESOURCE}: {@code segment}, {@code params}, {@code queries} (name to value
     *             pattern), {@code addresses[].pattern} and the optional {@code addresses[].query} (the names the
     *             address admits), {@code rule} (the one form: {@code type}, {@code id}, {@code nesting},
     *             {@code reserved} and {@code query}), {@code outsideShell[].pattern} and {@code maxLength}
     * @return the addresses
     */
    public static CanonicalAddresses of(JsonNode root) {
        String segment = root.path("segment").asText();
        var params = root.path("params");
        List<Address> compiled = new ArrayList<>();
        Set<String> taken = new HashSet<>();
        for (var address : root.path("addresses")) {
            String pattern = address.path(PATTERN).asText();
            taken.add(firstSegment(pattern));
            Matcher matcher = PLACEHOLDER.matcher(pattern);
            var regex = new StringBuilder("^");
            int last = 0;
            while (matcher.find()) {
                regex.append(Pattern.quote(pattern.substring(last, matcher.start())));
                String own = params.path(matcher.group(1)).asText("");
                regex.append('(').append(own.isEmpty() ? segment : own).append(')');
                last = matcher.end();
            }
            regex.append(Pattern.quote(pattern.substring(last))).append('$');
            List<String> names = new ArrayList<>();
            address.path(QUERY).forEach(name -> names.add(name.asText()));
            compiled.add(new Address(Pattern.compile(regex.toString()), names));
        }
        Map<String, Pattern> values = new LinkedHashMap<>();
        root.path("queries").properties().forEach(entry -> values.put(entry.getKey(),
                Pattern.compile(entry.getValue().asText())));
        root.path("outsideShell").forEach(address -> taken.add(firstSegment(address.path(PATTERN).asText())));
        var rule = root.path("rule");
        rule.path("reserved").forEach(name -> taken.add(name.asText()));
        List<String> admitted = new ArrayList<>();
        rule.path(QUERY).forEach(name -> admitted.add(name.asText()));
        var form = new Form(Pattern.compile(rule.isMissingNode() ? NOTHING : segment),
                Pattern.compile(rule.path("type").asText(NOTHING)), Pattern.compile(rule.path("id").asText(NOTHING)),
                rule.path("nesting").asInt(0), Set.copyOf(taken), List.copyOf(admitted));
        return new CanonicalAddresses(compiled, values, form, root.path("maxLength").asInt(DEFAULT_MAX_LENGTH));
    }

    /** The first segment of an address pattern; empty for the start page. */
    private static String firstSegment(String pattern) {
        String[] segments = pattern.split("/");
        return segments.length > 1 ? segments[1] : "";
    }

    /**
     * Whether a path is a canonical address.
     *
     * @param path the path, without query and fragment
     * @return {@code true} when the path is an address of a fixed lens or has the one form
     */
    public boolean isCanonical(String path) {
        return admittedQuery(path).isPresent();
    }

    /**
     * The query names a path admits: those of the first address in file order whose pattern matches the whole path, or
     * those of the form the path has; empty for a path that is neither.
     */
    private Optional<List<String>> admittedQuery(String path) {
        Optional<List<String>> listed = addresses.stream().filter(address -> address.pattern().matcher(path).matches())
                .findFirst().map(Address::query);
        return listed.isPresent() || !form.matches(path) ? listed : Optional.of(form.query());
    }

    /**
     * Checks a login's {@code return} value: a same-origin relative path that starts with a single {@code /} (not
     * {@code //}, no {@code \}, no scheme, no authority), is not longer than the file allows and is a canonical
     * address, optionally followed by a query of at most {@value #MAX_QUERY_LENGTH} characters. Every name of the query
     * must be one the address admits (for a path of the one form, a name of the rule),
     * each once, with a value that matches its pattern in {@code queries}; a fragment, an unknown name, a bad value or
     * a repeated name falls back.
     *
     * @param candidate the requested value, possibly {@code null}
     * @return the value when it passes, {@value #FALLBACK} otherwise
     */
    public String checkReturn(@Nullable String candidate) {
        if (candidate == null || candidate.length() > maxLength || !candidate.startsWith("/")
                || candidate.startsWith("//")
                || candidate.contains("\\") || candidate.chars().anyMatch(Character::isISOControl)) {
            return FALLBACK;
        }
        int mark = candidate.indexOf('?');
        if (mark < 0) {
            return isCanonical(candidate) ? candidate : FALLBACK;
        }
        String query = candidate.substring(mark + 1);
        if (query.isEmpty() || query.length() > MAX_QUERY_LENGTH || query.indexOf('#') >= 0) {
            return FALLBACK;
        }
        var admitted = admittedQuery(candidate.substring(0, mark));
        return admitted.isPresent() && queryPasses(admitted.get(), query) ? candidate : FALLBACK;
    }

    private boolean queryPasses(List<String> admitted, String query) {
        Set<String> seen = new HashSet<>();
        for (String pair : query.split("&", -1)) {
            int equals = pair.indexOf('=');
            if (equals <= 0) {
                return false;
            }
            String name;
            String value;
            try {
                name = decode(pair.substring(0, equals));
                value = decode(pair.substring(equals + 1));
            } catch (IllegalArgumentException _) {
                return false;
            }
            var allowed = queries.get(name);
            if (!admitted.contains(name) || allowed == null || !allowed.matcher(value).matches()
                    || !seen.add(name)) {
                return false;
            }
        }
        return true;
    }

    /** Percent-decodes once; a {@code +} stays a plus. */
    private static String decode(String text) {
        return URLDecoder.decode(text.replace("+", "%2B"), StandardCharsets.UTF_8);
    }
}
