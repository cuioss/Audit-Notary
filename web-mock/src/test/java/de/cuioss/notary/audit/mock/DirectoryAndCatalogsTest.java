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
package de.cuioss.notary.audit.mock;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.runtime.CanonicalAddresses;
import de.cuioss.notary.audit.mock.scenario.Handler;
import de.cuioss.notary.audit.mock.scenario.Requirement;
import de.cuioss.notary.audit.mock.scenario.Route;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static de.cuioss.notary.audit.mock.MockClient.json;
import static de.cuioss.notary.audit.mock.SammIds.SHOP;
import static de.cuioss.notary.audit.mock.SammIds.SHOP_2026_Q4;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The directory and the catalogs of the profiles workshop, read-only, catalog-admin, empty and first-login
 * (doc/specification/rest-api.adoc, <em>Directory and Catalog Requests</em>).
 */
@DisplayName("The directory and the catalogs")
class DirectoryAndCatalogsTest {

    private static final Pattern SCHEMA_ROUTE = Pattern.compile("GET /api/v1/catalogs/([a-z][a-z-]*)/schema");
    private static final Map<String, Integer> COUNTS = Map.ofEntries(Map.entry("team", 5), Map.entry("role", 6),
            Map.entry("service", 8), Map.entry("system", 3), Map.entry("external", 8),
            Map.entry("external-party-type", 3), Map.entry("company", 3), Map.entry("skill", 4), Map.entry("topic", 4),
            Map.entry("data-class", 4),
            Map.entry("incident-severity", 4), Map.entry("response-action", 3), Map.entry("notification-channel", 5),
            Map.entry("root-cause-category", 6));
    private static final Map<String, List<String>> RETIRED = Map.ofEntries(Map.entry("team", List.of("legacy-billing")),
            Map.entry("role", List.of("release-manager")), Map.entry("service", List.of("ledger")),
            Map.entry("system", List.of("legacy-erp")), Map.entry("external", List.of("old-sms-gateway")),
            Map.entry("external-party-type", List.<String>of()), Map.entry("company", List.<String>of()),
            Map.entry("skill", List.of("trainee")), Map.entry("topic", List.of("paper-archive")),
            Map.entry("data-class", List.of("financial")), Map.entry("incident-severity", List.<String>of()),
            Map.entry("response-action", List.<String>of()), Map.entry("notification-channel", List.<String>of()),
            Map.entry("root-cause-category", List.<String>of()));
    private static final String CATALOGS_PATH = "/api/v1/catalogs";
    private static final String CATALOG = CATALOGS_PATH + "/";

    /**
     * The read-only catalogs of the modules, each with the id of one of its entries: the library delivers them
     * ({@code tailoredIn} the incident reports), so every write answers 409 READ_ONLY from their declaration.
     */
    private static final Map<String, String> READ_ONLY_ENTRIES = Map.of("incident-severity", "low",
            "response-action", "containment", "notification-channel", "email", "root-cause-category", "configuration");
    private static final List<String> READ_ONLY = List.copyOf(READ_ONLY_ENTRIES.keySet().stream().sorted().toList());
    private static final String NOTIFICATION_CHANNEL = "notification-channel";

    /** The editable catalog whose entries an external party names as its kind. */
    private static final String EXTERNAL_PARTY_TYPE = "external-party-type";

    /** The catalogs this plan added to the scenarios; notification-channel was declared before. */
    private static final List<String> NEW_CATALOGS = List.of("incident-severity", "response-action",
            "root-cause-category", EXTERNAL_PARTY_TYPE);
    private static final String TAGGED = "company";

    /** The second tag catalog of persons: any number of skills per person, one of them retired. */
    private static final String SKILL = "skill";

    /** The tag catalog that applies to documents only. */
    private static final String TOPIC = "topic";
    private static final String DIRECTORY = "/api/v1/directory/";
    private static final String IMPORT = CATALOG + "import/backstage";
    private static final List<String> LENS_PROFILES = List.of("workshop", "read-only", "catalog-admin");

    private static final ClassLoader CLASS_LOADER = DirectoryAndCatalogsTest.class.getClassLoader();
    private static final ScenarioRegistry REGISTRY = new ScenarioRegistry(
            new ScenarioLoader(MockClient.MAPPER, name -> ScenarioRegistry.readDataFile(CLASS_LOADER, name)), CLASS_LOADER);

    /** The catalogs, read from the schema routes of the workshop scenario: the scenario is the single definition. */
    private static final List<String> CATALOGS = catalogsOf("workshop");

    /** The catalogs that take writes: every catalog of {@link #CATALOGS} except the read-only ones. */
    private static final List<String> WRITABLE = CATALOGS.stream().filter(catalog -> !READ_ONLY.contains(catalog)).toList();

    /**
     * @param profile a profile
     * @return the catalogs whose schema the profile serves, sorted
     */
    private static List<String> catalogsOf(String profile) {
        return REGISTRY.resolve(profile).orElseThrow().scenario().routes().keySet()
                .stream().map(SCHEMA_ROUTE::matcher).filter(Matcher::matches)
                .map(matcher -> matcher.group(1)).sorted().toList();
    }

    /**
     * The plain name of a list entry: a localized name ({@code {"en", "de"}}) by its English text, the plain name of
     * an entry the library delivers without a descriptor as it is (doc/specification/rest-api.adoc, <em>Declared
     * Catalogs and Their Display</em>). The read of an entry answers the plain name.
     */
    private static String plainName(JsonNode name) {
        return name.isObject() ? name.path("en").asText() : name.asText();
    }

    /**
     * The ids a catalog entry may not take: the literal segment after the catalog in the canonical addresses of the web
     * app ({@code /catalogs/{catalog}/new}) and in the routes of the workshop scenario
     * ({@code /api/v1/catalogs/team/schema}).
     */
    private static final Set<String> RESERVED_IDS = reservedIds();

