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
package de.cuioss.notary.audit.config;

import org.jspecify.annotations.Nullable;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.Duration;
import java.time.Period;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Reads and checks {@code repositories}, {@code rights}, {@code oidc}, {@code web} and {@code fetch} of
 * {@code audit-notary.yaml} (AUN-CONF-1, AUN-CONF-2). A value that cannot be used is a violation and is left out.
 *
 * @param root the mapping of the file
 */
record PolicyReader(YamlNode root) {

    private static final String REPOSITORIES = "repositories";
    private static final String ALIAS_KEY = "alias";
    private static final Pattern ALIAS = Pattern.compile("[a-z0-9-]+");
    private static final Set<String> CONFIDENTIALITY = Set.of("public-internal", "restricted", "strongly-restricted");
    /** The reference forms that can be resolved; {@code vault:} joins with the Vault adapter. */
    private static final List<String> REFERENCE_FORMS = List.of("file:");
    private static final String HTTPS = "https://";

    List<RepositorySettings> repositories() {
        var result = new ArrayList<RepositorySettings>();
        var seen = new HashSet<String>();
        for (YamlNode entry : filledList(root.child(REPOSITORIES))) {
            if (isMapping(entry)) {
                repository(entry, seen).ifPresent(result::add);
            }
        }
        return result;
    }

    private static List<YamlNode> filledList(YamlNode node) {
        var entries = node.entries();
        if (node.isList() && entries.isEmpty()) {
            node.report(ViolationCode.MIN_ITEMS, "must be a non-empty list");
        }
        return entries;
    }

    private static boolean isMapping(YamlNode node) {
        if (!node.isMapping()) {
            node.report(ViolationCode.TYPE, "must be a mapping");
        }
        return node.isMapping();
    }

    private static Optional<RepositorySettings> repository(YamlNode entry, Set<String> seen) {
        var aliasNode = entry.child(ALIAS_KEY);
        var alias = aliasNode.text();
        alias.ifPresent(name -> {
            if (!ALIAS.matcher(name).matches()) {
                aliasNode.report(ViolationCode.PATTERN, "must match [a-z0-9-]+");
            } else if (!seen.add(name)) {
                aliasNode.report(ViolationCode.DUPLICATE_ALIAS, "is used by another repository");
            }
        });
        var remote = entry.child("remote").text();
        remote.filter(url -> !url.startsWith(HTTPS) && !url.startsWith("file:")).ifPresent(_ -> entry.child("remote")
                .report(ViolationCode.PATTERN, "must be an https or a file: URL"));
        var confidentiality = entry.child("confidentiality").text();
        confidentiality.filter(value -> !CONFIDENTIALITY.contains(value)).ifPresent(_ -> entry.child("confidentiality")
                .report(ViolationCode.ENUM, "must be public-internal, restricted or strongly-restricted"));
        var retention = retention(entry.child("retention"));
        var credential = entry.child("credential-ref");
        var credentialRef = credential.optionalText();
        if (!credential.isPresent() && remote.filter(url -> url.startsWith(HTTPS)).isPresent()) {
            credential.report(ViolationCode.REQUIRED, "is required for an https remote");
        }
        credentialRef.ifPresent(reference -> reference(credential, reference));
        if (alias.isEmpty() || remote.isEmpty() || confidentiality.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new RepositorySettings(alias.get(), remote.get(), confidentiality.get(),
                retention.orElse(null), credentialRef.orElse(null)));
    }

    /** The period; empty for {@code unlimited}. */
    private static Optional<Period> retention(YamlNode node) {
        var text = node.text();
        if (text.isEmpty() || "unlimited".equals(text.get())) {
            return Optional.empty();
        }
        try {
            return Optional.of(Period.parse(text.get()));
        } catch (DateTimeParseException _) {
            node.report(ViolationCode.PERIOD, "must be unlimited or an ISO 8601 period such as P10Y");
            return Optional.empty();
        }
    }

    private static void reference(YamlNode node, String reference) {
        if (REFERENCE_FORMS.stream().noneMatch(reference::startsWith)) {
            node.report(ViolationCode.PATTERN, reference.startsWith("vault:")
                    ? "vault: references are not supported yet (the Vault adapter is not built); use file:<path>"
                    : "must be a reference: file:<path>");
        }
    }

    /** The aliases as they are written; empty when {@code repositories} is no list. */
    private Optional<Set<String>> aliases() {
        var repositories = root.child(REPOSITORIES);
        if (!repositories.isList()) {
            return Optional.empty();
        }
        // A repository with another violation is left out of the settings, and its alias is still known.
        return Optional.of(repositories.entries().stream().map(entry -> entry.child(ALIAS_KEY).value())
                .filter(String.class::isInstance).map(alias -> ((String) alias).trim())
                .collect(Collectors.toUnmodifiableSet()));
    }

