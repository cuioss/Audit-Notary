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
import de.cuioss.notary.audit.mock.scenario.Scenario;
import de.cuioss.notary.audit.mock.scenario.ScenarioState;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.ArrayList;
import java.util.List;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Walks every answer the mock serves and fails for a reference to a catalog entry in the form {@code <catalog>:<id>}
 * and for a link to a document in the form {@code <alias>:<kind>/<id>}. A reference to a catalog entry and a tag are
 * {@code catalogs/<catalog>/<id>}, a link to a document is {@code <element>/<type>/<id>}
 * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-store.adoc#GDR-STORE-28 and
 * https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-forms.adoc#GDR-FORMS-10).
 * <p>
 * The walk reads every text and every member name of an answer, which holds the fields of the format
 * {@code gdr-link}, the fields of the format {@code gdr-tag} and the members the register of the requests calls a
 * reference, and the examples of the schemas as well. It takes the answers twice, as the scenario files hold them and
 * as the mock sends them ({@link ServedAnswers}). The catalogs are the ones the scenarios serve.
 */
@DisplayName("The references to catalog entries and the links to documents in every served answer")
class ServedReferencesTest {

    /** The route that serves one catalog; its last segment is the id of the catalog. */
    private static final Pattern CATALOG_ROUTE = Pattern.compile("GET /api/v1/catalogs/([a-z0-9][a-z0-9-]*)");
    /** How many findings a failure names; the count names the rest. */
    private static final int SHOWN = 25;
    /** A colon, plain or encoded for a web address. */
    private static final String COLON = "(?::|%3[Aa])";
    /**
     * A link to a document with a colon: an alias, a colon, a kind, a slash and an id, the colon and the slash plain
     * or encoded for a web address. Two texts of the scenarios have that shape and are no link to a document: an entity
     * of the import answers of the service catalog, {@code <kind>:<namespace>/<name>} with the kinds
     * {@code component}, {@code resource} and {@code api}, and the media type of a {@code data:} address.
     */
    private static final Pattern COLON_LINK = Pattern.compile("(?<![A-Za-z0-9_/.@-])(?!(?:component|resource|api|data)"
            + COLON + ")[a-z][a-z0-9-]*" + COLON + "[a-z][a-z0-9-]*(?:/|%2[Ff])[A-Za-z0-9._-]+");

    /** A slash as it stands in a link and as it is written in a query. */
    private static final String SLASH = "(?:/|%2[Ff])";

    /** A segment of a link or of a path, up to its end in either writing. */
    private static final String SEGMENT = "([^/%?&#\"\\s]+)";

    /** A SAMM comparison: the report of the web app and the request of the REST API. */
    private static final String COMPARISON = "(?:/reports/samm-compare|/api/v1/samm/[^/?\"\\s]+/compare)";

    /** The form of a ULID, the id of a SAMM scope and of an assessment (doc/specification/category-samm.adoc, AUN-SAMM-1). */
    private static final Pattern ULID = Pattern.compile("[0-7][0-9A-HJKMNP-TV-Z]{25}");

    /**
     * Where a text names a SAMM scope, and an assessment where one follows it: a link or a web address
     * ({@code samm/scope/<scope>/assessment/<assessment>}), the read of a scope and a request below one of the REST
     * API, a request for a document of the repository of the assessments, the tag of a release
     * ({@code assessments/<id>/v<n>}), and the scope and the assessments in the query of a SAMM report or comparison.
     */
    private static final List<Pattern> SAMM_IDS = List.of(
            Pattern.compile("(?<![A-Za-z0-9_-])samm" + SLASH + "scope" + SLASH + SEGMENT + "(?:" + SLASH + "assessment" + SLASH
                    + SEGMENT + ")?"),
            Pattern.compile("/api/v1/samm/scopes/" + SEGMENT),
            Pattern.compile("/api/v1/samm/(?!scopes[/?\\s]|models[/?\\s])" + SEGMENT + "/"),
            Pattern.compile("/api/v1/(?:documents|drafts|releases)/samm-assessments/" + SEGMENT),
            Pattern.compile("(?<![A-Za-z0-9_/-])assessments/" + SEGMENT + "/v[0-9]+(?![A-Za-z0-9_/-])"),
            Pattern.compile("/reports/samm-[a-z-]+\\?(?:[^\"\\s#]*&)?scope=" + SEGMENT),
            Pattern.compile(COMPARISON + "\\?(?:[^\"\\s#]*&)?from=" + SEGMENT),
            Pattern.compile(COMPARISON + "\\?(?:[^\"\\s#]*&)?to=" + SEGMENT));

