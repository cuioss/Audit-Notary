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
import de.cuioss.notary.audit.mock.runtime.CanonicalAddresses;
import de.cuioss.notary.audit.mock.scenario.Scenario;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.SortedSet;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Walks every answer the mock serves and fails for a web address the check of the form does not accept
 * (doc/specification/web-app.adoc, AUN-WEB-3): every member {@code address} of an answer, of a Due item, a search
 * result, a list entry and an event, is an address of a fixed lens or has the one form
 * {@code /<element>/<type>/<id>}, with a query the address admits. The check is the one of a login's return, which
 * knows no content element and no type, so the walk also reads every address of the form with the grammar of its
 * element: the one of its module, or the generic one of a document category.
 * <p>
 * The answers are taken twice, as the scenario files hold them and as the mock sends them ({@link ServedAnswers}).
 */
@DisplayName("The web addresses in every served answer")
class ServedAddressesTest {

    private static final String ADDRESS = "address";
    /** The grammars of the content elements, which name the modules whose addresses have the one form. */
    private static final Path GRAMMARS = Path.of("../web-app/src/lib/modules/grammars.json");

    /**
     * The first segments that are no document category: those of the listed addresses, a module whose addresses are
     * listed among them, and the modules with a grammar of their own.
     */
    private static Set<String> modules = Set.of();
    /** The grammar of every module that has one: a served address of such a module is one its grammar reads. */
    private static Map<String, List<Pattern>> grammars = Map.of();
    /** The generic grammar of a document category, which reads the address of every element that is no module. */
    private static List<Pattern> categoryGrammar = List.of();
    /** The first segments of the listed addresses, which the check of the form reads and no grammar. */
    private static Set<String> listed = Set.of();
    /** The ids of the document categories the scenarios know: those that have a schema among the data files. */
    private static Set<String> categories = Set.of();
    /** How many findings a failure names; the count names the rest. */
    private static final int SHOWN = 25;
    private static final CanonicalAddresses ADDRESSES = CanonicalAddresses.load(MockClient.MAPPER,
            ServedAddressesTest.class.getClassLoader());

    /** The form of a ULID, the id of a SAMM scope and of an assessment (doc/specification/category-samm.adoc, AUN-SAMM-1). */
    private static final Pattern ULID = Pattern.compile("[0-9A-HJKMNP-TV-Z]{26}");

    private static List<Scenario> scenarios = List.of();

    @BeforeAll
    static void loadScenarios() {
        scenarios = ServedAnswers.scenarios();
        listed = firstSegmentsOfTheListedAddresses();
        modules = notCategories();
        JsonNode file = grammarsFile();
        grammars = moduleGrammars(file);
        categoryGrammar = compile(file.path("category"));
        categories = categoriesOfTheData();
    }