    Map<String, List<RightSettings>> rights() {
        var aliases = aliases().orElse(null);
        var rights = root.child("rights");
        var result = new LinkedHashMap<String, List<RightSettings>>();
        for (String group : rights.keys()) {
            var entries = new ArrayList<RightSettings>();
            for (YamlNode entry : rights.child(group).entries()) {
                if (isMapping(entry)) {
                    right(entry, aliases).ifPresent(entries::add);
                }
            }
            result.put(group, entries);
        }
        return result;
    }

    private static Optional<RightSettings> right(YamlNode entry, @Nullable Set<String> aliases) {
        var repository = entry.child("repository").text();
        repository.filter(alias -> aliases != null && !aliases.contains(alias)).ifPresent(_ -> entry.child("repository")
                .report(ViolationCode.REFERENCE_NOT_FOUND, "names no configured repository"));
        var actions = EnumSet.noneOf(Action.class);
        for (YamlNode node : filledList(entry.child("actions"))) {
            // The name counts as it is written: a grant is never read from a text that only resembles it.
            node.text().ifPresent(_ -> Action.fromWireName(String.valueOf(node.value())).ifPresentOrElse(actions::add,
                    () -> node.report(ViolationCode.ENUM, "must be read, edit, approve or administer-catalogs")));
        }
        return repository.map(alias -> new RightSettings(alias, actions));
    }

    Optional<OidcSettings> oidc() {
        var oidc = root.child("oidc");
        if (oidc.keys().isEmpty() && !oidc.isMapping()) {
            return Optional.empty();
        }
        var issuer = oidc.child("issuer").text();
        issuer.filter(text -> httpsUri(text, false) == null).ifPresent(_ -> oidc.child("issuer")
                .report(ViolationCode.PATTERN, "must be an absolute https URI"));
        var clientId = oidc.child("client-id").text();
        var credential = oidc.child("client-credential-ref").text();
        credential.ifPresent(reference -> reference(oidc.child("client-credential-ref"), reference));
        var groups = oidc.child("groups-claim").optionalText();
        if (issuer.isEmpty() || clientId.isEmpty() || credential.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new OidcSettings(issuer.get(), clientId.get(), credential.get(),
                groups.orElse(OidcSettings.DEFAULT_GROUPS_CLAIM)));
    }

    Optional<WebSettings> web() {
        var web = root.child("web");
        if (web.keys().isEmpty() && !web.isMapping()) {
            return Optional.empty();
        }
        var node = web.child("origin");
        var text = node.text();
        var origin = text.map(value -> httpsUri(value, true));
        if (text.isPresent() && origin.isEmpty()) {
            node.report(ViolationCode.PATTERN, "must be an https origin without path, query or fragment");
        }
        var session = optionalMapping(web.child("session"));
        var idle = duration(session.child("idle-timeout"), WebSettings.DEFAULT_IDLE_TIMEOUT);
        var max = duration(session.child("max-lifetime"), WebSettings.DEFAULT_MAX_LIFETIME);
        if (idle.compareTo(max) > 0) {
            session.child("idle-timeout").report(ViolationCode.SESSION_LIFETIME, "must not exceed max-lifetime");
        }
        return origin.map(uri -> new WebSettings(uri, idle, max));
    }

    Duration fetchInterval() {
        return duration(optionalMapping(root.child("fetch")).child("interval"),
                AuditNotaryConfiguration.DEFAULT_FETCH_INTERVAL);
    }

    private static YamlNode optionalMapping(YamlNode node) {
        if (node.isPresent()) {
            isMapping(node);
        }
        return node;
    }

    private static Duration duration(YamlNode node, Duration fallback) {
        var text = node.optionalText();
        if (text.isEmpty()) {
            return fallback;
        }
        try {
            var duration = Duration.parse(text.get());
            if (duration.isPositive()) {
                return duration;
            }
            node.report(ViolationCode.PERIOD, "must be a positive ISO 8601 duration");
        } catch (DateTimeParseException _) {
            node.report(ViolationCode.PERIOD, "must be an ISO 8601 duration such as PT5M");
        }
        return fallback;
    }

    @Nullable
    private static URI httpsUri(String text, boolean originOnly) {
        try {
            var uri = new URI(text);
            // The scheme is case-insensitive (RFC 3986, section 3.1); WebSettings writes the origin in lower case.
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getFragment() != null
                    || uri.getUserInfo() != null) {
                return null;
            }
            if (originOnly && ((uri.getRawPath() != null && !uri.getRawPath().isEmpty()
                    && !"/".equals(uri.getRawPath())) || uri.getQuery() != null)) {
                return null;
            }
            return uri;
        } catch (URISyntaxException _) {
            return null;
        }
    }
}