    private static Set<String> reservedIds() {
        Set<String> reserved = new TreeSet<>();
        Pattern web = Pattern.compile("/catalogs/\\{catalog}/([a-z0-9-]+)");
        Pattern api = Pattern.compile("[A-Z]+ /api/v1/catalogs/(?:" + String.join("|", CATALOGS) + ")/([a-z0-9-]+)");
        try (var in = CLASS_LOADER.getResourceAsStream(CanonicalAddresses.RESOURCE)) {
            MockClient.MAPPER.readTree(in).path("addresses").forEach(route -> {
                var matcher = web.matcher(route.path("pattern").asText());
                if (matcher.matches()) {
                    reserved.add(matcher.group(1));
                }
            });
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        REGISTRY.resolve("workshop").orElseThrow().scenario().routes().keySet().forEach(key -> {
            var matcher = api.matcher(key);
            if (matcher.matches()) {
                reserved.add(matcher.group(1));
            }
        });
        return reserved;
    }

    static Stream<String> lensProfiles() {
        return LENS_PROFILES.stream();
    }

    private static MockClient start(String reference) {
        return MockClient.start(reference).login();
    }

    private static JsonNode get(MockClient client, String path) {
        return json(client.get(path));
    }

    private static void goTo(MockClient client, String state) {
        assertEquals(200, client.send("POST", "/mock/goto/" + state, null, Map.of()).statusCode(), state);
    }

    private static String stateOf(MockClient client) {
        return get(client, "/mock/state").path("state").asText();
    }

    private static List<String> ids(JsonNode entries) {
        List<String> ids = new ArrayList<>();
        entries.forEach(entry -> ids.add(entry.path("id").asText()));
        return ids;
    }

    private static List<String> texts(JsonNode array) {
        List<String> result = new ArrayList<>();
        array.forEach(node -> result.add(node.asText()));
        return result;
    }

    /** A light check of a value against a catalog schema: type, required, enum, pattern, maxLength, maxItems. */
    private static List<String> problems(JsonNode schema, JsonNode value, String pointer) {
        List<String> problems = new ArrayList<>();
        switch (schema.path("type").asText("")) {
            case "object" -> {
                schema.path("required").forEach(name -> {
                    if (!value.has(name.asText())) {
                        problems.add(pointer + "/" + name.asText() + " missing");
                    }
                });
                value.properties().forEach(entry -> {
                    var property = schema.path("properties").path(entry.getKey());
                    if (property.isMissingNode()) {
                        problems.add(pointer + "/" + entry.getKey() + " unknown");
                    } else {
                        problems.addAll(problems(property, entry.getValue(), pointer + "/" + entry.getKey()));
                    }
                });
            }
            case "array" -> {
                if (!value.isArray() || value.size() > schema.path("maxItems").asInt(Integer.MAX_VALUE)) {
                    problems.add(pointer + " no array or too long");
                } else {
                    int index = 0;
                    for (var item : value) {
                        problems.addAll(problems(schema.path("items"), item, pointer + "/" + index++));
                    }
                }
            }
            case "string" -> {
                boolean bad = !value.isTextual() || value.asText().length() > schema.path("maxLength").asInt(Integer.MAX_VALUE)
                        || schema.has("enum") && !texts(schema.path("enum")).contains(value.asText())
                        || schema.has("pattern") && !Pattern.compile(schema.path("pattern").asText()).matcher(value.asText()).find();
                if (bad) {
                    problems.add(pointer + " no valid string");
                }
            }
            default -> problems.add(pointer + " unknown type");
        }
        return problems;
    }

    /** Reads the stream up to the named event and returns its data. */
    private static JsonNode awaitEvent(Iterator<String> lines, String name) throws Exception {
        return CompletableFuture.supplyAsync(() -> {
            try {
                while (lines.hasNext()) {
                    if (lines.next().equals("event: " + name)) {
                        return MockClient.MAPPER.readTree(lines.next().substring("data: ".length()));
                    }
                }
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            throw new IllegalStateException("the stream ended before " + name);
        }).get(5, TimeUnit.SECONDS);
    }

    @Nested
    @DisplayName("the catalogs of workshop, read-only and catalog-admin")
    class Catalogs {

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("list the entries of every catalog with the retired ones marked, as the same set in every profile")
        void shouldListTheCatalogs(String profile) {
            try (var client = start(profile)) {
                for (String catalog : CATALOGS) {
                    var entries = get(client, CATALOG + catalog).path("entries");
                    List<String> retired = new ArrayList<>();
                    entries.forEach(entry -> {
                        if (entry.path("retired").asBoolean()) {
                            retired.add(entry.path("id").asText());
                        }
                        // An entry with a descriptor (a localized name) always says whether it is retired; a plain one
                        // carries the flag only when it is retired.
                        assertTrue(entry.path("name").isObject() ? entry.path("retired").isBoolean()
                                : !entry.has("retired") || entry.path("retired").asBoolean(), catalog);
                    });
                    assertAll(profile + " " + catalog,
                            () -> assertEquals(COUNTS.get(catalog), entries.size()),
                            () -> assertEquals(RETIRED.get(catalog), retired));
                }
            }
        }

        @Test
        @DisplayName("hold the same lists in workshop, read-only and catalog-admin")
        void shouldHoldTheSameLists() {
            Map<String, Map<String, JsonNode>> byProfile = new LinkedHashMap<>();
            for (String profile : LENS_PROFILES) {
                try (var client = start(profile)) {
                    Map<String, JsonNode> lists = new LinkedHashMap<>();
                    CATALOGS.forEach(catalog -> lists.put(catalog, get(client, CATALOG + catalog)));
                    byProfile.put(profile, lists);
                }
            }
            assertAll(
                    () -> assertEquals(byProfile.get("workshop"), byProfile.get("read-only")),
                    () -> assertEquals(byProfile.get("workshop"), byProfile.get("catalog-admin")));
        }

        @Test
        @DisplayName("keep the four teams and the four roles of the profiles first, in their order, and append the new ones")
        void shouldKeepTheOrderOfTheOldEntries() {
            try (var client = start("workshop")) {
                var teams = ids(get(client, CATALOG + "team").path("entries"));
                var roles = ids(get(client, CATALOG + "role").path("entries"));
                assertAll(
                        () -> assertEquals(List.of("payments", "identity", "mobile", "security-office"), teams.subList(0, 4)),
                        () -> assertEquals(List.of("developer", "product-owner", "security-champion", "ciso"),
                                roles.subList(0, 4)));
            }
        }

        @Test
        @DisplayName("serve the services of the table, without the service the create flow adds")
        void shouldListTheServices() {
            try (var client = start("workshop")) {
                assertEquals(List.of("payment-api", "customer-portal", "identity-provider", "customer-db", "reporting",
                                "report-scheduler", "ledger", "notification-service"),
                        ids(get(client, CATALOG + "service").path("entries")));
            }
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("serve a schema for every catalog: it parses, requires id and name, and keeps the reserved ids out")
        void shouldServeTheSchemas(String profile) {
            try (var client = start(profile)) {
                for (String catalog : CATALOGS) {
                    var answer = get(client, CATALOG + catalog + "/schema");
                    var schema = answer.path("schema");
                    var id = schema.path("properties").path("id").path("pattern").asText();
                    var required = texts(schema.path("required"));
                    assertAll(profile + " " + catalog,
                            () -> assertEquals(catalog, answer.path("catalog").asText()),
                            () -> assertEquals("https://json-schema.org/draft/2020-12/schema", schema.path("$schema").asText()),
                            () -> assertEquals("object", schema.path("type").asText()),
                            () -> assertTrue(required.containsAll(List.of("id", "name")), required.toString()),
                            () -> assertEquals(120, schema.path("properties").path("name").path("maxLength").asInt()),
                            () -> assertTrue(schema.path("properties").path("description").path("x-free-text").asBoolean()),
                            () -> assertTrue(Pattern.matches(id, "payment-api")),
                            () -> assertTrue(RESERVED_IDS.containsAll(List.of("new", "schema")), RESERVED_IDS.toString()),
                            () -> assertEquals(List.of(), RESERVED_IDS.stream().filter(reserved -> Pattern.matches(id, reserved)).toList()),
                            () -> assertTrue(Pattern.matches(id, "newer")));
                }
            }
        }

        @Test
        @DisplayName("write the service schema out, and the further properties of team and external: the kind of an external party is a reference")
        void shouldWriteTheSchemasOut() {
            try (var client = start("workshop")) {
                var service = get(client, CATALOG + "service/schema").path("schema");
                var team = get(client, CATALOG + "team/schema").path("schema").path("properties");
                var external = get(client, CATALOG + "external/schema").path("schema").path("properties");
                var kind = external.path("kind");
                assertAll(
                        () -> assertEquals(List.of("id", "name", "lifecycle", "owner", "protection-needs"),
                                texts(service.path("required"))),
                        () -> assertEquals(List.of("planned", "active", "deprecated"),
                                texts(service.path("properties").path("lifecycle").path("enum"))),
                        () -> assertEquals(List.of("system"),
                                texts(service.path("properties").path("system").path("gdr-catalogs"))),
                        () -> assertEquals(List.of("service", "external"),
                                texts(service.path("properties").path("dependsOn").path("items").path("gdr-catalogs"))),
                        () -> assertTrue(service.path("properties").path("dependsOn").path("uniqueItems").asBoolean()),
                        () -> assertEquals(List.of("normal", "high", "very-high"), texts(service.path("properties")
                                .path("protection-needs").path("properties").path("integrity").path("enum"))),
                        () -> assertEquals(List.of("team"), texts(team.path("parent").path("gdr-catalogs"))),
                        () -> assertEquals("string", kind.path("type").asText()),
                        () -> assertEquals("gdr-link", kind.path("format").asText()),
                        () -> assertEquals(List.of(EXTERNAL_PARTY_TYPE), texts(kind.path("gdr-catalogs"))),
                        () -> assertNull(kind.findValue("enum"), "the kind of an external party names no values: " + kind),
                        () -> assertFalse(get(client, CATALOG + "role/schema").path("schema").path("properties").has("parent")));
            }
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("read every listed entry through the handler, equal to its list entry and valid against its schema")
        void shouldReadEveryEntry(String profile) {
            try (var client = start(profile)) {
                for (String catalog : CATALOGS) {
                    var schema = get(client, CATALOG + catalog + "/schema").path("schema");
                    for (var listed : get(client, CATALOG + catalog).path("entries")) {
                        String id = listed.path("id").asText();
                        var response = client.get(CATALOG + catalog + "/" + id);
                        var entry = json(response);
                        assertAll(profile + " " + catalog + "/" + id,
                                () -> assertEquals(200, response.statusCode()),
                                () -> assertEquals(catalog, entry.path("catalog").asText()),
                                () -> assertEquals(id, entry.path("id").asText()),
                                () -> assertEquals(plainName(listed.path("name")), entry.path("name").asText()),
                                () -> assertTrue(entry.path("name").isTextual()),
                                () -> assertEquals(listed.path("retired").asBoolean(), entry.path("retired").asBoolean()),
                                () -> assertEquals(List.of(), problems(schema, entry.path("value"), "")),
                                () -> assertEquals(id, entry.path("value").path("id").asText()),
                                () -> assertFalse(entry.path("value").path("description").asText().isBlank()),
                                () -> assertFalse(entry.path("value").has("retired")),
                                () -> assertEquals(entry.path("history").get(0).path("at"), entry.path("at")),
                                () -> assertEquals("create", entry.path("history")
                                        .get(entry.path("history").size() - 1).path("kind").asText()),
                                () -> assertEquals(PersonIds.NOOR_HADDAD, entry.path("history").get(0).path("by").path("pseudonym").asText()),
                                () -> assertEquals("Noor Haddad", entry.path("history").get(0).path("by").path("name").asText()),
                                () -> assertEquals(!"service".equals(catalog), entry.path("effective").isNull()));
                    }
                }
            }
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("answer an unknown id and the reserved ones with 404 NOT_FOUND")
        void shouldAnswerAnUnknownId(String profile) {
            try (var client = start(profile)) {
                for (String catalog : CATALOGS) {
                    for (String id : List.of("no-such-entry", "new")) {
                        var response = client.get(CATALOG + catalog + "/" + id);
                        assertAll(profile + " " + catalog + "/" + id,
                                () -> assertEquals(404, response.statusCode()),
                                () -> assertEquals("NOT_FOUND", json(response).path("outcome").asText()));
                    }
                }
            }
        }

        @Test
        @DisplayName("hold the history of an entry newest first: create always, save for the Payment API and the Identity Provider, retire for a retired one")
        void shouldKeepTheHistory() {
            try (var client = start("workshop")) {
                var pay = get(client, CATALOG + "service/payment-api");
                var provider = get(client, CATALOG + "service/identity-provider");
                var ledger = get(client, CATALOG + "service/ledger");
                var legacy = get(client, CATALOG + "team/legacy-billing");
                var team = get(client, CATALOG + "team/payments");
                List<String> payKinds = new ArrayList<>();
                pay.path("history").forEach(line -> payKinds.add(line.path("kind").asText()));
                assertAll(
                        () -> assertEquals(List.of("save", "create"), payKinds),
                        () -> assertEquals("2026-10-02T09:12:00Z", pay.path("at").asText()),
                        () -> assertEquals("2026-02-11T13:40:00Z", pay.path("history").get(1).path("at").asText()),
                        () -> assertEquals("save", provider.path("history").get(0).path("kind").asText()),
                        () -> assertEquals("retire", ledger.path("history").get(0).path("kind").asText()),
                        () -> assertEquals("retire", legacy.path("history").get(0).path("kind").asText()),
                        () -> assertEquals("catalogs/team/payments", legacy.path("value").path("parent").asText()),
                        () -> assertEquals(1, team.path("history").size()));
            }
        }
    }

    @Nested
    @DisplayName("the declared catalogs, the read-only and the tag catalog (rest-api.adoc, Declared Catalogs and Their Display)")
    class Declared {

        /** The closed set of colour names of doc/concepts/choices-and-catalogs.adoc. */
        private static final List<String> COLOURS = List.of("grey", "blue", "orange", "green", "yellow", "pink");
        private static final Pattern ICON = Pattern.compile("[a-z]+(?:-[a-z]+)+");

        private static Map<String, JsonNode> byId(JsonNode declared) {
            Map<String, JsonNode> catalogs = new LinkedHashMap<>();
            declared.path("catalogs").forEach(catalog -> catalogs.put(catalog.path("id").asText(), catalog));
            return catalogs;
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("list the thirteen catalogs in the declared order, each with a descriptor in English and German")
        void shouldListTheDeclaredCatalogs(String profile) {
            try (var client = start(profile)) {
                var response = client.get(CATALOGS_PATH);
                var catalogs = byId(json(response));
                assertAll(profile,
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals(List.of("team", "role", "service", "system", "external", "external-party-type",
                                "company", SKILL, TOPIC, "data-class", "incident-severity", "response-action",
                                "notification-channel", "root-cause-category"), new ArrayList<>(catalogs.keySet())),
                        () -> assertEquals(Set.copyOf(CATALOGS), catalogs.keySet()));
                catalogs.forEach((id, catalog) -> {
                    var descriptor = catalog.path("descriptor");
                    assertAll(profile + " " + id,
                            () -> assertFalse(descriptor.path("name").path("en").asText().isBlank()),
                            () -> assertFalse(descriptor.path("name").path("de").asText().isBlank()),
                            () -> assertFalse(descriptor.path("description").path("en").asText().isBlank()),
                            () -> assertFalse(descriptor.path("description").path("de").asText().isBlank()),
                            () -> assertTrue(COLOURS.contains(descriptor.path("color").asText()), descriptor.toString()),
                            () -> assertTrue(ICON.matcher(descriptor.path("icon").asText()).matches(), descriptor.toString()),
                            () -> assertTrue(catalog.path("readOnly").isBoolean()),
                            () -> assertTrue(catalog.has("tailoredIn")),
                            () -> assertTrue(catalog.has("tag")));
                });
            }
        }

        @Test
        @DisplayName("name the sources: team and role of the library, the four read-only catalogs of the incident reports, the rest of the application")
        void shouldNameTheSources() {
            try (var client = start("workshop")) {
                Map<String, String> sources = new LinkedHashMap<>();
                byId(get(client, CATALOGS_PATH)).forEach((id, catalog) -> sources.put(id, catalog.path("source").asText()));
                assertEquals(Map.ofEntries(Map.entry("team", "library"), Map.entry("role", "library"),
                        Map.entry("service", "application"), Map.entry("system", "application"),
                        Map.entry("external", "application"), Map.entry(EXTERNAL_PARTY_TYPE, "application"),
                        Map.entry("company", "application"), Map.entry(SKILL, "application"),
                        Map.entry(TOPIC, "application"),
                        Map.entry("data-class", "application"),
                        Map.entry("incident-severity", "category:incident-reports"),
                        Map.entry("response-action", "category:incident-reports"),
                        Map.entry(NOTIFICATION_CHANNEL, "category:incident-reports"),
                        Map.entry("root-cause-category", "category:incident-reports")), sources);
            }
        }

        @Test
        @DisplayName("mark incident-severity, response-action, notification-channel and root-cause-category read-only, tailored in the incident reports, and every other catalog writable")
        void shouldMarkTheReadOnlyCatalogs() {
            try (var client = start("workshop")) {
                var catalogs = byId(get(client, CATALOGS_PATH));
                assertAll(
                        () -> assertEquals(Set.copyOf(READ_ONLY), Set.of("incident-severity", "response-action",
                                NOTIFICATION_CHANNEL, "root-cause-category")),
                        () -> catalogs.forEach((id, catalog) -> {
                            if (READ_ONLY.contains(id)) {
                                assertAll(id,
                                        () -> assertTrue(catalog.path("readOnly").asBoolean()),
                                        () -> assertEquals("incident-reports", catalog.path("tailoredIn").asText()),
                                        () -> assertTrue(catalog.path("tag").isNull()));
                            } else {
                                assertAll(id,
                                        () -> assertFalse(catalog.path("readOnly").asBoolean(true)),
                                        () -> assertTrue(catalog.path("tailoredIn").isNull()));
                            }
                        }));
            }
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("declare notification-channel exactly once, and no catalog twice")
        void shouldDeclareEveryCatalogOnce(String profile) {
            try (var client = start(profile)) {
                List<String> declared = ids(get(client, CATALOGS_PATH).path("catalogs"));
                assertAll(profile,
                        () -> assertEquals(1, declared.stream().filter(NOTIFICATION_CHANNEL::equals).count(), declared.toString()),
                        () -> assertEquals(declared.size(), Set.copyOf(declared).size(), declared.toString()));
            }
        }

        @Test
        @DisplayName("declare external-party-type as an editable catalog of the application: writable, tailored nowhere, no tag")
        void shouldDeclareTheKindsOfExternalPartiesAsEditable() {
            try (var client = start("workshop")) {
                var declared = byId(get(client, CATALOGS_PATH)).get(EXTERNAL_PARTY_TYPE);
                assertAll(
                        () -> assertFalse(declared.path("readOnly").asBoolean(true)),
                        () -> assertEquals("application", declared.path("source").asText()),
                        () -> assertTrue(declared.path("tailoredIn").isNull()),
                        () -> assertTrue(declared.path("tag").isNull()),
                        () -> assertTrue(WRITABLE.contains(EXTERNAL_PARTY_TYPE), WRITABLE.toString()),
                        () -> assertFalse(READ_ONLY.contains(EXTERNAL_PARTY_TYPE), READ_ONLY.toString()),
                        () -> assertEquals(List.of("supplier", "provider", "other"),
                                ids(get(client, CATALOG + EXTERNAL_PARTY_TYPE).path("entries"))));
            }
        }

        @Test
        @DisplayName("hold the read-only and the writable catalogs of the tests equal to what the declaration says")
        void shouldPartitionTheCatalogsAsTheDeclarationDoes() {
            try (var client = start("workshop")) {
                Set<String> readOnly = new TreeSet<>();
                Set<String> writable = new TreeSet<>();
                byId(get(client, CATALOGS_PATH)).forEach((id, catalog) -> {
                    if (catalog.path("readOnly").asBoolean()) {
                        readOnly.add(id);
                    } else {
                        writable.add(id);
                    }
                });
                assertAll(
                        () -> assertEquals(Set.copyOf(READ_ONLY), readOnly),
                        () -> assertEquals(Set.copyOf(WRITABLE), writable));
            }
        }

        @Test
        @DisplayName("give company the tag block of persons and documents, one each, skill that of persons, topic that of documents, many each, and no other catalog a tag")
        void shouldTagTheCompaniesTheSkillsAndTheTopics() {
            try (var client = start("workshop")) {
                var catalogs = byId(get(client, CATALOGS_PATH));
                var company = catalogs.get(TAGGED).path("tag");
                var skill = catalogs.get(SKILL).path("tag");
                var topic = catalogs.get(TOPIC).path("tag");
                assertAll(
                        () -> assertEquals(List.of("persons", "documents"), texts(company.path("appliesTo"))),
                        () -> assertEquals("one", company.path("cardinality").asText()),
                        () -> assertEquals(List.of("persons"), texts(skill.path("appliesTo"))),
                        () -> assertEquals("many", skill.path("cardinality").asText()),
                        () -> assertEquals(List.of("gip", "google", "amazon"), ids(get(client, CATALOG + TAGGED).path("entries"))),
                        () -> assertEquals(List.of("documents"), texts(topic.path("appliesTo"))),
                        () -> assertEquals("many", topic.path("cardinality").asText()),
                        () -> assertEquals(List.of("key-management", "retention", "supplier", "paper-archive"),
                                ids(get(client, CATALOG + TOPIC).path("entries"))),
                        () -> catalogs.forEach((id, catalog) -> {
                            if (!TAGGED.equals(id) && !SKILL.equals(id) && !TOPIC.equals(id)) {
                                assertTrue(catalog.path("tag").isNull(), id);
                            }
                        }));
            }
        }

        @ParameterizedTest
        @MethodSource("de.cuioss.notary.audit.mock.DirectoryAndCatalogsTest#lensProfiles")
        @DisplayName("answer the entries of skill with their descriptors in English and German, an icon and a colour, trainee retired")
        void shouldServeTheSkills(String profile) {
            try (var client = start(profile)) {
                var entries = get(client, CATALOG + SKILL).path("entries");
                assertEquals(List.of("threat-modelling", "secure-coding", "incident-response", "trainee"), ids(entries),
                        profile);
                entries.forEach(entry -> assertAll(profile + " " + entry.path("id").asText(),
                        () -> assertFalse(entry.path("name").path("en").asText().isBlank()),
                        () -> assertFalse(entry.path("name").path("de").asText().isBlank()),
                        () -> assertFalse(entry.path("description").path("en").asText().isBlank()),
                        () -> assertFalse(entry.path("description").path("de").asText().isBlank()),
                        () -> assertTrue(ICON.matcher(entry.path("icon").asText()).matches(), entry.toString()),
                        () -> assertTrue(COLOURS.contains(entry.path("color").asText()), entry.toString()),
                        () -> assertEquals("trainee".equals(entry.path("id").asText()),
                                entry.path("retired").asBoolean())));
            }
        }

        @Test
        @DisplayName("list the five notification channels of the concept")
        void shouldListTheNotificationChannels() {
            try (var client = start("workshop")) {
                assertEquals(List.of("reporting-portal", "email", "phone", "post", "other"),
                        ids(get(client, CATALOG + NOTIFICATION_CHANNEL).path("entries")));
            }
        }

        @Test
        @DisplayName("list the entries of the three further read-only catalogs of the incident reports")
        void shouldListTheEntriesOfTheModuleCatalogs() {
            try (var client = start("workshop")) {
                assertAll(
                        () -> assertEquals(List.of("low", "medium", "high", "critical"),
                                ids(get(client, CATALOG + "incident-severity").path("entries"))),
                        () -> assertEquals(List.of("containment", "recovery", "other"),
                                ids(get(client, CATALOG + "response-action").path("entries"))),
                        () -> assertEquals(List.of("configuration", "software-defect", "process", "access-control",
                                        "third-party", "other"),
                                ids(get(client, CATALOG + "root-cause-category").path("entries"))));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"company", "skill", "topic", "data-class", "notification-channel", "incident-severity",
                "response-action",
                "root-cause-category", "external-party-type"})
        @DisplayName("carry the descriptor and readOnly of the catalog in its list, as the declared list holds them")
        void shouldCarryTheCatalogInItsList(String catalog) {
            try (var client = start("workshop")) {
                var declared = byId(get(client, CATALOGS_PATH)).get(catalog);
                var list = get(client, CATALOG + catalog);
                assertAll(catalog,
                        () -> assertEquals(catalog, list.path("catalog").asText()),
                        () -> assertEquals(declared.path("descriptor"), list.path("descriptor")),
                        () -> assertEquals(declared.path("readOnly"), list.path("readOnly")));
                list.path("entries").forEach(entry -> assertAll(catalog + "/" + entry.path("id").asText(),
                        () -> assertFalse(entry.path("name").path("en").asText().isBlank()),
                        () -> assertFalse(entry.path("name").path("de").asText().isBlank()),
                        () -> assertTrue(COLOURS.contains(entry.path("color").asText()), entry.toString())));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"empty", "degraded", "local", "release", "category-admin"})
        @DisplayName("answer the declared list in every profile that serves a catalog, as workshop does")
        void shouldServeTheDeclaredListInTheOtherProfiles(String profile) {
            // The profile local signs in through the form login of its local user, every other one through the emulated login.
            try (var workshop = start("workshop");
                 var client = "local".equals(profile)
                         ? MockClient.start(profile).loginLocal("alex", "local-password") : start(profile)) {
                assertEquals(get(workshop, CATALOGS_PATH), get(client, CATALOGS_PATH), profile);
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"catalog-admin", "catalog-admin#git-unavailable"})
        @DisplayName("refuse the create, the change and the retirement in each of the four read-only catalogs with 409 READ_ONLY")
        void shouldRefuseTheWritesOfTheReadOnlyCatalogs(String reference) {
            try (var client = start(reference)) {
                String state = stateOf(client);
                for (String catalog : READ_ONLY) {
                    String entry = READ_ONLY_ENTRIES.get(catalog);
                    for (String[] write : List.of(new String[]{"POST", CATALOG + catalog},
                            new String[]{"PUT", CATALOG + catalog + "/" + entry},
                            new String[]{"POST", CATALOG + catalog + "/" + entry + "/retirement"})) {
                        var response = client.change(write[0], write[1], "{}");
                        assertAll(reference + " " + write[0] + " " + write[1],
                                () -> assertEquals(409, response.statusCode()),
                                () -> assertEquals("READ_ONLY", json(response).path("outcome").asText()),
                                () -> assertEquals("incident-reports", json(response).path("tailoredIn").asText()));
                    }
                    assertEquals(200, client.get(CATALOG + catalog + "/" + entry).statusCode(), reference + " " + catalog);
                }
                assertEquals(state, stateOf(client), reference);
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"catalog-admin", "catalog-admin#git-unavailable"})
        @DisplayName("let external-party-type take the create, the change and the retirement like any other organisation catalog, and refuse them with 503 only while the Git server is down")
        void shouldWriteTheKindsOfExternalParties(String reference) {
            try (var client = start(reference)) {
                boolean down = reference.endsWith("git-unavailable");
                var create = client.change("POST", CATALOG + EXTERNAL_PARTY_TYPE, "{}");
                var save = client.change("PUT", CATALOG + EXTERNAL_PARTY_TYPE + "/supplier", "{}");
                var retire = client.change("POST", CATALOG + EXTERNAL_PARTY_TYPE + "/other/retirement", null);
                if (down) {
                    assertAll(reference,
                            () -> assertEquals(503, create.statusCode()),
                            () -> assertEquals("GIT_UNAVAILABLE", json(create).path("outcome").asText()),
                            () -> assertEquals(503, save.statusCode()),
                            () -> assertEquals(503, retire.statusCode()));
                } else {
                    assertAll(reference,
                            () -> assertEquals(201, create.statusCode()),
                            () -> assertEquals("CREATED", json(create).path("outcome").asText()),
                            () -> assertEquals("authority", json(create).path("id").asText()),
                            () -> assertEquals("/catalogs/external-party-type/authority", json(create).path("address").asText()),
                            () -> assertEquals(200, save.statusCode()),
                            () -> assertEquals("SAVED", json(save).path("outcome").asText()),
                            () -> assertEquals(200, retire.statusCode()),
                            () -> assertEquals("RETIRED", json(retire).path("outcome").asText()));
                }
            }
        }

        @Test
        @DisplayName("let catalog-admin create, change and retire a company like an entry of any other organisation catalog")
        void shouldWriteTheCompanies() {
            try (var client = start("catalog-admin")) {
                var create = client.change("POST", CATALOG + TAGGED, "{}");
                var save = client.change("PUT", CATALOG + TAGGED + "/google", "{}");
                var retire = client.change("POST", CATALOG + TAGGED + "/amazon/retirement", null);
                assertAll(
                        () -> assertEquals(201, create.statusCode()),
                        () -> assertEquals("CREATED", json(create).path("outcome").asText()),
                        () -> assertEquals("microsoft", json(create).path("id").asText()),
                        () -> assertEquals("SAVED", json(save).path("outcome").asText()),
                        () -> assertEquals("RETIRED", json(retire).path("outcome").asText()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }
    }

    @Nested
    @DisplayName("the effective protection needs of a service")
    class Effective {

        private JsonNode effective(MockClient client, String id) {
            return get(client, CATALOG + "service/" + id).path("effective");
        }

        private List<String> refs(JsonNode effective) {
            List<String> refs = new ArrayList<>();
            effective.path("dependencies").forEach(dependency -> refs.add(dependency.path("ref").asText()
                    + "(" + dependency.path("depth").asInt() + ")"));
            return refs;
        }

        @Test
        @DisplayName("payment-api: very-high confidentiality by the customer database, very-high integrity by the identity provider, high availability by itself")
        void shouldComputePaymentApi() {
            try (var client = start("workshop")) {
                var effective = effective(client, "payment-api");
                var needs = effective.path("protectionNeeds");
                var decided = effective.path("decidedBy");
                var deep = effective.path("dependencies").get(3);
                assertAll(
                        () -> assertEquals("very-high", needs.path("confidentiality").asText()),
                        () -> assertEquals("very-high", needs.path("integrity").asText()),
                        () -> assertEquals("high", needs.path("availability").asText()),
                        () -> assertEquals("catalogs/service/customer-db", decided.path("confidentiality").asText()),
                        () -> assertEquals("catalogs/service/identity-provider", decided.path("integrity").asText()),
                        () -> assertEquals("catalogs/service/payment-api", decided.path("availability").asText()),
                        () -> assertEquals(List.of("catalogs/external/psp-provider(1)", "catalogs/service/customer-db(1)",
                                "catalogs/service/identity-provider(1)", "catalogs/external/cloud-hosting(2)"), refs(effective)),
                        () -> assertEquals("catalogs/service/customer-db", deep.path("via").asText()),
                        () -> assertEquals("Cloud hosting", deep.path("name").asText()),
                        () -> assertTrue(effective.path("cycle").isNull()),
                        () -> assertFalse(effective.path("dependencies").get(0).path("counts").asBoolean()),
                        () -> assertTrue(effective.path("dependencies").get(0).path("protectionNeeds").isNull()),
                        () -> assertTrue(effective.path("dependencies").get(1).path("counts").asBoolean()),
                        () -> assertEquals("very-high", effective.path("dependencies").get(1).path("protectionNeeds")
                                .path("confidentiality").asText()),
                        () -> assertEquals("catalogs/service/payment-api", effective.path("dependencies").get(1).path("via").asText()));
            }
        }

        @Test
        @DisplayName("customer-portal: very-high confidentiality and integrity by the identity provider, high availability by itself")
        void shouldComputeCustomerPortal() {
            try (var client = start("workshop")) {
                var effective = effective(client, "customer-portal");
                assertAll(
                        () -> assertEquals("very-high", effective.path("protectionNeeds").path("confidentiality").asText()),
                        () -> assertEquals("very-high", effective.path("protectionNeeds").path("integrity").asText()),
                        () -> assertEquals("high", effective.path("protectionNeeds").path("availability").asText()),
                        () -> assertEquals("catalogs/service/identity-provider", effective.path("decidedBy").path("confidentiality").asText()),
                        () -> assertEquals("catalogs/service/identity-provider", effective.path("decidedBy").path("integrity").asText()),
                        () -> assertEquals("catalogs/service/customer-portal", effective.path("decidedBy").path("availability").asText()),
                        () -> assertEquals(List.of("catalogs/service/identity-provider(1)", "catalogs/service/payment-api(1)",
                                        "catalogs/external/cloud-hosting(2)", "catalogs/external/psp-provider(2)", "catalogs/service/customer-db(2)"),
                                refs(effective)),
                        () -> assertTrue(effective.path("cycle").isNull()));
            }
        }

        @Test
        @DisplayName("identity-provider: decided by itself, one dependency")
        void shouldComputeIdentityProvider() {
            try (var client = start("workshop")) {
                var effective = effective(client, "identity-provider");
                assertAll(
                        () -> assertEquals("very-high", effective.path("protectionNeeds").path("confidentiality").asText()),
                        () -> assertEquals("very-high", effective.path("protectionNeeds").path("integrity").asText()),
                        () -> assertEquals("high", effective.path("protectionNeeds").path("availability").asText()),
                        () -> assertEquals(List.of("catalogs/service/identity-provider", "catalogs/service/identity-provider",
                                        "catalogs/service/identity-provider"),
                                List.of(effective.path("decidedBy").path("confidentiality").asText(),
                                        effective.path("decidedBy").path("integrity").asText(),
                                        effective.path("decidedBy").path("availability").asText())),
                        () -> assertEquals(List.of("catalogs/external/cloud-hosting(1)"), refs(effective)));
            }
        }

        @Test
        @DisplayName("reporting: all normal by itself, the retired ledger does not count, and the cycle with the scheduler")
        void shouldComputeReporting() {
            try (var client = start("workshop")) {
                var effective = effective(client, "reporting");
                var ledger = effective.path("dependencies").get(0);
                assertAll(
                        () -> assertEquals("normal", effective.path("protectionNeeds").path("confidentiality").asText()),
                        () -> assertEquals("normal", effective.path("protectionNeeds").path("integrity").asText()),
                        () -> assertEquals("normal", effective.path("protectionNeeds").path("availability").asText()),
                        () -> assertEquals("catalogs/service/reporting", effective.path("decidedBy").path("integrity").asText()),
                        () -> assertEquals(List.of("catalogs/service/ledger(1)", "catalogs/service/report-scheduler(1)"), refs(effective)),
                        () -> assertTrue(ledger.path("retired").asBoolean()),
                        () -> assertFalse(ledger.path("counts").asBoolean()),
                        () -> assertEquals("high", ledger.path("protectionNeeds").path("confidentiality").asText()),
                        () -> assertEquals("very-high", ledger.path("protectionNeeds").path("integrity").asText()),
                        () -> assertEquals("normal", ledger.path("protectionNeeds").path("availability").asText()),
                        () -> assertEquals(List.of("catalogs/service/reporting", "catalogs/service/report-scheduler"),
                                texts(effective.path("cycle"))),
                        () -> assertEquals(List.of("catalogs/service/report-scheduler", "catalogs/service/reporting"),
                                texts(effective(client, "report-scheduler").path("cycle"))));
            }
        }

        @Test
        @DisplayName("notification-gateway: all normal by itself, one dependency, in catalog-admin and read as created")
        void shouldComputeNotificationGateway() {
            try (var client = start("catalog-admin")) {
                var effective = effective(client, "notification-gateway");
                assertAll(
                        () -> assertEquals("normal", effective.path("protectionNeeds").path("availability").asText()),
                        () -> assertEquals("catalogs/service/notification-gateway", effective.path("decidedBy").path("availability").asText()),
                        () -> assertEquals(List.of("catalogs/service/notification-service(1)"), refs(effective)),
                        () -> assertTrue(effective.path("cycle").isNull()));
            }
        }

        @Test
        @DisplayName("gives a retired service the effective needs it has as an entry of its own, and no other catalog any")
        void shouldKeepTheRetiredOnesOutOfTheMaximum() {
            try (var client = start("workshop")) {
                var ledger = effective(client, "ledger");
                assertAll(
                        () -> assertEquals("high", ledger.path("protectionNeeds").path("confidentiality").asText()),
                        () -> assertEquals("very-high", ledger.path("protectionNeeds").path("integrity").asText()),
                        () -> assertEquals(0, ledger.path("dependencies").size()),
                        () -> assertTrue(get(client, CATALOG + "system/webshop").path("effective").isNull()),
                        () -> assertTrue(get(client, CATALOG + "external/psp-provider").path("effective").isNull()));
            }
        }
    }

    @Nested
    @DisplayName("the writes of a user without the right administer-catalogs")
    class WithoutTheRight {

        private static final Pattern TEMPLATE_SEGMENT = Pattern.compile("\\{[^}]+}");

        /**
         * The writes that require {@code administer-catalogs}, read from the routes of the scenario and the links and
         * routes of its start state; a path template gets a sample id, as the refusal comes before any route.
         */
        private static List<String[]> protectedWrites(String profile) {
            var reference = REGISTRY.resolve(profile).orElseThrow();
            var scenario = reference.scenario();
            var start = scenario.state(reference.state()).orElseThrow();
            Map<String, Route> routes = new LinkedHashMap<>(scenario.routes());
            routes.putAll(start.routes());
            List<String[]> writes = new ArrayList<>();
            routes.forEach((key, route) -> {
                if (!key.startsWith("GET ") && needsTheRight(route.requires())) {
                    int space = key.indexOf(' ');
                    writes.add(new String[]{key.substring(0, space),
                            TEMPLATE_SEGMENT.matcher(key.substring(space + 1)).replaceAll("sample-id")});
                }
            });
            start.links().values().forEach(link -> {
                if (!"GET".equals(link.method()) && needsTheRight(link.requires())) {
                    writes.add(new String[]{link.method(), TEMPLATE_SEGMENT.matcher(link.path()).replaceAll("sample-id")});
                }
            });
            return writes;
        }

        private static boolean needsTheRight(@Nullable Requirement requires) {
            return requires != null && "administer-catalogs".equals(requires.action());
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("answer 403 FORBIDDEN before any route, and the reads stay 200")
        void shouldRefuseEveryWrite(String profile) {
            try (var client = start(profile)) {
                var writes = protectedWrites(profile);
                assertFalse(writes.isEmpty(), profile + " declares no protected write");
                for (String[] write : writes) {
                    var response = client.change(write[0], write[1], "{}");
                    assertAll(profile + " " + write[0] + " " + write[1],
                            () -> assertEquals(403, response.statusCode()),
                            () -> assertEquals("FORBIDDEN", json(response).path("outcome").asText()));
                }
                assertAll(profile,
                        () -> assertEquals(200, client.get(CATALOG + "service").statusCode()),
                        () -> assertEquals(200, client.get(CATALOG + "service/payment-api").statusCode()),
                        () -> assertEquals(200, client.get(DIRECTORY + "persons").statusCode()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("keep the right out of the session of workshop and read-only, and in the one of catalog-admin and empty")
        void shouldHoldTheRightOnlyWhereItIsGranted() {
            for (var expectation : Map.of("workshop", false, "read-only", false, "catalog-admin", true, "empty", true).entrySet()) {
                try (var client = start(expectation.getKey())) {
                    boolean held = false;
                    for (var right : get(client, "/api/v1/session").path("rights")) {
                        if ("directory".equals(right.path("repository").asText())
                                && texts(right.path("actions")).contains("administer-catalogs")) {
                            held = true;
                        }
                    }
                    assertEquals(expectation.getValue(), held, expectation.getKey());
                }
            }
        }
    }

    @Nested
    @DisplayName("the persons of the directory")
    class Persons {

        @Test
        @DisplayName("workshop and read-only keep their five persons; catalog-admin lists eight, three of them unbound")
        void shouldListThePersons() {
            try (var admin = start("catalog-admin"); var workshop = start("workshop")) {
                var persons = get(admin, DIRECTORY + "persons");
                List<String> unbound = new ArrayList<>();
                persons.path("persons").forEach(person -> {
                    if ("unbound".equals(person.path("state").asText())) {
                        unbound.add(person.path("pseudonym").asText());
                    }
                });
                assertAll(
                        () -> assertEquals(5, get(workshop, DIRECTORY + "persons").path("persons").size()),
                        () -> assertEquals(List.of(PersonIds.ALEX_EXAMPLE, PersonIds.JORDAN_WEBER, PersonIds.LEA_BRANDT,
                                PersonIds.MIRA_HAAS, PersonIds.SAM_OKAFOR, PersonIds.NOOR_HADDAD,
                                PersonIds.PRIYA_RAMAN, PersonIds.TOMAS_FERREIRA), pseudonyms(persons)),
                        () -> assertEquals(List.of(PersonIds.MIRA_HAAS, PersonIds.PRIYA_RAMAN, PersonIds.TOMAS_FERREIRA), unbound),
                        () -> assertFalse(persons.path("truncated").asBoolean(true)),
                        () -> assertEquals("catalogs/team/security-office", persons.path("persons").get(5).path("memberships")
                                .get(0).path("team").asText()),
                        () -> assertEquals("catalogs/role/ciso", persons.path("persons").get(5).path("memberships").get(0)
                                .path("role").asText()));
            }
        }

        private List<String> pseudonyms(JsonNode persons) {
            List<String> pseudonyms = new ArrayList<>();
            persons.path("persons").forEach(person -> pseudonyms.add(person.path("pseudonym").asText()));
            return pseudonyms;
        }

        @Test
        @DisplayName("keep every listed person equal to its read in catalog-admin")
        void shouldKeepTheListAndTheReadsConsistent() {
            try (var client = start("catalog-admin")) {
                for (var entry : get(client, DIRECTORY + "persons").path("persons")) {
                    var person = get(client, DIRECTORY + "persons/" + entry.path("pseudonym").asText());
                    assertAll(entry.path("pseudonym").asText(),
                            () -> assertEquals(entry.path("name"), person.path("name")),
                            () -> assertEquals(entry.path("state"), person.path("state")),
                            () -> assertEquals(entry.path("memberships"), person.path("memberships")),
                            () -> assertEquals(entry.path("tags"), person.path("tags")));
                }
            }
        }

        @Test
        @DisplayName("keep the tags of every person of the large directory that has a read equal to the tags of its row")
        void shouldKeepTheTagsOfTheLargeListAndTheReadsConsistent() throws Exception {
            var directory = ScenarioRegistry.readDataFile(CLASS_LOADER, "directory-persons-large.json").orElseThrow();
            try (var client = start("workshop#large-directory")) {
                List<String> compared = new ArrayList<>();
                for (var row : MockClient.MAPPER.readTree(directory).path("persons")) {
                    String pseudonym = row.path("pseudonym").asText();
                    var response = client.get(DIRECTORY + "persons/" + pseudonym);
                    if (response.statusCode() == 200) {
                        compared.add(pseudonym);
                        // A person who holds no tag has none in the row and an empty list in the read.
                        assertEquals(texts(json(response).path("tags")), texts(row.path("tags")), pseudonym);
                    }
                }
                // The persons with a read of their own are the ones the large directory shares with the base list.
                assertTrue(compared.containsAll(List.of(PersonIds.ALEX_EXAMPLE, PersonIds.JORDAN_WEBER, PersonIds.LEA_BRANDT, PersonIds.MIRA_HAAS)),
                        compared.toString());
            }
        }

        @Test
        @DisplayName("carry the tags of a person in the row and in the read: Alex Example with gip and threat modelling")
        void shouldCarryTheTagsOfAPerson() {
            try (var client = start("workshop")) {
                var row = get(client, DIRECTORY + "persons").path("persons").get(0);
                var person = get(client, DIRECTORY + "persons/" + PersonIds.ALEX_EXAMPLE);
                assertAll(
                        () -> assertEquals(PersonIds.ALEX_EXAMPLE, row.path("pseudonym").asText()),
                        () -> assertEquals(List.of("catalogs/company/gip", "catalogs/skill/threat-modelling"), texts(row.path("tags"))),
                        () -> assertEquals(row.path("tags"), person.path("tags")));
            }
        }

        @Test
        @DisplayName("persons-tags-invalid: the prefill answers 422 with REFERENCE_NOT_FOUND at the first tag of the first person")
        void shouldRefuseAnUnknownTagOfAPrefilledPerson() {
            try (var client = start("catalog-admin#persons-tags-invalid")) {
                var response = client.change("POST", DIRECTORY + "persons", "{}");
                var errors = json(response).path("errors");
                assertAll(
                        () -> assertEquals(422, response.statusCode()),
                        () -> assertEquals("VALIDATION", json(response).path("outcome").asText()),
                        () -> assertEquals(1, errors.size()),
                        () -> assertEquals("/persons/0/tags/0", errors.get(0).path("pointer").asText()),
                        () -> assertEquals("REFERENCE_NOT_FOUND", errors.get(0).path("code").asText()),
                        () -> assertEquals(8, get(client, DIRECTORY + "persons").path("persons").size()));
            }
        }

        @Test
        @DisplayName("read the five new persons, and still the old ones and the unknown one in catalog-admin")
        void shouldReadThePersons() {
            try (var client = start("catalog-admin")) {
                for (String pseudonym : List.of(PersonIds.NOOR_HADDAD, PersonIds.PRIYA_RAMAN, PersonIds.TOMAS_FERREIRA,
                        PersonIds.NADIA_KOVAC, PersonIds.OMAR_HADDAD, PersonIds.ALEX_EXAMPLE,
                        PersonIds.JORDAN_WEBER, PersonIds.LEA_BRANDT, PersonIds.SAM_OKAFOR, PersonIds.MIRA_HAAS, PersonIds.FORMER_PERSON)) {
                    assertEquals(pseudonym, get(client, DIRECTORY + "persons/" + pseudonym).path("pseudonym").asText());
                }
                assertAll(
                        () -> assertEquals("Priya Raman", get(client, DIRECTORY + "persons/" + PersonIds.PRIYA_RAMAN).path("name").asText()),
                        () -> assertEquals("catalogs/team/identity", get(client, DIRECTORY + "persons/" + PersonIds.TOMAS_FERREIRA).path("memberships")
                                .get(0).path("team").asText()),
                        () -> assertEquals("unbound", get(client, DIRECTORY + "persons/" + PersonIds.NADIA_KOVAC).path("state").asText()),
                        () -> assertTrue(get(client, DIRECTORY + "persons/" + PersonIds.OMAR_HADDAD).path("erasedOn").isNull()),
                        () -> assertEquals(404, client.get(DIRECTORY + "persons/" + PersonIds.UNKNOWN_PERSON).statusCode()));
            }
        }

        @Test
        @DisplayName("prefill: 201 with the two persons, and the table lists them after the link moved to persons-added")
        void shouldPrefillPersons() {
            try (var client = start("catalog-admin")) {
                var response = client.change("POST", DIRECTORY + "persons", "{\"persons\": []}");
                var created = json(response);
                var table = get(client, DIRECTORY + "persons").path("persons");
                assertAll(
                        () -> assertEquals(201, response.statusCode()),
                        () -> assertEquals("CREATED", created.path("outcome").asText()),
                        () -> assertEquals(List.of(PersonIds.NADIA_KOVAC, PersonIds.OMAR_HADDAD), List.of(
                                created.path("persons").get(0).path("pseudonym").asText(),
                                created.path("persons").get(1).path("pseudonym").asText())),
                        () -> assertEquals("Nadia Kovac", created.path("persons").get(0).path("name").asText()),
                        () -> assertEquals("unbound", created.path("persons").get(1).path("state").asText()),
                        () -> assertEquals("catalogs/team/mobile", created.path("persons").get(1).path("memberships").get(0)
                                .path("team").asText()),
                        () -> assertEquals("persons-added", stateOf(client)),
                        () -> assertEquals(10, table.size()),
                        () -> assertEquals(PersonIds.NADIA_KOVAC, table.get(8).path("pseudonym").asText()),
                        () -> assertEquals(PersonIds.OMAR_HADDAD, table.get(9).path("pseudonym").asText()));
            }
        }

        @Test
        @DisplayName("erase: 200 with the pseudonym and the date, then the table lacks Jordan Weber and the read is a former person")
        void shouldErasePerson() {
            try (var client = start("catalog-admin")) {
                var response = client.change("POST", DIRECTORY + "erasures", "{\"pseudonym\":\"" + PersonIds.JORDAN_WEBER + "\"}");
                var former = get(client, DIRECTORY + "persons/" + PersonIds.JORDAN_WEBER);
                var table = get(client, DIRECTORY + "persons").path("persons");
                var pseudonyms = new ArrayList<String>();
                table.forEach(person -> pseudonyms.add(person.path("pseudonym").asText()));
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("ERASED", json(response).path("outcome").asText()),
                        () -> assertEquals(PersonIds.JORDAN_WEBER, json(response).path("pseudonym").asText()),
                        () -> assertEquals("2026-11-26", json(response).path("erasedOn").asText()),
                        () -> assertEquals("person-erased", stateOf(client)),
                        () -> assertEquals(7, table.size()),
                        () -> assertFalse(pseudonyms.contains(PersonIds.JORDAN_WEBER)),
                        () -> assertEquals("former", former.path("state").asText()),
                        () -> assertTrue(former.path("name").isNull()),
                        () -> assertEquals("2026-11-26", former.path("erasedOn").asText()),
                        () -> assertEquals("catalogs/role/developer", former.path("memberships").get(0).path("role").asText()));
            }
        }

        @Test
        @DisplayName("erase-managed-by-source: the erasure and the prefill answer 409 MANAGED_BY_SOURCE and change nothing")
        void shouldRefuseWhenManagedBySource() {
            try (var client = start("catalog-admin#erase-managed-by-source")) {
                var erase = client.change("POST", DIRECTORY + "erasures", "{\"pseudonym\":\"" + PersonIds.JORDAN_WEBER + "\"}");
                var prefill = client.change("POST", DIRECTORY + "persons", "{}");
                assertAll(
                        () -> assertEquals(409, erase.statusCode()),
                        () -> assertEquals("MANAGED_BY_SOURCE", json(erase).path("outcome").asText()),
                        () -> assertEquals("managed-by-source", json(erase).path("type").asText()),
                        () -> assertEquals(409, prefill.statusCode()),
                        () -> assertEquals("MANAGED_BY_SOURCE", json(prefill).path("outcome").asText()),
                        () -> assertEquals("erase-managed-by-source", stateOf(client)),
                        () -> assertEquals(8, get(client, DIRECTORY + "persons").path("persons").size()));
            }
        }

        @Test
        @DisplayName("persons-invalid: the prefill answers 422 with the pointer into the second person")
        void shouldRefuseInvalidPersons() {
            try (var client = start("catalog-admin#persons-invalid")) {
                var response = client.change("POST", DIRECTORY + "persons", "{}");
                var error = json(response).path("errors").get(0);
                assertAll(
                        () -> assertEquals(422, response.statusCode()),
                        () -> assertEquals("VALIDATION", json(response).path("outcome").asText()),
                        () -> assertEquals("/persons/1/memberships/0/team", error.path("pointer").asText()),
                        () -> assertEquals("REFERENCE_NOT_FOUND", error.path("code").asText()),
                        () -> assertEquals(8, get(client, DIRECTORY + "persons").path("persons").size()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only", "catalog-admin", "workshop#large-directory"})
        @DisplayName("give every listed person initials of their own: 2 to 6 letters A-Z that no other person of the list holds")
        void shouldCarryTheInitials(String reference) {
            try (var client = start(reference)) {
                var persons = get(client, DIRECTORY + "persons").path("persons");
                assertFalse(persons.isEmpty(), reference);
                Set<String> held = new HashSet<>();
                for (var person : persons) {
                    String initials = person.path("initials").asText();
                    assertAll(reference + " " + person.path("name"),
                            () -> assertTrue(initials.matches("[A-Z]{2,6}"), initials),
                            () -> assertTrue(held.add(initials), initials + " is held twice"));
                }
            }
        }

        @Test
        @DisplayName("large-directory: more than 100 persons match, so the list answers 100 and truncated; the base keeps five")
        void shouldTruncateTheLargeDirectory() {
            try (var large = start("workshop#large-directory"); var workshop = start("workshop")) {
                var all = get(large, DIRECTORY + "persons");
                var base = get(workshop, DIRECTORY + "persons");
                assertAll(
                        () -> assertEquals(100, all.path("persons").size()),
                        () -> assertTrue(all.path("truncated").asBoolean()),
                        () -> assertEquals(5, base.path("persons").size()),
                        () -> assertFalse(base.path("truncated").asBoolean(true)));
            }
        }

        @Test
        @DisplayName("large-directory: the team list has three levels, and its parents and retirements agree with the teams of the person list")
        void shouldKeepTheTeamHierarchyConsistent() throws Exception {
            try (var client = start("workshop#large-directory")) {
                Map<String, String> parents = new LinkedHashMap<>();
                Set<String> retired = new TreeSet<>();
                for (var entry : get(client, CATALOG + "team").path("entries")) {
                    parents.put("catalogs/team/" + entry.path("id").asText(), entry.path("parent").asText(""));
                    if (entry.path("retired").asBoolean()) {
                        retired.add("catalogs/team/" + entry.path("id").asText());
                    }
                }
                Map<String, String> dataParents = new LinkedHashMap<>();
                Set<String> dataRetired = new TreeSet<>();
                try (var in = CLASS_LOADER.getResourceAsStream("scenarios/data/directory-persons-large.json")) {
                    for (var team : MockClient.MAPPER.readTree(in).path("teams")) {
                        dataParents.put("catalogs/team/" + team.path("id").asText(), team.path("parent").asText(""));
                        if (team.path("retired").asBoolean()) {
                            dataRetired.add("catalogs/team/" + team.path("id").asText());
                        }
                    }
                }
                int depth = 0;
                for (String team : parents.keySet()) {
                    int level = 1;
                    for (String parent = parents.get(team); !parent.isEmpty(); parent = parents.getOrDefault(parent, "")) {
                        level++;
                    }
                    depth = Math.max(depth, level);
                }
                int levels = depth;
                // Every person ?team=platform lists is a member of Platform or of a team below it.
                List<String> outside = new ArrayList<>();
                for (var person : get(client, DIRECTORY + "persons?team=platform").path("persons")) {
                    boolean below = false;
                    for (var membership : person.path("memberships")) {
                        for (String team = membership.path("team").asText(); !team.isEmpty();
                             team = parents.getOrDefault(team, "")) {
                            below |= "catalogs/team/platform".equals(team);
                        }
                    }
                    if (!below) {
                        outside.add(person.path("name").asText());
                    }
                }
                assertAll(
                        () -> assertEquals(3, levels),
                        () -> assertEquals("catalogs/team/platform", parents.get("catalogs/team/payments")),
                        () -> assertEquals("catalogs/team/payments", parents.get("catalogs/team/checkout")),
                        () -> assertEquals(List.of("catalogs/team/legacy-billing"), List.copyOf(retired)),
                        () -> assertEquals(dataParents, parents),
                        () -> assertEquals(dataRetired, retired),
                        () -> assertEquals(List.of(), outside));
            }
        }

        @Test
        @DisplayName("large-directory: creates the assessment of Web shop as ready does, 201 CREATED and then shop-assessment-created")
        void shouldCreateTheShopAssessmentInTheLargeDirectory() {
            try (var large = start("workshop#large-directory"); var workshop = start("workshop")) {
                var response = large.change("POST", "/api/v1/samm/" + SHOP + "/assessments", "{}");
                var expected = workshop.change("POST", "/api/v1/samm/" + SHOP + "/assessments", "{}");
                assertAll(
                        () -> assertEquals(201, response.statusCode()),
                        () -> assertEquals("CREATED", json(response).path("outcome").asText()),
                        () -> assertEquals("/samm/scope/" + SHOP + "/assessment/" + SHOP_2026_Q4, json(response).path("address").asText()),
                        () -> assertEquals(json(expected), json(response)),
                        () -> assertEquals("shop-assessment-created", stateOf(large)));
            }
        }
    }

    @Nested
    @DisplayName("the profile catalog-admin")
    class CatalogAdmin {

        @Test
        @DisplayName("is Noor Haddad with the right administer-catalogs, a read right on the SAMM assessments, the two expired repositories due, and no primary profile")
        void shouldBeTheAdministrator() {
            try (var client = start("catalog-admin")) {
                var session = get(client, "/api/v1/session");
                var status = get(client, "/api/v1/status");
                List<String> repositories = new ArrayList<>();
                session.path("rights").forEach(right -> repositories.add(right.path("repository").asText() + ":"
                        + String.join(",", texts(right.path("actions")))));
                List<String> up = new ArrayList<>();
                status.path("repositories").forEach(repository -> up.add(repository.path("alias").asText() + ":"
                        + repository.path("fetch").asText()));
                assertAll(
                        () -> assertEquals(PersonIds.NOOR_HADDAD, session.path("user").path("pseudonym").asText()),
                        () -> assertEquals("Noor Haddad", session.path("user").path("name").asText()),
                        () -> assertEquals(List.of("directory:read,edit,approve,administer-catalogs", "samm-assessments:read"),
                                repositories),
                        () -> assertFalse(session.path("firstLoginRequired").asBoolean(true)),
                        () -> assertFalse(session.path("directoryConfirmationDue").asBoolean(true)),
                        () -> assertTrue(up.contains("directory:UP")),
                        () -> assertTrue(up.contains("samm-assessments:UP")),
                        () -> assertFalse(status.path("degraded").asBoolean(true)),
                        () -> assertEquals(2, get(client, "/api/v1/due").path("items").size(), "the two repositories whose retention has ended are due"),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("answers no document request: the profile has no right on a document repository")
        void shouldAnswerNoDocumentRequest() {
            try (var client = start("catalog-admin")) {
                assertAll(
                        () -> assertEquals(404, client.get("/api/v1/documents/test-notes").statusCode()),
                        () -> assertEquals("MOCK_NO_ROUTE", get(client, "/api/v1/documents/test-notes").path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("saves an entry with SAVED, refuses a retired one with 409 RETIRED and retires with RETIRED")
        void shouldSaveAndRetireThroughTheHandler() {
            try (var client = start("catalog-admin")) {
                var save = client.change("PUT", CATALOG + "service/payment-api", "{}");
                var other = client.change("PUT", CATALOG + "team/payments", "{}");
                var retired = client.change("PUT", CATALOG + "service/ledger", "{}");
                var retire = client.change("POST", CATALOG + "role/developer/retirement", null);
                var again = client.change("POST", CATALOG + "team/legacy-billing/retirement", null);
                var unknown = client.change("PUT", CATALOG + "service/no-such", "{}");
                assertAll(
                        () -> assertEquals(200, save.statusCode()),
                        () -> assertEquals("SAVED", json(save).path("outcome").asText()),
                        () -> assertEquals("service", json(save).path("catalog").asText()),
                        () -> assertEquals("payment-api", json(save).path("id").asText()),
                        () -> assertEquals("2026-11-26T09:30:00Z", json(save).path("at").asText()),
                        () -> assertEquals("team", json(other).path("catalog").asText()),
                        () -> assertEquals(409, retired.statusCode()),
                        () -> assertEquals("RETIRED", json(retired).path("outcome").asText()),
                        () -> assertEquals(200, retire.statusCode()),
                        () -> assertEquals("RETIRED", json(retire).path("outcome").asText()),
                        () -> assertEquals("role", json(retire).path("catalog").asText()),
                        () -> assertEquals("2026-11-26T09:35:00Z", json(retire).path("at").asText()),
                        () -> assertEquals(200, again.statusCode()),
                        () -> assertEquals(404, unknown.statusCode()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("creates a service through the link of ready: 201 CREATED, then the state service-created lists it")
        void shouldCreateAService() {
            try (var client = start("catalog-admin")) {
                var response = client.change("POST", CATALOG + "service", "{}");
                var created = json(response);
                var list = get(client, CATALOG + "service").path("entries");
                assertAll(
                        () -> assertEquals(201, response.statusCode()),
                        () -> assertEquals("CREATED", created.path("outcome").asText()),
                        () -> assertEquals("notification-gateway", created.path("id").asText()),
                        () -> assertEquals("/catalogs/service/notification-gateway", created.path("address").asText()),
                        () -> assertEquals("2026-11-26T09:30:00Z", created.path("at").asText()),
                        () -> assertEquals("service-created", stateOf(client)),
                        () -> assertEquals(9, list.size()),
                        () -> assertEquals("notification-gateway", list.get(8).path("id").asText()),
                        () -> assertEquals(200, client.get(CATALOG + "service/notification-gateway").statusCode()));
            }
        }

        @Test
        @DisplayName("creates an entry of the five other editable catalogs with its fixed id and address, without a state change")
        void shouldCreateInTheOtherCatalogs() {
            Map<String, String> ids = Map.of("team", "platform", "role", "auditor", "system", "mobile-apps",
                    "external", "audit-firm", EXTERNAL_PARTY_TYPE, "authority");
            try (var client = start("catalog-admin")) {
                for (var entry : ids.entrySet()) {
                    var response = client.change("POST", CATALOG + entry.getKey(), "{}");
                    var created = json(response);
                    assertAll(entry.getKey(),
                            () -> assertEquals(201, response.statusCode()),
                            () -> assertEquals("CREATED", created.path("outcome").asText()),
                            () -> assertEquals(entry.getKey(), created.path("catalog").asText()),
                            () -> assertEquals(entry.getValue(), created.path("id").asText()),
                            () -> assertEquals("/catalogs/" + entry.getKey() + "/" + entry.getValue(),
                                    created.path("address").asText()),
                            () -> assertEquals("ready", stateOf(client)),
                            () -> assertEquals(404, client.get(CATALOG + entry.getKey() + "/" + entry.getValue()).statusCode()));
                }
            }
        }

        @Test
        @DisplayName("retires the Customer Portal through the exact link of ready, which beats the template, and moves to service-retired")
        void shouldRetireTheCustomerPortal() {
            try (var client = start("catalog-admin")) {
                var other = client.change("POST", CATALOG + "service/payment-api/retirement", null);
                var stateAfterOther = stateOf(client);
                var response = client.change("POST", CATALOG + "service/customer-portal/retirement", null);
                var list = get(client, CATALOG + "service").path("entries");
                var entry = get(client, CATALOG + "service/customer-portal");
                var save = client.change("PUT", CATALOG + "service/customer-portal", "{}");
                var portal = new ArrayList<String>();
                list.forEach(item -> portal.add(item.path("id").asText() + ":" + item.path("retired").asBoolean()));
                assertAll(
                        () -> assertEquals("RETIRED", json(other).path("outcome").asText()),
                        () -> assertEquals("ready", stateAfterOther),
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("RETIRED", json(response).path("outcome").asText()),
                        () -> assertEquals("customer-portal", json(response).path("id").asText()),
                        () -> assertEquals("service-retired", stateOf(client)),
                        () -> assertTrue(portal.contains("customer-portal:true")),
                        () -> assertTrue(portal.contains("ledger:true")),
                        () -> assertEquals(8, list.size()),
                        () -> assertTrue(entry.path("retired").asBoolean()),
                        () -> assertEquals("retire", entry.path("history").get(0).path("kind").asText()),
                        () -> assertEquals("create", entry.path("history").get(1).path("kind").asText()),
                        () -> assertEquals(409, save.statusCode()),
                        () -> assertEquals("RETIRED", json(save).path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("the import preview and the import answer the register's example: 3 created, 2 updated, 4 unchanged, 5 left out")
        void shouldAnswerTheImport() {
            try (var client = start("catalog-admin")) {
                var preview = json(client.change("POST", IMPORT + "/preview", "{\"documents\":[]}"));
                var result = json(client.change("POST", IMPORT, "{\"documents\":[]}"));
                var reasons = new ArrayList<String>();
                result.path("leftOut").forEach(item -> reasons.add(item.path("reason").asText()));
                assertAll(
                        () -> assertEquals("PREVIEW", preview.path("outcome").asText()),
                        () -> assertEquals("IMPORTED", result.path("outcome").asText()),
                        () -> assertEquals(3, result.path("created").size()),
                        () -> assertEquals(2, result.path("updated").size()),
                        () -> assertEquals(4, result.path("unchanged").asInt()),
                        () -> assertEquals(5, result.path("leftOut").size()),
                        () -> assertEquals(preview.path("created"), result.path("created")),
                        () -> assertEquals(preview.path("leftOut"), result.path("leftOut")),
                        () -> assertEquals(List.of("LIFECYCLE_UNMAPPED", "DEFAULTS_MISSING", "NAMESPACE_NOT_DEFAULT",
                                "REFERENCE_KIND_NOT_SUPPORTED", "KIND_NOT_SUPPORTED"), reasons),
                        () -> assertEquals("checkout-ui", result.path("created").get(0).path("id").asText()),
                        () -> assertEquals(List.of("lifecycle", "owner.team", "dependsOn"),
                                texts(result.path("updated").get(0).path("changed"))),
                        () -> assertEquals("spec.dependsOn[2]", result.path("leftOut").get(3).path("field").asText()),
                        () -> assertTrue(result.path("leftOut").get(1).path("field").isNull()),
                        () -> assertEquals("component:ops/legacy-export", result.path("leftOut").get(2).path("entity").asText()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("import-nothing-new: nothing created or updated, eleven unchanged, the first three items left out")
        void shouldAnswerARepeatedImport() {
            try (var client = start("catalog-admin#import-nothing-new")) {
                var preview = json(client.change("POST", IMPORT + "/preview", "{}"));
                var result = json(client.change("POST", IMPORT, "{}"));
                assertAll(
                        () -> assertEquals("PREVIEW", preview.path("outcome").asText()),
                        () -> assertEquals("IMPORTED", result.path("outcome").asText()),
                        () -> assertEquals(0, result.path("created").size()),
                        () -> assertEquals(0, result.path("updated").size()),
                        () -> assertEquals(11, result.path("unchanged").asInt()),
                        () -> assertEquals(3, result.path("leftOut").size()),
                        () -> assertEquals(11, preview.path("unchanged").asInt()),
                        () -> assertEquals("LIFECYCLE_UNMAPPED", result.path("leftOut").get(0).path("reason").asText()));
            }
        }

        @Test
        @DisplayName("import-invalid and import-too-large refuse the preview and the import")
        void shouldRefuseTheImport() {
            try (var client = start("catalog-admin#import-invalid")) {
                var preview = client.change("POST", IMPORT + "/preview", "{}");
                var result = client.change("POST", IMPORT, "{}");
                assertAll(
                        () -> assertEquals(422, preview.statusCode()),
                        () -> assertEquals(422, result.statusCode()),
                        () -> assertEquals("/documents/0/content", json(result).path("errors").get(0).path("pointer").asText()),
                        () -> assertEquals("FORMAT", json(result).path("errors").get(0).path("code").asText()));
            }
            try (var client = start("catalog-admin#import-too-large")) {
                var preview = client.change("POST", IMPORT + "/preview", "{}");
                var result = client.change("POST", IMPORT, "{}");
                assertAll(
                        () -> assertEquals(413, preview.statusCode()),
                        () -> assertEquals(413, result.statusCode()),
                        () -> assertEquals("TOO_LARGE", json(result).path("outcome").asText()),
                        () -> assertEquals(2_097_152, json(result).path("limit").asInt()));
            }
        }

        @Test
        @DisplayName("catalog-invalid: creating a service and changing the Payment API answer 422 with three errors, the others stay")
        void shouldRefuseInvalidServices() {
            try (var client = start("catalog-admin#catalog-invalid")) {
                var create = client.change("POST", CATALOG + "service", "{}");
                var save = client.change("PUT", CATALOG + "service/payment-api", "{}");
                var other = client.change("PUT", CATALOG + "service/customer-portal", "{}");
                var errors = json(create).path("errors");
                assertAll(
                        () -> assertEquals(422, create.statusCode()),
                        () -> assertEquals(422, save.statusCode()),
                        () -> assertEquals("VALIDATION", json(create).path("outcome").asText()),
                        () -> assertEquals(List.of("/owner/team", "/dependsOn/1", "/name"), List.of(
                                errors.get(0).path("pointer").asText(), errors.get(1).path("pointer").asText(),
                                errors.get(2).path("pointer").asText())),
                        () -> assertEquals(List.of("REFERENCE_NOT_FOUND", "REFERENCE_NOT_FOUND", "REQUIRED"), List.of(
                                errors.get(0).path("code").asText(), errors.get(1).path("code").asText(),
                                errors.get(2).path("code").asText())),
                        () -> assertEquals(json(create), json(save)),
                        () -> assertEquals(200, other.statusCode()),
                        () -> assertEquals("catalog-invalid", stateOf(client)));
            }
        }

        @Test
        @DisplayName("catalog-id-taken: creating a service answers 409 ID_TAKEN")
        void shouldRefuseATakenId() {
            try (var client = start("catalog-admin#catalog-id-taken")) {
                var response = client.change("POST", CATALOG + "service", "{}");
                assertAll(
                        () -> assertEquals(409, response.statusCode()),
                        () -> assertEquals("ID_TAKEN", json(response).path("outcome").asText()),
                        () -> assertEquals("catalog-id-taken", stateOf(client)));
            }
        }

        @Test
        @DisplayName("catalog-rejected: the create, the change of the Payment API and the retirement of the Customer Portal answer 502 REJECTED")
        void shouldAnswerRejected() {
            try (var client = start("catalog-admin#catalog-rejected")) {
                var create = client.change("POST", CATALOG + "service", "{}");
                var save = client.change("PUT", CATALOG + "service/payment-api", "{}");
                var retire = client.change("POST", CATALOG + "service/customer-portal/retirement", null);
                var other = client.change("POST", CATALOG + "service/payment-api/retirement", null);
                assertAll(
                        () -> assertEquals(502, create.statusCode()),
                        () -> assertEquals("REJECTED", json(create).path("outcome").asText()),
                        () -> assertEquals(502, save.statusCode()),
                        () -> assertEquals(502, retire.statusCode()),
                        () -> assertEquals(200, other.statusCode()),
                        () -> assertEquals("catalog-rejected", stateOf(client)));
            }
        }

        @Test
        @DisplayName("catalog-changed-elsewhere: the Payment API reads with the description Jordan Weber saved and one more history line")
        void shouldReadTheChangedEntry() {
            try (var client = start("catalog-admin")) {
                var before = get(client, CATALOG + "service/payment-api");
                goTo(client, "catalog-changed-elsewhere");
                var after = get(client, CATALOG + "service/payment-api");
                assertAll(
                        () -> assertNotEqualsText(before.path("value").path("description"), after.path("value").path("description")),
                        () -> assertEquals(before.path("history").size() + 1, after.path("history").size()),
                        () -> assertEquals("save", after.path("history").get(0).path("kind").asText()),
                        () -> assertEquals("2026-11-26T09:20:00Z", after.path("history").get(0).path("at").asText()),
                        () -> assertEquals(PersonIds.JORDAN_WEBER, after.path("history").get(0).path("by").path("pseudonym").asText()),
                        () -> assertEquals("2026-11-26T09:20:00Z", after.path("at").asText()),
                        () -> assertEquals(before.path("effective"), after.path("effective")));
            }
        }

        private void assertNotEqualsText(JsonNode first, JsonNode second) {
            assertNotEquals(first.asText(), second.asText(), first.asText());
        }

        @Test
        @DisplayName("git-unavailable: the status is degraded with the directory down, every write answers 503 GIT_UNAVAILABLE, the reads and the preview stay")
        void shouldAnswerGitUnavailable() {
            try (var client = start("catalog-admin#git-unavailable")) {
                var status = get(client, "/api/v1/status");
                List<String> writes = new ArrayList<>();
                for (String catalog : WRITABLE) {
                    writes.add("POST " + CATALOG + catalog);
                    writes.add("PUT " + CATALOG + catalog + "/payments");
                    writes.add("POST " + CATALOG + catalog + "/payments/retirement");
                }
                writes.addAll(List.of("POST " + IMPORT, "POST " + DIRECTORY + "persons", "POST " + DIRECTORY + "erasures",
                        "POST " + DIRECTORY + "me/confirmation", "PUT " + DIRECTORY + "me"));
                List<String> directory = new ArrayList<>();
                status.path("repositories").forEach(repository -> directory.add(repository.path("alias").asText() + ":"
                        + repository.path("fetch").asText()));
                for (String write : writes) {
                    var response = client.change(write.substring(0, write.indexOf(' ')), write.substring(write.indexOf(' ') + 1), "{}");
                    assertAll(write,
                            () -> assertEquals(503, response.statusCode()),
                            () -> assertEquals("GIT_UNAVAILABLE", json(response).path("outcome").asText()));
                }
                assertAll(
                        () -> assertTrue(status.path("degraded").asBoolean()),
                        () -> assertTrue(directory.contains("directory:DOWN")),
                        () -> assertTrue(directory.contains("samm-assessments:UP")),
                        () -> assertEquals(200, client.change("POST", IMPORT + "/preview", "{}").statusCode()),
                        () -> assertEquals(200, client.get(CATALOG + "service/payment-api").statusCode()),
                        () -> assertEquals(8, get(client, CATALOG + "service").path("entries").size()),
                        () -> assertEquals(8, get(client, DIRECTORY + "persons").path("persons").size()),
                        () -> READ_ONLY.forEach(catalog -> assertEquals(409,
                                client.change("POST", CATALOG + catalog, "{}").statusCode(), catalog)),
                        () -> assertEquals("git-unavailable", stateOf(client)));
            }
        }

        @Test
        @DisplayName("reads and saves the own entry as Noor Haddad, and confirms it")
        void shouldReadAndSaveTheOwnEntry() {
            try (var client = start("catalog-admin")) {
                var me = get(client, DIRECTORY + "me");
                var save = json(client.change("PUT", DIRECTORY + "me", "{}"));
                var confirmation = json(client.change("POST", DIRECTORY + "me/confirmation", null));
                assertAll(
                        () -> assertEquals("Noor Haddad", me.path("name").asText()),
                        () -> assertEquals(List.of("security-office"), texts(me.path("teams"))),
                        () -> assertEquals(PersonIds.NOOR_HADDAD, me.path("entry").path("pseudonym").asText()),
                        () -> assertEquals("catalogs/team/security-office", me.path("entry").path("memberships").get(0).path("team").asText()),
                        () -> assertEquals("catalogs/role/ciso", me.path("entry").path("memberships").get(0).path("role").asText()),
                        () -> assertEquals("2026-02-10", me.path("entry").path("confirmedAt").asText()),
                        () -> assertFalse(me.path("entry").path("confirmationDue").asBoolean(true)),
                        () -> assertEquals("SAVED", save.path("outcome").asText()),
                        () -> assertEquals(PersonIds.NOOR_HADDAD, save.path("pseudonym").asText()),
                        () -> assertEquals("2026-11-26", save.path("confirmedAt").asText()),
                        () -> assertEquals("CONFIRMED", confirmation.path("outcome").asText()),
                        () -> assertEquals("2026-11-26", confirmation.path("confirmedAt").asText()));
            }
        }

        @Test
        @DisplayName("pushes catalog-changed to an open stream in service-created, service-retired and catalog-changed-elsewhere")
        void shouldPushCatalogChanged() throws Exception {
            try (var client = start("catalog-admin")) {
                var lines = client.events().body().iterator();
                assertEquals(": connected", lines.next());
                goTo(client, "service-created");
                var created = awaitEvent(lines, "catalog-changed");
                goTo(client, "service-retired");
                var retired = awaitEvent(lines, "catalog-changed");
                goTo(client, "catalog-changed-elsewhere");
                var elsewhere = awaitEvent(lines, "catalog-changed");
                assertAll(
                        () -> assertEquals("service", created.path("catalog").asText()),
                        () -> assertEquals("notification-gateway", created.path("id").asText()),
                        () -> assertEquals(PersonIds.NOOR_HADDAD, created.path("by").path("pseudonym").asText()),
                        () -> assertEquals("Noor Haddad", created.path("by").path("name").asText()),
                        () -> assertEquals("customer-portal", retired.path("id").asText()),
                        () -> assertEquals(PersonIds.NOOR_HADDAD, retired.path("by").path("pseudonym").asText()),
                        () -> assertEquals("payment-api", elsewhere.path("id").asText()),
                        () -> assertEquals(PersonIds.JORDAN_WEBER, elsewhere.path("by").path("pseudonym").asText()),
                        () -> assertEquals("Jordan Weber", elsewhere.path("by").path("name").asText()));
            }
        }

        @Test
        @DisplayName("describes every state, and the start state stays ready")
        void shouldDescribeEveryState() {
            var scenario = REGISTRY.resolve("catalog-admin").orElseThrow().scenario();
            assertAll(
                    () -> assertEquals("ready", scenario.start()),
                    () -> assertEquals(List.of("ready", "service-created", "service-retired", "catalog-invalid", "catalog-id-taken",
                                    "catalog-rejected", "catalog-changed-elsewhere", "import-invalid", "import-too-large",
                                    "import-nothing-new", "persons-invalid", "persons-tags-invalid", "persons-added", "person-erased",
                                    "erase-managed-by-source", "git-unavailable", "repository-deleted", "repository-deleted-pilot",
                                    "repository-deleted-both", "repository-deletion-step-up", "repository-deletion-stepped-up",
                                    "repository-deletion-git-unavailable"),
                            new ArrayList<>(scenario.states().keySet())),
                    () -> scenario.states().values().forEach(state ->
                            assertFalse(state.description().isBlank(), state.id())),
                    () -> assertFalse(REGISTRY.primaryNames().contains("catalog-admin")));
        }
    }

    @Nested
    @DisplayName("the own entry and the reconfirmation in workshop and read-only")
    class OwnEntry {

        @Test
        @DisplayName("workshop reads Alex with an entry that needs no confirmation, saves and confirms")
        void shouldReadTheOwnEntry() {
            try (var client = start("workshop")) {
                var me = get(client, DIRECTORY + "me");
                var save = json(client.change("PUT", DIRECTORY + "me", "{}"));
                var confirmation = json(client.change("POST", DIRECTORY + "me/confirmation", null));
                assertAll(
                        () -> assertEquals("Alex Example", me.path("name").asText()),
                        () -> assertEquals(List.of("payments"), texts(me.path("teams"))),
                        () -> assertEquals(PersonIds.ALEX_EXAMPLE, me.path("entry").path("pseudonym").asText()),
                        () -> assertEquals("catalogs/role/security-champion", me.path("entry").path("memberships").get(0).path("role").asText()),
                        () -> assertEquals(List.of("catalogs/company/gip", "catalogs/skill/threat-modelling"), texts(me.path("entry").path("tags"))),
                        () -> assertEquals("2026-01-14", me.path("entry").path("confirmedAt").asText()),
                        () -> assertFalse(me.path("entry").path("confirmationDue").asBoolean(true)),
                        () -> assertFalse(me.path("informationText").asText().isBlank()),
                        () -> assertEquals("SAVED", save.path("outcome").asText()),
                        () -> assertEquals(PersonIds.ALEX_EXAMPLE, save.path("pseudonym").asText()),
                        () -> assertEquals("2026-11-26", save.path("confirmedAt").asText()),
                        () -> assertEquals("CONFIRMED", confirmation.path("outcome").asText()),
                        () -> assertFalse(get(client, "/api/v1/session").path("directoryConfirmationDue").asBoolean(true)));
            }
        }

        @Test
        @DisplayName("workshop answers the information text the first-login profile shows")
        void shouldKeepTheInformationText() {
            try (var workshop = start("workshop"); var first = start("first-login")) {
                assertEquals(get(first, DIRECTORY + "me").path("informationText"),
                        get(workshop, DIRECTORY + "me").path("informationText"));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"read-only#ready", "read-only#preview-hostile", "read-only#preview-unavailable"})
        @DisplayName("read-only refuses saving and confirming with 403 in every state, not only in ready")
        void shouldRefuseTheWritesOfAReaderInEveryState(String reference) {
            try (var client = start(reference)) {
                var save = client.change("PUT", DIRECTORY + "me", "{}");
                var confirmation = client.change("POST", DIRECTORY + "me/confirmation", null);
                assertAll(reference,
                        () -> assertEquals(403, save.statusCode()),
                        () -> assertEquals(403, confirmation.statusCode()));
            }
        }

        @Test
        @DisplayName("read-only reads Kim with an entry, and refuses saving and confirming with 403")
        void shouldRefuseTheWritesOfAReader() {
            try (var client = start("read-only")) {
                var me = get(client, DIRECTORY + "me");
                var save = client.change("PUT", DIRECTORY + "me", "{}");
                var confirmation = client.change("POST", DIRECTORY + "me/confirmation", null);
                assertAll(
                        () -> assertEquals(PersonIds.KIM_READER, me.path("entry").path("pseudonym").asText()),
                        () -> assertEquals("catalogs/team/identity", me.path("entry").path("memberships").get(0).path("team").asText()),
                        () -> assertEquals("catalogs/role/product-owner", me.path("entry").path("memberships").get(0).path("role").asText()),
                        () -> assertEquals(List.of("readers"), texts(me.path("teams"))),
                        () -> assertEquals("2026-03-03", me.path("entry").path("confirmedAt").asText()),
                        () -> assertEquals(403, save.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(save).path("outcome").asText()),
                        () -> assertEquals(403, confirmation.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(confirmation).path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("confirmation-due: the session and the entry say that the confirmation is due; confirming moves to confirmation-done")
        void shouldConfirmWhenDue() {
            try (var client = start("workshop#confirmation-due")) {
                var sessionBefore = get(client, "/api/v1/session");
                var meBefore = get(client, DIRECTORY + "me");
                var response = client.change("POST", DIRECTORY + "me/confirmation", null);
                var sessionAfter = get(client, "/api/v1/session");
                var meAfter = get(client, DIRECTORY + "me");
                assertAll(
                        () -> assertTrue(sessionBefore.path("directoryConfirmationDue").asBoolean()),
                        () -> assertTrue(meBefore.path("entry").path("confirmationDue").asBoolean()),
                        () -> assertEquals("2025-10-02", meBefore.path("entry").path("confirmedAt").asText()),
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("CONFIRMED", json(response).path("outcome").asText()),
                        () -> assertEquals("2026-11-26", json(response).path("confirmedAt").asText()),
                        () -> assertEquals("confirmation-done", stateOf(client)),
                        () -> assertFalse(sessionAfter.path("directoryConfirmationDue").asBoolean(true)),
                        () -> assertFalse(meAfter.path("entry").path("confirmationDue").asBoolean(true)),
                        () -> assertEquals("2026-11-26", meAfter.path("entry").path("confirmedAt").asText()));
            }
        }

        @Test
        @DisplayName("confirmation-due: saving the entry confirms it as well and moves to confirmation-done")
        void shouldConfirmBySaving() {
            try (var client = start("workshop#confirmation-due")) {
                var response = client.change("PUT", DIRECTORY + "me", "{}");
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("SAVED", json(response).path("outcome").asText()),
                        () -> assertEquals("2026-11-26", json(response).path("confirmedAt").asText()),
                        () -> assertEquals("confirmation-done", stateOf(client)),
                        () -> assertFalse(get(client, "/api/v1/session").path("directoryConfirmationDue").asBoolean(true)));
            }
        }

        @Test
        @DisplayName("lists the flag in /mock/state and carries it in the session of every profile")
        void shouldCarryTheFlagInEveryProfile() {
            // The primary profiles come from primary.txt; the others are named, as they are no primary profile.
            List<String> profiles = new ArrayList<>(REGISTRY.primaryNames());
            profiles.addAll(List.of("release", "login-trouble#recovered", "catalog-admin"));
            for (String profile : profiles) {
                try (var client = start(profile)) {
                    assertAll(profile,
                            () -> assertTrue(get(client, "/api/v1/session").has("directoryConfirmationDue")),
                            () -> assertFalse(get(client, "/api/v1/session").path("directoryConfirmationDue").asBoolean(true)));
                }
            }
            try (var client = start("workshop#confirmation-due")) {
                assertTrue(get(client, "/mock/state").path("directory_confirmation_due").asBoolean());
            }
        }

        @Test
        @DisplayName("entry-invalid: saving answers 422 with the pointer into the membership")
        void shouldRefuseAnInvalidEntry() {
            try (var client = start("workshop#entry-invalid")) {
                var response = client.change("PUT", DIRECTORY + "me", "{}");
                var error = json(response).path("errors").get(0);
                assertAll(
                        () -> assertEquals(422, response.statusCode()),
                        () -> assertEquals("/memberships/0/team", error.path("pointer").asText()),
                        () -> assertEquals("REFERENCE_NOT_FOUND", error.path("code").asText()),
                        () -> assertEquals("CONFIRMED", json(client.change("POST", DIRECTORY + "me/confirmation", null))
                                .path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("entry-tags-invalid: saving answers 422 with the four tag refusals at /tags/0 to /tags/3")
        void shouldRefuseTheTagsOfTheOwnEntry() {
            try (var client = start("workshop#entry-tags-invalid")) {
                var response = client.change("PUT", DIRECTORY + "me", "{}");
                List<String> refusals = new ArrayList<>();
                json(response).path("errors").forEach(error -> refusals.add(error.path("pointer").asText() + " "
                        + error.path("code").asText()));
                assertAll(
                        () -> assertEquals(422, response.statusCode()),
                        () -> assertEquals("VALIDATION", json(response).path("outcome").asText()),
                        () -> assertEquals(List.of("/tags/0 REFERENCE_NOT_FOUND", "/tags/1 TAG_NOT_APPLICABLE",
                                "/tags/2 MAX_ITEMS", "/tags/3 TAG_RETIRED"), refusals),
                        () -> assertEquals("entry-tags-invalid", stateOf(client)),
                        () -> assertEquals(200, client.get(DIRECTORY + "me").statusCode()));
            }
        }

        @Test
        @DisplayName("entry-git-unavailable: saving and confirming answer 503 GIT_UNAVAILABLE, the read stays")
        void shouldAnswerGitUnavailable() {
            try (var client = start("workshop#entry-git-unavailable")) {
                var save = client.change("PUT", DIRECTORY + "me", "{}");
                var confirmation = client.change("POST", DIRECTORY + "me/confirmation", null);
                assertAll(
                        () -> assertEquals(503, save.statusCode()),
                        () -> assertEquals("GIT_UNAVAILABLE", json(save).path("outcome").asText()),
                        () -> assertEquals(503, confirmation.statusCode()),
                        () -> assertEquals(200, client.get(DIRECTORY + "me").statusCode()));
            }
        }

        @Test
        @DisplayName("lets the degraded profile keep refusing the save with 503")
        void shouldKeepDegraded() {
            try (var client = start("degraded")) {
                assertEquals(503, client.change("PUT", DIRECTORY + "me", "{}").statusCode());
            }
        }

        @Test
        @DisplayName("describes the five workshop states of the own entry")
        void shouldDescribeTheStates() {
            var scenario = REGISTRY.resolve("workshop").orElseThrow().scenario();
            for (String state : List.of("confirmation-due", "confirmation-done", "entry-invalid", "entry-tags-invalid",
                    "entry-git-unavailable")) {
                assertFalse(scenario.state(state).orElseThrow().description().isBlank(), state);
            }
        }
    }

    @Nested
    @DisplayName("the first login with candidates")
    class FirstLogin {

        @Test
        @DisplayName("reads Robin Newcomer without an entry")
        void shouldReadWithoutAnEntry() {
            try (var client = start("first-login")) {
                var me = get(client, DIRECTORY + "me");
                assertAll(
                        () -> assertTrue(me.has("entry")),
                        () -> assertTrue(me.path("entry").isNull()),
                        () -> assertEquals("Robin Newcomer", me.path("name").asText()));
            }
        }

        @Test
        @DisplayName("candidates: the first save answers 409 with the two candidates, the second binds Robin Newcomer and registers")
        void shouldOfferCandidates() {
            try (var client = start("first-login#candidates")) {
                var first = client.change("PUT", DIRECTORY + "me", "{\"name\":\"Robin Newcomer\"}");
                var candidates = json(first).path("candidates");
                var second = client.change("PUT", DIRECTORY + "me", "{\"binding\":\"" + PersonIds.ROBIN_NEWCOMER + "\"}");
                var session = get(client, "/api/v1/session");
                var me = get(client, DIRECTORY + "me");
                assertAll(
                        () -> assertEquals(409, first.statusCode()),
                        () -> assertEquals("BINDING_CANDIDATES", json(first).path("outcome").asText()),
                        () -> assertEquals(2, candidates.size()),
                        () -> assertEquals(PersonIds.ROBIN_NEWCOMER, candidates.get(0).path("pseudonym").asText()),
                        () -> assertEquals("Robin Newcomer", candidates.get(0).path("name").asText()),
                        () -> assertEquals(PersonIds.ROWAN_NEWMAN, candidates.get(1).path("pseudonym").asText()),
                        () -> assertEquals("Rowan Newman", candidates.get(1).path("name").asText()),
                        () -> assertEquals("catalogs/team/payments", candidates.get(1).path("memberships").get(0).path("team").asText()),
                        () -> assertEquals("catalogs/role/developer", candidates.get(1).path("memberships").get(0).path("role").asText()),
                        () -> assertEquals(200, second.statusCode()),
                        () -> assertEquals("SAVED", json(second).path("outcome").asText()),
                        () -> assertEquals(PersonIds.ROBIN_NEWCOMER, json(second).path("pseudonym").asText()),
                        () -> assertEquals("registered-bound", stateOf(client)),
                        () -> assertFalse(session.path("firstLoginRequired").asBoolean(true)),
                        () -> assertEquals(PersonIds.ROBIN_NEWCOMER, me.path("entry").path("pseudonym").asText()));
            }
        }

        @Test
        @DisplayName("candidates-not-bindable: 409 with the candidates, then 409 NOT_BINDABLE, then 200 and registered-bound")
        void shouldRefuseTheChoice() {
            try (var client = start("first-login#candidates-not-bindable")) {
                var first = client.change("PUT", DIRECTORY + "me", "{}");
                var second = client.change("PUT", DIRECTORY + "me", "{\"binding\":\"" + PersonIds.NO_CANDIDATE + "\"}");
                var stateAfterRefusal = stateOf(client);
                var third = client.change("PUT", DIRECTORY + "me", "{\"binding\":\"" + PersonIds.ROBIN_NEWCOMER + "\"}");
                assertAll(
                        () -> assertEquals(409, first.statusCode()),
                        () -> assertEquals("BINDING_CANDIDATES", json(first).path("outcome").asText()),
                        () -> assertEquals(409, second.statusCode()),
                        () -> assertEquals("NOT_BINDABLE", json(second).path("outcome").asText()),
                        () -> assertEquals("candidates-chosen", stateAfterRefusal),
                        () -> assertEquals(200, third.statusCode()),
                        () -> assertEquals(PersonIds.ROBIN_NEWCOMER, json(third).path("pseudonym").asText()),
                        () -> assertEquals("registered-bound", stateOf(client)));
            }
        }

        @Test
        @DisplayName("keeps the form, invalid-team and registered, and describes the five new states")
        void shouldKeepTheOldStates() {
            var scenario = REGISTRY.resolve("first-login").orElseThrow().scenario();
            assertAll(
                    () -> assertEquals("form", scenario.start()),
                    () -> assertEquals(List.of("form", "invalid-team", "registered", "registered-bound", "candidates", "candidates-chosen",
                            "candidates-not-bindable", "candidates-refused"), new ArrayList<>(scenario.states().keySet())),
                    () -> scenario.states().values().forEach(state -> assertFalse(state.description().isBlank(), state.id())));
            try (var client = start("first-login")) {
                var response = client.change("PUT", DIRECTORY + "me", "{}");
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals(PersonIds.NEW_ENTRY, json(response).path("pseudonym").asText()),
                        () -> assertEquals("registered", stateOf(client)),
                        () -> assertEquals(PersonIds.NEW_ENTRY, get(client, DIRECTORY + "me").path("entry").path("pseudonym").asText()));
            }
        }

        @Test
        @DisplayName("keeps every other request closed to the user without an entry, the confirmation included")
        void shouldRefuseTheRest() {
            try (var client = start("first-login#candidates")) {
                assertAll(
                        () -> assertEquals(403, client.change("POST", DIRECTORY + "me/confirmation", null).statusCode()),
                        () -> assertEquals(403, client.get(CATALOG + "service").statusCode()),
                        () -> assertEquals(200, client.get(CATALOG + "team").statusCode()));
            }
        }
    }

    @Nested
    @DisplayName("the profile empty")
    class Empty {

        @Test
        @DisplayName("lists nothing in the services, systems and externals, nor any person, and has nothing to read")
        void shouldListNothing() {
            try (var client = start("empty")) {
                for (String catalog : List.of("service", "system", "external")) {
                    assertEquals(0, get(client, CATALOG + catalog).path("entries").size(), catalog);
                }
                assertAll(
                        () -> assertEquals(4, get(client, CATALOG + "team").path("entries").size()),
                        () -> assertEquals(4, get(client, CATALOG + "role").path("entries").size()),
                        () -> assertEquals(0, get(client, DIRECTORY + "persons").path("persons").size()),
                        () -> assertFalse(get(client, DIRECTORY + "persons").path("truncated").asBoolean(true)));
                for (String catalog : catalogsOf("empty")) {
                    assertEquals(404, client.get(CATALOG + catalog + "/payments").statusCode(), catalog);
                }
            }
        }

        @Test
        @DisplayName("serves the eleven schemas, the five of the organisation, the four of the incident reports and the two tag catalogs, and lets Sam Firstuser write: the right is held")
        void shouldServeTheSchemasAndAnswerTheWrites() {
            try (var client = start("empty")) {
                var catalogs = catalogsOf("empty");
                assertEquals(List.of("company", "external", "external-party-type", "incident-severity", "response-action", "role",
                        "root-cause-category", "service", "skill", "system", "team"), catalogs);
                for (String catalog : catalogs) {
                    assertEquals(catalog, get(client, CATALOG + catalog + "/schema").path("catalog").asText());
                }
                var create = client.change("POST", CATALOG + "service", "{}");
                var save = client.change("PUT", CATALOG + "team/payments", "{}");
                var retire = client.change("POST", CATALOG + "role/developer/retirement", "{}");
                var imported = client.change("POST", IMPORT, "{}");
                var persons = client.change("POST", DIRECTORY + "persons", "{}");
                var erase = client.change("POST", DIRECTORY + "erasures", "{}");
                assertAll(
                        () -> assertEquals(201, create.statusCode()),
                        () -> assertEquals("notification-gateway", json(create).path("id").asText()),
                        () -> assertEquals(404, save.statusCode()),
                        () -> assertEquals(404, retire.statusCode()),
                        () -> assertEquals("IMPORTED", json(imported).path("outcome").asText()),
                        () -> assertEquals("PREVIEW", json(client.change("POST", IMPORT + "/preview", "{}")).path("outcome").asText()),
                        () -> assertEquals(201, persons.statusCode()),
                        () -> assertEquals(200, erase.statusCode()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("lets Sam Firstuser create, change and retire a company and a skill: the tag catalogs answer their writes as in catalog-admin")
        void shouldWriteTheTagCatalogs() {
            Map<String, List<String>> writes = Map.of(TAGGED, List.of("microsoft", "google", "amazon"),
                    SKILL, List.of("forensics", "secure-coding", "incident-response"));
            try (var client = start("empty")) {
                for (var write : writes.entrySet()) {
                    String catalog = write.getKey();
                    var create = client.change("POST", CATALOG + catalog, "{}");
                    var save = client.change("PUT", CATALOG + catalog + "/" + write.getValue().get(1), "{}");
                    var retire = client.change("POST", CATALOG + catalog + "/" + write.getValue().get(2) + "/retirement", null);
                    assertAll(catalog,
                            () -> assertEquals(201, create.statusCode()),
                            () -> assertEquals("CREATED", json(create).path("outcome").asText()),
                            () -> assertEquals(catalog, json(create).path("catalog").asText()),
                            () -> assertEquals(write.getValue().getFirst(), json(create).path("id").asText()),
                            () -> assertEquals("/catalogs/" + catalog + "/" + write.getValue().getFirst(),
                                    json(create).path("address").asText()),
                            () -> assertEquals(200, save.statusCode()),
                            () -> assertEquals("SAVED", json(save).path("outcome").asText()),
                            () -> assertEquals(write.getValue().get(1), json(save).path("id").asText()),
                            () -> assertEquals(200, retire.statusCode()),
                            () -> assertEquals("RETIRED", json(retire).path("outcome").asText()),
                            () -> assertEquals(write.getValue().get(2), json(retire).path("id").asText()));
                }
                assertAll(
                        () -> assertEquals(409, client.change("PUT", CATALOG + SKILL + "/trainee", "{}").statusCode()),
                        () -> assertEquals(404, client.change("PUT", CATALOG + TAGGED + "/no-such", "{}").statusCode()),
                        () -> assertEquals("ready", stateOf(client)));
            }
        }

        @Test
        @DisplayName("reads the own entry of Sam Firstuser, saves and confirms it")
        void shouldReadTheOwnEntry() {
            try (var client = start("empty")) {
                var me = get(client, DIRECTORY + "me");
                var save = json(client.change("PUT", DIRECTORY + "me", "{}"));
                assertAll(
                        () -> assertEquals(PersonIds.SAM_FIRSTUSER, me.path("entry").path("pseudonym").asText()),
                        () -> assertEquals("catalogs/team/security-office", me.path("entry").path("memberships").get(0).path("team").asText()),
                        () -> assertEquals("catalogs/role/ciso", me.path("entry").path("memberships").get(0).path("role").asText()),
                        () -> assertEquals("2026-04-01", me.path("entry").path("confirmedAt").asText()),
                        () -> assertEquals(PersonIds.SAM_FIRSTUSER, save.path("pseudonym").asText()),
                        () -> assertEquals("CONFIRMED", json(client.change("POST", DIRECTORY + "me/confirmation", null))
                                .path("outcome").asText()));
            }
        }
    }

    @Nested
    @DisplayName("the data files that mirror one another")
    class Mirrors {

        private static JsonNode data(String name) {
            try {
                return MockClient.MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, name).orElseThrow());
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        private static Map<String, String> namesById(JsonNode entries) {
            Map<String, String> names = new LinkedHashMap<>();
            entries.forEach(entry -> names.put(entry.path("id").asText(), plainName(entry.path("name"))));
            return names;
        }

        @Test
        @DisplayName("the catalogs of the scenario are the ones the tests expect")
        void shouldNameTheCatalogs() {
            assertAll(
                    () -> assertEquals(COUNTS.keySet(), Set.copyOf(CATALOGS)),
                    () -> assertEquals(RETIRED.keySet(), Set.copyOf(CATALOGS)));
        }

        @Test
        @DisplayName("the list of a catalog names the same ids, names and retirements as the entries behind it")
        void shouldListWhatTheEntriesHold() {
            for (String catalog : CATALOGS) {
                var list = data("catalogs-" + catalog + ".json").path("entries");
                var entries = data("catalog-" + catalog + "-entries.json").path("entries");
                if ("service".equals(catalog)) {
                    // notification-gateway is created in the state service-created, so the baseline list lacks it
                    var created = data("catalogs-service-created.json").path("entries");
                    assertEquals(namesById(entries), namesById(created));
                    var withoutGateway = MockClient.MAPPER.createArrayNode();
                    entries.forEach(entry -> {
                        if (!"notification-gateway".equals(entry.path("id").asText())) {
                            withoutGateway.add(entry);
                        }
                    });
                    entries = withoutGateway;
                }
                var expected = entries;
                Map<String, Boolean> retiredByList = new LinkedHashMap<>();
                list.forEach(entry -> retiredByList.put(entry.path("id").asText(), entry.path("retired").asBoolean(false)));
                Map<String, Boolean> retiredByEntry = new LinkedHashMap<>();
                expected.forEach(entry -> retiredByEntry.put(entry.path("id").asText(), entry.path("retired").asBoolean(false)));
                assertAll(catalog,
                        () -> assertEquals(namesById(expected), namesById(list)),
                        () -> assertEquals(retiredByEntry, retiredByList));
            }
        }

        @Test
        @DisplayName("the service lists of service-created and service-retired are the baseline plus their one change")
        void shouldDeriveTheServiceStatesFromTheBaseline() {
            var baseline = data("catalogs-service.json").path("entries");
            var created = data("catalogs-service-created.json").path("entries");
            var retired = data("catalogs-service-retired.json").path("entries");
            var expectedCreated = new ArrayList<JsonNode>();
            baseline.forEach(expectedCreated::add);
            var withoutGateway = new ArrayList<JsonNode>();
            created.forEach(entry -> {
                if (!"notification-gateway".equals(entry.path("id").asText())) {
                    withoutGateway.add(entry);
                }
            });
            var expectedRetired = new ArrayList<JsonNode>();
            baseline.forEach(entry -> {
                var copy = entry.deepCopy();
                if ("customer-portal".equals(entry.path("id").asText())) {
                    ((ObjectNode) copy).put("retired", true);
                }
                expectedRetired.add(copy);
            });
            var actualRetired = new ArrayList<JsonNode>();
            retired.forEach(actualRetired::add);
            assertAll(
                    () -> assertEquals(expectedCreated, withoutGateway),
                    () -> assertEquals(expectedRetired, actualRetired));
        }

        @Test
        @DisplayName("the retired customer-portal reports the dependency graph of the entry it was before")
        void shouldKeepTheGraphOfTheRetiredService() {
            var retired = data("catalog-service-customer-portal-retired.json");
            JsonNode found = null;
            for (var entry : data("catalog-service-entries.json").path("entries")) {
                if ("customer-portal".equals(entry.path("id").asText())) {
                    found = entry;
                }
            }
            var before = found;
            var graph = before.path("effective").path("dependencies");
            Map<String, String> beforeRefs = new LinkedHashMap<>();
            graph.forEach(dependency -> beforeRefs.put(dependency.path("ref").asText(), dependency.path("via").asText()));
            Map<String, String> retiredRefs = new LinkedHashMap<>();
            retired.path("effective").path("dependencies")
                    .forEach(dependency -> retiredRefs.put(dependency.path("ref").asText(), dependency.path("via").asText()));
            assertAll(
                    () -> assertEquals(before.path("value").path("dependsOn"), retired.path("value").path("dependsOn")),
                    () -> assertEquals(beforeRefs, retiredRefs));
        }

        @Test
        @DisplayName("the service schema is the block of the register, with the data classes as references into data-class")
        void shouldCopyTheServiceSchemaOfTheRegister() throws Exception {
            String adoc = Files.readString(Path.of("../doc/specification/rest-api.adoc"));
            int marker = adoc.indexOf("=== The Schemas of the Catalogs");
            int start = adoc.indexOf("[source,json]\n----\n", marker) + "[source,json]\n----\n".length();
            var block = MockClient.MAPPER.readTree(adoc.substring(start, adoc.indexOf("\n----\n", start)));
            var schema = data("catalog-schema-service.json");
            var items = schema.path("schema").path("properties").path("data-classes").path("items");
            assertAll(
                    () -> assertTrue(marker >= 0, "the register has no section The Schemas of the Catalogs"),
                    () -> assertEquals(block, schema),
                    () -> assertEquals("gdr-link", items.path("format").asText()),
                    () -> assertEquals(List.of("data-class"), texts(items.path("gdr-catalogs"))));
        }

        @Test
        @DisplayName("every data class of a service, in each of its fixtures, is a reference to an entry of data-class")
        void shouldReferenceTheDataClasses() {
            Set<String> known = new TreeSet<>();
            data("catalog-data-class-entries.json").path("entries")
                    .forEach(entry -> known.add("catalogs/data-class/" + entry.path("id").asText()));
            List<JsonNode> values = new ArrayList<>();
            data("catalog-service-entries.json").path("entries").forEach(entry -> values.add(entry.path("value")));
            values.add(data("catalog-service-payment-api-changed.json").path("value"));
            values.add(data("catalog-service-customer-portal-retired.json").path("value"));
            List<String> references = new ArrayList<>();
            values.forEach(value -> references.addAll(texts(value.path("data-classes"))));
            assertAll(
                    () -> assertFalse(references.isEmpty(), "no service names a data class"),
                    () -> assertEquals(List.of(), references.stream().filter(reference -> !known.contains(reference)).toList()),
                    () -> assertTrue(references.contains("catalogs/data-class/financial"), "no service holds the retired data class"));
        }

        @Test
        @DisplayName("every external party names its kind as a reference into external-party-type, and the schema keeps no enum for it")
        void shouldReferenceTheKindsOfExternalParties() {
            Set<String> known = new TreeSet<>();
            data("catalog-external-party-type-entries.json").path("entries")
                    .forEach(entry -> known.add("catalogs/" + EXTERNAL_PARTY_TYPE + "/" + entry.path("id").asText()));
            List<String> kinds = new ArrayList<>();
            data("catalog-external-entries.json").path("entries")
                    .forEach(entry -> kinds.add(entry.path("value").path("kind").asText()));
            var schema = data("catalog-schema-external.json").path("schema");
            var kind = schema.path("properties").path("kind");
            assertAll(
                    () -> assertFalse(kinds.isEmpty(), "no external party names a kind"),
                    () -> assertEquals(List.of(), kinds.stream().filter(reference -> !known.contains(reference)).toList()),
                    () -> assertEquals(Set.of("catalogs/external-party-type/supplier", "catalogs/external-party-type/provider",
                            "catalogs/external-party-type/other"), Set.copyOf(kinds)),
                    () -> assertEquals("gdr-link", kind.path("format").asText()),
                    () -> assertEquals(List.of(EXTERNAL_PARTY_TYPE), texts(kind.path("gdr-catalogs"))),
                    () -> assertNull(schema.findValue("enum"), "the schema of external names an enum: " + schema));
        }

        @Test
        @DisplayName("every scenario that answers the declared list also answers the read, the entries and the schema of the four added catalogs")
        void shouldServeTheAddedCatalogsWhereverTheDeclaredListIsServed() throws Exception {
            var declared = data("catalogs-declared.json");
            List<String> serving = new ArrayList<>();
            List<String> missing = new ArrayList<>();
            List<String> names;
            try (Stream<Path> files = Files.list(Path.of("src/main/resources/scenarios"))) {
                names = files.map(file -> file.getFileName().toString()).filter(file -> file.endsWith(".json"))
                        .map(file -> file.substring(0, file.length() - ".json".length())).sorted().toList();
            }
            for (String name : names) {
                var routes = REGISTRY.resolve(name).orElseThrow().scenario().routes();
                var list = routes.get("GET " + CATALOGS_PATH);
                if (list == null || !declared.equals(list.body())) {
                    continue;
                }
                serving.add(name);
                for (String catalog : NEW_CATALOGS) {
                    var read = routes.get("GET " + CATALOG + catalog);
                    var schema = routes.get("GET " + CATALOG + catalog + "/schema");
                    var entry = routes.get("GET " + CATALOG + catalog + "/{id}");
                    if (read == null || !data("catalogs-" + catalog + ".json").equals(read.body())) {
                        missing.add(name + " " + catalog + " list");
                    }
                    if (schema == null || !data("catalog-schema-" + catalog + ".json").equals(schema.body())) {
                        missing.add(name + " " + catalog + " schema");
                    }
                    if (entry == null || entry.handler() != Handler.CATALOG_ENTRY
                            || !data("catalog-" + catalog + "-entries.json").equals(entry.body())) {
                        missing.add(name + " " + catalog + " entries");
                    }
                }
            }
            assertAll(
                    () -> assertTrue(serving.containsAll(List.of("workshop", "read-only", "catalog-admin", "empty")),
                            "the walk found no declared list in: " + serving),
                    () -> assertEquals(List.of(), missing));
        }

        @Test
        @DisplayName("git-unavailable refuses every write of catalog-admin that reaches the Git server")
        void shouldRefuseEveryWriteWhileTheDirectoryIsDown() {
            var scenario = REGISTRY.resolve("catalog-admin").orElseThrow().scenario();
            var down = scenario.state("git-unavailable").orElseThrow().routes();
            List<String> missing = new ArrayList<>();
            scenario.routes().forEach((key, route) -> {
                // The import preview only reads the pasted file; it writes nothing.
                // The refusals of a deletion (NOT_EXPIRED, 404) answer before anything is written; the deletion of an expired
                // repository is a transition of its own, and git-unavailable refuses it too.
                // A write into a read-only catalog is refused with READ_ONLY before anything is written.
                if (!key.startsWith("GET ") && !key.endsWith("/import/backstage/preview")
                        && !key.endsWith("/isms-incidents-2019/deletion") && !key.endsWith("/nope/deletion")
                        && !"READ_ONLY".equals(route.body().path("outcome").asText())) {
                    var refusal = down.get(key);
                    if (refusal == null || refusal.status() != 503) {
                        missing.add(key);
                    }
                }
            });
            assertEquals(List.of(), missing);
        }
    }

    @Test
    @DisplayName("answers the addresses of created entries and every linked address as canonical addresses")
    void shouldAnswerCanonicalAddresses() {
        var addresses = CanonicalAddresses.load(MockClient.MAPPER, CLASS_LOADER);
        try (var client = start("catalog-admin")) {
            for (String catalog : WRITABLE) {
                var address = json(client.change("POST", CATALOG + catalog, "{}")).path("address").asText();
                assertTrue(addresses.isCanonical(address), address);
            }
        }
        assertAll(
                () -> assertTrue(addresses.isCanonical("/directory/import")),
                () -> assertTrue(addresses.isCanonical("/directory/persons")),
                () -> assertTrue(addresses.isCanonical("/settings/profile")),
                () -> assertTrue(addresses.isCanonical("/catalogs/service/new")));
    }
}