    /** The request for a SAMM scope, an assessment or a SAMM report; the pinned models have ids of their own. */
    private static final Pattern SAMM_REQUEST = Pattern
            .compile("/api/v1/samm/(?!models)|/samm-assessments/|/api/v1/reports/samm-");

    /** The request for a comparison of two assessments, whose answer names them in {@code from} and {@code to}. */
    private static final Pattern COMPARISON_REQUEST = Pattern.compile("/api/v1/samm/[^/?\\s]+/compare");

    /** The repository of the SAMM documents, by which an entry of any list names one of them. */
    private static final String SAMM_REPOSITORY = "samm-assessments";

    /** The member that lists the document types of a category: their ids are no ids of documents. */
    private static final String DOCUMENT_TYPES = "kinds";

    /** The members that hold the id of a scope or of an assessment in every answer. */
    private static final List<String> SAMM_MEMBERS = List.of("scope", "assessment");

    /** The members that hold the id of a scope or of an assessment where the object is one of them. */
    private static final List<String> ID_MEMBERS = List.of("id", "document", "slug");

    /** The members that name the two assessments in the answer to a comparison. */
    private static final List<String> COMPARED = List.of("from", "to");

    /** The member whose value is an assessment in every answer. */
    private static final String ASSESSMENT = "assessment";

    /**
     * The members of the answer to a SAMM request whose value, or whose elements, are a scope or an assessment; the
     * empty name is the answer itself. The subject of a scope, a practice and a person are none: their ids are those
     * of a catalog, of the model and of the directory.
     */
    private static final List<String> SAMM_OBJECTS = List.of("", "scopes", "assessments", "points", "from", "to");

    /** The id no scenario holds, by which the routes of an unknown scope or assessment are keyed: it names none. */
    private static final String UNKNOWN = "nope";

    private static List<Scenario> scenarios = List.of();
    private static Pattern oldForm = Pattern.compile("(?!)");

    @BeforeAll
    static void loadScenarios() {
        scenarios = ServedAnswers.scenarios();
        oldForm = oldForm(servedCatalogs());
    }

    /**
     * The ids of the catalogs any scenario serves, read from the routes.
     *
     * @return the ids, sorted
     */
    private static SortedSet<String> servedCatalogs() {
        SortedSet<String> catalogs = new TreeSet<>();
        for (Scenario scenario : scenarios) {
            Stream.concat(Stream.of(scenario.routes()), scenario.states().values().stream().map(ScenarioState::routes))
                    .flatMap(routes -> routes.keySet().stream()).map(CATALOG_ROUTE::matcher).filter(Matcher::matches)
                    .forEach(matcher -> catalogs.add(matcher.group(1)));
        }
        return catalogs;
    }

    /**
     * The old form of a reference to an entry of one of the catalogs: the id of the catalog, a colon, plain or encoded
     * for a web address, and an id. A name that runs on before the catalog and a path that follows the id make it
     * another text, as in a link to a document whose alias is the name of a catalog ({@code service:note/N-1}), which
     * {@link #COLON_LINK} finds.
     *
     * @param catalogs the ids of the catalogs
     * @return the pattern, to be found anywhere in a text
     */
    private static Pattern oldForm(SortedSet<String> catalogs) {
        String names = catalogs.stream().map(Pattern::quote).collect(Collectors.joining("|"));
        return Pattern.compile(
                "(?<![A-Za-z0-9_/-])(?:" + names + ")" + COLON + "[A-Za-z0-9_-]+(?![A-Za-z0-9_/#-])(?!%2[Ff])");
    }

    private static boolean hasOldForm(String text) {
        return oldForm.matcher(text).find() || COLON_LINK.matcher(text).find();
    }

