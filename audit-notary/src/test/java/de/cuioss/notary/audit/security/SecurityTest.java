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

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.config.Action;
import de.cuioss.notary.audit.config.RightSettings;
import de.cuioss.sheriff.token.client.flow.FlowContext;
import de.cuioss.test.generator.Generators;
import de.cuioss.test.generator.junit.EnableGeneratorController;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@EnableGeneratorController
@DisplayName("The security package (AUN-AUTH-1, AUN-AUTH-2)")
class SecurityTest {

    private static final Instant START = Instant.parse("2026-11-20T08:00:00Z");
    private static final String CALLBACK = "https://audit-notary.example.org/api/v1/auth/callback";

    /** A clock the test moves. */
    private static final class MovableClock extends Clock {
        private Instant now = START;

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }
    }

    private static LoginIdentity identity() {
        return new LoginIdentity("https://idp.example.org", "sub", "Alex", List.of("assessors"), START, "1");
    }

    @Nested
    @DisplayName("SessionStore")
    class Sessions {

        @Test
        @DisplayName("opens sessions with random ids and tokens and ends them after the idle timeout")
        void idle() {
            var clock = new MovableClock();
            var store = new SessionStore(Duration.ofMinutes(30), Duration.ofHours(8), clock);
            var first = store.open(identity());
            var second = store.open(identity());
            assertNotEquals(first.id(), second.id());
            assertNotEquals(first.csrfToken(), first.id());

            clock.advance(Duration.ofMinutes(29));
            assertTrue(store.use(first.id()).isPresent());
            clock.advance(Duration.ofMinutes(29));
            assertTrue(store.use(first.id()).isPresent(), "use renews the idle time");
            clock.advance(Duration.ofMinutes(31));
            assertTrue(store.use(first.id()).isEmpty());
            assertEquals(Set.of(first.id(), second.id()), Set.copyOf(store.evictExpired()),
                    "the session found expired by the request is handed on as well");
            assertFalse(second.toString().contains(second.csrfToken()));
        }

        @Test
        @DisplayName("ends a session after its absolute lifetime however active it is")
        void lifetime() {
            var clock = new MovableClock();
            var store = new SessionStore(Duration.ofMinutes(30), Duration.ofHours(1), clock);
            var session = store.open(identity());
            for (int step = 0; step < 3; step++) {
                clock.advance(Duration.ofMinutes(20));
                assertTrue(store.use(session.id()).isPresent());
            }
            clock.advance(Duration.ofMinutes(1));
            assertTrue(store.use(session.id()).isEmpty());
            assertTrue(store.close(session.id()).isEmpty());
            assertTrue(store.use("unknown").isEmpty());
        }

        @Test
        @DisplayName("hands a session that a request found expired to the next eviction, so its tokens are dropped")
        void expiredOnUse() {
            var clock = new MovableClock();
            var store = new SessionStore(Duration.ofMinutes(30), Duration.ofHours(8), clock);
            var seen = store.open(identity());
            var idle = store.open(identity());
            clock.advance(Duration.ofMinutes(31));

            assertTrue(store.use(seen.id()).isEmpty());

            assertEquals(Set.of(seen.id(), idle.id()), Set.copyOf(store.evictExpired()));
            assertTrue(store.evictExpired().isEmpty(), "each id is handed on once");
        }

        @Test
        @DisplayName("does not bring a closed session back and keeps a session renewed before the eviction")
        void closedStaysClosed() {
            var clock = new MovableClock();
            var store = new SessionStore(Duration.ofMinutes(30), Duration.ofHours(8), clock);
            var session = store.open(identity());
            store.close(session.id());
            assertTrue(store.use(session.id()).isEmpty());

            var renewed = store.open(identity());
            clock.advance(Duration.ofMinutes(29));
            assertTrue(store.use(renewed.id()).isPresent());
            clock.advance(Duration.ofMinutes(2));
            assertTrue(store.evictExpired().isEmpty(), "the renewed session is not expired");
            assertTrue(store.use(renewed.id()).isPresent());
        }
    }

    @Nested
    @DisplayName("RightsMapper")
    class Rights {

        private final RightsMapper mapper = new RightsMapper(Map.of(
                "assessors", List.of(new RightSettings("samm", Set.of(Action.READ, Action.EDIT))),
                "approvers", List.of(new RightSettings("samm", Set.of(Action.APPROVE)),
                        new RightSettings("isms", Set.of(Action.READ)))));

        @Test
        @DisplayName("unites the rights of all groups per repository")
        void unites() {
            assertEquals(Map.of("samm", Set.of(Action.READ, Action.EDIT, Action.APPROVE), "isms", Set.of(Action.READ)),
                    mapper.rightsOf(List.of("assessors", "approvers")));
            assertTrue(mapper.permits(List.of("approvers"), "samm", Action.APPROVE));
        }

        @Test
        @DisplayName("denies by default")
        void deniesByDefault() {
            var group = Generators.letterStrings(4, 12).next();
            assertTrue(mapper.rightsOf(List.of(group)).isEmpty());
            assertFalse(mapper.permits(List.of("assessors"), "samm", Action.APPROVE));
            assertFalse(mapper.permits(List.of(), "samm", Action.READ));
        }
    }

    @Nested
    @DisplayName("ReturnAddresses")
    class Returns {

        private final ReturnAddresses addresses = new ReturnAddresses();

        @ParameterizedTest
        @ValueSource(strings = {"/", "/samm", "/settings/appearance", "/welcome", "/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B",
                "/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B/release", "/test-note/note/01JZ8W1E3G5J7M9P1R3T5X7Z9B?at=v1",
                "/settings/configuration?at=d41c7a9"})
        @DisplayName("accepts an address of a fixed lens and an address of the one form, with the query it admits")
        void accepts(String address) {
            assertEquals(address, addresses.check(address));
        }

        @ParameterizedTest
        @ValueSource(strings = {"//evil.example/x", "https://evil.example", "/\\evil", "samm", "/api/v1/auth/login",
                "/login", "/test-note/Note/x", "", "/%2F%2Fevil", "/samm/", "/samm?x=1",
                "/categories/test-note/01JZ8W1E3G5J7M9P1R3T5X7Z9B", "/test-note/note/x?at=latest",
                "/test-note/note/x?at=v1&at=v2", "/test-note/note/x?at=%ZZ", "/test-note/note/x?at", "/test-note?",
                "/test-note/note/x?at=v1#top", "/test-note\u0000"})
        @DisplayName("replaces anything else by /")
        void replaces(String address) {
            assertEquals("/", addresses.check(address));
        }

        @Test
        @DisplayName("refuses null and a value longer than the file allows, and reads a segment by its pattern")
        void bounds() {
            assertEquals("/", addresses.check(null));
            assertEquals("/", addresses.check("/samm/" + "a".repeat(600)));
            var segment = Generators.letterStrings(3, 20).next().toLowerCase(Locale.ROOT);
            assertEquals("/catalogs/" + segment, addresses.check("/catalogs/" + segment));
        }

        @Test
        @DisplayName("accepts nothing but the listed addresses from a file without the rule")
        void withoutRule() throws JsonProcessingException {
            var listedOnly = new ReturnAddresses(new ObjectMapper().readTree("""
                    {"segment": "[a-z]+", "addresses": [{"pattern": "/"}, {"pattern": "/lens/{name}", "query": ["at"]}],
                     "queries": {"at": "v[0-9]"}}"""));

            assertEquals("/lens/x?at=v1", listedOnly.check("/lens/x?at=v1"));
            assertEquals("/", listedOnly.check("/lens/x?at=w1"));
            assertEquals("/", listedOnly.check("/other/type/id"));
            assertEquals("/", listedOnly.check("/other"));
        }
    }

    @Nested
    @DisplayName("LoginTransactions")
    class Transactions {

        @Test
        @DisplayName("hand a transaction out once and only within ten minutes")
        void once() {
            var clock = new MovableClock();
            var transactions = new LoginTransactions(clock, LoginTransactions.MAX_PENDING);
            var context = FlowContext.create(CALLBACK);
            var reference = transactions.begin(context, "/samm").orElseThrow();

            var taken = transactions.take(reference);
            assertTrue(taken.isPresent());
            assertEquals("/samm", taken.get().returnAddress());
            assertTrue(transactions.take(reference).isEmpty());

            var late = transactions.begin(context, "/").orElseThrow();
            clock.advance(LoginTransactions.LIFETIME.plusSeconds(1));
            assertTrue(transactions.take(late).isEmpty());
        }

        @Test
        @DisplayName("refuse a start beyond the limit until a pending login is taken or expires")
        void bounded() {
            var clock = new MovableClock();
            var transactions = new LoginTransactions(clock, 2);
            var context = FlowContext.create(CALLBACK);
            var first = transactions.begin(context, "/").orElseThrow();
            assertTrue(transactions.begin(context, "/").isPresent());

            assertTrue(transactions.begin(context, "/").isEmpty(), "the third pending login is refused");
            transactions.take(first);
            assertTrue(transactions.begin(context, "/").isPresent(), "a taken login frees its place");
            assertTrue(transactions.begin(context, "/").isEmpty());

            clock.advance(LoginTransactions.LIFETIME.plusSeconds(1));
            assertTrue(transactions.begin(context, "/").isPresent(), "a start drops the expired logins");
        }

        @Test
        @DisplayName("stay bounded when starts at the limit repeat and when started logins are taken at once")
        void repeatedStarts() {
            var clock = new MovableClock();
            var transactions = new LoginTransactions(clock, 3);
            var context = FlowContext.create(CALLBACK);
            for (int start = 0; start < 3; start++) {
                assertTrue(transactions.begin(context, "/").isPresent());
            }
            for (int start = 0; start < 1_000; start++) {
                assertTrue(transactions.begin(context, "/").isEmpty(), "every start at the limit is refused");
            }
            clock.advance(LoginTransactions.LIFETIME.plusSeconds(1));
            for (int cycle = 0; cycle < 1_000; cycle++) {
                var reference = transactions.begin(context, "/").orElseThrow();
                assertTrue(transactions.take(reference).isPresent());
            }
            for (int start = 0; start < 3; start++) {
                assertTrue(transactions.begin(context, "/").isPresent(), "taken logins left their places free");
            }
            assertTrue(transactions.begin(context, "/").isEmpty());
        }
    }
}
