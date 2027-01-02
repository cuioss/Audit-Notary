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
import java.util.Arrays;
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
 * @param root       the mapping of the file
 * @param rules      the rules of the Git library on the repositories
 * @param unresolved the pointers of the values with a placeholder that has no value
 */
record PolicyReader(YamlNode root, RepositoryRules rules, Set<String> unresolved) {

    private static final String REPOSITORIES = "repositories";
    private static final String ALIAS_KEY = "alias";
    private static final String REMOTE_KEY = "remote";
    private static final String CREDENTIAL_KEY = "credential-ref";
    private static final Pattern ALIAS = Pattern.compile("[a-z0-9-]+");
    private static final Set<String> CONFIDENTIALITY = Set.of("public-internal", "restricted", "strongly-restricted");
    /** The reference forms that can be resolved; {@code vault:} joins with the Vault adapter. */
    private static final List<String> REFERENCE_FORMS = List.of("file:");
    private static final String HTTPS = "https://";
    private static final String ACTION_NAMES = Arrays.stream(Action.values()).map(Action::wireName)
            .collect(Collectors.joining(", "));
    private static final String ELEMENT = "element";
    private static final String ACTIONS = "actions";
    private static final Set<String> RIGHT_KEYS = Set.of(ELEMENT, ACTIONS);
    /** What takes a right beside the content elements; the person entries take none. */
    private static final Set<String> RIGHT_SUBJECTS = Set.of(PlacementMap.CONFIGURATION, PlacementMap.CATALOGS);
    /** The actions that one element only takes (doc/specification/configuration.adoc, the key rights). */
    private static final Map<Action, String> ONLY_ON = Map.of(Action.ADMINISTER_CATALOGS, PlacementMap.CATALOGS,
            Action.ADMINISTER_CATEGORIES, PlacementMap.CONFIGURATION);