    /**
     * @param text a text of an answer, a member name, the key of a route or the address of a link
     * @return the ids by which the text names a SAMM scope or an assessment; none for the scope no scenario holds
     */
    private static List<String> sammIds(String text) {
        List<String> ids = new ArrayList<>();
        for (Pattern pattern : SAMM_IDS) {
            var matcher = pattern.matcher(text);
            while (matcher.find()) {
                for (int group = 1; group <= matcher.groupCount() && !UNKNOWN.equals(matcher.group(1)); group++) {
                    if (matcher.group(group) != null) {
                        ids.add(matcher.group(group));
                    }
                }
            }
        }
        return ids;
    }

    /**
     * @param text a text of an answer, a member name, the key of a route or the address of a link
     * @return whether the text names a SAMM scope or an assessment by another id than a ULID; {@code new} is the word
     *         of the grammar in the place of either, and a placeholder in braces is the pattern of a route
     */
    private static boolean hasAReadableSammId(String text) {
        return sammIds(text).stream().anyMatch(ServedReferencesTest::isNoSammId);
    }

    private static boolean isNoSammId(String id) {
        return !"new".equals(id) && !UNKNOWN.equals(id) && !id.matches("\\{[a-z]+}") && !ULID.matcher(id).matches();
    }

    private static boolean isAFinding(String text) {
        return hasOldForm(text) || hasAReadableSammId(text);
    }

    /**
     * Collects the texts and member names of an answer that hold the old form or a readable id of a SAMM document.
     *
     * @param where    the scenario, the state and the request the answer belongs to
     * @param node     the answer, or a part of it
     * @param findings the findings so far
     * @param named    the ids of SAMM documents read so far, to show that the walk read any
     */
    private static void collect(String where, JsonNode node, SortedSet<String> findings, SortedSet<String> named) {
        collect(where, "", node, findings, named);
    }

    /**
     * Says whether a member holds the id of a SAMM scope or of an assessment.
     *
     * @param where  the scenario, the state and the request the answer belongs to
     * @param parent the member the object stands in, empty for the answer itself
     * @param object the object the member belongs to
     * @param member the name of the member
     * @return whether its text is such an id
     */
    private static boolean holdsASammId(String where, String parent, JsonNode object, String member) {
        if (SAMM_MEMBERS.contains(member)) {
            return true;
        }
        if (COMPARED.contains(member)) {
            return COMPARISON_REQUEST.matcher(where).find();
        }
        if (!ID_MEMBERS.contains(member)) {
            return false;
        }
        boolean sammDocument = SAMM_REPOSITORY.equals(object.path("repository").asText())
                && !DOCUMENT_TYPES.equals(parent);
        return sammDocument || ASSESSMENT.equals(parent)
                || SAMM_REQUEST.matcher(where).find() && SAMM_OBJECTS.contains(parent);
    }

    private static void collect(String where, String parent, JsonNode node, SortedSet<String> findings,
            SortedSet<String> named) {
        if (node.isTextual()) {
            named.addAll(sammIds(node.asText()));
            if (isAFinding(node.asText())) {
                findings.add(where + ": " + node.asText());
            }
        } else if (node.isObject()) {
            node.properties().forEach(member -> {
                if (isAFinding(member.getKey())) {
                    findings.add(where + ": the member " + member.getKey());
                }
                if (member.getValue().isTextual() && holdsASammId(where, parent, node, member.getKey())) {
                    named.add(member.getValue().asText());
                    if (isNoSammId(member.getValue().asText())) {
                        findings.add(where + ": the member " + member.getKey() + " " + member.getValue().asText());
                    }
                }
                collect(where, member.getKey(), member.getValue(), findings, named);
            });
        } else if (node.isArray()) {
            node.forEach(element -> collect(where, parent, element, findings, named));
        }
    }

    /**
     * @param findings the findings so far
     * @param named    the ids of SAMM documents read so far
     * @return the reader of a walk that adds what holds the old form or a readable id of a SAMM document, and a route
     *         that answered without a session
     */
    private static ServedAnswers.Reader reader(SortedSet<String> findings, SortedSet<String> named) {
        return new ServedAnswers.Reader() {

            @Override
            public void answer(String where, JsonNode body) {
                collect(where, body, findings, named);
            }

            @Override
            public void text(String where, String what, String text) {
                named.addAll(sammIds(text));
                if (isAFinding(text)) {
                    findings.add(where + ": " + what);
                }
            }

            @Override
            public void withoutSession(String where) {
                findings.add(where + ": answered without a session");
            }
        };
    }

