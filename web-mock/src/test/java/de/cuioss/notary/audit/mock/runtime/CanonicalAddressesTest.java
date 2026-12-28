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

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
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

    private final CanonicalAddresses addresses = CanonicalAddresses.load(new ObjectMapper(),
            CanonicalAddressesTest.class.getClassLoader());

    @ParameterizedTest
    @ValueSource(strings = {"/", "/welcome", "/samm", "/samm/payments", "/samm/payments/2026-q4",
            "/samm/payments/2026-q4/sm", "/samm/a/b/release", "/threat-models/payment-gateway/checkout-flow",
            "/incidents/2026/inc-0007", "/isms/risks/r-012", "/isms/documents/policy-01", "/catalogs/team/payments",
            "/reports/trends", "/settings/appearance", "/settings/profile", "/catalogs", "/catalogs/service",
            "/catalogs/service/new", "/catalogs/service/payment-api", "/directory/import", "/directory/persons",
            "/samm/new", "/samm/payments/new", "/samm/payments/2026-q4/release"})
    @DisplayName("keeps a canonical return address")
    void shouldKeepCanonical(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"//evil.example", "/\\evil", "https://evil.example/", "evil", "/samm/a/b/c/d",
            "/incidents/26/x", "/Unknown", "/api/v1/session", "/samm/A", "/samm/x?y=1", "/samm/x#y", "/samm/\u0007", "/samm/../x"})
    @DisplayName("replaces any other return value by /")
    void shouldReplaceOthers(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/categories", "/categories/test-note", "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1", "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v12",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=4be0c3a",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?%61t=v1",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=0123456789abcdef0123456789abcdef01234567",
            "/categories/test-note/new", "/categories/test-note/new?kind=note",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release"})
    @DisplayName("keeps a return address of the generic documents lens, with its allowed query")
    void shouldKeepDocumentAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=zzz",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=V1",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v12345",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=abc123",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?foo=1",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&foo=1",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&at=v2",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?kind=note",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1#x",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1&&",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?%zz=v1",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%ff",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%", "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=%zz",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G#x",
            "/categories/test-note/new?at=v1", "/categories/test-note/new?kind=NOTE", "/categories/test-note/new?kind=a&kind=b",
            "/categories/test-note/new#x", "/categories/test-note?at=v1", "/categories?kind=note",
            "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release?at=v1", "/samm/payments?at=v1"})
    @DisplayName("replaces a return address with a name the address does not admit, a bad or repeated value or a fragment by /")
    void shouldReplaceDocumentAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/threat-models", "/threat-models/payment-api", "/threat-models/payment-api/new",
            "/threat-models/payment-api/new?recipe=stride-light", "/threat-models/payment-api/checkout-flow",
            "/threat-models/payment-api/checkout-flow?at=v2", "/threat-models/payment-api/checkout-flow?at=4be0c3a",
            "/threat-models/payment-api/checkout-flow/release", "/threat-models/new",
            "/threat-models/payment-api/new-2", "/threat-models/payment-api/new-2/release"})
    @DisplayName("keeps a return address of the threat models, with its allowed query")
    void shouldKeepThreatModelAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/threat-models/payment-api/new?recipe=", "/threat-models/payment-api/new?recipe=Stride",
            "/threat-models/payment-api/new?recipe=a&recipe=b", "/threat-models/payment-api/new?at=v1",
            "/threat-models/payment-api/new#x", "/threat-models/payment-api/checkout-flow?recipe=stride-light",
            "/threat-models/payment-api/checkout-flow?at=zzz", "/threat-models/payment-api/checkout-flow/release?at=v1",
            "/threat-models/payment-api?recipe=stride-light", "/threat-models?at=v1",
            "/threat-models/payment-api/new/release"})
    @DisplayName("replaces a return address of the threat models with a name it does not admit or a bad value by /")
    void shouldReplaceThreatModelAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/incidents", "/incidents/2026", "/incidents/2026/new",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E", "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=notifications",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=v1", "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=v1&stage=review",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=4be0c3a",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E/release", "/incidents/2026/new-2", "/incidents/2026/new-2/release",
            "/incidents/2026/NEW"})
    @DisplayName("keeps a return address of the incidents, with its allowed query")
    void shouldKeepIncidentAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/incidents/2026/new?stage=review", "/incidents/2026/new#x", "/incidents/2026/new/release",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=", "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=Review",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?stage=a&stage=b",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?recipe=stride", "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E?at=zzz",
            "/incidents/2026/01JZA4N7KQ3V8M2D6X9C1B5T0E/release?stage=review", "/incidents/2026?stage=review",
            "/incidents?at=v1"})
    @DisplayName("replaces a return address of the incidents with a name it does not admit or a bad value by /")
    void shouldReplaceIncidentAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/isms", "/isms/risks", "/isms/risks/new",
            "/isms/risks/new?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23st",
            "/isms/risks/new?origin=threat-models%3Athreat-model%2Fpayment-api-checkout-flow%23T-03",
            "/isms/risks/r-043", "/isms/risks/r-004?at=v3", "/isms/risks/r-018/release", "/isms/risks/new-2",
            "/isms/risks/new-2/release", "/isms/documents", "/isms/documents?kind=management-review",
            "/isms/documents/new?kind=policy", "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=v2", "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2?at=4be0c3a",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=v2&to=v3",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/release", "/isms/documents/NEW", "/isms/documents/new-2"})
    @DisplayName("keeps a return address of the ISMS lens, with its allowed query")
    void shouldKeepIsmsAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/isms/risks/new#x", "/isms/risks/new/release", "/isms/risks/new?kind=policy",
            "/isms/risks/new?origin=", "/isms/risks/new?origin=catalogs%2Fservice%2Fpayment-api",
            "/isms/risks/new?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23st&origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23st",
            "/isms/risks?at=v1", "/isms/risks/r-004?at=zzz", "/isms/risks/r-004?origin=x",
            "/isms/risks/r-018/release?at=v1", "/isms/documents?kind=Policy", "/isms/documents?at=v1",
            "/isms/documents/new/release", "/isms/documents/new/compare",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2?kind=policy",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2?from=v1",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?at=v1",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=V1",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/compare?from=v1&from=v2",
            "/isms/documents/01JZB1C3E5G7J9M1P3R5T7W9Y2/release?from=v1"})
    @DisplayName("replaces a return address of the ISMS lens with a name it does not admit or a bad value by /")
    void shouldReplaceIsmsAddressesWithOtherQueries(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/reports", "/reports/samm-trend", "/reports/samm-trend?scope=payments",
            "/reports/samm-compare", "/reports/samm-compare?scope=payments",
            "/reports/samm-compare?scope=payments&from=2026-q2&to=2026-q4",
            "/reports/samm-compare?to=2026-q4&from=2026-q2&scope=payments", "/reports/threat-evaluation",
            "/reports/risk-register", "/reports/risk-register?as-of=2026-03-01",
            "/reports/risk-register?as-of=audit-2026-03", "/reports/risk-register?as-of=risks%2FR-012%2Fv2",
            "/reports/risk-register?as-of=risks/R-012/v2", "/isms/risks/r-012?at=v2"})
    @DisplayName("keeps a return address of the Reports lens, with its allowed query")
    void shouldKeepReportAddressesWithAllowedQuery(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/reports/samm-trend?as-of=2026-03-01", "/reports/samm-trend?from=a",
            "/reports/samm-compare?as-of=2026-03-01", "/reports/samm-compare?scope=payments&scope=shop",
            "/reports/samm-compare?scope=Payments", "/reports/threat-evaluation?scope=payments",
            "/reports/risk-register?scope=payments", "/reports/risk-register?as-of=",
            "/reports/risk-register?as-of=%2Fetc", "/reports/risk-register?as-of=a&as-of=b",
            "/reports/risk-register?as-of=2026-03-01#x", "/reports?as-of=2026-03-01",
            "/isms/risks/r-012?at=zzz", "/isms/risks/r-012?as-of=2026-03-01", "/isms/risks/r-012/release?at=v2"})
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
                () -> assertTrue(addresses.isCanonical("/categories/test-note/editor")),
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
        String path = "/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G";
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
                () -> assertTrue(addresses.isCanonical("/categories/test-note/new")),
                () -> assertTrue(addresses.isCanonical("/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G")),
                () -> assertFalse(addresses.isCanonical("/categories/test-note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1")),
                () -> assertFalse(addresses.isCanonical("/categories/test-note/a/b/c")));
    }

    @Test
    @DisplayName("matches the whole path only")
    void shouldAnchorWholePath() {
        assertTrue(addresses.isCanonical("/samm/payments"));
        assertFalse(addresses.isCanonical("/samm/payments/"));
        assertFalse(addresses.isCanonical("/x/samm/"));
        assertFalse(addresses.isCanonical("x/samm"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/unknown", "/test-note", "/test-note/new", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G",
            "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G?at=v1", "/test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G/release",
            "/a/b/c/d/e/f/g/h/i/j", "/nothing/here/at-all"})
    @DisplayName("keeps a return address of the one form, with a query the rule admits: the check knows no element and no type")
    void shouldKeepTheOneForm(String address) {
        assertEquals(address, addresses.checkReturn(address));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/test-note/Note/x", "/Test-note", "/test-note//x", "/test-note/", "/a/b/c/d/e/f/g/h/i/j/k",
            "/api/v1/session", "/persons/person/p-4c1a9e", "/due", "/login/type/id", "/settings/type/id/x",
            "/test-note/note/x?kind=note", "/test-note/note/x?at=latest", "/test-note/note/x?at=v1&at=v2"})
    @DisplayName("replaces a path outside the one form, a reserved first segment and a query the rule does not admit by /")
    void shouldReplaceWhatIsOutsideTheForm(String candidate) {
        assertEquals(CanonicalAddresses.FALLBACK, addresses.checkReturn(candidate));
    }

    @Test
    @DisplayName("reads nothing but the listed addresses from a file without the rule, and bounds a return at 512 characters")
    void shouldReadFileWithoutRule() throws JsonProcessingException {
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