    /**
     * @return the ids of the document categories that have a schema among the data files
     */
    private static Set<String> categoriesOfTheData() {
        Pattern schema = Pattern.compile("categories-(.+)-schema\\.json");
        try (var files = Files.list(Path.of("src/main/resources/scenarios/data"))) {
            return files.map(file -> schema.matcher(file.getFileName().toString())).filter(Matcher::matches)
                    .map(matcher -> matcher.group(1)).collect(Collectors.toCollection(TreeSet::new));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * @param entry   an entry of an answer that holds an address
     * @param address its address
     * @return whether the first segment of the address is one the scenarios know: the one of a listed address, the id
     *         of a module, the id of a document category that has a schema, or the document category the entry itself
     *         names as its element, as an entry of the rail does; the form alone admits every other first segment as well
     */
    private static boolean isOfAKnownElement(JsonNode entry, String address) {
        String[] segments = address.split("[/?]");
        return segments.length < 2 || modules.contains(segments[1]) || categories.contains(segments[1])
                || "category".equals(entry.path("source").asText()) && segments[1].equals(entry.path("element").asText());
    }

    /**
     * @param address a served address, a path with an optional query
     * @return whether the check of the form accepts it
     */
    private static boolean isAccepted(String address) {
        return address.equals(ADDRESSES.checkReturn(address));
    }

    /**
     * @param entry   an entry of an answer that holds an address
     * @param address its address
     * @return whether the address of a document names the document type the entry gives: an entry with a
     *         {@code category} and a {@code kind} whose address stands below that category, as a list entry and a
     *         search result have it, carries the kind as the type; an entry of a module, whose addresses have a grammar
     *         of their own, and every other entry pass
     */
    private static boolean namesItsType(JsonNode entry, String address) {
        JsonNode category = entry.path("category");
        JsonNode kind = entry.path("kind");
        if (!category.isTextual() || !kind.isTextual() || modules.contains(category.asText())
                || !address.startsWith("/" + category.asText() + "/")) {
            return true;
        }
        String[] segments = address.split("[/?]");
        return segments.length < 4 || segments[2].equals(kind.asText());
    }

    /**
     * @return the first segments of the listed addresses; the empty one is that of the start page
     */
    private static Set<String> firstSegmentsOfTheListedAddresses() {
        Set<String> found = new TreeSet<>();
        for (JsonNode entry : canonicalFile().path("addresses")) {
            String[] segments = entry.path("pattern").asText().split("/");
            found.add(segments.length > 1 ? segments[1] : "");
        }
        return found;
    }

    /**
     * @return the first segments of the listed addresses and the ids of the modules that have a grammar
     */
    private static Set<String> notCategories() {
        Set<String> found = new TreeSet<>(listed);
        found.remove("");
        grammarsFile().path("modules").fieldNames().forEachRemaining(found::add);
        return found;
    }

    private static JsonNode canonicalFile() {
        try (var file = ServedAddressesTest.class.getClassLoader().getResourceAsStream(CanonicalAddresses.RESOURCE)) {
            return MockClient.MAPPER.readTree(file);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static JsonNode grammarsFile() {
        try {
            return MockClient.MAPPER.readTree(GRAMMARS.toFile());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /**
     * @param file the content of {@code grammars.json}
     * @return the anchored patterns of every module that has a grammar, by the module's id
     */
    private static Map<String, List<Pattern>> moduleGrammars(JsonNode file) {
        Map<String, List<Pattern>> found = new TreeMap<>();
        file.path("modules").properties().forEach(module -> found.put(module.getKey(), compile(module.getValue())));
        return found;
    }

    /**
     * @param grammar the entries of a grammar, each with its {@code pattern}
     * @return the anchored pattern of every entry: a word as it stands, a placeholder at the first place by the
     *         pattern of a segment, {@code {type}} by the pattern of a type and every other placeholder by the pattern
     *         of an id
     */
    private static List<Pattern> compile(JsonNode grammar) {
        JsonNode canonical = canonicalFile();
        JsonNode rule = canonical.path("rule");
        List<Pattern> patterns = new ArrayList<>();
        for (JsonNode entry : grammar) {
            StringBuilder source = new StringBuilder();
            String[] segments = entry.path("pattern").asText().substring(1).split("/");
            for (int at = 0; at < segments.length; at++) {
                source.append('/');
                if (!segments[at].startsWith("{")) {
                    source.append(Pattern.quote(segments[at]));
                } else if (at == 0) {
                    source.append("(?:").append(canonical.path("segment").asText()).append(')');
                } else {
                    source.append("(?:").append(rule.path("{type}".equals(segments[at]) ? "type" : "id").asText())
                            .append(')');
                }
            }
            patterns.add(Pattern.compile(source.toString()));
        }
        return patterns;
    }

    /**
     * @param address a served address
     * @return whether a grammar reads it: the one of its module, or the generic one of a document category for every
     *         other element. An address of a fixed lens passes, because the check of the form reads it by its listed
     *         pattern, and an element whose grammar holds no entry reads nothing.
     */
    private static boolean isReadByItsGrammar(String address) {
        return isReadByAGrammar(address, grammars);
    }

    /**
     * @param address a served address
     * @param ofModules the grammar of every module, by the module's id
     * @return whether the grammar of its element reads the address, as {@link #isReadByItsGrammar(String)} says
     */
    private static boolean isReadByAGrammar(String address, Map<String, List<Pattern>> ofModules) {
        String path = address.split("\\?", 2)[0];
        String[] segments = path.split("/");
        String element = segments.length > 1 ? segments[1] : "";
        if (listed.contains(element)) {
            return true;
        }
        return ofModules.getOrDefault(element, categoryGrammar).stream()
                .anyMatch(pattern -> pattern.matcher(path).matches());
    }

    private static void collect(String where, JsonNode node, SortedSet<String> findings) {
        if (node.isObject()) {
            node.properties().forEach(member -> {
                JsonNode value = member.getValue();
                if (ADDRESS.equals(member.getKey()) && value.isTextual()
                        && !(isAccepted(value.asText()) && namesItsType(node, value.asText())
                        && isReadByItsGrammar(value.asText()) && isOfAKnownElement(node, value.asText()))) {
                    findings.add(where + ": " + value.asText());
                }
                collect(where, value, findings);
            });
        } else if (node.isArray()) {
            node.forEach(element -> collect(where, element, findings));
        }
    }

    /**
     * @param findings the findings so far
     * @param read     the addresses read so far, to show that the walk read any
     * @return the reader of a walk
     */
    private static ServedAnswers.Reader reader(SortedSet<String> findings, SortedSet<String> read) {
        return new ServedAnswers.Reader() {

            @Override
            public void answer(String where, JsonNode body) {
                collect(where, body, findings);
                body.findValues(ADDRESS).stream().filter(JsonNode::isTextual).forEach(value -> read.add(value.asText()));
            }

            @Override
            public void text(String where, String what, String text) {
                // An address is a member of an answer: a route key and an answer that is no JSON hold none.
            }

            @Override
            public void withoutSession(String where) {
                findings.add(where + ": answered without a session");
            }
        };
    }

    /**
     * @param read the addresses a walk read
     * @return those of a SAMM scope or of an assessment that name it by another id than its ULID
     */
    private static List<String> withAReadableSammId(SortedSet<String> read) {
        return read.stream().filter(ServedAddressesTest::hasAReadableSammId).toList();
    }

    private static boolean hasAReadableSammId(String address) {
        String[] segments = address.split("[/?]");
        if (segments.length < 4 || !"samm".equals(segments[1]) || !"scope".equals(segments[2])) {
            return false;
        }
        return isNoSammId(segments[3]) || segments.length > 5 && "assessment".equals(segments[4]) && isNoSammId(segments[5]);
    }

    /** {@code new} is the word of the grammar in the place of a scope and of an assessment. */
    private static boolean isNoSammId(String segment) {
        return !"new".equals(segment) && !ULID.matcher(segment).matches();
    }

    private static String report(SortedSet<String> findings) {
        return findings.size() + " addresses the parser does not accept, or answers without a session, the first:\n"
                + findings.stream().limit(SHOWN).collect(Collectors.joining("\n"));
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk passes an address of a fixed lens and an address of the one form")
    @ValueSource(strings = {"/", "/catalogs/team/payments", "/categories", "/categories/test-note/edit",
            "/categories/test-note/edit?file=category.yaml", "/categories/test-note/activate", "/test-note",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release"})
    void shouldPassTheForm(String address) {
        assertTrue(isAccepted(address), address);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds an address that has the form and whose first segment names nothing the scenarios know")
    @ValueSource(strings = {"/incidents", "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E", "/no-such-category/note/x"})
    void shouldFindAnAddressOfNoKnownElement(String address) {
        var ofAModule = MockClient.MAPPER.createObjectNode().put("source", "module").put("element", "incident-reports");
        assertTrue(isAccepted(address), address);
        assertFalse(isOfAKnownElement(MockClient.MAPPER.createObjectNode(), address), address);
        assertFalse(isOfAKnownElement(ofAModule, address), address);
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk takes the first segment of a listed address, of a module and of a document category")
    @ValueSource(strings = {"/", "/settings/appearance", "/samm/scope/payments", "/incident-reports/year/2026",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1"})
    void shouldTakeAnAddressOfAKnownElement(String address) {
        assertTrue(isOfAKnownElement(MockClient.MAPPER.createObjectNode(), address), address);
    }

    @Test
    @DisplayName("the walk takes the address of an entry that names a document category as its element, and no other one")
    void shouldTakeTheCategoryAnEntryNames() {
        var entry = MockClient.MAPPER.createObjectNode().put("source", "category").put("element", "supplier-assessment");
        assertTrue(isOfAKnownElement(entry, "/supplier-assessment"));
        assertFalse(isOfAKnownElement(entry, "/incidents"));
    }

    @ParameterizedTest(name = "{0}")
    @DisplayName("the walk finds an address outside the form and a query it does not admit")
    @ValueSource(strings = {"/categories/test-note/a/b/c", "/test-note/Note/x", "/test-note/note/x?kind=note", "/api/v1/documents", "test-note/note/x",
            "https://example.org/test-note"})
    void shouldFindEveryOtherForm(String address) {
        assertFalse(isAccepted(address), address);
    }

    @Test
    @DisplayName("no route, link or event of any state of any scenario holds an address the parser does not accept")
    void shouldHoldOnlyAcceptedAddressesInEveryScenario() {
        SortedSet<String> findings = new TreeSet<>();
        SortedSet<String> read = new TreeSet<>();

        int answers = ServedAnswers.inFiles(scenarios, reader(findings, read));

        assertTrue(answers > 0, "no answer was read");
        assertTrue(read.size() > scenarios.size(), "fewer addresses than scenarios: " + read.size());
        assertEquals(0, findings.size(), () -> report(findings));
        assertEquals(List.of(), withAReadableSammId(read));
    }

    @Test
    @DisplayName("no answer the mock sends to the GET requests of any state of any scenario holds an address the parser does not accept")
    void shouldServeOnlyAcceptedAddresses() {
        SortedSet<String> findings = new TreeSet<>();
        SortedSet<String> read = new TreeSet<>();

        int answers = ServedAnswers.served(scenarios, reader(findings, read));

        assertTrue(answers > scenarios.size(), "fewer requests than scenarios: " + answers);
        assertTrue(read.size() > scenarios.size(), "fewer addresses than scenarios: " + read.size());
        assertEquals(0, findings.size(), () -> report(findings));
        assertEquals(List.of(), withAReadableSammId(read));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/samm", "/samm/scope/new", "/samm/scope/payments",
            "/samm/scope/payments/assessment/2026-q4/practice/sm", "/samm/scope/payments/assessment/2026-q4/release",
            "/", "/settings/appearance", "/catalogs/team/payments", "/test-note", "/test-note/new", "/test-note/note/new",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release", "/incident-reports", "/incident-reports/year/2026",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=notifications", "/threat-models",
            "/threat-models/service/payment-api", "/threat-models/service/payment-api/model/new?recipe=stride",
            "/threat-models/service/payment-api/model/checkout-flow/release"})
    @DisplayName("takes an address of a fixed lens and an address the grammar of its element reads")
    void shouldTakeAnAddressOfTheGrammar(String address) {
        assertTrue(isReadByItsGrammar(address), address);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/samm/payments", "/samm/payments/2026-q4", "/samm/payments/2026-q4/sm", "/samm/new",
            "/samm/scope", "/samm/scope/payments/assessment/2026-q4/practice", "/samm/scope/payments/target/x",
            "/incident-reports/2026/x", "/incident-reports/year/2026/incident", "/incident-reports/year",
            "/threat-models/payment-api", "/threat-models/payment-api/checkout-flow",
            "/threat-models/payment-api/checkout-flow/release", "/threat-models/service/payment-api/model",
            "/test-note/my-note", "/test-note/note/x/edit", "/test-note/note/x/part/y",
            "/supplier-assessment/assessment/x/release/now", "/no-such-category/my-note"})
    @DisplayName("finds an address that has the form and that the grammar of its element, a module or a document category, does not read")
    void shouldFindAnAddressOutsideTheGrammar(String address) {
        assertTrue(isAccepted(address), address);
        assertFalse(isReadByItsGrammar(address), address);
    }

    @Test
    @DisplayName("has a grammar with an entry for every module it names and for a document category")
    void shouldHaveAGrammarWithAnEntry() {
        assertFalse(grammars.isEmpty());
        grammars.forEach((module, grammar) -> assertFalse(grammar.isEmpty(), module));
        assertFalse(categoryGrammar.isEmpty());
    }

    @Test
    @DisplayName("finds every address of an element whose grammar holds no entry")
    void shouldFindAnAddressOfAnElementWithoutAGrammar() {
        Map<String, List<Pattern>> withoutEntries = Map.of("samm", List.of());

        assertTrue(isReadByItsGrammar("/samm/scope/payments"));
        assertFalse(isReadByAGrammar("/samm", withoutEntries));
        assertFalse(isReadByAGrammar("/samm/scope/payments", withoutEntries));
    }

    @Test
    @DisplayName("finds a served address of a SAMM scope or of an assessment that names it by a readable id, and takes a ULID and the word new")
    void shouldFindAReadableSammId() {
        String shop = "/samm/scope/" + SammIds.SHOP;
        String lowerCase = "/samm/scope/" + SammIds.SHOP.toLowerCase(Locale.ROOT);
        SortedSet<String> read = new TreeSet<>(List.of("/samm", "/samm/scope/new", shop, shop + "/assessment/new",
                shop + "/assessment/" + SammIds.SHOP_2026_Q4 + "/practice/sm?at=v1", shop + "?at=v1", "/samm/scope/shop",
                "/samm/scope/shop/assessment/" + SammIds.SHOP_2026_Q4, shop + "/assessment/2026-q4",
                shop + "/assessment/2026-q4/release", lowerCase, "/isms/scope/shop"));

        assertEquals(List.of(shop + "/assessment/2026-q4", shop + "/assessment/2026-q4/release", lowerCase, "/samm/scope/shop",
                "/samm/scope/shop/assessment/" + SammIds.SHOP_2026_Q4), withAReadableSammId(read));
    }

}