    private static String report(SortedSet<String> findings) {
        return findings.size() + " findings of the form <catalog>:<id> or <alias>:<kind>/<id>, of a SAMM scope or assessment"
                + " named by another id than its ULID, or of a missing session,"
                + " the first:\n"
                + findings.stream().limit(SHOWN).collect(Collectors.joining("\n"));
    }

    @Test
    @DisplayName("the walk knows the catalogs the scenarios serve")
    void shouldKnowTheServedCatalogs() {
        SortedSet<String> catalogs = servedCatalogs();

        assertAll(() -> assertFalse(scenarios.isEmpty(), "no scenario was read"),
                () -> assertTrue(catalogs.containsAll(List.of("team", "role", "service", "company", "topic")),
                        "the catalogs of the routes: " + catalogs));
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds the old form")
    @ValueSource(strings = {"team:payments", "company:gip", "see team:payments, then service:ledger.",
            "/api/v1/documents?tagAll=company%3Agip", "/api/v1/references/resolve?ref=team%3apayments",
            "service:note/N-1", "test-notes:note/N-1", "samm-assessments:assessment/payments-2026-q2#sm",
            "see isms-register:risk/R-042.", "origin=service%3Anote%2FN-1",
            "/api/v1/isms/risks/draft?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23sm"})
    void shouldFindTheOldForm(String text) {
        assertTrue(hasOldForm(text), text);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes the form of the library, an entity of the service catalog and a text that only looks alike")
    @ValueSource(strings = {"catalogs/team/payments", "catalogs/company/gip", "isms/risk/R-042",
            "samm/scope/payments/assessment/2026-q2/practice/sm", "test-note/note/N-1", "subteam:payments",
            "team: payments", "/api/v1/references/resolve?ref=catalogs%2Fteam%2Fpayments",
            "origin=samm%2Fscope%2Fpayments%2Fassessment%2F2026-q2%2Fpractice%2Fsm", "component:default/billing-batch",
            "resource:default/payments-db", "api:default/payments-openapi", "data:image/svg+xml;base64,AAAA",
            "https://example.org/a:b/c", "assessments/shop-2026-q3/v1", "note: see/above"})
    void shouldPassEveryOtherForm(String text) {
        assertFalse(hasOldForm(text), text);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds a SAMM scope or an assessment that a link, an address, a request or a report names by another id than its ULID")
    @ValueSource(strings = {"samm/scope/shop", "/samm/scope/shop/assessment/" + SammIds.SHOP_2026_Q4,
            "samm/scope/" + SammIds.SHOP + "/assessment/2026-q3/practice/sm", "/samm/scope/" + SammIds.SHOP + "/assessment/2026-q4/release",
            "/samm/scope/01jzc3f5h7k9n1q3s5v7x9z1b4", "/samm/scope/SHOPSHOPSHOPSHOPSHOPSHOPSH",
            "/isms/risks/new?origin=samm%2Fscope%2Fshop%2Fassessment%2F" + SammIds.SHOP_2026_Q3 + "%2Fpractice%2Fsm",
            "GET /api/v1/isms/risks/draft?origin=samm%2Fscope%2F" + SammIds.SHOP + "%2Fassessment%2F2026-q3%2Fpractice%2Fsm",
            "GET /api/v1/samm/scopes/shop", "GET /api/v1/samm/shop/gaps", "POST /api/v1/samm/mobile/assessments",
            "GET /api/v1/documents/samm-assessments/shop-2026-q3", "PUT /api/v1/drafts/samm-assessments/shop-2026-q4",
            "POST /api/v1/releases/samm-assessments/2026-q3", "assessments/shop-2026-q3/v1",
            "GET /api/v1/samm/" + SammIds.SHOP + "/compare?from=2026-q3&to=" + SammIds.SHOP_2026_Q4,
            "GET /api/v1/samm/" + SammIds.SHOP + "/compare?from=" + SammIds.SHOP_2026_Q3 + "&to=2026-q4",
            "/reports/samm-trend?scope=shop", "/reports/samm-compare?scope=" + SammIds.SHOP + "&from=2026-q3&to=" + SammIds.SHOP_2026_Q4,
            "/reports/samm-compare?scope=" + SammIds.SHOP + "&from=" + SammIds.SHOP_2026_Q3 + "&to=2026-q4"})
    void shouldFindAReadableSammId(String text) {
        assertTrue(hasAReadableSammId(text), text);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes a SAMM scope and an assessment named by a ULID, the word new, and a text that names neither")
    @ValueSource(strings = {"samm/scope/" + SammIds.SHOP, "/samm/scope/new", "/samm/scope/" + SammIds.SHOP + "/assessment/new",
            "samm/scope/" + SammIds.SHOP + "/assessment/" + SammIds.SHOP_2026_Q3 + "/practice/sm",
            "/samm/scope/" + SammIds.SHOP + "?at=v1",
            "GET /api/v1/isms/risks/draft?origin=samm%2Fscope%2F" + SammIds.SHOP + "%2Fassessment%2F" + SammIds.SHOP_2026_Q3 + "%2Fpractice%2Fsm",
            "GET /api/v1/samm/scopes", "GET /api/v1/samm/scopes/" + SammIds.SHOP, "GET /api/v1/samm/models/v2.1.0",
            "GET /api/v1/samm/" + SammIds.SHOP + "/trend", "/reports/samm-trend", "/reports/samm-trend?scope=" + SammIds.SHOP,
            "/reports/samm-compare?scope=" + SammIds.SHOP + "&from=" + SammIds.SHOP_2026_Q3 + "&to=" + SammIds.SHOP_2026_Q4,
            "GET /api/v1/samm/scopes/{scope}", "GET /api/v1/samm/nope/gaps",
            "GET /api/v1/samm/" + SammIds.SHOP + "/compare?from=nope", "GET /api/v1/samm/" + SammIds.SHOP + "/compare",
            "GET /api/v1/samm/" + SammIds.SHOP + "/compare?from=" + SammIds.SHOP_2026_Q3 + "&to=" + SammIds.SHOP_2026_Q4,
            "POST /api/v1/documents/samm-assessments/" + SammIds.SHOP_2026_Q4 + "/transitions/samm.submit",
            "GET /api/v1/documents/samm-assessments/" + SammIds.SHOP + "/diff", "GET /api/v1/documents/isms-register/R-042",
            "GET /api/v1/isms/risks/draft?origin=samm%2Fscope%2Fnope%2Fassessment%2F2026%2Fpractice%2Fsm",
            "/isms/scope/shop", "catalogs/service/shop", "samm-scope-shop.json", "assessments/" + SammIds.SHOP_2026_Q3 + "/v1"})
    void shouldPassASammUlid(String text) {
        assertFalse(hasAReadableSammId(text), text);
    }

    private static SortedSet<String> findingsIn(String where, String answer, String id) throws Exception {
        SortedSet<String> findings = new TreeSet<>();
        collect(where.replace("<scope>", SammIds.SHOP), MockClient.MAPPER.readTree(answer.replace("<id>", id)), findings,
                new TreeSet<>());
        return findings;
    }

    @ParameterizedTest(name = "{0}: {1}")
    @DisplayName("the walk finds a readable id in each member that holds the id of a SAMM scope or of an assessment, and none where it is a ULID")
    @CsvSource(delimiter = '|', textBlock = """
            GET /api/v1/samm/scopes/<scope> | {"id": "<id>"}
            GET /api/v1/samm/scopes/<scope> | {"document": "<id>"}
            GET /api/v1/samm/scopes/<scope> | {"assessments": [{"id": "<id>"}]}
            GET /api/v1/samm/scopes/<scope> | {"assessments": [{"document": "<id>"}]}
            GET /api/v1/samm/scopes | {"scopes": [{"id": "<id>"}]}
            GET /api/v1/samm/scopes | {"scopes": [{"latest": {"assessment": "<id>"}}]}
            GET /api/v1/samm/scopes | {"scopes": [{"open": {"assessment": "<id>"}}]}
            GET /api/v1/samm/<scope>/trend | {"scope": "<id>"}
            GET /api/v1/samm/<scope>/trend | {"points": [{"assessment": "<id>"}]}
            GET /api/v1/samm/<scope>/trend | {"points": [{"document": "<id>"}]}
            GET /api/v1/samm/<scope>/compare | {"from": "<id>"}
            GET /api/v1/samm/<scope>/compare?from=a&to=b | {"to": "<id>"}
            GET /api/v1/documents/samm-assessments/<scope> | {"slug": "<id>"}
            GET /api/v1/documents/samm-assessments/<scope> | {"id": "<id>"}
            link create-shop-assessment POST /api/v1/samm/<scope>/assessments | {"scope": "<id>"}
            link create-shop-assessment POST /api/v1/samm/<scope>/assessments | {"id": "<id>"}
            GET /api/v1/isms/gaps?scope=<scope> | {"scope": "<id>"}
            GET /api/v1/isms/gaps?scope=<scope> | {"assessment": {"id": "<id>"}}
            GET /api/v1/isms/gaps?scope=<scope> | {"assessment": {"document": "<id>"}}
            GET /api/v1/reports/summary | {"samm": {"latest": [{"scope": "<id>"}]}}
            GET /api/v1/reports/summary | {"samm": {"latest": [{"assessment": "<id>"}]}}
            GET /api/v1/search | {"entries": [{"repository": "samm-assessments", "id": "<id>"}]}
            event document-saved | {"repository": "samm-assessments", "id": "<id>"}
            """)
    void shouldFindAReadableSammIdInAMember(String request, String answer) throws Exception {
        String where = "workshop#ready " + request;

        SortedSet<String> readable = findingsIn(where, answer, "shop-2026-q3");
        SortedSet<String> ulid = findingsIn(where, answer, SammIds.SHOP_2026_Q3);

        assertAll(() -> assertEquals(1, readable.size(), readable::toString),
                () -> assertEquals(0, ulid.size(), ulid::toString));
    }

    @ParameterizedTest(name = "{0}: {1}")
    @DisplayName("the walk takes a readable id in a member that holds no id of a SAMM scope or of an assessment")
    @CsvSource(delimiter = '|', textBlock = """
            GET /api/v1/samm/scopes/<scope> | {"subject": {"kind": "team", "id": "identity"}}
            GET /api/v1/samm/scopes/<scope> | {"practices": [{"id": "sm"}]}
            GET /api/v1/samm/scopes/<scope> | {"from": "draft", "to": "v1"}
            GET /api/v1/samm/<scope>/compare | {"overall": {"from": 1.5, "to": 2.0}}
            GET /api/v1/samm/models/v2.2.0 | {"id": "v2.2.0"}
            GET /api/v1/documents/isms-register/R-042 | {"id": "R-042", "document": "R-042", "slug": "r-042"}
            GET /api/v1/documents/isms-register/R-042/diff | {"from": "draft", "to": "v1"}
            GET /api/v1/search | {"entries": [{"repository": "isms-register", "id": "R-042"}]}
            GET /api/v1/admin/categories/samm | {"kinds": [{"id": "scope", "repository": "samm-assessments"}]}
            event document-saved | {"repository": "isms-register", "id": "R-042"}
            """)
    void shouldTakeAReadableIdOfAnotherKind(String request, String answer) throws Exception {
        SortedSet<String> findings = findingsIn("workshop#ready " + request, answer, "unused");

        assertEquals(0, findings.size(), findings::toString);
    }

    @Test
    @DisplayName("no route, link or event of any state of any scenario holds the old form or a readable id of a SAMM document")
    void shouldHoldNoOldFormInAnyScenario() {
        SortedSet<String> findings = new TreeSet<>();
        SortedSet<String> named = new TreeSet<>();

        int answers = ServedAnswers.inFiles(scenarios, reader(findings, named));

        assertTrue(answers > 0, "no answer was read");
        assertTrue(named.containsAll(List.of(SammIds.PAYMENTS, SammIds.SHOP, SammIds.SHOP_2026_Q3)), "the SAMM ids read: " + named);
        assertEquals(0, findings.size(), () -> report(findings));
    }

    @Test
    @DisplayName("no answer the mock sends to the GET requests of any state of any scenario holds the old form or a readable id of a SAMM document")
    void shouldServeNoOldForm() {
        SortedSet<String> findings = new TreeSet<>();
        SortedSet<String> named = new TreeSet<>();

        int answers = ServedAnswers.served(scenarios, reader(findings, named));

        assertTrue(answers > scenarios.size(), "fewer requests than scenarios: " + answers);
        assertTrue(named.containsAll(List.of(SammIds.PAYMENTS, SammIds.SHOP, SammIds.SHOP_2026_Q3)), "the SAMM ids read: " + named);
        assertEquals(0, findings.size(), () -> report(findings));
    }
}