    List<RepositorySettings> repositories() {
        var found = new ArrayList<Violation>();
        // Collected first, because the library is asked for the whole list only when nothing is wrong with it so far.
        var list = new YamlNode(root.file(), root.pointer(), root.value(), found::add).child(REPOSITORIES);
        var result = new ArrayList<RepositorySettings>();
        var seen = new HashSet<String>();
        var remotes = new ArrayList<RepositoryRules.Remote>();
        for (YamlNode entry : filledList(list)) {
            if (isMapping(entry)) {
                repository(entry, seen, remotes).ifPresent(result::add);
            }
        }
        rules.remotes(remotes).forEach(finding ->
                found.add(new Violation(list.file(), finding.pointer(), finding.code(), finding.rule())));
        if (found.isEmpty() && unresolved.isEmpty()) {
            rules.refusal(result).ifPresent(reason ->
                    list.report(ViolationCode.PATTERN, "is refused by the Git library: " + reason));
        }
        found.forEach(root.sink());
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

    private Optional<RepositorySettings> repository(YamlNode entry, Set<String> seen,
            List<RepositoryRules.Remote> remotes) {
        var alias = entry.child(ALIAS_KEY).text();
        alias.ifPresent(name -> alias(entry.child(ALIAS_KEY), name, seen));
        var remote = remote(entry.child(REMOTE_KEY), remotes);
        var confidentiality = entry.child("confidentiality").text();
        confidentiality.filter(value -> !CONFIDENTIALITY.contains(value)).ifPresent(_ -> entry.child("confidentiality")
                .report(ViolationCode.ENUM, "must be public-internal, restricted or strongly-restricted"));
        var retention = retention(entry.child("retention"));
        if (entry.keys().contains(CREDENTIAL_KEY)) {
            entry.child(CREDENTIAL_KEY).report(ViolationCode.UNKNOWN_PROPERTY,
                    "is no key of a repository: the setting " + KeySettings.GIT_CREDENTIAL_REF + " serves every one");
        }
        if (alias.isEmpty() || remote.isEmpty() || confidentiality.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new RepositorySettings(alias.get(), remote.get(), confidentiality.get(),
                retention.orElse(null)));
    }

    private void alias(YamlNode node, String name, Set<String> seen) {
        if (!ALIAS.matcher(name).matches()) {
            node.report(ViolationCode.PATTERN, "must match [a-z0-9-]+");
        } else if (rules.isReservedAlias(name)) {
            node.report(ViolationCode.RESERVED_ALIAS, "is reserved for the links to catalog entries");
        } else if (!seen.add(name)) {
            node.report(ViolationCode.DUPLICATE_ALIAS, "is used by another repository");
        }
    }

    private Optional<String> remote(YamlNode node, List<RepositoryRules.Remote> remotes) {
        if (unresolved.contains(node.pointer())) {
            // Reported already, and without the value it is not the remote the administrator means.
            return Optional.ofNullable(node.value()).map(String::valueOf);
        }
        var remote = node.text();
        remote.ifPresent(url -> {
            if (url.startsWith(HTTPS) || url.startsWith("file:")) {
                remotes.add(new RepositoryRules.Remote(node.pointer(), url));
            } else {
                node.report(ViolationCode.PATTERN, "must be an https or a file: URL");
            }
        });
        return remote;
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

    /**
     * @return whether a remote is an {@code https} URL, also one of a repository with a violation
     */
    boolean hasHttpsRemote() {
        var repositories = root.child(REPOSITORIES);
        return repositories.isList() && repositories.entries().stream()
                .map(entry -> entry.child(REMOTE_KEY).value())
                .anyMatch(remote -> remote instanceof String url && url.trim().startsWith(HTTPS));
    }

    /** The aliases of the list; empty when {@code repositories} is no list. */
    Optional<Set<String>> aliases() {
        var repositories = root.child(REPOSITORIES);
        if (!repositories.isList()) {
            return Optional.empty();
        }
        // A repository with another violation is left out of the settings, and its alias is still known.
        return Optional.of(repositories.entries().stream().map(entry -> entry.child(ALIAS_KEY).value())
                .filter(String.class::isInstance).map(alias -> ((String) alias).trim())
                .collect(Collectors.toUnmodifiableSet()));
    }

    /**
     * @param elements the ids of the content elements; {@code null} when {@code categories} cannot be read, so that
     *                 no entry is refused for an element that list may hold
     */
    Map<String, List<RightSettings>> rights(@Nullable Set<String> elements) {
        var rights = root.child("rights");
        var result = new LinkedHashMap<String, List<RightSettings>>();
        for (String group : rights.keys()) {
            var entries = new ArrayList<RightSettings>();
            for (YamlNode entry : rights.child(group).entries()) {
                if (isMapping(entry)) {
                    right(entry, elements).ifPresent(entries::add);
                }
            }
            result.put(group, entries);
        }
        return result;
    }

    private static Optional<RightSettings> right(YamlNode entry, @Nullable Set<String> elements) {
        // A repository grants no right, so the key repository is refused like any unknown key.
        entry.allowKeys(RIGHT_KEYS);
        var subject = entry.child(ELEMENT);
        var element = subject.text();
        if (element.filter(id -> !RIGHT_SUBJECTS.contains(id) && elements != null && !elements.contains(id))
                .isPresent()) {
            subject.report(ViolationCode.UNKNOWN_CATEGORY,
                    "names no content element of categories, nor configuration or catalogs");
        }
        var actions = EnumSet.noneOf(Action.class);
        for (YamlNode node : filledList(entry.child(ACTIONS))) {
            if (node.text().isPresent()) {
                grant(node, element.orElse(null), actions);
            }
        }
        return element.map(id -> new RightSettings(id, actions));
    }

    /**
     * Adds the action a node names, unless it names none or one that another element takes; without an element
     * nothing is known of the second. The name counts as it is written: a grant is never read from a text that only
     * resembles it.
     */
    private static void grant(YamlNode node, @Nullable String element, Set<Action> actions) {
        var action = Action.fromWireName(String.valueOf(node.value()));
        var only = action.map(ONLY_ON::get).orElse(null);
        if (action.isEmpty()) {
            node.report(ViolationCode.ENUM, "must be one of " + ACTION_NAMES);
        } else if (only != null && element != null && !only.equals(element)) {
            node.report(ViolationCode.ENUM, "is an action of the element " + only + " only");
        } else {
            actions.add(action.get());
        }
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

    static YamlNode optionalMapping(YamlNode node) {
        if (node.isPresent()) {
            isMapping(node);
        }
        return node;
    }

    static Duration duration(YamlNode node, Duration fallback) {
        var text = node.optionalText();
        if (text.isEmpty()) {
            return fallback;
        }
        try {
            var duration = Duration.parse(text.get());
            if (duration.isPositive() && StoreReader.isWithinBound(duration)) {
                return duration;
            }
            node.report(ViolationCode.PERIOD, "must be a positive ISO 8601 duration of at most 100 years");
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
