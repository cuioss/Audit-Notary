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

import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.mock.SammIds;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("CanonicalAddresses")
class CanonicalAddressesTest {

    /** The origin of a gap as an address writes it, its slashes encoded. */
    private static final String GAP_ORIGIN = "samm%2Fscope%2F" + SammIds.PAYMENTS + "%2Fassessment%2F"
            + SammIds.PAYMENTS_2026_Q2 + "%2Fpractice%2Fst";

    private final CanonicalAddresses addresses = CanonicalAddresses.load(new ObjectMapper(),
            CanonicalAddressesTest.class.getClassLoader());

    @ParameterizedTest
    @ValueSource(strings = {"/", "/welcome", "/samm", "/samm/scope/payments", "/samm/scope/payments/assessment/2026-q4",
            "/samm/scope/payments/assessment/2026-q4/practice/sm", "/samm/scope/a/assessment/b/release", "/threat-models/service/payment-gateway/model/checkout-flow",
            "/incident-reports/year/2026/incident/inc-0007", "/isms/risk/R-012", "/isms/policy/policy-01", "/catalogs/team/payments",
            "/reports/trends", "/settings/appearance", "/settings/profile", "/catalogs", "/catalogs/service",
            "/catalogs/service/new", "/catalogs/service/payment-api", "/directory/import", "/directory/persons",
            "/samm/scope/new", "/samm/scope/payments/assessment/new", "/samm/scope/payments/assessment/2026-q4/release"})
    @DisplayName("keeps a canonical return address")
    void shouldKeepCanonical(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"//evil.example", "/\\evil", "https://evil.example/", "evil", "/samm/a/b/c/d/e/f/g/h/i/j/k",
            "/incident-reports/Year/2026", "/Unknown", "/api/v1/session", "/samm/Scope/a", "/samm/scope/x?y=1", "/samm/scope/x#y", "/samm/\u0007", "/samm/scope/../assessment/x"})
    @DisplayName("replaces any other return value by /")
    void shouldReplaceOthers(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/categories", "/test-note", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v12",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=4be0c3a",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?%61t=v1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=0123456789abcdef0123456789abcdef01234567",
            "/test-note/new", "/test-note/note/new",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release", "/test-note/new?at=v1", "/test-note?at=v1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release?at=v1", "/unknown"})
    @DisplayName("keeps a return address of the one form, with a query the rule admits: the check knows no element and no type")
    void shouldKeepDocumentAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=zzz",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=V1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v12345",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=abc123",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?foo=1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&foo=1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&at=v2",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?kind=note",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1#x",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&&",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?%zz=v1",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%ff",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%zz",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G#x",
            "/test-note/new?kind=NOTE", "/test-note/new?kind=a&kind=b",
            "/test-note/new#x", "/categories?kind=note", "/categories?at=v1", "/samm/scope/payments?scope=payments"})
    @DisplayName("replaces a return address with a name the address does not admit, a bad or repeated value or a fragment by /")
    void shouldReplaceDocumentAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/threat-models", "/threat-models/service/payment-api", "/threat-models/service/payment-api/model/new",
            "/threat-models/service/payment-api/model/new?recipe=stride-light", "/threat-models/service/payment-api/model/checkout-flow",
            "/threat-models/service/payment-api/model/checkout-flow?at=v2", "/threat-models/service/payment-api/model/checkout-flow?at=4be0c3a",
            "/threat-models/service/payment-api/model/checkout-flow/release", "/threat-models/service/new",
            "/threat-models/service/payment-api/model/new-2", "/threat-models/service/payment-api/model/new-2/release"})
    @DisplayName("keeps a return address of the threat models, with a query name of the rule")
    void shouldKeepThreatModelAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/threat-models/service/payment-api/model/new?recipe=", "/threat-models/service/payment-api/model/new?recipe=Stride",
            "/threat-models/service/payment-api/model/new?recipe=a&recipe=b",
            "/threat-models/service/payment-api/model/new#x", "/threat-models/service/payment-api/model/checkout-flow?at=zzz",
            "/threat-models/service/payment-api?kind=policy", "/threat-models/Service/payment-api"})
    @DisplayName("replaces a return address of the threat models outside the form, with a name the rule does not admit or a bad value by /")
    void shouldReplaceThreatModelAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/incident-reports", "/incident-reports/year/2026", "/incident-reports/year/2026/new",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E", "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=notifications",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=v1", "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=v1&stage=review",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=4be0c3a",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E/release", "/incident-reports/year/2026/incident/new-2", "/incident-reports/year/2026/incident/new-2/release",
            "/incident-reports/year/2026/incident/NEW"})
    @DisplayName("keeps a return address of the incidents, with its allowed query")
    void shouldKeepIncidentAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/incident-reports/year/2026/new#x",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=", "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=Review",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=a&stage=b",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=zzz", "/incident-reports?at=zzz"})
    @DisplayName("replaces a return address of the incidents with a bad or repeated value or a fragment by /")
    void shouldReplaceIncidentAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/incident-reports/year/2026/new?stage=review", "/incident-reports/year/2026/new/release",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E?recipe=stride",
            "/incident-reports/year/2026/incident/01JZA4N7KQ3V8M2D6X9C1B5T0E/release?stage=review", "/incident-reports/year/2026?stage=review",
            "/incident-reports/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E", "/incident-reports?at=v1",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E", "/threat-models/service/payment-api/model/new?at=v1",
            "/threat-models/service/payment-api/model/checkout-flow?recipe=stride-light",
            "/threat-models/service/payment-api/model/checkout-flow/release?at=v1",
            "/threat-models/service/payment-api?recipe=stride-light", "/threat-models?at=v1",
            "/threat-models/service/payment-api/model/new/release", "/threat-models/payment-api/checkout-flow"})
    @DisplayName("keeps a return address of the form that no grammar reads, or with a query name of the rule its address does not admit")
    void shouldKeepAnAddressOfTheFormTheGrammarDoesNotRead(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/isms", "/isms/risk", "/isms/risk/new",
            "/isms/risk/new?origin=" + GAP_ORIGIN,
            "/isms/risk/new?origin=threat-models%2Fservice%2Fpayment-api%2Fmodel%2Fcheckout-flow%2Fthreat%2FT-03",
            "/isms/risk/R-043", "/isms/risk/R-004?at=v3", "/isms/risk/R-018/release", "/isms/risk/new-2",
            "/isms/risk/new-2/release", "/isms/documents", "/isms/management-review", "/isms/new",
            "/isms/policy/new", "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=v2", "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=4be0c3a",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=v2&to=v3",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/release", "/isms/policy/NEW", "/isms/policy/new-2"})
    @DisplayName("keeps a return address of the ISMS lens, with its allowed query")
    void shouldKeepIsmsAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/isms/risk/new#x", "/isms/risk/new?kind=policy",
            "/isms/risk/new?origin=", "/isms/risk/new?origin=catalogs%2Fservice%2Fpayment-api",
            "/isms/risk/new?origin=threat-models%3Athreat-model%2Fpayment-api-checkout-flow%23T-03",
            "/isms/risk/new?origin=threat-models%2Fservice%2Fpayment-api%2Fmodel%2Fcheckout-flow",
            "/isms/risk/new?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23st",
            "/isms/risk/new?origin=" + GAP_ORIGIN + "&origin=" + GAP_ORIGIN,
            "/isms/risk/R-004?at=zzz", "/isms/risk/R-004?origin=x",
            "/isms/documents?kind=policy", "/isms/documents?kind=Policy", "/isms/documents/new?kind=policy",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?kind=policy",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=.v1",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=v1&from=v2"})
    @DisplayName("replaces a return address of the ISMS lens with a name outside the rule, a bad or repeated value or a fragment by /")
    void shouldReplaceIsmsAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/isms/risk/new/release", "/isms/risk?at=v1", "/isms/risk/R-018/release?at=v1",
            "/isms/risk/R-012/release?at=v2",
            "/isms/documents?at=v1", "/isms/policy/new/release", "/isms/policy/new/compare",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2?from=v1",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?at=v1",
            "/isms/policy/01JZB1C3E5G7J9M1P3R5T7W9Y2/release?from=v1",
            "/isms/nonsense", "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/release", "/isms/documents/new",
            "/isms/risks", "/isms/risks/new", "/isms/risks/r-018", "/isms/risks/r-018/release", "/isms/risk/r-018"})
    @DisplayName("keeps a return address of the ISMS lens that has the form, whatever its grammar reads and admits")
    void shouldKeepAnIsmsAddressOfTheForm(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/reports", "/reports/samm-trend", "/reports/samm-trend?scope=payments",
            "/reports/samm-compare", "/reports/samm-compare?scope=payments",
            "/reports/samm-compare?scope=payments&from=2026-q2&to=2026-q4",
            "/reports/samm-compare?to=2026-q4&from=2026-q2&scope=payments",
            "/reports/samm-compare?scope=01JZC1D3F5H7K9N1Q3S5V7X9Z2&from=01JZD2F4H6K8N0Q2S4V6X8Z0C3&to=01JZD3G5J7M9P1R3T5W7Y9B1D4",
            "/samm/scope/01JZC1D3F5H7K9N1Q3S5V7X9Z2/assessment/01JZD3G5J7M9P1R3T5W7Y9B1D4/practice/sm",
            "/reports/threat-evaluation",
            "/reports/risk-register", "/reports/risk-register?as-of=2026-03-01",
            "/reports/risk-register?as-of=audit-2026-03", "/reports/risk-register?as-of=risks%2FR-012%2Fv2",
            "/reports/risk-register?as-of=risks/R-012/v2", "/isms/risk/R-012?at=v2"})
    @DisplayName("keeps a return address of the Reports lens, with its allowed query")
    void shouldKeepReportAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/reports/samm-trend?as-of=2026-03-01", "/reports/samm-trend?from=a",
            "/reports/samm-compare?as-of=2026-03-01", "/reports/samm-compare?scope=payments&scope=shop",
            "/reports/samm-compare?scope=.payments", "/reports/threat-evaluation?scope=payments",
            "/reports/risk-register?scope=payments", "/reports/risk-register?as-of=",
            "/reports/risk-register?as-of=%2Fetc", "/reports/risk-register?as-of=a&as-of=b",
            "/reports/risk-register?as-of=2026-03-01#x", "/reports?as-of=2026-03-01",
            "/isms/risk/R-012?at=zzz", "/isms/risk/R-012?as-of=2026-03-01"})
    @DisplayName("replaces a return address of the Reports lens with a name it does not admit or a bad value by /")
    void shouldReplaceReportAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/categories/test-note/edit", "/categories/test-note/edit?file=note%2Fschema.json",
            "/categories/test-note/edit?file=category.yaml", "/categories/isms/edit?file=messages_de.properties",
            "/categories/test-note/activate", "/settings/configuration", "/settings/configuration?at=d41c7a9",
            "/settings/configuration?at=0123456789abcdef0123456789abcdef01234567", "/settings/appearance"})
    @DisplayName("keeps a return address of the category administration and the configuration editor, with its allowed query")
    void shouldKeepAdministrationAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/categories/test-note/edit?file=../x", "/categories/test-note/edit?file=a%2F..%2Fb",
            "/categories/test-note/edit?file=a%2F%2Fb", "/categories/test-note/edit?file=.hidden",
            "/categories/test-note/edit?file=Note", "/categories/test-note/edit?file=",
            "/categories/test-note/edit?file=a&file=b", "/categories/test-note/edit?at=v1",
            "/categories/test-note/edit?kind=note", "/categories/test-note/edit#x",
            "/categories/test-note/activate?file=a", "/categories/test-note/activate?at=v1",
            "/settings/configuration?file=a", "/settings/configuration?at=zzz",
            "/settings/configuration?at=d41c7a9&at=b82f0e5", "/settings/configuration#x",
            "/settings/configuration/history"})
    @DisplayName("replaces a return address of the administration with a name it does not admit or a bad value by /")
    void shouldReplaceAdministrationAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @Test
    @DisplayName("reads edit and activate as routes, not as a document id")
    void shouldReserveEditAndActivate() {
        assertAll(
                () -> assertTrue(addresses.isCanonical("/categories/test-note/edit")),
                () -> assertTrue(addresses.isCanonical("/categories/test-note/activate")),
                () -> assertTrue(addresses.isCanonical("/test-note/note/editor")),
                () -> assertTrue(addresses.isCanonical("/settings/configuration")),
                () -> assertFalse(addresses.isCanonical("/settings/configuration/history")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/reports/samm-trend", "/reports/samm-compare", "/reports/threat-evaluation",
            "/reports/risk-register", "/reports/trends"})
    @DisplayName("knows every report as a canonical path")
    void shouldKnowTheReportPaths(String path) {
        assertTrue(addresses.isCanonical(path));
    }

    @Test
    @DisplayName("refuses a query of more than 256 characters")
    void shouldLimitTheQuery() {
        String path = "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G";
        assertAll(
                () -> assertEquals(path + "?at=v1", addresses.checkReturn(path + "?at=v1")),
                () -> assertEquals(CanonicalAddresses.FALLBACK,
                        addresses.checkReturn(path + "?at=v1&at=" + "1".repeat(260))),
                () -> assertEquals(CanonicalAddresses.FALLBACK,
                        addresses.checkReturn(path + "?at=" + "a".repeat(257))));
    }

    @Test
    @DisplayName("keeps isCanonical on the path only")
    void shouldKeepIsCanonicalOnThePath() {
        assertAll(
                () -> assertTrue(addresses.isCanonical("/test-note/new")),
                () -> assertTrue(addresses.isCanonical("/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G")),
                () -> assertFalse(addresses.isCanonical("/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1")),
                () -> assertTrue(addresses.isCanonical("/test-note/note/a/b/c"), "two pairs and a further segment"),
                () -> assertFalse(addresses.isCanonical("/test-note/note/a/B/c"), "a type in upper case"),
                () -> assertFalse(addresses.isCanonical("/a/b/c/d/e/f/g/h/i/j/k"), "five pairs"),
                () -> assertFalse(addresses.isCanonical("/api/v1/session"), "a reserved first segment"),
                () -> assertFalse(addresses.isCanonical("/login/type/id"), "the segment of an address outside the shell"),
                () -> assertFalse(addresses.isCanonical("/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G"),
                        "the first segment of a listed address is no content element"));
    }

    @Test
    @DisplayName("matches the whole path only")
    void shouldAnchorWholePath() {
        assertTrue(addresses.isCanonical("/samm/scope/payments"));
        assertFalse(addresses.isCanonical("/samm/scope/payments/"));
        assertFalse(addresses.isCanonical("/x/samm/"));
        assertFalse(addresses.isCanonical("x/samm"));
    }

    @Test
    @DisplayName("reads nothing but the listed addresses from a file without the rule, and bounds a return at 512 characters")
    void shouldReadFileWithoutRule() throws Exception {
        var listedOnly = CanonicalAddresses.of(new ObjectMapper().readTree("""
                {"segment": "[a-z]+", "addresses": [{"pattern": "/"}, {"pattern": "/lens/{name}", "query": ["at"]}],
                 "queries": {"at": "v[0-9]"}}"""));
        String longest = "/lens/" + "a".repeat(506);

        assertAll(
                () -> assertTrue(listedOnly.isCanonical("/lens/x")),
                () -> assertFalse(listedOnly.isCanonical("/other/type/id")),
                () -> assertFalse(listedOnly.isCanonical("/other")),
                () -> assertEquals("/lens/x?at=v1", listedOnly.checkReturn("/lens/x?at=v1")),
                () -> assertEquals(longest, listedOnly.checkReturn(longest)),
                () -> assertEquals(CanonicalAddresses.FALLBACK, listedOnly.checkReturn(longest + "a")));
    }
}
