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

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import de.cuioss.notary.audit.service.LibraryRepositoryRules;
import de.cuioss.test.juli.LogAsserts;
import de.cuioss.test.juli.TestLogLevel;
import de.cuioss.test.juli.junit5.EnableTestLogger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeFalse;

@EnableTestLogger
@DisplayName("The content elements: categories, rail, content-language and the files beside them (AUN-CONF-1)")
class ContentRulesTest {

    private static final String SAMM = "modules/samm.yaml";
    private static final String CATEGORY = "categories/supplier-assessment/category.yaml";
    private static final String KINDS = "categories/supplier-assessment/kinds.yaml";

    private final ConfigurationLoader loader = new ConfigurationLoader(_ -> null, new LibraryRepositoryRules());

    @TempDir
    private Path directory;

    /** The example configuration with one document category, so that every rule has something to refuse. */
    @BeforeEach
    void openDirectory() throws IOException {
        ExampleConfiguration.copyTo(directory);
        write(CATEGORY, """
                id: supplier-assessment
                display:
                  name: {en: Supplier assessments, de: Lieferantenbewertungen}
                  description: {en: Assessments of the suppliers, de: Bewertungen der Lieferanten}
                  icon: kind-document
                  color: blue
                requires: {}
                owner: catalogs/team/security
                """);
        write(KINDS, """
                kinds:
                  - id: assessment
                    repository: samm-assessments
                    display:
                      name: {en: Assessment, de: Bewertung}
                      description: {en: One supplier, de: Ein Lieferant}
                      icon: kind-report
                      color: grey
                """);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "  - id: isms\n",
                "  - id: isms\n  - id: supplier-assessment\n    exclude-kinds: [assessment]\n");
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "entries: []",
                "entries: [supplier-assessment]");
        ExampleConfiguration.place(directory.resolve(ConfigurationLoader.FILE_NAME), "+",
                "  supplier-assessment: { repository: samm-assessments }\n");
    }

    private void write(String file, String text) throws IOException {
        var path = directory.resolve(file);
        Files.createDirectories(path.getParent());
        Files.writeString(path, text);
    }

    private List<String> violations() {
        return loader.read(directory).violations().stream().map(ContentRulesTest::text).toList();
    }

    private static String text(Violation violation) {
        return violation.place() + " " + violation.code();
    }

    @Test
    @DisplayName("a valid configuration is read with its switches, rail, language and part states")
    void valid() {
        var result = loader.read(directory);

        assertEquals(List.of(), result.violations());
        assertEquals(List.of(), result.warnings());
        assertNotNull(result.configuration());
        var content = result.configuration().content();
        assertEquals("en", content.language());
        assertEquals(new ContentSettings.Element("samm", false, List.of()), content.elements().getFirst());
        assertEquals(new ContentSettings.Element("supplier-assessment", false, List.of("assessment")),
                content.elements().getLast());
        assertEquals(new ContentSettings.RailGroup("work", Map.of("en", "Work", "de", "Arbeit"),
                List.of("samm", "threat-models", "incident-reports", "isms")), content.rail().getFirst());
        assertEquals(PartState.USED, content.parts().get("samm").get("gaps"));
        assertEquals(4, content.parts().size());
    }

    @Test
    @DisplayName("the display descriptors of the module files and of the category definition are kept as written")
    void displays() {
        var content = loader.read(directory).configuration().content();

        var elements = new TreeSet<>(List.of("supplier-assessment"));
        ModuleRegistry.MODULES.forEach(module -> elements.add(module.id()));
        assertEquals(elements, content.displays().keySet());
        assertEquals(new DisplayDescriptor(
                        Map.of("en", "Supplier assessments", "de", "Lieferantenbewertungen"),
                        Map.of("en", "Assessments of the suppliers", "de", "Bewertungen der Lieferanten"), "kind-document", "blue"),
                content.displays().get("supplier-assessment"));
        assertEquals(Map.of("en", "SAMM", "de", "SAMM"), content.displays().get("samm").name());
    }

    @Test
    @DisplayName("an icon outside the icon set is a warning, and the descriptor keeps its name")
    void unknownIconIsKept() throws Exception {
        ExampleConfiguration.replace(directory.resolve(CATEGORY), "icon: kind-document", "icon: clipboard-list");

        var result = loader.read(directory);

        assertEquals(List.of(), result.violations());
        assertEquals(List.of(CATEGORY + "#/display/icon ICON_UNKNOWN"), result.warnings().stream().map(ContentRulesTest::text).toList());
        assertEquals("clipboard-list", result.configuration().content().displays().get("supplier-assessment").icon());
    }

    static List<String> modules() {
        return ModuleRegistry.MODULES.stream().map(ModuleDeclaration::id).toList();
    }

    @ParameterizedTest
    @MethodSource("modules")
    @DisplayName("the module files of the tests are the examples of the concept")
    void examples(String module) throws Exception {
        var concept = Files.readString(Path.of("../doc/concepts/configurable-content.adoc"));
        var block = Pattern.compile("----\\n(module: " + module + "\\n.*?)\\n----\\n", Pattern.DOTALL).matcher(concept);
        assertTrue(block.find(), "the concept has no example of " + module);
        var yaml = new ObjectMapper(new YAMLFactory());

        assertEquals(yaml.readTree(block.group(1)),
                yaml.readTree(ExampleConfiguration.DIRECTORY.resolve("modules/" + module + ".yaml").toFile()));
    }

    @Test
    @DisplayName("the configuration of the integration stack is valid")
    void integrationStack() {
        var result = loader.read(Path.of("../integration-tests/src/main/docker/audit-notary-config"));

        assertEquals(List.of(), result.violations());
        assertEquals(List.of(), result.warnings());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', ignoreLeadingAndTrailingWhitespace = false, value = {
            "a module without an entry|  - id: isms~|``|/categories CATEGORY_MISSING;/placement/isms UNKNOWN_CATEGORY;/rail/groups/0/entries/3 UNKNOWN_CATEGORY",
            "a document category without an entry|  - id: supplier-assessment~    exclude-kinds: [assessment]~|``|/categories CATEGORY_MISSING;/placement/supplier-assessment UNKNOWN_CATEGORY;/rail/groups/1/entries/0 UNKNOWN_CATEGORY",
            "an unknown content element|  - id: isms~|  - id: isms~  - id: other~|/categories/4/id UNKNOWN_CATEGORY;/placement/other ENTRY_MISSING",
            "a content element listed twice|  - id: isms~|  - id: isms~  - id: isms~|/categories/4/id DUPLICATE_CATEGORY",
            "exclude-kinds on a module|  - id: isms~|  - {id: isms, exclude-kinds: [risk]}~|/categories/3/exclude-kinds UNKNOWN_PROPERTY",
            "an unknown document type|exclude-kinds: [assessment]|exclude-kinds: [review]|/categories/4/exclude-kinds/0 UNKNOWN_KIND",
            "an unknown key of an entry|  - id: isms~|  - {id: isms, on: true}~|/categories/3/on UNKNOWN_PROPERTY",
            "a switch that is no boolean|  - id: isms~|  - {id: isms, off: maybe}~|/categories/3/off TYPE",
            "an entry that is no mapping|  - id: isms~|  - id: isms~  - other~|/categories/4 TYPE",
            "an entry without an id|  - id: isms~|  - id: isms~  - off: true~|/categories/4/id REQUIRED",
            "a content language outside the list|content-language: en|content-language: fr|/content-language ENUM",
            "a missing content language|content-language: en~|``|/content-language REQUIRED",
            "a rail entry that is no content element|entries: [samm,|entries: [other, samm,|/rail/groups/0/entries/0 UNKNOWN_CATEGORY",
            "a rail entry listed twice|entries: [supplier-assessment]|entries: [supplier-assessment, samm]|/rail/groups/1/entries/1 DUPLICATE_ENTRY",
            "a rail group listed twice|id: documents|id: work|/rail/groups/1/id DUPLICATE_GROUP",
            "a rail group without a name in German|name: {en: Work, de: Arbeit}|name: {en: Work}|/rail/groups/0/name/de REQUIRED",
            "a rail group without a name|      name: {en: Work, de: Arbeit}~|``|/rail/groups/0/name REQUIRED",
            "a rail group id of another form|id: documents|id: My Documents|/rail/groups/1/id PATTERN",
            "a rail group with the id of the group of the fixed lenses|id: documents|id: registers|/rail/groups/1/id RESERVED_ID",
            "an unknown key of the rail|rail:~|rail:~  order: 1~|/rail/order UNKNOWN_PROPERTY",
            "an unknown key of a rail group|    - id: work~|    - id: work~      icon: star~|/rail/groups/0/icon UNKNOWN_PROPERTY",
            "a rail group without entries|      entries: [supplier-assessment]~|``|/rail/groups/1/entries REQUIRED",
            "a rail without groups|rail:~  groups:|rail: {}~other:|/rail/groups REQUIRED",
            "a rail that is no mapping|rail:~  groups:|rail: none~other:|/rail TYPE"})
    @DisplayName("audit-notary.yaml refuses")
    void policyFile(String name, String original, String replacement, String expected) throws Exception {
        assertRefused(ConfigurationLoader.FILE_NAME, original, replacement, expected);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', ignoreLeadingAndTrailingWhitespace = false, value = {
            "another module id|module: samm|module: isms|/module ID_MISMATCH",
            "an unknown key|module: samm|module: samm~deadlines: 1|/deadlines UNKNOWN_PROPERTY",
            "an unknown setting|settings:~|settings:~  scale: 5~|/settings/scale UNKNOWN_PROPERTY",
            "an unknown part|parts:~|parts:~  - {id: other, state: used, name: {en: Other, de: Anderes}}~|/parts/0/id UNKNOWN_PART",
            "a missing part|  - {id: evidence, state: used, name: {en: Evidence, de: Nachweise}}~|``|/parts PART_MISSING",
            "a part listed twice|parts:~|parts:~  - {id: scope, state: used, name: {en: Scopes, de: Bereiche}}~|/parts/1/id DUPLICATE_ENTRY",
            "an unknown state|{id: evidence, state: used|{id: evidence, state: hidden|/parts/6/state ENUM",
            "a part off that another in use relies on|{id: gaps, state: used|{id: gaps, state: off|/parts/3/state PART_REQUIRED",
            "a part off that a shown one relies on|{id: gaps, state: used, name: {en: Gaps, de: Lücken}}~  - {id: risk-bridge, state: used|{id: gaps, state: off, name: {en: Gaps, de: Lücken}}~  - {id: risk-bridge, state: shown|/parts/3/state PART_REQUIRED",
            "a part without a name in German|de: Nachweise}|fr: Preuves}|/parts/6/name/fr UNKNOWN_PROPERTY;/parts/6/name/de REQUIRED",
            "a colour outside the set|color: blue|color: red|/display/color ENUM",
            "a placeholder|en: Scopes|en: '${SCOPES}'|/parts/0/name/en PLACEHOLDER",
            "an owner that is no team or role|module: samm|module: samm~owner: Alex|/owner PATTERN",
            "an owner with a colon|module: samm|module: samm~owner: role:ciso|/owner PATTERN",
            "a model version of another release|- version: v2.1.0~      source|- version: v1.5.0~      source|/settings/models/1/version ENUM;/settings/tailoring/1/version REFERENCE_NOT_FOUND;/settings/tailoring ENTRY_MISSING",
            "a security practice that is missing|            - {id: sm, name: Strategy and Metrics}~|``|/settings/tailoring/0/functions/0/practices ENTRY_MISSING",
            "an unknown security practice|- {id: sm,|- {id: xx, name: Other}~            - {id: sm,|/settings/tailoring/0/functions/0/practices/0/id ENUM",
            "a business function under another id|- id: governance|- id: government|/settings/tailoring/0/functions/0/id ENUM;/settings/tailoring/0/functions ENTRY_MISSING",
            "a business function that is no mapping|        - id: governance~|        - junk~        - id: governance~|/settings/tailoring/0/functions/0 TYPE",
            "a business function listed twice|- id: design|- id: governance|/settings/tailoring/0/functions/1/id DUPLICATE_ENTRY;/settings/tailoring/0/functions ENTRY_MISSING",
            "a security practice listed twice|- {id: sm,|- {id: pc, name: Policy}~            - {id: sm,|/settings/tailoring/0/functions/0/practices/2/id DUPLICATE_ENTRY",
            "an unknown key of a security practice|- {id: sm,|- {id: sm, weight: 1,|/settings/tailoring/0/functions/0/practices/0/weight UNKNOWN_PROPERTY",
            "an unknown key of a business function|- id: governance~|- id: governance~          weight: 1~|/settings/tailoring/0/functions/0/weight UNKNOWN_PROPERTY",
            "a model version listed twice|- version: v2.1.0~      source|- version: v2.2.0~      source|/settings/models/1/version DUPLICATE_ENTRY;/settings/tailoring/1/version REFERENCE_NOT_FOUND",
            "a label listed twice|    - {id: team, |    - {id: team, name: {en: T, de: T}, description: {en: T, de: T}, icon: kind-entity, color: grey}~    - {id: team, |/labels/scope.subject/1/id DUPLICATE_ENTRY",
            "a catalog the module does not offer|catalogs: []|catalogs: {colours: []}|/catalogs/colours UNKNOWN_PROPERTY",
            "a label without a name|{id: team, name: {en: Team, de: Team}, |{id: team, |/labels/scope.subject/0/name REQUIRED",
            "a label that is switched off|{id: team, |{id: team, off: true, |/labels/scope.subject/0/off UNKNOWN_PROPERTY",
            "a label field the module does not have|  scope.subject:|  scope.subjects:|/labels/scope.subjects UNKNOWN_PROPERTY;/labels/scope.subject REQUIRED",
            "a value of a label field that is missing|    - {id: organisation, name: {en: Organisation, de: Organisation}, description: {en: The whole organisation, de: Die ganze Organisation}, icon: kind-entity, color: grey}|``|/labels/scope.subject ENTRY_MISSING",
            "a value the label field does not have|    - {id: team, |    - {id: company, name: {en: C, de: F}, description: {en: C, de: F}, icon: kind-entity, color: grey}~    - {id: team, |/labels/scope.subject/0/id ENUM"})
    @DisplayName("the module file of SAMM refuses")
    void moduleFile(String name, String original, String replacement, String expected) throws Exception {
        assertRefused(SAMM, original, replacement, expected);
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(strings = {"module", "display", "parts", "settings", "catalogs", "labels"})
    @DisplayName("a module file without a required key is refused")
    void moduleFileKey(String key) throws Exception {
        var file = directory.resolve(SAMM);
        // The next key at the start of a line ends the value of the removed one.
        Files.writeString(file, Files.readString(file).replaceFirst("(?ms)^" + key + ":.*?(?=^[a-z]+:|\\z)", ""));

        assertEquals(List.of(SAMM + "#/" + key + " REQUIRED"), violations());
    }

    @ParameterizedTest(name = "labels: {0}")
    @CsvSource(delimiter = '|', value = {
            "{}|/labels/scope.subject REQUIRED",
            "none|/labels TYPE",
            "{scope.subject: none}|/labels/scope.subject TYPE",
            "{scope.subject: []}|/labels/scope.subject ENTRY_MISSING;/labels/scope.subject ENTRY_MISSING;/labels/scope.subject ENTRY_MISSING"})
    @DisplayName("the labels of SAMM without their field or its values are refused")
    void incompleteLabels(String labels, String expected) throws Exception {
        replaceValue(SAMM, "labels", "labels: " + labels + "\n");

        assertEquals(places(SAMM, expected), violations());
    }

    @ParameterizedTest(name = "{0}: {1}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', ignoreLeadingAndTrailingWhitespace = false, value = {
            "modules/samm.yaml|parts|/parts",
            "modules/samm.yaml|  models|/settings/models",
            "modules/samm.yaml|  tailoring|/settings/tailoring",
            "modules/incident-reports.yaml|  incident-severity|/catalogs/incident-severity",
            "categories/supplier-assessment/kinds.yaml|kinds|/kinds",
            "audit-notary.yaml|categories|/categories"})
    @DisplayName("a value that is no list is one violation, and no entry is missing or unknown because of it")
    void noList(String file, String key, String pointer) throws Exception {
        replaceValue(file, key, key + ": none\n");

        assertEquals(places(file, pointer + " TYPE"), violations());
    }

    @Test
    @DisplayName("a missing list of model versions is one violation, an empty one refuses the versions of tailoring")
    void withoutModels() throws Exception {
        replaceValue(SAMM, "  models", "");
        assertEquals(places(SAMM, "/settings/models REQUIRED"), violations());

        ExampleConfiguration.replace(directory.resolve(SAMM), "settings:\n", "settings:\n  models: []\n");
        assertEquals(places(SAMM, "/settings/tailoring/0/version REFERENCE_NOT_FOUND;/settings/tailoring/1/version REFERENCE_NOT_FOUND"),
                violations());
    }

    @Test
    @DisplayName("a missing list of document types is one violation, an empty one refuses the ones left out")
    void withoutDocumentTypes() throws Exception {
        write(KINDS, "{}\n");
        assertEquals(places(KINDS, "/kinds REQUIRED"), violations());

        write(KINDS, "kinds: []\n");
        assertEquals(places(ConfigurationLoader.FILE_NAME, "/categories/4/exclude-kinds/0 UNKNOWN_KIND"), violations());
    }

    @Test
    @DisplayName("a missing list of categories makes no entry of the rail unknown")
    void railWithoutCategories() throws Exception {
        replaceValue(ConfigurationLoader.FILE_NAME, "categories", "");

        assertEquals(Collections.nCopies(5, "audit-notary.yaml#/categories CATEGORY_MISSING"), violations());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({"models,/settings/models", "tailoring,/settings/tailoring"})
    @DisplayName("a module file without a setting of the module is refused")
    void setting(String setting, String pointer) throws Exception {
        ExampleConfiguration.replace(directory.resolve(SAMM), "  " + setting + ":", "  other-" + setting + ":");

        assertTrue(violations().contains(SAMM + "#" + pointer + " REQUIRED"), violations()::toString);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', ignoreLeadingAndTrailingWhitespace = false, value = {
            "an entry of a catalog that is missing|    - {id: low,|    - {id: tiny,|/catalogs/incident-severity ENTRY_MISSING",
            "an entry of a catalog listed twice|    - {id: medium,|    - {id: low,|/catalogs/incident-severity/1/id DUPLICATE_ENTRY;/catalogs/incident-severity ENTRY_MISSING",
            "a catalog that is missing|  response-action:|  other-action:|/catalogs/other-action UNKNOWN_PROPERTY;/catalogs/response-action REQUIRED"})
    @DisplayName("the module file of the incident reports refuses")
    void catalogs(String name, String original, String replacement, String expected) throws Exception {
        assertRefused("modules/incident-reports.yaml", original, replacement, expected);
    }

    @Test
    @DisplayName("an entry of a module catalog may be added and marked off")
    void tailoredCatalog() throws Exception {
        ExampleConfiguration.replace(directory.resolve("modules/incident-reports.yaml"), "    - {id: low, ",
                "    - {id: tiny, name: {en: T, de: W}, description: {en: T, de: W}, icon: state-dot, color: grey}\n"
                        + "    - {id: low, off: true, ");

        assertEquals(List.of(), violations());
    }

    @Test
    @DisplayName("a module file is needed while the module is on, and checked whenever it is there")
    void missingModuleFile() throws Exception {
        Files.delete(directory.resolve("modules/isms.yaml"));
        assertEquals(List.of("modules/isms.yaml FILE_NOT_FOUND"), violations());

        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "  - id: isms\n",
                "  - {id: isms, off: true}\n");
        // The parts of SAMM and the threat models that rely on the ISMS part "risk" stay as they are.
        assertEquals(List.of(), violations());

        write("modules/isms.yaml", "module: [\n");
        assertEquals(List.of("modules/isms.yaml SYNTAX"), violations());
    }

    @Test
    @DisplayName("a module file of a module the release does not know is refused")
    void unknownModuleFile() throws Exception {
        write("modules/other.yaml", "module: other\n");
        write("modules/.hidden.yaml", "a file of a tool");

        assertEquals(List.of("modules/other.yaml UNKNOWN_MODULE"), violations());
    }

    @ParameterizedTest
    @ValueSource(strings = {"en", "fr"})
    @DisplayName("the content language is checked the same way while SAMM is off")
    void languageWithoutSamm(String language) throws Exception {
        var policy = directory.resolve(ConfigurationLoader.FILE_NAME);
        ExampleConfiguration.replace(policy, "  - id: samm\n", "  - {id: samm, off: true}\n");
        ExampleConfiguration.replace(policy, "content-language: en", "content-language: " + language);

        assertEquals("en".equals(language) ? List.of() : List.of("audit-notary.yaml#/content-language ENUM"),
                violations());
    }

    @Test
    @DisplayName("a missing list of categories names every content element")
    void missingCategories() throws Exception {
        var policy = directory.resolve(ConfigurationLoader.FILE_NAME);
        var text = Files.readString(policy);
        Files.writeString(policy, text.substring(0, text.indexOf("categories:")));

        var rules = loader.read(directory).violations();

        assertEquals(5, rules.size(), rules::toString);
        for (String id : List.of("samm", "threat-models", "incident-reports", "isms", "supplier-assessment")) {
            assertTrue(rules.stream().anyMatch(violation -> violation.code() == ViolationCode.CATEGORY_MISSING
                    && violation.rule().contains("must list " + id + ",")), () -> id + ": " + rules);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"samm", "threat-models", "incident-reports", "isms", "catalogs", "persons", "due", "reports", "settings", "categories", "directory",
            "welcome", "api", "q", "mcp", "login", "signed-out", "login-problem"})
    @DisplayName("a document category with a reserved id is refused")
    void reservedId(String id) throws Exception {
        assertTrue(violationsOfCategory(id).contains("categories/" + id + " RESERVED_ID"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Access Review", "supplier.assessment", "supplier_assessment", "-supplier"})
    @DisplayName("a document category whose id no link can name is refused")
    void idPattern(String id) throws Exception {
        assertEquals(List.of("categories/" + id + " ID_PATTERN", "audit-notary.yaml#/placement/" + id + " ENTRY_MISSING"),
                violationsOfCategory(id));
    }

    @Test
    @DisplayName("a document category whose id is as long as a segment of an address may be is accepted, one character more is refused")
    void idLength() throws Exception {
        var longest = "a".repeat(128);
        ExampleConfiguration.place(directory.resolve(ConfigurationLoader.FILE_NAME), "+",
                "  " + longest + ": { repository: samm-assessments }\n");
        assertEquals(List.of(), violationsOfCategory(longest));

        assertTrue(violationsOfCategory(longest + "a").contains("categories/" + longest + "a ID_PATTERN"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Note_v2", "note.v2", "-note", "note v2", "\"note \"", "\" note\"",
            "a-type-whose-id-is-one-character-longer-than-a-type-of-an-address"})
    @DisplayName("a document type whose id no link can name is refused")
    void documentTypeIdPattern(String id) throws Exception {
        ExampleConfiguration.replace(directory.resolve(KINDS), "- id: assessment", "- id: " + id);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "    exclude-kinds: [assessment]\n", "");

        assertEquals(List.of(KINDS + "#/kinds/0/id ID_PATTERN"), violations());
    }

    @ParameterizedTest
    @ValueSource(strings = {"n", "2fa-note", "a-type-whose-id-is-as-long-as-the-type-of-an-address-is-allowed0"})
    @DisplayName("a document type whose id a link can name is accepted")
    void documentTypeId(String id) throws Exception {
        ExampleConfiguration.replace(directory.resolve(KINDS), "- id: assessment", "- id: " + id);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "    exclude-kinds: [assessment]\n", "");

        assertEquals(List.of(), violations());
    }

    @ParameterizedTest
    @CsvSource({"'id: assessment\n    ', '', REQUIRED", "id: assessment, id: 2, TYPE"})
    @DisplayName("a document type without an id, or with one that is no text, is reported once")
    void documentTypeWithoutId(String original, String replacement, String code) throws Exception {
        ExampleConfiguration.replace(directory.resolve(KINDS), original, replacement);
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "    exclude-kinds: [assessment]\n", "");

        assertEquals(List.of(KINDS + "#/kinds/0/id " + code), violations());
    }

    @Test
    @DisplayName("every name the rule of an address reserves and the first segment of every fixed address is reserved for a document category")
    void reservedByTheAddresses() throws Exception {
        try (var file = getClass().getClassLoader().getResourceAsStream("META-INF/audit-notary/canonical-addresses.json")) {
            var addresses = new ObjectMapper().readTree(file);
            var reserved = addresses.path("rule").path("reserved");
            var fixed = addresses.path("addresses");

            assertTrue(reserved.size() >= 5, "the rule reserves no name");
            assertTrue(fixed.size() >= 5, "the file lists no address");
            reserved.forEach(name -> assertTrue(ModuleRegistry.RESERVED_IDS.contains(name.asText()), name.asText()));
            fixed.forEach(address -> {
                var pattern = address.path("pattern").asText();
                var first = pattern.split("/", 3).length > 1 ? pattern.split("/", 3)[1] : "";
                assertTrue(first.isEmpty() || ModuleRegistry.RESERVED_IDS.contains(first), pattern);
            });
        }
    }

    private List<String> violationsOfCategory(String id) throws IOException {
        write("categories/" + id + "/category.yaml",
                Files.readString(directory.resolve(CATEGORY)).replace("id: supplier-assessment", "id: " + id));
        write("categories/" + id + "/kinds.yaml", "kinds: []\n");
        ExampleConfiguration.replace(directory.resolve(ConfigurationLoader.FILE_NAME), "  - id: isms\n",
                "  - id: isms\n  - id: " + id + "\n");
        return violations();
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', quoteCharacter = '`', ignoreLeadingAndTrailingWhitespace = false, value = {
            "another id|id: supplier-assessment|id: other|/id ID_MISMATCH",
            "an owner that is no team or role|owner: catalogs/team/security|owner: security|/owner PATTERN",
            "an owner with a colon|owner: catalogs/team/security|owner: team:security|/owner PATTERN",
            "an owner of another catalog|owner: catalogs/team/security|owner: catalogs/service/security|/owner PATTERN",
            "an owner with a further segment|owner: catalogs/team/security|owner: catalogs/team/security/x|/owner PATTERN",
            "an owner whose id no entry can have|owner: catalogs/team/security|owner: catalogs/team/Security|/owner PATTERN",
            "an owner with the reserved id new|owner: catalogs/team/security|owner: catalogs/team/new|/owner PATTERN",
            "an owner with the reserved id schema|owner: catalogs/team/security|owner: catalogs/role/schema|/owner PATTERN",
            "an unknown key|requires: {}|needs: {}|/needs UNKNOWN_PROPERTY",
            "a missing description in German|, de: Bewertungen der Lieferanten|``|/display/description/de REQUIRED"})
    @DisplayName("the category.yaml refuses")
    void categoryFile(String name, String original, String replacement, String expected) throws Exception {
        assertRefused(CATEGORY, original, replacement, expected);
    }

    @Test
    @DisplayName("a display that is no mapping is refused once")
    void displayShape() throws Exception {
        write(CATEGORY, "id: supplier-assessment\ndisplay: none\n");

        assertEquals(List.of(CATEGORY + "#/display TYPE"), violations());
    }

    @Test
    @DisplayName("a document type without a display and one that is no mapping are refused, a missing file is named")
    void documentTypes() throws Exception {
        write(KINDS, "kinds: [{id: assessment}, review]\n");
        assertEquals(List.of(KINDS + "#/kinds/0/display REQUIRED", KINDS + "#/kinds/1 TYPE"), violations());

        Files.delete(directory.resolve(KINDS));
        assertEquals(List.of(KINDS + " FILE_NOT_FOUND"), violations());
    }

    @Test
    @DisplayName("a document type listed twice and an unknown key beside the list are refused")
    void documentTypeTwice() throws Exception {
        var kinds = directory.resolve(KINDS);
        var text = Files.readString(kinds);
        Files.writeString(kinds, text + text.substring(text.indexOf("  - id:")) + "other: 1\n");

        assertEquals(List.of(KINDS + "#/other UNKNOWN_PROPERTY", KINDS + "#/kinds/1/id DUPLICATE_ENTRY"), violations());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {"a key written twice|module: samm|module: samm~module: samm",
            "an alias|name: {en: Scopes, de: Bereiche}|name: {en: &n Scopes, de: *n}",
            "a second document|module: samm|module: samm~---~module: samm"})
    @DisplayName("YAML that would be read with another meaning is refused")
    void ambiguousYaml(String name, String original, String replacement) throws Exception {
        ExampleConfiguration.replace(directory.resolve(SAMM), original, replacement.replace('~', '\n'));

        assertEquals(List.of(SAMM + " SYNTAX"), violations(), name);
    }

    @ParameterizedTest(name = "{0} with {1}")
    @CsvSource({"modules,---------", "modules,r--------", "modules,--x------", "categories,---------", "categories,r--------",
            "categories/supplier-assessment/kinds.yaml,---------"})
    @DisplayName("a directory and a file that cannot be read are one violation, and nothing is missing or unknown because of it")
    void unreadable(String place, String access) throws Exception {
        var path = directory.resolve(place);
        var permissions = Files.getPosixFilePermissions(path);
        Files.setPosixFilePermissions(path, PosixFilePermissions.fromString(access));
        try {
            assumeFalse(Files.isReadable(path) && (Files.isRegularFile(path) || Files.isExecutable(path)), "the user of the build reads every file");
            assertEquals(List.of(place + " FILE_NOT_FOUND"), violations());
        } finally {
            Files.setPosixFilePermissions(path, permissions);
        }
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"modules/samm.yaml|icon: lens-samm|/display/icon",
            "modules/samm.yaml|icon: kind-entity|/labels/scope.subject/0/icon",
            "categories/supplier-assessment/category.yaml|icon: kind-document|/display/icon",
            "categories/supplier-assessment/kinds.yaml|icon: kind-report|/kinds/0/display/icon"})
    @DisplayName("an icon outside the icon set is one WARN record and refuses nothing")
    void unknownIcon(String file, String original, String pointer) throws Exception {
        // The name with a dot is the name of the web app, not the one a descriptor writes.
        ExampleConfiguration.replace(directory.resolve(file), original, "icon: lens.samm");

        assertWarning(file + "#" + pointer, ViolationCode.ICON_UNKNOWN);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    @DisplayName("a business function without a security practice in use is one WARN record and refuses nothing")
    void emptyFunction(boolean each) throws Exception {
        var file = directory.resolve(SAMM);
        if (each) {
            ExampleConfiguration.replace(file, "name: Security Requirements}", "name: Security Requirements, off: true}");
            ExampleConfiguration.replace(file, "name: Secure Architecture}", "name: Secure Architecture, off: true}");
        } else {
            ExampleConfiguration.replace(file, "- id: design\n", "- id: design\n          off: true\n");
        }

        assertWarning(SAMM + "#/settings/tailoring/0/functions/1", ViolationCode.FUNCTION_EMPTY);
    }

    private void assertWarning(String place, ViolationCode code) {
        var result = loader.load(directory);

        assertTrue(result.isValid(), result.violations()::toString);
        assertEquals(List.of(place + " " + code), result.warnings().stream().map(ContentRulesTest::text).toList());
        LogAsserts.assertSingleLogMessagePresentContaining(TestLogLevel.WARN,
                "AUDIT-NOTARY-107: Configuration warning at " + place + ": ");
        LogAsserts.assertNoLogMessagePresent(TestLogLevel.ERROR, ConfigurationLoader.class);
    }

    /** A {@code ~} stands for a line break; {@code expected} holds pointer and code of every violation. */
    private void assertRefused(String file, String original, String replacement, String expected) throws IOException {
        ExampleConfiguration.replace(directory.resolve(file), original.replace('~', '\n'), replacement.replace('~', '\n'));

        assertEquals(places(file, expected).stream().sorted().toList(), violations().stream().sorted().toList());
    }

    private static List<String> places(String file, String expected) {
        return Pattern.compile(";").splitAsStream(expected).map(entry -> file + "#" + entry).toList();
    }

    /** Replaces a key, written with its indentation, and its value, which ends at the next key that is not deeper. */
    private void replaceValue(String file, String key, String replacement) throws IOException {
        var path = directory.resolve(file);
        var text = Files.readString(path);
        var depth = key.length() - key.stripLeading().length();
        var value = Pattern.compile("(?ms)^" + key + ":.*?(?=^ {0," + depth + "}[a-z]|\\z)").matcher(text);
        assertTrue(value.find(), () -> file + " does not hold: " + key);
        Files.writeString(path, text.substring(0, value.start()) + replacement + text.substring(value.end()));
    }
}
