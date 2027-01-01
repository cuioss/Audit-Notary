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
import com.fasterxml.jackson.databind.ObjectMapper;
import de.cuioss.notary.audit.mock.runtime.CanonicalAddresses;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.mock.scenario.Route;
import de.cuioss.notary.audit.mock.scenario.ScenarioLoader;
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URISyntaxException;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import static de.cuioss.notary.audit.mock.MockClient.json;
import static de.cuioss.notary.audit.mock.SammIds.IDENTITY;
import static de.cuioss.notary.audit.mock.SammIds.MOBILE;
import static de.cuioss.notary.audit.mock.SammIds.ORGANISATION;
import static de.cuioss.notary.audit.mock.SammIds.ORGANISATION_2026_H1;
import static de.cuioss.notary.audit.mock.SammIds.PAYMENTS;
import static de.cuioss.notary.audit.mock.SammIds.PAYMENTS_2026_Q2;
import static de.cuioss.notary.audit.mock.SammIds.PAYMENTS_2026_Q2_DOCUMENT;
import static de.cuioss.notary.audit.mock.SammIds.PAYMENTS_2026_Q4;
import static de.cuioss.notary.audit.mock.SammIds.PAYMENTS_2026_Q4_DOCUMENT;
import static de.cuioss.notary.audit.mock.SammIds.SHOP;
import static de.cuioss.notary.audit.mock.SammIds.paymentsPractice;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("The primary profiles")
class ProfilesTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final ClassLoader CLASS_LOADER = ProfilesTest.class.getClassLoader();
    private static final ScenarioRegistry REGISTRY = new ScenarioRegistry(
            new ScenarioLoader(MAPPER, name -> ScenarioRegistry.readDataFile(CLASS_LOADER, name)), CLASS_LOADER);

    static Stream<String> primaries() {
        return REGISTRY.primaryNames().stream();
    }

    @ParameterizedTest
    @MethodSource("primaries")
    @DisplayName("load, answer status, messages and session, and link only canonical addresses")
    void shouldServeEveryPrimary(String name) {
        // Arrange
        var scenario = REGISTRY.resolve(name).orElseThrow().scenario();
        var addresses = CanonicalAddresses.load(MAPPER, ProfilesTest.class.getClassLoader());
        List<String> linked = new ArrayList<>();
        Stream.concat(scenario.routes().values().stream(),
                scenario.states().values().stream().flatMap(state -> state.routes().values().stream()))
                .map(Route::body).forEach(body -> body.path("items").forEach(item ->
                linked.add(item.path("address").asText())));
        try (var client = MockClient.start(name).login()) {
            // Act
            var status = client.get("/api/v1/status");
            var session = client.get("/api/v1/session");
            // Assert
            assertAll(
                    () -> assertEquals(name, scenario.name()),
                    () -> assertEquals(200, status.statusCode()),
                    () -> assertTrue(json(status).has("degraded")),
                    () -> assertEquals(200, session.statusCode()),
                    () -> assertEquals(200, client.get("/api/v1/messages").statusCode()),
                    () -> linked.forEach(address -> assertEquals(address, addresses.checkReturn(address),
                            name + " links a non-canonical address " + address)));
        }
    }

    /**
     * The primary profiles, then every other scenario of the class path folder {@value ScenarioRegistry#FOLDER}: the
     * profiles {@code local}, {@code release} and the others are no primary profile, yet a user signs in to them.
     */
    static Stream<String> everyScenario() {
        List<String> names = new ArrayList<>(REGISTRY.primaryNames());
        try (var files = Files.list(Path.of(CLASS_LOADER.getResource(ScenarioRegistry.PRIMARY_LIST).toURI()).getParent())) {
            files.map(file -> file.getFileName().toString()).filter(file -> file.endsWith(".json"))
                    .map(file -> file.substring(0, file.length() - ".json".length())).sorted()
                    .filter(name -> !names.contains(name)).toList().forEach(names::add);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (URISyntaxException e) {
            throw new IllegalStateException(e);
        }
        return names.stream();
    }

    /**
     * Signs in to the start state of a scenario the way the scenario names: the form login of its first local user, or
     * the emulated login of the identity provider.
     *
     * @return the answer of the login, which carries the session cookie when a user is signed in
     */
    private static HttpResponse<String> signIn(MockClient client, String name) {
        var login = REGISTRY.resolve(name).orElseThrow().scenario().login();
        if (login.isLocal()) {
            var user = login.users().getFirst();
            return client.sendForm(user.username(), user.password());
        }
        return client.send("GET", "/api/v1/auth/login?return=/", null, Map.of());
    }

    private static boolean signedIn(HttpResponse<String> login) {
        return login.headers().firstValue("Set-Cookie").isPresent();
    }

    @ParameterizedTest
    @MethodSource("everyScenario")
    @DisplayName("answer GET /api/v1/directory/me with the own entry in every scenario a user signs in to")
    void shouldAnswerTheOwnEntryWhenSignedIn(String name) {
        try (var client = MockClient.start(name)) {
            var login = signIn(client, name);
            if (!signedIn(login)) {
                // No user signs in to the start state (login-trouble): no session, so no own entry to read.
                assertEquals(401, client.get("/api/v1/session").statusCode(), name);
                return;
            }
            client.adopt(login);
            var me = client.get("/api/v1/directory/me");
            assertEquals(200, me.statusCode(), name + " answers no own entry: " + me.body());
        }
    }

    @Test
    @DisplayName("sign a user in to every primary profile, to local and to release, so the own-entry check reaches them")
    void shouldSignInToTheProfilesOfTheOwnEntryCheck() {
        List<String> names = everyScenario().toList();
        List<String> signedIn = new ArrayList<>();
        for (String name : names) {
            try (var client = MockClient.start(name)) {
                if (signedIn(signIn(client, name))) {
                    signedIn.add(name);
                }
            }
        }
        assertAll(
                () -> assertTrue(names.containsAll(REGISTRY.primaryNames()), names.toString()),
                () -> assertTrue(signedIn.containsAll(REGISTRY.primaryNames()), signedIn.toString()),
                () -> assertTrue(signedIn.containsAll(List.of("local", "release", "catalog-admin")), signedIn.toString()),
                () -> assertFalse(signedIn.contains("login-trouble"), signedIn.toString()));
    }

    @Test
    @DisplayName("name no tag of the erased person after the erasure in catalog-admin, neither in the read nor in the list")
    void shouldNameNoTagOfAnErasedPerson() {
        try (var client = MockClient.start("catalog-admin").login()) {
            var before = json(client.get("/api/v1/directory/persons/" + PersonIds.JORDAN_WEBER));
            var erasure = client.change("POST", "/api/v1/directory/erasures", "{\"pseudonym\":\"" + PersonIds.JORDAN_WEBER + "\"}");
            var former = json(client.get("/api/v1/directory/persons/" + PersonIds.JORDAN_WEBER));
            var list = json(client.get("/api/v1/directory/persons")).path("persons");
            List<String> listed = new ArrayList<>();
            list.forEach(person -> listed.add(person.path("pseudonym").asText()));
            assertAll(
                    () -> assertFalse(before.path("tags").isEmpty(), "the person carries tags before the erasure"),
                    () -> assertEquals(200, erasure.statusCode()),
                    () -> assertEquals("former", former.path("state").asText()),
                    () -> assertFalse(former.has("tags"), former.toString()),
                    () -> assertFalse(listed.contains(PersonIds.JORDAN_WEBER), listed.toString()));
        }
    }

    @Nested
    @DisplayName("workshop")
    class Workshop {

        @Test
        @DisplayName("lists due items of every kind and the catalogs")
        void shouldServeDueAndCatalogs() {
            try (var client = MockClient.start("workshop").login()) {
                var items = json(client.get("/api/v1/due")).path("items");
                List<String> kinds = new ArrayList<>();
                items.forEach(item -> kinds.add(item.path("kind").asText()));
                assertAll(
                        () -> assertTrue(items.size() >= 5),
                        () -> assertTrue(kinds.containsAll(List.of("deadline", "review", "release"))),
                        () -> assertFalse(json(client.get("/api/v1/catalogs/team")).path("entries").isEmpty()),
                        () -> assertFalse(json(client.get("/api/v1/catalogs/role")).path("entries").isEmpty()));
            }
        }

        @Test
        @DisplayName("grants read, edit and approve on the threat models, so that the release of a review can be walked through")
        void shouldGrantApproveOnTheThreatModels() {
            try (var client = MockClient.start("workshop").login()) {
                List<String> actions = new ArrayList<>();
                json(client.get("/api/v1/session")).path("rights").forEach(right -> {
                    if ("threat-models".equals(right.path("repository").asText())) {
                        right.path("actions").forEach(action -> actions.add(action.asText()));
                    }
                });
                assertEquals(List.of("read", "edit", "approve"), actions);
            }
        }

        @Test
        @DisplayName("serves the SAMM model, the scopes and the open assessment from the data files")
        void shouldServeSamm() {
            try (var client = MockClient.start("workshop").login()) {
                var model = json(client.get("/api/v1/samm/models/v2.2.0"));
                var scope = json(client.get("/api/v1/samm/scopes/" + PAYMENTS));
                var assessment = json(client.get("/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT));
                int questions = 0;
                for (var fn : model.path("functions")) {
                    for (var practice : fn.path("practices")) {
                        for (var stream : practice.path("streams")) {
                            questions += stream.path("questions").size();
                        }
                    }
                }
                int total = questions;
                assertAll(
                        () -> assertEquals(90, total),
                        () -> assertEquals(5, model.path("functions").size()),
                        () -> assertEquals(4, json(client.get("/api/v1/samm/scopes")).path("scopes").size()),
                        () -> assertEquals(PAYMENTS_2026_Q4_DOCUMENT, scope.path("assessments").get(0).path("document").asText()),
                        () -> assertEquals("draft", assessment.path("state").asText()),
                        () -> assertEquals(200,
                                client.get("/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/diff?from=released")
                                        .statusCode()));
            }
        }

        @Test
        @DisplayName("answers the SAMM model in English in ready and in German in content-language-de, with the same 90 questions")
        void shouldServeTheModelInTheContentLanguage() {
            JsonNode english;
            JsonNode german;
            try (var client = MockClient.start("workshop").login()) {
                english = json(client.get("/api/v1/samm/models/v2.2.0"));
            }
            try (var client = MockClient.start("workshop#content-language-de").login()) {
                german = json(client.get("/api/v1/samm/models/v2.2.0"));
            }
            var englishQuestions = questionIds(english);
            var germanQuestions = questionIds(german);
            assertAll(
                    () -> assertEquals("en", english.path("language").asText()),
                    () -> assertEquals("de", german.path("language").asText()),
                    () -> assertEquals(90, englishQuestions.size()),
                    () -> assertEquals(englishQuestions, germanQuestions),
                    () -> assertNotEquals(english.at("/functions/0/name"), german.at("/functions/0/name")));
        }

        private static List<String> questionIds(JsonNode model) {
            List<String> ids = new ArrayList<>();
            for (var fn : model.path("functions")) {
                for (var practice : fn.path("practices")) {
                    for (var stream : practice.path("streams")) {
                        stream.path("questions").forEach(question -> ids.add(question.path("id").asText()));
                    }
                }
            }
            return ids;
        }

        @Test
        @DisplayName("refuses the submit of the draft with exactly the answers it lacks")
        void shouldRefuseSubmitWithMissingAnswers() {
            try (var client = MockClient.start("workshop").login()) {
                var model = json(client.get("/api/v1/samm/models/v2.2.0"));
                var answers = json(client.get("/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT)).path("answers");
                List<String> expected = new ArrayList<>();
                for (var fn : model.path("functions")) {
                    for (var practice : fn.path("practices")) {
                        for (var stream : practice.path("streams")) {
                            for (var question : stream.path("questions")) {
                                String p = practice.path("id").asText();
                                String q = question.path("id").asText();
                                if (!answers.path(p).path(q).path("answer").isNumber()) {
                                    expected.add("/answers/" + p + "/" + q + "/answer");
                                }
                            }
                        }
                    }
                }
                var refused = client.change("POST",
                        "/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/transitions/samm.submit", null);
                List<String> missing = new ArrayList<>();
                json(refused).path("missing").forEach(pointer -> missing.add(pointer.asText()));
                assertAll(
                        () -> assertEquals(422, refused.statusCode()),
                        () -> assertFalse(expected.isEmpty()),
                        () -> assertEquals(expected, missing));
            }
        }

        @Test
        @DisplayName("serves in saved-by-other the answers another assessor changed")
        void shouldServeOtherAnswers() {
            try (var client = MockClient.start("workshop").login()) {
                var path = "/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT;
                var before = json(client.get(path)).path("answers").path("sm");
                client.send("POST", "/mock/goto/saved-by-other", null, Map.of());
                var after = json(client.get(path)).path("answers").path("sm");
                assertAll(
                        () -> assertNotEquals(before.path("sm-b-1"), after.path("sm-b-1")),
                        () -> assertNotEquals(before.path("sm-b-2"), after.path("sm-b-2")));
            }
        }

        @Test
        @DisplayName("keeps a draft, saves for everyone, and answers CONFLICT in the state conflict")
        void shouldSaveAndConflict() {
            try (var client = MockClient.start("workshop").login()) {
                var draft = client.change("PUT", "/api/v1/drafts/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT, "{}");
                var saved = client.change("POST", "/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/save", "{}");
                client.send("POST", "/mock/goto/conflict", null, Map.of());
                var conflict = client.change("POST", "/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/save",
                        "{}");
                assertAll(
                        () -> assertEquals("DRAFT_SAVED", json(draft).path("outcome").asText()),
                        () -> assertEquals("SAVED", json(saved).path("outcome").asText()),
                        () -> assertEquals(409, conflict.statusCode()),
                        () -> assertEquals("sm", json(conflict).path("conflicts").get(0).path("part").asText()));
            }
        }
    }

    @Nested
    @DisplayName("release")
    class Release {

        private static final String RELEASE = "/api/v1/releases/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT;

        @Test
        @DisplayName("holds no right on the threat models, which the lens answers with FORBIDDEN")
        void shouldHoldNoRightOnTheThreatModels() {
            try (var client = MockClient.start("release").login()) {
                List<String> repositories = new ArrayList<>();
                var session = client.get("/api/v1/session");
                var rights = json(session).path("rights");
                rights.forEach(right -> repositories.add(right.path("repository").asText()));
                assertAll(
                        () -> assertEquals(200, session.statusCode()),
                        () -> assertTrue(rights.isArray() && !rights.isEmpty()),
                        () -> assertFalse(repositories.contains("threat-models")),
                        () -> assertEquals(403, client.get("/api/v1/threat-models/payment-api").statusCode()));
            }
        }

        @Test
        @DisplayName("asks for step-up first, then releases and serves the frozen assessment")
        void shouldReleaseAfterStepUp() {
            try (var client = MockClient.start("release").login()) {
                var first = client.change("POST", RELEASE, null);
                var second = client.change("POST", RELEASE, null);
                var assessment = json(client.get("/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT));
                assertAll(
                        () -> assertEquals(403, first.statusCode()),
                        () -> assertEquals("STEP_UP_REQUIRED", json(first).path("outcome").asText()),
                        () -> assertTrue(json(first).path("stepUp").asText().startsWith("/api/v1/auth/login")),
                        () -> assertEquals("RELEASED", json(second).path("outcome").asText()),
                        () -> assertEquals("released", assessment.path("state").asText()),
                        () -> assertEquals("assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/v1",
                                assessment.path("release").path("tag").asText()));
            }
        }

        @Test
        @DisplayName("refuses a wrong password and reports a change since the review")
        void shouldRefuse() {
            try (var client = MockClient.start("release#wrong-password").login()) {
                var status = json(client.get("/api/v1/status"));
                var stepUp = status.path("stepUp").asText();
                var wrong = client.change("POST", RELEASE, "{\"password\":\"nope\"}");
                client.send("POST", "/mock/goto/changed", null, Map.of());
                var changed = client.change("POST", RELEASE, null);
                var recorded = json(client.get("/mock/acts")).get(0).path("body");
                assertAll(
                        () -> assertEquals("password", stepUp),
                        () -> assertEquals("[redacted]", recorded.path("password").asText(),
                                "a password must not be readable in /mock/acts"),
                        () -> assertEquals(401, wrong.statusCode()),
                        () -> assertEquals("INVALID_CREDENTIALS", json(wrong).path("outcome").asText()),
                        () -> assertEquals("local", status.path("loginProvider").asText()),
                        () -> assertEquals("CHANGED_SINCE_REVIEW", json(changed).path("outcome").asText()));
            }
        }
    }

    @Nested
    @DisplayName("release, with too many logins")
    class ReleaseTooManyLogins {

        private static final String RELEASE = "/api/v1/releases/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT;

        @Test
        @DisplayName("refuses the release with 503 and Retry-After, writes nothing and leaves with the review state")
        void shouldRefuseWhenTooManyLoginsArePending() {
            try (var client = MockClient.start("release#too-many-logins").login()) {
                var refused = client.change("POST", RELEASE, null);
                var state = json(client.get("/mock/state"));
                var acts = json(client.get("/mock/acts"));
                var assessment = json(client.get("/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT));
                client.send("POST", "/mock/goto/review", null, Map.of());
                var asked = client.change("POST", RELEASE, null);
                assertAll(
                        () -> assertEquals(503, refused.statusCode()),
                        () -> assertEquals("60", refused.headers().firstValue("Retry-After").orElse("")),
                        () -> assertEquals("TOO_MANY_LOGINS", json(refused).path("outcome").asText()),
                        () -> assertEquals("too-many-logins", state.path("state").asText(),
                                "the state does not change"),
                        () -> assertEquals(1, acts.size(), "the attempt is recorded"),
                        () -> assertEquals("in-review", assessment.path("state").asText(), "nothing is written"),
                        () -> assertEquals("STEP_UP_REQUIRED", json(asked).path("outcome").asText()));
            }
        }
    }

    @Nested
    @DisplayName("read-only")
    class ReadOnly {

        @Test
        @DisplayName("grants only read and refuses an edit with FORBIDDEN")
        void shouldGrantReadOnly() {
            try (var client = MockClient.start("read-only").login()) {
                var rights = json(client.get("/api/v1/session")).path("rights");
                List<String> actions = new ArrayList<>();
                rights.forEach(right -> right.path("actions").forEach(action -> actions.add(action.asText())));
                var edit = client.change("PUT", "/api/v1/directory/me", "{}");
                assertAll(
                        () -> assertTrue(actions.stream().allMatch("read"::equals)),
                        () -> assertEquals(403, edit.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(edit).path("outcome").asText()));
            }
        }
    }

    @Nested
    @DisplayName("degraded")
    class Degraded {

        @Test
        @DisplayName("reports degraded, refuses a save with GIT_UNAVAILABLE and recovers")
        void shouldDegradeAndRecover() {
            try (var client = MockClient.start("degraded").login()) {
                JsonNode down = json(client.get("/api/v1/status"));
                var save = client.change("PUT", "/api/v1/directory/me", "{}");
                client.send("POST", "/mock/goto/recovered", null, Map.of());
                JsonNode up = json(client.get("/api/v1/status"));
                assertAll(
                        () -> assertTrue(down.path("degraded").asBoolean()),
                        () -> assertEquals("DOWN", down.path("repositories").get(0).path("fetch").asText()),
                        () -> assertEquals(503, save.statusCode()),
                        () -> assertEquals("GIT_UNAVAILABLE", json(save).path("outcome").asText()),
                        () -> assertEquals(200, client.get("/api/v1/due").statusCode()),
                        () -> assertFalse(up.path("degraded").asBoolean()),
                        () -> assertEquals("SAVED", json(client.change("POST",
                                "/api/v1/documents/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT + "/save", "{}")).path("outcome")
                                .asText(), "a save succeeds again once the Git server is back"));
            }
        }
    }

    @Nested
    @DisplayName("empty")
    class Empty {

        @Test
        @DisplayName("has nothing due")
        void shouldHaveNothingDue() {
            try (var client = MockClient.start("empty").login()) {
                assertEquals(0, json(client.get("/api/v1/due")).path("items").size());
            }
        }
    }

    @Nested
    @DisplayName("local")
    class Local {

        private static final String FORM = "application/x-www-form-urlencoded";

        @Test
        @DisplayName("is no primary profile and names the provider local with step-up off")
        void shouldBeLocalAndNotPrimary() {
            try (var client = MockClient.start("local")) {
                var status = json(client.get("/api/v1/status"));
                assertAll(
                        () -> assertFalse(REGISTRY.primaryNames().contains("local")),
                        () -> assertEquals("local", status.path("loginProvider").asText()),
                        () -> assertEquals("off", status.path("stepUp").asText()));
            }
        }

        @Test
        @DisplayName("sends the login start to the page /login with the checked return, and creates no session")
        void shouldRedirectLoginStart() {
            try (var client = MockClient.start("local")) {
                var samm = client.get("/api/v1/auth/login?return=/samm");
                var refused = client.get("/api/v1/auth/login?return=//evil.example/x");
                var outside = client.get("/api/v1/auth/login?return=/login");
                assertAll(
                        () -> assertEquals(302, samm.statusCode()),
                        () -> assertEquals("/login?return=%2Fsamm", samm.headers().firstValue("Location").orElse("")),
                        () -> assertTrue(samm.headers().firstValue("Set-Cookie").isEmpty()),
                        () -> assertEquals("/login?return=%2F", refused.headers().firstValue("Location").orElse("")),
                        () -> assertEquals("/login?return=%2F", outside.headers().firstValue("Location").orElse(""),
                                "an address outside the shell is no valid return"));
            }
        }

        @Test
        @DisplayName("answers a request without session with 401 and the login page")
        void shouldNameTheLoginPage() {
            try (var client = MockClient.start("local")) {
                var response = client.get("/api/v1/session");
                assertAll(
                        () -> assertEquals(401, response.statusCode()),
                        () -> assertEquals("UNAUTHENTICATED", json(response).path("outcome").asText()),
                        () -> assertEquals("/login", json(response).path("login").asText()));
            }
        }

        @Test
        @DisplayName("starts a session with the right username and password: 200, empty body, cookie")
        void shouldLogIn() {
            try (var client = MockClient.start("local")) {
                var login = client.sendForm("alex", "local-password");
                client.adopt(login);
                assertAll(
                        () -> assertEquals(200, login.statusCode()),
                        () -> assertEquals("", login.body()),
                        () -> assertTrue(login.headers().firstValue("Set-Cookie").orElse("")
                                .startsWith("audit-notary-mock-session=")),
                        () -> assertEquals(200, client.get("/api/v1/session").statusCode()),
                        () -> assertEquals("Alex Example", json(client.get("/api/v1/session")).path("user")
                                .path("name").asText()));
            }
        }

        @Test
        @DisplayName("refuses a wrong password and an unknown user alike: 401, empty body, no cookie")
        void shouldRefuseWrongCredentials() {
            try (var client = MockClient.start("local")) {
                var wrong = client.sendForm("alex", "nope");
                var unknown = client.sendForm("nobody", "local-password");
                assertAll(
                        () -> assertEquals(401, wrong.statusCode()),
                        () -> assertEquals("", wrong.body()),
                        () -> assertTrue(wrong.headers().firstValue("Set-Cookie").isEmpty()),
                        () -> assertEquals(401, unknown.statusCode()),
                        () -> assertEquals("", unknown.body()),
                        () -> assertTrue(unknown.headers().firstValue("Set-Cookie").isEmpty()),
                        () -> assertEquals(401, client.get("/api/v1/session").statusCode()));
            }
        }

        @Test
        @DisplayName("refuses a login without Origin or from another origin: 403 CSRF_REJECTED")
        void shouldRefuseForeignOrigin() {
            try (var client = MockClient.start("local")) {
                var body = "j_username=alex&j_password=local-password";
                var without = client.send("POST", "/j_security_check", body, Map.of("Content-Type", FORM));
                var foreign = client.send("POST", "/j_security_check", body,
                        Map.of("Content-Type", FORM, "Origin", "https://evil.example"));
                assertAll(
                        () -> assertEquals(403, without.statusCode()),
                        () -> assertEquals("CSRF_REJECTED", json(without).path("outcome").asText()),
                        () -> assertEquals(403, foreign.statusCode()),
                        () -> assertTrue(foreign.headers().firstValue("Set-Cookie").isEmpty()));
            }
        }

        @Test
        @DisplayName("logs out to /signed-out, and never records a password in the acts")
        void shouldLogOutAndKeepNoPassword() {
            try (var client = MockClient.start("local").loginLocal("alex", "local-password")) {
                client.change("PUT", "/api/v1/no-such-route", null);
                var form = client.send("PUT", "/api/v1/no-such-route", "j_password=secret&x=1", Map.of(
                        "X-CSRF-Token", client.csrfToken(), "Content-Type", FORM));
                var acts = client.get("/mock/acts");
                var logout = client.change("POST", "/api/v1/auth/logout", null);
                assertAll(
                        () -> assertEquals(404, form.statusCode()),
                        () -> assertEquals("[redacted]", json(acts).get(1).path("body").path("j_password").asText()),
                        () -> assertEquals("1", json(acts).get(1).path("body").path("x").asText()),
                        () -> assertFalse(acts.body().contains("secret") || acts.body().contains("local-password")),
                        () -> assertEquals("/signed-out", json(logout).path("redirect").asText()),
                        () -> assertEquals(401, client.get("/api/v1/session").statusCode()));
            }
        }

        @Test
        @DisplayName("answers /j_security_check with 404 MOCK_NO_ROUTE when the login goes through the identity provider")
        void shouldNotKnowTheFormLoginWithOidc() {
            try (var client = MockClient.start("workshop")) {
                var response = client.sendForm("alex", "local-password");
                assertAll(
                        () -> assertEquals(404, response.statusCode()),
                        () -> assertEquals("MOCK_NO_ROUTE", json(response).path("outcome").asText()));
            }
        }
    }

    @Nested
    @DisplayName("no-rights")
    class NoRights {

        @Test
        @DisplayName("is a session like any other, with an empty list of rights")
        void shouldHaveASessionWithoutRights() {
            try (var client = MockClient.start("no-rights").login()) {
                var session = json(client.get("/api/v1/session"));
                assertAll(
                        () -> assertTrue(REGISTRY.primaryNames().contains("no-rights")),
                        () -> assertEquals("Sam Outsider", session.path("user").path("name").asText()),
                        () -> assertEquals(0, session.path("rights").size()),
                        () -> assertFalse(session.path("firstLoginRequired").asBoolean()),
                        () -> assertEquals(0, json(client.get("/api/v1/due")).path("items").size()),
                        () -> assertEquals(200, client.get("/api/v1/status").statusCode()),
                        () -> assertEquals(200, client.get("/api/v1/messages").statusCode()));
            }
        }

        @Test
        @DisplayName("refuses every request on a repository with FORBIDDEN")
        void shouldRefuseRepositoryRequests() {
            try (var client = MockClient.start("no-rights").login()) {
                var scopes = client.get("/api/v1/samm/scopes");
                var draft = client.change("PUT", "/api/v1/drafts/samm-assessments/x", "{}");
                assertAll(
                        () -> assertEquals(403, scopes.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(scopes).path("outcome").asText()),
                        () -> assertEquals(403, draft.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(draft).path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("keeps the shell working: events and logout")
        void shouldKeepTheShell() {
            try (var client = MockClient.start("no-rights").login()) {
                var events = client.events();
                var logout = client.change("POST", "/api/v1/auth/logout", null);
                assertAll(
                        () -> assertEquals(200, events.statusCode()),
                        () -> assertEquals(200, logout.statusCode()));
            }
        }
    }

    @Nested
    @DisplayName("login-trouble")
    class LoginTrouble {

        private static final String LOGIN = "/api/v1/auth/login?return=/";
        private static final Map<String, String> BROWSER = Map.of("Accept", "text/html,application/xhtml+xml");

        @Test
        @DisplayName("starts in idp-unavailable, is no primary profile and answers the JSON to a client")
        void shouldAnswerIdpUnavailableAsJson() {
            try (var client = MockClient.start("login-trouble")) {
                var response = client.get(LOGIN);
                assertAll(
                        () -> assertFalse(REGISTRY.primaryNames().contains("login-trouble")),
                        () -> assertEquals(502, response.statusCode()),
                        () -> assertEquals("IDENTITY_PROVIDER_UNAVAILABLE", json(response).path("outcome").asText()),
                        () -> assertTrue(response.headers().firstValue("Set-Cookie").isEmpty()));
            }
        }

        @Test
        @DisplayName("sends a browser from idp-unavailable to /login-problem")
        void shouldSendBrowserFromIdpUnavailable() {
            try (var client = MockClient.start("login-trouble")) {
                var response = client.send("GET", LOGIN, null, BROWSER);
                assertAll(
                        () -> assertEquals(303, response.statusCode()),
                        () -> assertEquals("/login-problem?reason=idp-unavailable",
                                response.headers().firstValue("Location").orElse("")),
                        () -> assertEquals("", response.body()),
                        () -> assertTrue(response.headers().firstValue("Set-Cookie").isEmpty()));
            }
        }

        @Test
        @DisplayName("answers 503 with Retry-After in too-many-logins, and sends a browser to /login-problem")
        void shouldAnswerTooManyLogins() {
            try (var client = MockClient.start("login-trouble#too-many-logins")) {
                var json = client.get(LOGIN);
                var browser = client.send("GET", LOGIN, null, BROWSER);
                assertAll(
                        () -> assertEquals(503, json.statusCode()),
                        () -> assertEquals("60", json.headers().firstValue("Retry-After").orElse("")),
                        () -> assertEquals("TOO_MANY_LOGINS", json(json).path("outcome").asText()),
                        () -> assertEquals(303, browser.statusCode()),
                        () -> assertEquals("/login-problem?reason=too-many-logins",
                                browser.headers().firstValue("Location").orElse("")));
            }
        }

        @Test
        @DisplayName("finds a login route that lists a query, and keeps the built-in login for a request without it")
        void shouldFindALoginRouteWithAQuery(@TempDir Path directory) throws Exception {
            var file = directory.resolve("query-login.json");
            Files.writeString(file, """
                    {"format_version": 1, "name": "query-login", "user": {"name": "Alex"}, "start": "a",
                     "routes": {"GET /api/v1/auth/login?step-up=mfa": {"status": 503, "body": {"outcome": "TOO_MANY_LOGINS"}}},
                     "states": {"a": {}}}
                    """);
            try (var client = MockClient.start(file.toString())) {
                var listed = client.get("/api/v1/auth/login?return=/&step-up=mfa");
                var plain = client.get(LOGIN);
                assertAll(
                        () -> assertEquals(503, listed.statusCode()),
                        () -> assertEquals("TOO_MANY_LOGINS", json(listed).path("outcome").asText()),
                        () -> assertEquals(200, plain.statusCode()));
            }
        }

        @Test
        @DisplayName("lets the login start in unknown-transaction and refuses its callback")
        void shouldRefuseTheCallback() {
            try (var client = MockClient.start("login-trouble#unknown-transaction")) {
                var start = client.get(LOGIN);
                var json = client.get("/api/v1/auth/callback?code=mock&state=mock&iss=mock");
                var browser = client.send("GET", "/api/v1/auth/callback?code=mock&state=mock&iss=mock", null,
                        BROWSER);
                assertAll(
                        () -> assertEquals(200, start.statusCode()),
                        () -> assertTrue(start.body().contains("/api/v1/auth/callback?code=mock&amp;state=mock&amp;iss=mock")),
                        () -> assertTrue(start.headers().firstValue("Set-Cookie").isEmpty(), "no session"),
                        () -> assertEquals(400, json.statusCode()),
                        () -> assertEquals("UNKNOWN_TRANSACTION", json(json).path("outcome").asText()),
                        () -> assertEquals(303, browser.statusCode()),
                        () -> assertEquals("/login-problem?reason=unknown-transaction",
                                browser.headers().firstValue("Location").orElse("")));
            }
        }

        @Test
        @DisplayName("signs in as usual in recovered")
        void shouldSignInWhenRecovered() {
            try (var client = MockClient.start("login-trouble#recovered").login()) {
                assertAll(
                        () -> assertEquals(200, client.get("/api/v1/session").statusCode()),
                        () -> assertEquals("oidc", json(client.get("/api/v1/status")).path("loginProvider").asText()));
            }
        }

        @Test
        @DisplayName("moves from one trouble to the next with /mock/goto")
        void shouldMoveBetweenTroubles() {
            try (var client = MockClient.start("login-trouble")) {
                client.send("POST", "/mock/goto/too-many-logins", null, Map.of());
                assertEquals(503, client.get(LOGIN).statusCode());
            }
        }
    }

    @Nested
    @DisplayName("workshop, session-replaced and session-ended")
    class SessionChanges {

        private static void awaitEnd(Iterator<String> lines) throws Exception {
            var ended = CompletableFuture.supplyAsync(() -> {
                while (lines.hasNext()) {
                    lines.next();
                }
                return true;
            });
            assertTrue(ended.get(5, TimeUnit.SECONDS), "the stream must end");
        }

        @Test
        @DisplayName("session-replaced closes the stream and changes the token; the old token is refused")
        void shouldReplaceTheSession() throws Exception {
            try (var client = MockClient.start("workshop").login()) {
                var before = json(client.get("/api/v1/session")).path("csrfToken").asText();
                var lines = client.events().body().iterator();
                assertEquals(": connected", lines.next());
                client.send("POST", "/mock/goto/session-replaced", null, Map.of());
                awaitEnd(lines);
                var after = json(client.get("/api/v1/session"));
                var stale = client.change("PUT", "/api/v1/drafts/samm-assessments/" + PAYMENTS_2026_Q4_DOCUMENT, "{}");
                var reopened = client.events();
                assertAll(
                        () -> assertEquals(200, client.get("/api/v1/session").statusCode()),
                        () -> assertFalse(after.path("csrfToken").asText().isEmpty()),
                        () -> assertNotEquals(before, after.path("csrfToken").asText()),
                        () -> assertEquals(403, stale.statusCode()),
                        () -> assertEquals("CSRF_REJECTED", json(stale).path("outcome").asText()),
                        () -> assertEquals(200, reopened.statusCode(), "a reconnect opens a fresh stream"));
            }
        }

        @Test
        @DisplayName("session-ended closes the stream and the next request answers UNAUTHENTICATED")
        void shouldEndTheSession() throws Exception {
            try (var client = MockClient.start("workshop").login()) {
                var lines = client.events().body().iterator();
                assertEquals(": connected", lines.next());
                client.send("POST", "/mock/goto/session-ended", null, Map.of());
                awaitEnd(lines);
                var session = client.get("/api/v1/session");
                assertAll(
                        () -> assertEquals(401, session.statusCode()),
                        () -> assertEquals("UNAUTHENTICATED", json(session).path("outcome").asText()),
                        () -> assertEquals("/api/v1/auth/login", json(session).path("login").asText()));
            }
        }
    }

    @Nested
    @DisplayName("the form kit routes of workshop and read-only")
    class FormKit {

        private static final String RENDER = "/api/v1/render/asciidoc";

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("serve the three fixture schemas with the markers of the vocabulary")
        void shouldServeTheSchemas(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var note = json(client.get("/api/v1/categories/test-note/schema"));
                var sections = json(client.get("/api/v1/categories/form-sections/schema"));
                var validation = json(client.get("/api/v1/categories/form-validation/schema"));
                var noteSchema = note.path("kinds").get(0).path("schema");
                var properties = noteSchema.path("properties");
                assertAll(
                        () -> assertEquals("test-note", note.path("category").asText()),
                        () -> assertEquals("note", note.path("kinds").get(0).path("id").asText()),
                        () -> assertEquals("test-notes", note.path("kinds").get(0).path("repository").asText()),
                        () -> assertEquals("https://json-schema.org/draft/2020-12/schema",
                                noteSchema.path("$schema").asText()),
                        () -> assertEquals(List.of("service"),
                                IncidentFixtures.texts(properties.path("service").path("gdr-catalogs"))),
                        () -> assertEquals("gdr-link", properties.path("service").path("format").asText()),
                        () -> assertEquals("gdr-link", properties.path("related").path("format").asText()),
                        () -> assertEquals("gdr-person", properties.path("owner").path("format").asText()),
                        () -> assertTrue(properties.path("body").path("x-asciidoc").asBoolean()),
                        () -> assertTrue(properties.path("summary").path("x-free-text").asBoolean()),
                        () -> assertEquals("sections", sections.path("kinds").get(0).path("id").asText()),
                        () -> assertEquals("form-sections", sections.path("category").asText()),
                        () -> assertEquals("validation", validation.path("kinds").get(0).path("id").asText()),
                        () -> assertEquals("test-notes", validation.path("kinds").get(0).path("repository").asText()),
                        () -> assertEquals("https://json-schema.org/draft/2020-12/schema",
                                validation.path("kinds").get(0).path("schema").path("$schema").asText()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("refuse an unknown category with 404 NOT_FOUND")
        void shouldRefuseAnUnknownCategory(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var response = client.get("/api/v1/categories/unknown-category/schema");
                assertAll(
                        () -> assertEquals(404, response.statusCode()),
                        () -> assertEquals("NOT_FOUND", json(response).path("outcome").asText()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("hold the retired entries of the catalogs: the ledger in the services, the legacy billing in the teams")
        void shouldServeTheServiceCatalog(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var service = json(client.get("/api/v1/catalogs/service")).path("entries");
                var team = json(client.get("/api/v1/catalogs/team")).path("entries");
                List<String> retired = new ArrayList<>();
                service.forEach(entry -> {
                    if (entry.path("retired").asBoolean()) {
                        retired.add(entry.path("id").asText());
                    }
                });
                List<String> retiredTeams = new ArrayList<>();
                team.forEach(entry -> {
                    if (entry.path("retired").asBoolean()) {
                        retiredTeams.add(entry.path("id").asText());
                    }
                });
                assertAll(
                        () -> assertEquals(8, service.size()),
                        () -> assertEquals(List.of("ledger"), retired),
                        () -> assertEquals(5, team.size()),
                        () -> assertEquals(List.of("legacy-billing"), retiredTeams));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("list five persons with one unbound entry, not truncated")
        void shouldListThePersons(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var persons = json(client.get("/api/v1/directory/persons"));
                List<String> unbound = new ArrayList<>();
                persons.path("persons").forEach(person -> {
                    if ("unbound".equals(person.path("state").asText())) {
                        unbound.add(person.path("pseudonym").asText());
                    }
                });
                assertAll(
                        () -> assertEquals(5, persons.path("persons").size()),
                        () -> assertEquals(List.of(PersonIds.MIRA_HAAS), unbound),
                        () -> assertFalse(persons.path("truncated").asBoolean()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("keep every entry of the person list equal to the person it lists (the two fixtures mirror each other)")
        void shouldKeepTheListAndThePersonsConsistent(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var persons = json(client.get("/api/v1/directory/persons")).path("persons");
                persons.forEach(entry -> {
                    var pseudonym = entry.path("pseudonym").asText();
                    var person = json(client.get("/api/v1/directory/persons/" + pseudonym));
                    assertAll(pseudonym,
                            () -> assertEquals(entry.path("name"), person.path("name")),
                            () -> assertEquals(entry.path("state"), person.path("state")),
                            () -> assertEquals(entry.path("memberships"), person.path("memberships")),
                            () -> assertEquals(entry.path("tags"), person.path("tags")));
                });
                assertEquals(5, persons.size());
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("answer a person as bound, unbound and former, and an unknown pseudonym as NOT_FOUND")
        void shouldServeAPerson(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var bound = json(client.get("/api/v1/directory/persons/" + PersonIds.ALEX_EXAMPLE));
                var unbound = json(client.get("/api/v1/directory/persons/" + PersonIds.MIRA_HAAS));
                var former = json(client.get("/api/v1/directory/persons/" + PersonIds.FORMER_PERSON));
                var unknown = client.get("/api/v1/directory/persons/" + PersonIds.UNKNOWN_PERSON);
                assertAll(
                        () -> assertEquals("bound", bound.path("state").asText()),
                        () -> assertTrue(bound.path("erasedOn").isNull()),
                        () -> assertEquals("unbound", unbound.path("state").asText()),
                        () -> assertEquals("former", former.path("state").asText()),
                        () -> assertTrue(former.path("name").isNull()),
                        () -> assertEquals("catalogs/team/payments", former.path("memberships").get(0).path("team").asText()),
                        () -> assertEquals("2026-09-30", former.path("erasedOn").asText()),
                        () -> assertEquals(404, unknown.statusCode()),
                        () -> assertEquals("NOT_FOUND", json(unknown).path("outcome").asText()));
                for (String pseudonym : List.of(PersonIds.JORDAN_WEBER, PersonIds.LEA_BRANDT, PersonIds.SAM_OKAFOR)) {
                    assertEquals(pseudonym, json(client.get("/api/v1/directory/persons/" + pseudonym))
                            .path("pseudonym").asText());
                }
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("resolve references: found, retired, without address and not found, whatever the query")
        void shouldResolveReferences(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var answer = json(client.get("/api/v1/references/resolve?ref=a:b/c&ref=x:y/z")).path("references");
                Map<String, JsonNode> byRef = new HashMap<>();
                answer.forEach(entry -> byRef.put(entry.path("ref").asText(), entry));
                assertAll(
                        () -> assertTrue(byRef.get("samm/scope/" + PAYMENTS + "/assessment/" + PAYMENTS_2026_Q4).path("found")
                                .asBoolean()),
                        () -> assertEquals("/samm/scope/" + PAYMENTS + "/assessment/" + PAYMENTS_2026_Q4 + "/practice/sm",
                                byRef.get(paymentsPractice(PAYMENTS_2026_Q4, "sm")).path("address").asText()),
                        () -> assertTrue(byRef.get("catalogs/service/ledger").path("retired").asBoolean()),
                        () -> assertTrue(byRef.get("test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G").path("found")
                                .asBoolean()),
                        () -> assertTrue(byRef.get("test-note/note/01JZ8Q4Y5N6V7X8B9C0D1E2F3G").path("address")
                                .isNull()),
                        () -> assertFalse(byRef.get("isms/risk/R-999").path("found").asBoolean()),
                        () -> assertFalse(byRef.get("catalogs/service/unknown-service").path("found").asBoolean()));
            }
        }

        @Test
        @DisplayName("workshop grants read, edit and approve on test-notes, read-only grants read; the status lists it")
        void shouldGrantTestNotes() {
            for (var entry : Map.of("workshop", List.of("read", "edit", "approve"), "read-only", List.of("read")).entrySet()) {
                try (var client = MockClient.start(entry.getKey()).login()) {
                    List<String> actions = new ArrayList<>();
                    json(client.get("/api/v1/session")).path("rights").forEach(right -> {
                        if ("test-notes".equals(right.path("repository").asText())) {
                            right.path("actions").forEach(action -> actions.add(action.asText()));
                        }
                    });
                    List<String> aliases = new ArrayList<>();
                    json(client.get("/api/v1/status")).path("repositories")
                            .forEach(repository -> aliases.add(repository.path("alias").asText() + ":"
                                    + repository.path("fetch").asText()));
                    assertAll(entry.getKey(),
                            () -> assertEquals(entry.getValue(), actions),
                            () -> assertTrue(aliases.contains("test-notes:UP")));
                }
            }
        }

        @Test
        @DisplayName("stay out of the other profiles: degraded, empty and release answer no route; empty has no persons")
        void shouldNotExtendTheOtherProfiles() {
            for (String profile : List.of("degraded", "empty", "release")) {
                try (var client = MockClient.start(profile).login()) {
                    assertEquals("MOCK_NO_ROUTE", json(client.get("/api/v1/categories/test-note/schema"))
                            .path("outcome").asText(), profile);
                }
            }
            for (String profile : List.of("degraded", "release")) {
                try (var client = MockClient.start(profile).login()) {
                    assertEquals("MOCK_NO_ROUTE", json(client.get("/api/v1/directory/persons"))
                            .path("outcome").asText(), profile);
                }
            }
        }

        @Test
        @DisplayName("no-rights refuses every form kit request with FORBIDDEN")
        void shouldRefuseWithoutRights() {
            try (var client = MockClient.start("no-rights").login()) {
                for (String path : List.of("/api/v1/categories/test-note/schema", "/api/v1/catalogs/service",
                        "/api/v1/directory/persons", "/api/v1/directory/persons/" + PersonIds.ALEX_EXAMPLE,
                        "/api/v1/references/resolve")) {
                    assertEquals(403, client.get(path).statusCode(), path);
                }
                var render = client.change("POST", RENDER, "{\"source\":\"x\"}");
                assertAll(
                        () -> assertEquals(403, render.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(render).path("outcome").asText()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("render the example source: heading, strong and code")
        void shouldRenderTheExample(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var response = client.change("POST", RENDER,
                        "{\"source\":\"== Decision\\n\\nWe *agree* to rotate the keys, see `ops/keys`.\"}");
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("<h2>Decision</h2><div><p>We <strong>agree</strong> to rotate the keys, "
                                + "see <code>ops/keys</code>.</p></div>", json(response).path("html").asText()));
            }
        }

        @Test
        @DisplayName("render an empty source as an empty html")
        void shouldRenderAnEmptySource() {
            try (var client = MockClient.start("workshop").login()) {
                var response = client.change("POST", RENDER, "{\"source\":\"\"}");
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals("", json(response).path("html").asText()));
            }
        }

        @Test
        @DisplayName("escape the source: a script comes out as text")
        void shouldEscapeTheSource() {
            try (var client = MockClient.start("workshop").login()) {
                var response = client.change("POST", RENDER, "{\"source\":\"<script>alert('x')</script>\"}");
                assertEquals("<div><p>&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;</p></div>",
                        json(response).path("html").asText());
            }
        }

        @Test
        @DisplayName("refuse a missing source with 422 REQUIRED and a source that is no string with 422 TYPE")
        void shouldRefuseABadBody() {
            try (var client = MockClient.start("workshop").login()) {
                var missing = client.change("POST", RENDER, "{}");
                var noBody = client.change("POST", RENDER, null);
                var array = client.change("POST", RENDER, "[\"x\"]");
                var number = client.change("POST", RENDER, "{\"source\":5}");
                assertAll(
                        () -> assertEquals(422, missing.statusCode()),
                        () -> assertEquals("VALIDATION", json(missing).path("outcome").asText()),
                        () -> assertEquals("/source", json(missing).path("errors").get(0).path("pointer").asText()),
                        () -> assertEquals("REQUIRED", json(missing).path("errors").get(0).path("code").asText()),
                        () -> assertEquals(422, noBody.statusCode()),
                        () -> assertEquals("REQUIRED", json(noBody).path("errors").get(0).path("code").asText()),
                        () -> assertEquals("REQUIRED", json(array).path("errors").get(0).path("code").asText()),
                        () -> assertEquals(422, number.statusCode()),
                        () -> assertEquals("TYPE", json(number).path("errors").get(0).path("code").asText()),
                        () -> assertEquals("/source", json(number).path("errors").get(0).path("pointer").asText()));
            }
        }

        @Test
        @DisplayName("render 65,536 bytes of UTF-8 and refuse 65,537 with 413 TOO_LARGE and the limit")
        void shouldLimitTheSource() {
            try (var client = MockClient.start("workshop").login()) {
                var atLimit = client.change("POST", RENDER, "{\"source\":\"" + "a".repeat(65_536) + "\"}");
                var over = client.change("POST", RENDER, "{\"source\":\"" + "a".repeat(65_537) + "\"}");
                // 32,769 characters of two bytes each: 65,538 bytes although fewer than 65,536 characters
                var multibyte = client.change("POST", RENDER, "{\"source\":\"" + "ä".repeat(32_769) + "\"}");
                assertAll(
                        () -> assertEquals(200, atLimit.statusCode()),
                        () -> assertEquals(413, over.statusCode()),
                        () -> assertEquals("TOO_LARGE", json(over).path("outcome").asText()),
                        () -> assertEquals(65_536, json(over).path("limit").asInt()),
                        () -> assertEquals(413, multibyte.statusCode()));
            }
        }

        @Test
        @DisplayName("refuse a body above the transport cap with 413 TOO_LARGE before it is buffered")
        void shouldRefuseAnOversizedBody() {
            try (var client = MockClient.start("workshop").login()) {
                var over = client.change("POST", RENDER,
                        "{\"source\":\"" + "a".repeat(MockEngine.MAX_BODY_BYTES) + "\"}");
                var atCap = client.change("POST", RENDER, "{\"source\":\"" + "a".repeat(65_536) + "\"}");
                assertAll(
                        () -> assertEquals(413, over.statusCode()),
                        () -> assertEquals("TOO_LARGE", json(over).path("outcome").asText()),
                        () -> assertEquals(65_536, json(over).path("limit").asInt()),
                        () -> assertEquals(200, atCap.statusCode()));
            }
        }

        @Test
        @DisplayName("let an import of 1.5 MiB reach its route and refuse a body above the cap with the limit of the import")
        void shouldTakeALargeImport() {
            try (var client = MockClient.start("catalog-admin").login()) {
                var content = "a".repeat(1_572_864);
                var valid = client.change("POST", "/api/v1/catalogs/import/backstage/preview",
                        "{\"documents\":[{\"name\":\"catalog-info.yaml\",\"content\":\"" + content + "\"}]}");
                var over = client.change("POST", "/api/v1/catalogs/import/backstage",
                        "{\"documents\":[{\"content\":\"" + "a".repeat(MockEngine.MAX_BODY_BYTES) + "\"}]}");
                assertAll(
                        () -> assertEquals(200, valid.statusCode()),
                        () -> assertEquals(413, over.statusCode()),
                        () -> assertEquals("TOO_LARGE", json(over).path("outcome").asText()),
                        () -> assertEquals(MockEngine.IMPORT_LIMIT_BYTES, json(over).path("limit").asInt()),
                        () -> assertEquals(2_097_152, json(over).path("limit").asInt()));
            }
        }

        @Test
        @DisplayName("require the anti-CSRF header like every other POST")
        void shouldRequireTheCsrfHeader() {
            try (var client = MockClient.start("workshop").login()) {
                var response = client.send("POST", RENDER, "{\"source\":\"x\"}", Map.of());
                assertAll(
                        () -> assertEquals(403, response.statusCode()),
                        () -> assertEquals("CSRF_REJECTED", json(response).path("outcome").asText()));
            }
        }

        @Test
        @DisplayName("preview-hostile answers the hostile html whatever the source")
        void shouldAnswerHostile() {
            try (var client = MockClient.start("workshop#preview-hostile").login()) {
                var response = client.change("POST", RENDER, "{\"source\":\"plain\"}");
                var html = json(response).path("html").asText();
                assertAll(
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertTrue(html.contains("<script>")),
                        () -> assertTrue(html.contains("onclick")),
                        () -> assertTrue(html.contains("javascript:")),
                        () -> assertTrue(html.contains("<iframe")));
            }
        }

        @Test
        @DisplayName("preview-unavailable answers 503 RENDER_UNAVAILABLE")
        void shouldAnswerUnavailable() {
            try (var client = MockClient.start("workshop").login()) {
                client.send("POST", "/mock/goto/preview-unavailable", null, Map.of());
                var response = client.change("POST", RENDER, "{\"source\":\"plain\"}");
                assertAll(
                        () -> assertEquals(503, response.statusCode()),
                        () -> assertEquals("RENDER_UNAVAILABLE", json(response).path("outcome").asText()));
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("both preview states exist and the start state stays ready")
        void shouldKnowThePreviewStates(String profile) {
            var scenario = REGISTRY.resolve(profile).orElseThrow().scenario();
            assertAll(
                    () -> assertEquals("ready", scenario.start()),
                    () -> assertTrue(scenario.states().containsKey("preview-hostile")),
                    () -> assertTrue(scenario.states().containsKey("preview-unavailable")),
                    () -> assertFalse(scenario.state("preview-hostile").orElseThrow().description().isBlank()));
        }

        @Test
        @DisplayName("lists a render in the acts like any request, without being a save")
        void shouldRecordTheRenderAsAnAct() {
            try (var client = MockClient.start("workshop").login()) {
                client.change("POST", RENDER, "{\"source\":\"x\"}");
                var acts = json(client.get("/mock/acts"));
                assertAll(
                        () -> assertEquals(1, acts.size()),
                        () -> assertEquals(RENDER, acts.get(0).path("path").asText()));
            }
        }
    }

    @Nested
    @DisplayName("the Incident reports lens of the other profiles")
    class IncidentReports {

        private static final String YEAR = "/api/v1/documents/isms-incidents-2026/";
        private static final String CARD = "01JZ9T4M6Q8S0V2X4B6D8F0H2K";
        private static final String STUFFING = "01JZ9V7P9S1T3W5Y7A9C1E3G5J";

        private JsonNode file(String name) {
            return IncidentFixtures.data(name);
        }

        private List<String> aliases(MockClient client) {
            List<String> aliases = new ArrayList<>();
            json(client.get("/api/v1/status")).path("repositories").forEach(repository -> aliases.add(repository.path("alias").asText()));
            return aliases;
        }

        private void assertBothRepositories(MockClient client) {
            var aliases = aliases(client);
            assertAll(() -> assertTrue(aliases.contains("isms-incidents-2026")), () -> assertTrue(aliases.contains("isms-incidents-2025")),
                    () -> assertEquals(aliases.indexOf("isms-incidents-2026") + 1, aliases.indexOf("isms-incidents-2025")));
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only", "degraded#recovered"})
        @DisplayName("the status lists both incident repositories, next to each other")
        void shouldListTheRepositories(String profile) {
            try (var client = MockClient.start(profile).login()) {
                assertBothRepositories(client);
            }
            try (var client = MockClient.start("local").loginLocal("alex", "local-password")) {
                assertBothRepositories(client);
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"release", "empty"})
        @DisplayName("release and empty list what they listed before: the year of today only")
        void shouldKeepTheRepositoriesOfReleaseAndEmpty(String profile) {
            try (var client = MockClient.start(profile).login()) {
                var aliases = aliases(client);
                assertAll(() -> assertTrue(aliases.contains("isms-incidents-2026")), () -> assertFalse(aliases.contains("isms-incidents-2025")));
            }
        }

        @Test
        @DisplayName("read-only reads the years, the lists, the incidents, the reports, the diff and the search; every write is 403")
        void shouldReadAndRefuseTheWritesOfReadOnly() {
            try (var client = MockClient.start("read-only").login()) {
                assertAll(
                        () -> assertEquals(file("incidents-years.json"), json(client.get("/api/v1/incidents"))),
                        () -> assertEquals(file("incidents-year-2026.json"), json(client.get("/api/v1/incidents/2026"))),
                        () -> assertEquals(file("incidents-year-2025.json"), json(client.get("/api/v1/incidents/2025"))),
                        () -> assertEquals(file("categories-incident-reports-schema.json"),
                                json(client.get("/api/v1/categories/incident-reports/schema"))),
                        () -> assertEquals(file("incident-card-data.json"), json(client.get("/api/v1/incidents/2026/" + CARD))),
                        () -> assertEquals(file("incident-lost-laptop.json"), json(client.get("/api/v1/documents/isms-incidents-2025/"
                                + IncidentFixtures.IDS.get("lost-laptop")))),
                        () -> assertEquals(file("incident-card-data-report.json"), json(client.get("/api/v1/incidents/2026/" + CARD + "/report"))),
                        () -> assertEquals(file("incident-credential-stuffing-diff.json"),
                                json(client.get(YEAR + STUFFING + "/diff?from=released"))),
                        () -> assertEquals(file("incident-notification-outage-at-v1.json"),
                                json(client.get("/api/v1/incidents/2026/" + IncidentFixtures.IDS.get("notification-outage") + "?at=v1"))),
                        () -> assertEquals(1, json(client.get("/api/v1/search?q=card")).path("results").size()));
                List<List<String>> writes = List.of(List.of("POST", YEAR + CARD + "/save"), List.of("PUT", "/api/v1/drafts/isms-incidents-2026/" + CARD),
                        List.of("POST", YEAR + CARD + "/stages/privacy-assessment/complete"),
                        List.of("POST", YEAR + STUFFING + "/stages/review/complete"), List.of("POST", YEAR + STUFFING + "/stages/triage/reopen"),
                        List.of("POST", YEAR + STUFFING + "/transitions/incident.submit"),
                        List.of("POST", "/api/v1/releases/isms-incidents-2026/" + STUFFING),
                        List.of("POST", YEAR + IncidentFixtures.IDS.get("phishing-link") + "/save"), List.of("POST", "/api/v1/documents/isms-incidents-2026"));
                for (var write : writes) {
                    var response = client.change(write.getFirst(), write.get(1), "{}");
                    assertAll(write.toString(), () -> assertEquals(403, response.statusCode()),
                            () -> assertEquals("FORBIDDEN", json(response).path("outcome").asText()));
                }
            }
        }

        @Test
        @DisplayName("release has no right on the incidents: no year, the year, the incident and the report are 404, the schema 403")
        void shouldHaveNoIncidentsInRelease() {
            try (var client = MockClient.start("release").login()) {
                assertAll(
                        () -> assertEquals(0, json(client.get("/api/v1/incidents")).path("years").size()),
                        () -> assertEquals("2026-11-26", json(client.get("/api/v1/incidents")).path("today").asText()),
                        () -> assertEquals(404, client.get("/api/v1/incidents/2026").statusCode()),
                        () -> assertEquals(404, client.get("/api/v1/incidents/2025").statusCode()),
                        () -> assertEquals(404, client.get("/api/v1/incidents/2026/" + CARD).statusCode()),
                        () -> assertEquals(404, client.get("/api/v1/incidents/2026/" + CARD + "/report").statusCode()),
                        () -> assertEquals(403, client.get("/api/v1/categories/incident-reports/schema").statusCode()),
                        () -> assertEquals("NOT_FOUND", json(client.get("/api/v1/incidents/2026")).path("outcome").asText()),
                        () -> assertFalse(client.get("/api/v1/incidents/2026/" + CARD).body().contains("Card data")));
                List<String> repositories = new ArrayList<>();
                json(client.get("/api/v1/session")).path("rights").forEach(right -> repositories.add(right.path("repository").asText()));
                assertFalse(repositories.stream().anyMatch(repository -> repository.startsWith("isms-incidents-")));
            }
        }

        @Test
        @DisplayName("empty has no incident repository: no year, an unknown year, and the schema of the installation")
        void shouldHaveNoIncidentRepositoryInEmpty() {
            try (var client = MockClient.start("empty").login()) {
                var years = json(client.get("/api/v1/incidents"));
                assertAll(
                        () -> assertEquals(200, client.get("/api/v1/incidents").statusCode()),
                        () -> assertEquals(0, years.path("years").size()),
                        () -> assertEquals(404, client.get("/api/v1/incidents/2026").statusCode()),
                        () -> assertEquals("NOT_FOUND", json(client.get("/api/v1/incidents/2026")).path("outcome").asText()),
                        () -> assertEquals(file("categories-incident-reports-schema.json"),
                                json(client.get("/api/v1/categories/incident-reports/schema"))));
            }
        }

        @Test
        @DisplayName("degraded reads, refuses the saves, the completion and the create with GIT_UNAVAILABLE, keeps the draft and recovers")
        void shouldDegradeTheIncidents() {
            try (var client = MockClient.start("degraded").login()) {
                var down = json(client.get("/api/v1/status"));
                var save = client.change("POST", YEAR + CARD + "/save", "{}");
                var complete = client.change("POST", YEAR + STUFFING + "/stages/review/complete", "{}");
                var create = client.change("POST", "/api/v1/documents/isms-incidents-2026", "{}");
                var draft = client.change("PUT", "/api/v1/drafts/isms-incidents-2026/" + CARD, "{}");
                var release = client.change("POST", "/api/v1/releases/isms-incidents-2026/" + STUFFING, "{}");
                assertAll(
                        () -> assertEquals("DOWN", find(down.path("repositories"), "isms-incidents-2026")),
                        () -> assertEquals(file("incidents-years.json"), json(client.get("/api/v1/incidents"))),
                        () -> assertEquals(file("incidents-year-2026.json"), json(client.get("/api/v1/incidents/2026"))),
                        () -> assertEquals(file("incident-card-data.json"), json(client.get("/api/v1/incidents/2026/" + CARD))),
                        () -> assertEquals(file("incident-suspicious-logins.json"),
                                json(client.get(YEAR + IncidentFixtures.IDS.get("suspicious-logins")))),
                        () -> assertEquals(file("incident-credential-stuffing.json"), json(client.get("/api/v1/incidents/2026/" + STUFFING))),
                        () -> assertEquals(503, save.statusCode()),
                        () -> assertEquals("GIT_UNAVAILABLE", json(save).path("outcome").asText()),
                        () -> assertEquals(503, complete.statusCode()),
                        () -> assertEquals(503, create.statusCode()),
                        () -> assertEquals(403, release.statusCode()),
                        () -> assertEquals("FORBIDDEN", json(release).path("outcome").asText()),
                        () -> assertEquals(200, draft.statusCode()),
                        () -> assertEquals("DRAFT_SAVED", json(draft).path("outcome").asText()));
                client.send("POST", "/mock/goto/recovered", null, Map.of());
                assertAll(
                        () -> assertEquals("SAVED", json(client.change("POST", YEAR + CARD + "/save", "{}")).path("outcome").asText()),
                        () -> assertEquals("COMPLETED", json(client.change("POST", YEAR + STUFFING + "/stages/review/complete", "{}"))
                                .path("outcome").asText()),
                        () -> assertEquals(201, client.change("POST", "/api/v1/documents/isms-incidents-2026", "{}").statusCode()));
            }
        }

        private String find(JsonNode repositories, String alias) {
            for (var repository : repositories) {
                if (alias.equals(repository.path("alias").asText())) {
                    return repository.path("fetch").asText();
                }
            }
            throw new IllegalStateException(alias);
        }

        @Test
        @DisplayName("local reads the years, the list, the incidents and a report, and has no write route of this lens")
        void shouldReadTheIncidentsLocally() {
            try (var client = MockClient.start("local").loginLocal("alex", "local-password")) {
                assertAll(
                        () -> assertEquals(file("incidents-years.json"), json(client.get("/api/v1/incidents"))),
                        () -> assertEquals(file("incidents-year-2026.json"), json(client.get("/api/v1/incidents/2026"))),
                        () -> assertEquals(file("incident-wrong-recipient.json"),
                                json(client.get("/api/v1/incidents/2026/" + IncidentFixtures.IDS.get("wrong-recipient")))),
                        () -> assertEquals(file("incident-credential-stuffing-report.json"),
                                json(client.get("/api/v1/incidents/2026/" + STUFFING + "/report"))),
                        () -> assertEquals(1, json(client.get("/api/v1/search?q=card")).path("results").size()),
                        () -> assertEquals(404, client.change("POST", YEAR + CARD + "/save", "{}").statusCode()),
                        () -> assertEquals(404, client.change("POST", YEAR + STUFFING + "/stages/review/complete", "{}").statusCode()),
                        () -> assertEquals(404, client.change("POST", "/api/v1/documents/isms-incidents-2026", "{}").statusCode()),
                        () -> assertEquals("NOT_FOUND", json(client.change("POST", "/api/v1/documents/isms-incidents-2026", "{}")).path("outcome").asText()));
                List<String> due = new ArrayList<>();
                json(client.get("/api/v1/due")).path("items").forEach(item -> {
                    if ("incidents".equals(item.path("lens").asText())) {
                        due.add(item.path("deadline").path("rule").asText() + ":" + item.path("deadline").path("status").asText());
                    }
                });
                assertEquals(List.of("gdpr-art33:MISSED", "gdpr-art33:OPEN", "nis2-final-report:OPEN"), due);
            }
        }
    }

    @Nested
    @DisplayName("the ISMS lens of the profiles (the states are in the second part)")
    class Isms {

        private static final String REGISTER = "/api/v1/documents/isms-register/";
        private static final String CORE = "/api/v1/documents/isms-core/";
        private static final String POLICY = "01JZB1C3E5G7J9M1P3R5T7W9Y2";
        private static final String SECURE = "01JZB3E5G7J9M1P3R5T7W9Y1B4";
        private static final String SCOPE = "01JZB4F6H8K0N2Q4S6V8X0Z2C5";
        private static final String ACCESS = "01JZB2D4F6H8K0N2Q4S6V8X0Z3";
        private static final String AUDIT = "01JZB6H8K0N2Q4S6V8X0Z2C4E7";
        private static final String SAMM_DRAFT = "/api/v1/isms/risks/draft?origin=samm%2Fscope%2F";
        private static final String PAYMENTS_DRAFT = SAMM_DRAFT + PAYMENTS + "%2Fassessment%2F";
        private static final String PRACTICE = "%2Fpractice%2F";
        private static final String ORGANISATION_DRAFT = SAMM_DRAFT + ORGANISATION + "%2Fassessment%2F" + ORGANISATION_2026_H1 + PRACTICE;
        private static final String SAMM_ORIGIN = PAYMENTS_DRAFT + PAYMENTS_2026_Q2 + PRACTICE;
        private static final String THREAT_ORIGIN = "/api/v1/isms/risks/draft?origin=threat-models%2Fservice%2Fpayment-api%2Fmodel%2Fcheckout-flow%2Fthreat%2F";

        private JsonNode file(String name) {
            return IncidentFixtures.data(name);
        }

        private List<String> actions(MockClient client, String repository) {
            List<String> actions = new ArrayList<>();
            json(client.get("/api/v1/session")).path("rights").forEach(right -> {
                if (repository.equals(right.path("repository").asText())) {
                    right.path("actions").forEach(action -> actions.add(action.asText()));
                }
            });
            return actions;
        }

        private List<String> aliases(MockClient client) {
            List<String> aliases = new ArrayList<>();
            json(client.get("/api/v1/status")).path("repositories").forEach(repository -> aliases.add(repository.path("alias").asText()));
            return aliases;
        }

        /** Every write (a method other than GET) of the scenario on the two ISMS repositories or the origin draft's lens. */
        private List<List<String>> ismsWrites(String scenario) {
            try (var in = getClass().getClassLoader().getResourceAsStream("scenarios/" + scenario + ".json")) {
                List<List<String>> writes = new ArrayList<>();
                MockClient.MAPPER.readTree(in).path("routes").fieldNames().forEachRemaining(key -> {
                    var parts = key.split(" ", 2);
                    var path = parts[1];
                    if (!"GET".equals(parts[0]) && (path.contains("/isms-register") || path.contains("/isms-core") || path.startsWith("/api/v1/isms/"))) {
                        writes.add(List.of(parts[0], path));
                    }
                });
                return writes;
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }

        private String fetchOf(MockClient client, String alias) {
            for (var repository : json(client.get("/api/v1/status")).path("repositories")) {
                if (alias.equals(repository.path("alias").asText())) {
                    return repository.path("fetch").asText();
                }
            }
            return "none";
        }

        private void assertOutcome(MockClient client, String method, String path, int status, String outcome) {
            var response = client.change(method, path, "{}");
            assertAll(method + " " + path, () -> assertEquals(status, response.statusCode()),
                    () -> assertEquals(outcome, json(response).path("outcome").asText()));
        }

        private void assertGet(MockClient client, String path, int status, String outcome) {
            var response = client.get(path);
            assertAll(path, () -> assertEquals(status, response.statusCode()),
                    () -> assertEquals(outcome, json(response).path("outcome").asText()));
        }

        @Test
        @DisplayName("workshop reads the schema, the register, both lists, a risk, a release of it and a document, and has approve on both repositories")
        void shouldReadInWorkshop() {
            try (var client = MockClient.start("workshop").login()) {
                assertAll(
                        () -> assertEquals(List.of("read", "edit", "approve"), actions(client, "isms-register")),
                        () -> assertEquals(List.of("read", "edit", "approve"), actions(client, "isms-core")),
                        () -> assertEquals(file("categories-isms-schema.json"), json(client.get("/api/v1/categories/isms/schema"))),
                        () -> assertEquals(file("isms-register.json"), json(client.get("/api/v1/isms/register"))),
                        () -> assertEquals(file("isms-register-documents.json"), json(client.get("/api/v1/documents/isms-register"))),
                        () -> assertEquals(file("isms-documents.json"), json(client.get("/api/v1/documents/isms-core"))),
                        () -> assertEquals(file("risk-r-018.json"), json(client.get(REGISTER + "R-018"))),
                        () -> assertEquals(file("risk-r-018-revisions.json"), json(client.get(REGISTER + "R-018/revisions"))),
                        () -> assertEquals(file("risk-r-004-at-v2.json"), json(client.get(REGISTER + "R-004?at=v2"))),
                        () -> assertEquals(file("risk-r-009-at-v1.json"), json(client.get(REGISTER + "R-009?at=v1"))),
                        () -> assertEquals(file("isms-doc-information-security-policy.json"), json(client.get(CORE + POLICY))),
                        () -> assertEquals(file("isms-doc-secure-development-policy-revisions.json"), json(client.get(CORE + SECURE + "/revisions"))),
                        () -> assertEquals(file("isms-diff-r-018-released.json"), json(client.get(REGISTER + "R-018/diff?from=released"))),
                        () -> assertEquals(file("isms-diff-secure-development-policy-released.json"),
                                json(client.get(CORE + SECURE + "/diff?from=released"))),
                        () -> assertEquals(file("isms-diff-internal-audit-2026-released.json"), json(client.get(CORE + AUDIT + "/diff?from=released"))),
                        () -> assertEquals(file("isms-diff-r-042-released.json"), json(client.get(REGISTER + "R-042/diff?from=released"))));
            }
        }

        @Test
        @DisplayName("workshop refuses an unknown entry, an unknown revision and a revision that is none")
        void shouldRefuseUnknownReads() {
            try (var client = MockClient.start("workshop").login()) {
                assertGet(client, REGISTER + "R-999", 404, "NOT_FOUND");
                assertGet(client, CORE + "01JZZZZZZZZZZZZZZZZZZZZZZZ", 404, "NOT_FOUND");
                assertGet(client, REGISTER + "R-004?at=v9", 404, "NOT_FOUND");
                var format = client.get(REGISTER + "R-004?at=zzz");
                assertAll(() -> assertEquals(422, format.statusCode()),
                        () -> assertEquals("/at", json(format).path("errors").get(0).path("pointer").asText()),
                        () -> assertEquals("FORMAT", json(format).path("errors").get(0).path("code").asText()));
            }
        }

        @Test
        @DisplayName("workshop answers the gaps of a scope: fifteen for payments with R-015 on st, none for identity, 404 for an unknown scope and for mobile before it exists")
        void shouldAnswerTheGaps() {
            try (var client = MockClient.start("workshop").login()) {
                var payments = json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"));
                List<String> withRisk = new ArrayList<>();
                payments.path("gaps").forEach(gap -> {
                    if (!gap.path("risk").isNull()) {
                        withRisk.add(gap.path("practice").asText() + ":" + gap.path("risk").path("id").asText());
                    }
                });
                assertAll(
                        () -> assertEquals(file("isms-gaps-payments.json"), payments),
                        () -> assertEquals(15, payments.path("gaps").size()),
                        () -> assertEquals(List.of("st:R-015"), withRisk),
                        () -> assertEquals(14, json(client.get("/api/v1/samm/" + ORGANISATION + "/gaps")).path("gaps").size()),
                        () -> assertEquals(15, json(client.get("/api/v1/samm/" + SHOP + "/gaps")).path("gaps").size()),
                        () -> assertTrue(json(client.get("/api/v1/samm/" + IDENTITY + "/gaps")).path("assessment").isNull()),
                        () -> assertEquals(404, client.get("/api/v1/samm/" + MOBILE + "/gaps").statusCode()));
                assertGet(client, "/api/v1/samm/nope/gaps", 404, "NOT_FOUND");
            }
        }

        @Test
        @DisplayName("workshop drafts a risk from a gap and from two threats, and says why an origin is refused, each outcome once")
        void shouldDraftFromAnOrigin() {
            try (var client = MockClient.start("workshop").login()) {
                assertAll(
                        () -> assertEquals(file("isms-draft-gap-sm.json"), json(client.get(SAMM_ORIGIN + "sm"))),
                        () -> assertEquals(file("isms-draft-threat-t02.json"), json(client.get(THREAT_ORIGIN + "T-02"))),
                        () -> assertEquals(file("isms-draft-threat-t09.json"), json(client.get(THREAT_ORIGIN + "T-09"))));
                assertGet(client, SAMM_ORIGIN + "st", 409, "ORIGIN_HAS_RISK");
                assertGet(client, THREAT_ORIGIN + "T-07", 409, "ORIGIN_HAS_RISK");
                assertGet(client, THREAT_ORIGIN + "T-03", 409, "ORIGIN_NOT_TRANSFERABLE");
                assertGet(client, THREAT_ORIGIN + "T-04", 409, "ORIGIN_NOT_TRANSFERABLE");
                assertGet(client, PAYMENTS_DRAFT + PAYMENTS_2026_Q4 + PRACTICE + "sm", 409, "ORIGIN_NOT_RELEASED");
                assertGet(client, ORGANISATION_DRAFT + "sb", 409, "ORIGIN_NOT_A_GAP");
                assertGet(client, THREAT_ORIGIN + "T-99", 404, "NOT_FOUND");
                assertGet(client, SAMM_DRAFT + "nope%2Fassessment%2F2026" + PRACTICE + "sm", 404, "NOT_FOUND");
                assertGet(client, "/api/v1/isms/risks/draft?origin=catalogs%2Fservice%2Fpayment-api", 422, "VALIDATION");
                assertGet(client, "/api/v1/isms/risks/draft", 422, "VALIDATION");
                assertAll(
                        () -> assertEquals("R-015", json(client.get(SAMM_ORIGIN + "st")).path("risk").path("id").asText()),
                        () -> assertEquals("R-009", json(client.get(THREAT_ORIGIN + "T-07")).path("risk").path("id").asText()),
                        () -> assertEquals("/origin", json(client.get("/api/v1/isms/risks/draft?origin=catalogs%2Fservice%2Fpayment-api")).path("errors").get(0).path("pointer").asText()),
                        () -> assertEquals("PATTERN", json(client.get("/api/v1/isms/risks/draft?origin=catalogs%2Fservice%2Fpayment-api")).path("errors").get(0).path("code").asText()),
                        () -> assertEquals("REQUIRED", json(client.get("/api/v1/isms/risks/draft")).path("errors").get(0).path("code").asText()));
            }
        }

        @Test
        @DisplayName("workshop drafts a gap no route lists from the gap answer, titled after its assessment, and still refuses a request without origin")
        void shouldDraftAGapOutsideTheListedOrigins() {
            try (var client = MockClient.start("workshop").login()) {
                var reference = "samm/scope/" + ORGANISATION + "/assessment/" + ORGANISATION_2026_H1 + "/practice/sm";
                var gaps = json(client.get("/api/v1/samm/" + ORGANISATION + "/gaps"));
                var response = client.get(ORGANISATION_DRAFT + "sm");
                var origin = json(response).path("origin");
                assertAll(
                        () -> assertTrue(gapOf(gaps, "sm").path("risk").isNull(), "the gap carries no risk"),
                        () -> assertEquals(reference, gapOf(gaps, "sm").path("reference").asText()),
                        () -> assertEquals(200, response.statusCode()),
                        () -> assertEquals(reference, origin.path("ref").asText()),
                        () -> assertEquals("samm-gap", origin.path("kind").asText()),
                        () -> assertFalse(gaps.path("assessment").path("title").asText().isBlank()),
                        () -> assertTrue(origin.path("title").asText().startsWith(gaps.path("assessment").path("title").asText() + ", "),
                                origin.path("title").asText()),
                        () -> assertEquals("mitigate", json(response).path("fields").path("/treatment").asText()));
                assertGet(client, "/api/v1/isms/risks/draft", 422, "VALIDATION");
                assertEquals("REQUIRED", json(client.get("/api/v1/isms/risks/draft")).path("errors").get(0).path("code").asText());
            }
        }

        @Test
        @DisplayName("workshop saves, keeps a draft and refuses the submit of R-042 for its treatment and of the audit 2026 for its conclusion")
        void shouldSaveAndRefuseTheSubmit() {
            try (var client = MockClient.start("workshop").login()) {
                assertOutcome(client, "POST", REGISTER + "R-018/save", 200, "SAVED");
                var reopened = client.change("POST", REGISTER + "R-021/save", "{}");
                assertAll("R-021 save", () -> assertEquals(200, reopened.statusCode()),
                        () -> assertEquals("SAVED", json(reopened).path("outcome").asText()),
                        () -> assertEquals("draft", json(reopened).path("state").asText()),
                        () -> assertEquals(2, json(reopened).path("version").asInt()));
                assertOutcome(client, "PUT", "/api/v1/drafts/isms-register/R-018", 200, "DRAFT_SAVED");
                assertOutcome(client, "PUT", "/api/v1/drafts/isms-register/R-042", 200, "DRAFT_SAVED");
                assertOutcome(client, "POST", CORE + POLICY + "/save", 200, "SAVED");
                assertOutcome(client, "PUT", "/api/v1/drafts/isms-core/" + AUDIT, 200, "DRAFT_SAVED");
                var riskSubmit = client.change("POST", REGISTER + "R-042/transitions/isms.submit", "{}");
                var documentSubmit = client.change("POST", CORE + AUDIT + "/transitions/isms.submit", "{}");
                assertAll("the submit",
                        () -> assertEquals(422, riskSubmit.statusCode()),
                        () -> assertEquals("MANDATORY_FIELDS_MISSING", json(riskSubmit).path("outcome").asText()),
                        () -> assertEquals(List.of("/treatment"), IncidentFixtures.texts(json(riskSubmit).path("missing"))),
                        () -> assertEquals(422, documentSubmit.statusCode()),
                        () -> assertEquals("MANDATORY_FIELDS_MISSING", json(documentSubmit).path("outcome").asText()),
                        () -> assertEquals(List.of("/conclusion"), IncidentFixtures.texts(json(documentSubmit).path("missing"))));
                assertEquals("in-review", json(client.change("POST", REGISTER + "R-018/save", "{}")).path("state").asText());
            }
        }

        @Test
        @DisplayName("workshop states: the gaps follow the saved targets and the Q4 release, mobile exists after its creation, a register outage refuses the save and keeps the draft")
        void shouldFollowTheStatesInTheGaps() {
            try (var client = MockClient.start("workshop").login()) {
                client.send("POST", "/mock/goto/targets-saved", null, Map.of());
                var saved = json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"));
                var ta = gapOf(saved, "ta");
                assertAll("targets-saved",
                        () -> assertEquals(file("isms-gaps-payments-targets-saved.json"), saved),
                        () -> assertEquals(3, ta.path("target").asInt()),
                        () -> assertEquals(1.25, ta.path("score").asDouble()),
                        () -> assertEquals(1.75, ta.path("gap").asDouble()),
                        () -> assertEquals(PAYMENTS_2026_Q2_DOCUMENT, saved.path("assessment").path("document").asText()),
                        () -> assertEquals("R-015", gapOf(saved, "st").path("risk").path("id").asText()),
                        () -> assertTrue(gapOf(saved, "om").isMissingNode(), "om has no target in the saved targets"));
                client.send("POST", "/mock/goto/assessment-released-meanwhile", null, Map.of());
                var released = json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"));
                var draft = json(client.get(PAYMENTS_DRAFT + PAYMENTS_2026_Q4 + PRACTICE + "sm"));
                assertAll("assessment-released-meanwhile",
                        () -> assertEquals(file("isms-gaps-payments-released.json"), released),
                        () -> assertEquals(PAYMENTS_2026_Q4_DOCUMENT, released.path("assessment").path("document").asText()),
                        () -> assertEquals(paymentsPractice(PAYMENTS_2026_Q4, "sm"), gapOf(released, "sm").path("reference").asText()),
                        () -> assertEquals(gapOf(released, "sm").path("reference").asText(), draft.path("origin").path("ref").asText()),
                        () -> assertEquals("/samm/scope/" + PAYMENTS + "/assessment/" + PAYMENTS_2026_Q4 + "/practice/sm", draft.path("origin").path("address").asText()),
                        () -> assertEquals("catalogs/team/payments", draft.path("fields").path("/owner").asText()));
                client.send("POST", "/mock/goto/scope-created", null, Map.of());
                var mobile = json(client.get("/api/v1/samm/" + MOBILE + "/gaps"));
                assertAll("scope-created", () -> assertTrue(mobile.path("assessment").isNull()), () -> assertEquals(0, mobile.path("gaps").size()));
                client.send("POST", "/mock/goto/risk-register-git-unavailable", null, Map.of());
                assertOutcome(client, "POST", REGISTER + "R-018/save", 503, "GIT_UNAVAILABLE");
                assertOutcome(client, "POST", REGISTER + "R-021/save", 503, "GIT_UNAVAILABLE");
                assertOutcome(client, "POST", REGISTER + "R-042/transitions/isms.submit", 503, "GIT_UNAVAILABLE");
                assertOutcome(client, "PUT", "/api/v1/drafts/isms-register/R-018", 200, "DRAFT_SAVED");
            }
        }

        private static JsonNode gapOf(JsonNode gaps, String practice) {
            for (var gap : gaps.path("gaps")) {
                if (practice.equals(gap.path("practice").asText())) {
                    return gap;
                }
            }
            return MockClient.MAPPER.missingNode();
        }

        @Test
        @DisplayName("workshop lists isms-core next to isms-register, and finds the policies and a risk by number")
        void shouldListTheRepositoryAndSearch() {
            try (var client = MockClient.start("workshop").login()) {
                var aliases = aliases(client);
                assertAll(
                        () -> assertTrue(aliases.contains("isms-register")),
                        () -> assertEquals(aliases.indexOf("isms-register") + 1, aliases.indexOf("isms-core")),
                        () -> assertEquals(3, json(client.get("/api/v1/search?q=policy")).path("results").size()),
                        () -> assertEquals(1, json(client.get("/api/v1/search?q=R-009")).path("results").size()),
                        () -> assertEquals("/isms/risk/R-009", json(client.get("/api/v1/search?q=R-009")).path("results").get(0).path("address").asText()),
                        () -> assertEquals("isms", json(client.get("/api/v1/search?q=R-009")).path("results").get(0).path("category").asText()));
                List<String> due = new ArrayList<>();
                json(client.get("/api/v1/due")).path("items").forEach(item -> {
                    if ("isms".equals(item.path("lens").asText())) {
                        due.add(item.path("title").asText());
                    }
                });
                assertEquals(List.of("Risk R-007: Signing keys held by a single administrator", "Scope of the ISMS", "Access control policy",
                        "Risk R-012: Supplier access to production"), due);
                var references = json(client.get("/api/v1/references/resolve")).path("references");
                Map<String, JsonNode> byRef = new HashMap<>();
                references.forEach(entry -> byRef.put(entry.path("ref").asText(), entry));
                assertAll(
                        () -> assertTrue(byRef.get("isms/risk/R-009").path("found").asBoolean()),
                        () -> assertFalse(byRef.get("isms/risk/R-043").path("found").asBoolean()),
                        () -> assertEquals("/isms/risk/R-042", byRef.get("isms/risk/R-042").path("address").asText()));
            }
        }

        @Test
        @DisplayName("read-only reads everything and every write and the draft are 403")
        void shouldReadAndRefuseTheWritesOfReadOnly() {
            try (var client = MockClient.start("read-only").login()) {
                assertAll(
                        () -> assertEquals(List.of("read"), actions(client, "isms-register")),
                        () -> assertEquals(List.of("read"), actions(client, "isms-core")),
                        () -> assertEquals(file("isms-register.json"), json(client.get("/api/v1/isms/register"))),
                        () -> assertEquals(file("isms-documents.json"), json(client.get("/api/v1/documents/isms-core"))),
                        () -> assertEquals(file("risk-r-012.json"), json(client.get(REGISTER + "R-012"))),
                        () -> assertEquals(file("isms-doc-internal-audit-2026.json"), json(client.get(CORE + AUDIT))),
                        () -> assertEquals(file("isms-gaps-payments.json"), json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"))),
                        () -> assertEquals(file("categories-isms-schema.json"), json(client.get("/api/v1/categories/isms/schema"))),
                        () -> assertEquals(3, json(client.get("/api/v1/search?q=policy")).path("results").size()));
                assertGet(client, SAMM_ORIGIN + "sm", 403, "FORBIDDEN");
                assertGet(client, "/api/v1/isms/risks/draft", 403, "FORBIDDEN");
                var writes = ismsWrites("read-only");
                assertTrue(writes.size() >= 12, () -> "the ISMS writes of the scenario: " + writes);
                assertTrue(writes.contains(List.of("POST", CORE + SECURE + "/save")), () -> "the save of a policy: " + writes);
                for (var write : writes) {
                    assertOutcome(client, write.getFirst(), write.get(1), 403, "FORBIDDEN");
                }
            }
        }

        @Test
        @DisplayName("release keeps the right to read the register and has none on isms-core: the register is 200, the documents 403")
        void shouldHaveAHalfRightInRelease() {
            try (var client = MockClient.start("release").login()) {
                var aliases = aliases(client);
                assertAll(
                        () -> assertEquals(List.of("read"), actions(client, "isms-register")),
                        () -> assertEquals(List.of(), actions(client, "isms-core")),
                        () -> assertFalse(aliases.contains("isms-core")),
                        () -> assertEquals(file("isms-register.json"), json(client.get("/api/v1/isms/register"))),
                        () -> assertEquals(file("isms-register-documents.json"), json(client.get("/api/v1/documents/isms-register"))),
                        () -> assertEquals(file("risk-r-007.json"), json(client.get(REGISTER + "R-007"))),
                        () -> assertEquals(file("risk-r-004-at-v1.json"), json(client.get(REGISTER + "R-004?at=v1"))),
                        () -> assertEquals(file("categories-isms-schema.json"), json(client.get("/api/v1/categories/isms/schema"))));
                assertGet(client, "/api/v1/documents/isms-core", 403, "FORBIDDEN");
                assertGet(client, CORE + POLICY, 403, "FORBIDDEN");
                assertGet(client, CORE + AUDIT + "/revisions", 403, "FORBIDDEN");
            }
        }

        @Test
        @DisplayName("empty has no risk and no document: the lists are empty, the first number is not shown, an unknown origin is 404")
        void shouldBeEmptyInEmpty() {
            try (var client = MockClient.start("empty").login()) {
                var register = json(client.get("/api/v1/isms/register"));
                assertAll(
                        () -> assertEquals(List.of("read", "edit", "approve", "administer-catalogs"), actions(client, "isms-core")),
                        () -> assertEquals("2026-11-26", register.path("today").asText()),
                        () -> assertEquals(0, register.path("risks").size()),
                        () -> assertFalse(register.path("truncated").asBoolean()),
                        () -> assertEquals(0, json(client.get("/api/v1/documents/isms-register")).path("documents").size()),
                        () -> assertEquals(0, json(client.get("/api/v1/documents/isms-core")).path("documents").size()),
                        () -> assertEquals(file("categories-isms-schema.json"), json(client.get("/api/v1/categories/isms/schema"))),
                        () -> assertEquals(404, client.get(REGISTER + "R-001").statusCode()),
                        () -> assertEquals(404, client.get(THREAT_ORIGIN + "T-99").statusCode()),
                        () -> assertEquals(422, client.get("/api/v1/isms/risks/draft").statusCode()),
                        () -> assertEquals(201, client.change("POST", "/api/v1/documents/isms-register", "{}").statusCode()),
                        () -> assertEquals(404, client.change("POST", "/api/v1/documents/isms-core", "{}").statusCode()));
            }
        }

        @Test
        @DisplayName("degraded reads, keeps the draft, refuses the save and the create with GIT_UNAVAILABLE and writes again after recovered")
        void shouldDegradeTheRegister() {
            try (var client = MockClient.start("degraded").login()) {
                var down = json(client.get("/api/v1/status"));
                var save = client.change("POST", REGISTER + "R-012/save", "{}");
                var create = client.change("POST", "/api/v1/documents/isms-register", "{}");
                var draft = client.change("PUT", "/api/v1/drafts/isms-register/R-012", "{}");
                Map<String, String> fetch = new HashMap<>();
                down.path("repositories").forEach(repository -> fetch.put(repository.path("alias").asText(), repository.path("fetch").asText()));
                assertAll(
                        () -> assertEquals(List.of("read", "edit"), actions(client, "isms-register")),
                        () -> assertEquals(List.of("read", "edit"), actions(client, "isms-core")),
                        () -> assertEquals("DOWN", fetch.get("isms-register")),
                        () -> assertEquals("DOWN", fetch.get("isms-core")),
                        () -> assertEquals(file("isms-register.json"), json(client.get("/api/v1/isms/register"))),
                        () -> assertEquals(file("isms-documents.json"), json(client.get("/api/v1/documents/isms-core"))),
                        () -> assertEquals(file("risk-r-012.json"), json(client.get(REGISTER + "R-012"))),
                        () -> assertEquals(file("risk-r-018.json"), json(client.get(REGISTER + "R-018"))),
                        () -> assertEquals(file("risk-r-007.json"), json(client.get(REGISTER + "R-007"))),
                        () -> assertEquals(file("isms-doc-information-security-policy.json"), json(client.get(CORE + POLICY))),
                        () -> assertEquals(file("isms-doc-isms-scope.json"), json(client.get(CORE + SCOPE))),
                        () -> assertEquals(file("isms-doc-access-control-policy.json"), json(client.get(CORE + ACCESS))),
                        () -> assertEquals(file("isms-gaps-payments.json"), json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"))),
                        () -> assertEquals(503, save.statusCode()),
                        () -> assertEquals("GIT_UNAVAILABLE", json(save).path("outcome").asText()),
                        () -> assertEquals(503, create.statusCode()),
                        () -> assertEquals(200, draft.statusCode()),
                        () -> assertEquals("DRAFT_SAVED", json(draft).path("outcome").asText()));
                client.send("POST", "/mock/goto/recovered", null, Map.of());
                var saved = json(client.change("POST", REGISTER + "R-012/save", "{}"));
                var created = client.change("POST", "/api/v1/documents/isms-register", "{}");
                assertAll(
                        () -> assertEquals("SAVED", saved.path("outcome").asText()),
                        () -> assertEquals("draft", saved.path("state").asText()),
                        () -> assertEquals(3, saved.path("version").asInt()),
                        () -> assertEquals(201, created.statusCode()),
                        () -> assertEquals("R-043", json(created).path("id").asText()),
                        () -> assertEquals("UP", fetchOf(client, "isms-register")),
                        () -> assertEquals("UP", fetchOf(client, "isms-core")));
            }
        }

        @Test
        @DisplayName("local reads the lists, a risk, a document and the gaps, and has no write route of this lens")
        void shouldReadLocally() {
            try (var client = MockClient.start("local").loginLocal("alex", "local-password")) {
                var aliases = aliases(client);
                assertAll(
                        () -> assertEquals(List.of("read", "edit"), actions(client, "isms-core")),
                        () -> assertTrue(aliases.contains("isms-register")),
                        () -> assertEquals(aliases.indexOf("isms-register") + 1, aliases.indexOf("isms-core")),
                        () -> assertEquals(file("isms-register.json"), json(client.get("/api/v1/isms/register"))),
                        () -> assertEquals(file("isms-documents.json"), json(client.get("/api/v1/documents/isms-core"))),
                        () -> assertEquals(file("risk-r-009.json"), json(client.get(REGISTER + "R-009"))),
                        () -> assertEquals(file("risk-r-007.json"), json(client.get(REGISTER + "R-007"))),
                        () -> assertEquals(file("risk-r-012.json"), json(client.get(REGISTER + "R-012"))),
                        () -> assertEquals(file("isms-doc-information-security-policy.json"), json(client.get(CORE + POLICY))),
                        () -> assertEquals(file("isms-doc-isms-scope.json"), json(client.get(CORE + SCOPE))),
                        () -> assertEquals(file("isms-doc-access-control-policy.json"), json(client.get(CORE + ACCESS))),
                        () -> assertEquals(file("isms-gaps-payments.json"), json(client.get("/api/v1/samm/" + PAYMENTS + "/gaps"))),
                        () -> assertEquals(file("categories-isms-schema.json"), json(client.get("/api/v1/categories/isms/schema"))),
                        () -> assertEquals(404, client.change("POST", REGISTER + "R-012/save", "{}").statusCode()),
                        () -> assertEquals(404, client.change("POST", "/api/v1/documents/isms-register", "{}").statusCode()));
                var titles = new ArrayList<String>();
                json(client.get("/api/v1/due")).path("items").forEach(item -> {
                    if ("isms".equals(item.path("lens").asText())) {
                        titles.add(item.path("title").asText());
                    }
                });
                assertEquals(4, titles.size());
            }
        }
    }

    @Nested
    @DisplayName("the profiles of the categories and the operations")
    class Categories {

        private static final String ADMIN = "/api/v1/admin/";

        private JsonNode file(String name) {
            return IncidentFixtures.data(name);
        }

        private Map<String, List<String>> rights(MockClient client) {
            Map<String, List<String>> rights = new LinkedHashMap<>();
            json(client.get("/api/v1/session")).path("rights").forEach(right -> {
                List<String> actions = new ArrayList<>();
                right.path("actions").forEach(action -> actions.add(action.asText()));
                rights.put(right.path("repository").asText(), actions);
            });
            return rights;
        }

        private List<String> aliases(MockClient client) {
            List<String> aliases = new ArrayList<>();
            json(client.get("/api/v1/status")).path("repositories").forEach(repository -> aliases.add(repository.path("alias").asText()));
            return aliases;
        }

        private JsonNode noCommits() {
            var node = MAPPER.createObjectNode();
            node.putArray("commits");
            node.put("truncated", false);
            return node;
        }

        /** The scoped history without a commit: the element and its files first, as the register shows it. */
        private JsonNode noCommitsOfElement(String element, String... files) {
            var node = MAPPER.createObjectNode();
            node.put("element", element);
            var names = node.putArray("files");
            for (var file : files) {
                names.add(file);
            }
            node.putArray("commits");
            node.put("truncated", false);
            return node;
        }

        private void assertGet(MockClient client, String path, int status, JsonNode body) {
            var response = client.get(path);
            assertAll(path, () -> assertEquals(status, response.statusCode()), () -> assertEquals(body, json(response)));
        }

        private void assertGet(MockClient client, String path, int status, String outcome) {
            var response = client.get(path);
            assertAll(path, () -> assertEquals(status, response.statusCode()),
                    () -> assertEquals(outcome, json(response).path("outcome").asText()));
        }

        private void assertChange(MockClient client, String method, String path, int status, String outcome) {
            var response = client.change(method, path, "{}");
            assertAll(method + " " + path, () -> assertEquals(status, response.statusCode()),
                    () -> assertEquals(outcome, json(response).path("outcome").asText()));
        }

        @Test
        @DisplayName("category-admin is Alex with administer-categories on the alias configuration, edit on the notes and read on the minutes")
        void shouldLoadTheCategoryAdmin() {
            var scenario = REGISTRY.resolve("category-admin").orElseThrow();
            try (var client = MockClient.start("category-admin").login()) {
                var session = json(client.get("/api/v1/session"));
                var aliases = aliases(client);
                assertAll(
                        () -> assertEquals("ready", scenario.state()),
                        () -> assertEquals(PersonIds.ALEX_EXAMPLE, session.path("user").path("pseudonym").asText()),
                        () -> assertEquals(Map.of("configuration", List.of("administer-categories"), "test-notes", List.of("read", "edit"),
                                "meeting-minutes", List.of("read")), rights(client)),
                        () -> assertEquals(List.of("configuration", "test-notes", "meeting-minutes"), new ArrayList<>(rights(client).keySet())),
                        () -> assertEquals(file("categories-switched-off.json"), json(client.get("/api/v1/categories"))),
                        () -> assertTrue(aliases.containsAll(List.of("samm-assessments", "threat-models", "isms-register", "isms-core",
                                "isms-incidents-2026", "isms-incidents-2025", "directory", "test-notes", "meeting-minutes"))),
                        () -> assertEquals(9, aliases.size()),
                        () -> assertEquals(file("directory-me-alex.json"), json(client.get("/api/v1/directory/me"))),
                        () -> assertEquals(0, json(client.get("/api/v1/due")).path("items").size()),
                        () -> assertEquals(file("documents-test-notes.json"), json(client.get("/api/v1/documents/test-notes"))),
                        () -> assertEquals(file("documents-meeting-minutes.json"), json(client.get("/api/v1/documents/meeting-minutes"))),
                        () -> assertEquals(file("categories-test-note-schema.json"), json(client.get("/api/v1/categories/test-note/schema"))),
                        () -> assertEquals(file("categories-meeting-minutes-schema.json"),
                                json(client.get("/api/v1/categories/meeting-minutes/schema"))),
                        () -> assertEquals(200, client.change("POST", "/api/v1/render/asciidoc", "{\"source\":\"== A\"}").statusCode()),
                        () -> assertEquals(200, client.get("/api/v1/search?q=access").statusCode()));
            }
        }

        @Test
        @DisplayName("category-admin reads the seven categories, every definition, the diff and the compatibility of test-note")
        void shouldReadTheCategories() {
            try (var client = MockClient.start("category-admin").login()) {
                assertGet(client, ADMIN + "categories", 200, file("admin-categories.json"));
                for (String id : CategoryAdminTest.IDS) {
                    assertGet(client, ADMIN + "categories/" + id, 200, file("admin-category-" + id + ".json"));
                }
                assertGet(client, ADMIN + "categories/nope", 404, "NOT_FOUND");
                assertGet(client, ADMIN + "categories/test-note/diff", 200, file("admin-category-test-note-diff.json"));
                assertGet(client, ADMIN + "categories/test-note/diff?from=active&to=draft", 200, file("admin-category-test-note-diff.json"));
                assertGet(client, ADMIN + "categories/test-note/compatibility", 200, file("admin-category-test-note-compatibility.json"));
                for (String id : List.of("supplier-assessment", "meeting-minutes")) {
                    var empty = MAPPER.createObjectNode().put("category", id);
                    empty.putNull("draft");
                    empty.putNull("base");
                    empty.putArray("kinds");
                    assertGet(client, ADMIN + "categories/" + id + "/compatibility", 200, empty);
                    var diff = MAPPER.createObjectNode().put("category", id).put("from", "supplier-assessment".equals(id) ? "b07e5d9" : "2fa7c04")
                            .put("to", "draft");
                    diff.putArray("sections");
                    assertGet(client, ADMIN + "categories/" + id + "/diff", 200, diff);
                }
                assertGet(client, ADMIN + "configuration", 403, "FORBIDDEN");
                assertGet(client, ADMIN + "configuration/history", 404, "MOCK_NO_ROUTE");
            }
        }

        @Test
        @DisplayName("category-admin keeps a draft of test-note and supplier-assessment, refuses a delivered category, and previews the template")
        void shouldWriteTheDrafts() {
            try (var client = MockClient.start("category-admin").login()) {
                for (String id : List.of("test-note", "supplier-assessment")) {
                    var saved = client.change("PUT", ADMIN + "categories/" + id + "/draft", "{\"files\":[]}");
                    assertEquals(200, saved.statusCode());
                    assertEquals("DRAFT_SAVED", json(saved).path("outcome").asText());
                    assertEquals("2026-11-26T10:12:00Z", json(saved).path("at").asText());
                    assertEquals(0, json(saved).path("problems").size());
                }
                for (String id : CategoryAdminTest.DELIVERED) {
                    assertChange(client, "PUT", ADMIN + "categories/" + id + "/draft", 409, "DELIVERED");
                    assertChange(client, "POST", ADMIN + "categories/" + id + "/activation", 409, "DELIVERED");
                }
                assertChange(client, "POST", ADMIN + "categories/supplier-assessment/activation", 409, "NO_CHANGES");
                var counts = client.change("POST", ADMIN + "categories/test-note/activation", "{}");
                assertEquals(409, counts.statusCode());
                assertEquals(1, json(counts).path("failing").asInt());
                assertEquals(2, json(counts).path("released").asInt());
                var preview = client.change("POST", ADMIN + "categories/test-note/preview", "{\"kind\":\"note\"}");
                var html = json(preview).path("html").asText();
                // the same rendering as the handler of the profile workshop gives the source the template makes of the sample
                try (var workshop = MockClient.start("workshop").login()) {
                    var source = "== Key rotation\n\nNoted on 2026-11-26T09:30:00Z, status: open.\n\nWe *agree* to rotate the keys.";
                    var rendered = workshop.change("POST", "/api/v1/render/asciidoc", MAPPER.createObjectNode().put("source", source).toString());
                    assertEquals(json(rendered).path("html").asText(), html);
                }
                assertEquals("note", json(preview).path("kind").asText());
                assertEquals(404, client.change("PUT", ADMIN + "categories/meeting-minutes/draft", "{}").statusCode());
            }
        }

        @Test
        @DisplayName("config-admin is Noor with administer-configuration on the alias configuration and no other right, and reads the configuration")
        void shouldLoadTheConfigAdmin() {
            try (var client = MockClient.start("config-admin").login()) {
                var aliases = aliases(client);
                assertAll(
                        () -> assertEquals(Map.of("configuration", List.of("administer-configuration")), rights(client)),
                        () -> assertEquals(file("categories-none.json"), json(client.get("/api/v1/categories"))),
                        () -> assertEquals(file("directory-me-noor.json"), json(client.get("/api/v1/directory/me"))),
                        () -> assertEquals(13, aliases.size()),
                        () -> assertEquals(file("admin-configuration.json").path("repositories").findValuesAsText("alias"), aliases),
                        () -> assertTrue(json(client.get("/api/v1/status")).path("repositories").findValuesAsText("fetch").stream().allMatch("UP"::equals)),
                        () -> assertGet(client, ADMIN + "categories", 200, file("admin-categories-config-admin.json")),
                        () -> assertGet(client, ADMIN + "categories/test-note", 200, file("admin-category-test-note-active.json")),
                        () -> assertGet(client, ADMIN + "categories/isms", 200, file("admin-category-isms.json")),
                        () -> assertGet(client, ADMIN + "categories/nope", 404, "NOT_FOUND"),
                        () -> assertGet(client, ADMIN + "configuration", 200, file("admin-configuration.json")),
                        () -> assertEquals(404, client.change("POST", ADMIN + "categories", "{}").statusCode()),
                        () -> assertEquals(404, client.change("PUT", ADMIN + "categories/test-note/draft", "{}").statusCode()));
                var saved = client.change("PUT", ADMIN + "configuration", "{}");
                assertEquals(200, saved.statusCode());
                assertEquals("f2a5c88", json(saved).path("commit").asText());
                assertEquals("SAVED", json(saved).path("outcome").asText());
            }
        }

        @Test
        @DisplayName("config-admin reads the history of the configuration, the diffs of its commits and the scope of one element")
        void shouldReadTheHistoryAndTheDiffsOfTheConfiguration() {
            try (var client = MockClient.start("config-admin").login()) {
                assertAll(
                        () -> assertGet(client, ADMIN + "configuration/history", 200, file("admin-configuration-history.json")),
                        () -> assertGet(client, ADMIN + "configuration/diff", 422, "VALIDATION"),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=zzz", 422, "VALIDATION"),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=0000000", 404, "NOT_FOUND"),
                        // the history and the diff of a view: the scope of one element (rest-api.adoc, The History of a View)
                        () -> assertGet(client, ADMIN + "configuration/history?element=samm", 200, file("admin-configuration-history-element-samm.json")),
                        () -> assertGet(client, ADMIN + "configuration/history?element=test-note", 200,
                                file("admin-configuration-history-element-test-note.json")),
                        () -> assertGet(client, ADMIN + "configuration/history?element=nope", 404, "NOT_FOUND"),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=e4a1b73&element=samm", 200, file("admin-configuration-diff-e4a1b73-samm.json")),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=0b9d2e4&element=samm", 200, file("admin-configuration-diff-0b9d2e4-samm.json")),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=a5d03e8&element=test-note", 200,
                                file("admin-configuration-diff-a5d03e8-test-note.json")),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=c91e6d2&element=test-note", 200,
                                file("admin-configuration-diff-c91e6d2-test-note.json")),
                        // d41c7a9 changes no member of the scope of samm: it is no commit of that history
                        () -> assertGet(client, ADMIN + "configuration/diff?to=d41c7a9&element=samm", 404, "NOT_FOUND"));
                for (String commit : ConfigurationAdminTest.COMMITS) {
                    assertGet(client, ADMIN + "configuration/diff?to=" + commit, 200, file("admin-configuration-diff-" + commit + ".json"));
                }
                var missing = json(client.get(ADMIN + "configuration/diff"));
                assertEquals("/to", missing.path("errors").get(0).path("pointer").asText());
                assertEquals("REQUIRED", missing.path("errors").get(0).path("code").asText());
                assertEquals("FORMAT", json(client.get(ADMIN + "configuration/diff?to=zzz")).path("errors").get(0).path("code").asText());
            }
        }

        @Test
        @DisplayName("new-installation is Noor with administer-configuration only, no repository and no configuration; the first save answers 1a2b3c4")
        void shouldLoadTheNewInstallation() {
            try (var client = MockClient.start("new-installation").login()) {
                var status = json(client.get("/api/v1/status"));
                assertAll(
                        () -> assertEquals(Map.of("configuration", List.of("administer-configuration")), rights(client)),
                        () -> assertEquals(0, status.path("repositories").size()),
                        () -> assertFalse(status.path("degraded").asBoolean()),
                        () -> assertEquals("oidc", status.path("loginProvider").asText()),
                        () -> assertEquals("0.1.0-SNAPSHOT", status.path("version").asText()),
                        () -> assertGet(client, ADMIN + "categories", 200, file("admin-categories-delivered.json")),
                        () -> assertGet(client, ADMIN + "configuration", 200, file("admin-configuration-empty.json")),
                        () -> assertGet(client, ADMIN + "configuration/history", 200, noCommits()),
                        // a view of an installation without a configuration has a scope and no commit in it
                        () -> assertGet(client, ADMIN + "configuration/history?element=samm", 200, noCommitsOfElement("samm", "modules/samm.yaml")),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=1a2b3c4&element=samm", 404, "NOT_FOUND"),
                        () -> assertGet(client, ADMIN + "configuration/diff?to=1a2b3c4", 404, "NOT_FOUND"),
                        () -> assertGet(client, ADMIN + "configuration/diff", 404, "NOT_FOUND"));
                // the first save needs the step-up of the default configuration: the first answer asks for it
                var asked = client.change("PUT", ADMIN + "configuration", "{}");
                assertEquals(403, asked.statusCode());
                assertEquals("STEP_UP_REQUIRED", json(asked).path("outcome").asText());
                var saved = client.change("PUT", ADMIN + "configuration", "{}");
                assertEquals(200, saved.statusCode());
                assertEquals("1a2b3c4", json(saved).path("commit").asText());
                assertEquals("2026-11-26T10:08:00Z", json(saved).path("at").asText());
                assertEquals("0.1.0-SNAPSHOT", json(saved).path("applicationVersion").asText());
            }
        }

        @ParameterizedTest
        @ValueSource(strings = {"workshop", "read-only"})
        @DisplayName("workshop and read-only hold neither right: the reads of the administration answer 403 FORBIDDEN")
        void shouldRefuseTheAdministrationWithoutTheRights(String profile) {
            try (var client = MockClient.start(profile).login()) {
                assertAll(
                        () -> assertFalse(rights(client).containsKey("configuration")),
                        () -> assertGet(client, ADMIN + "categories", 403, "FORBIDDEN"),
                        () -> assertGet(client, ADMIN + "categories/test-note", 403, "FORBIDDEN"),
                        () -> assertGet(client, ADMIN + "configuration", 403, "FORBIDDEN"));
            }
            try (var client = MockClient.start("read-only").login()) {
                assertChange(client, "POST", "/api/v1/repositories/isms-incidents-2018/deletion", 403, "FORBIDDEN");
            }
        }

        @Test
        @DisplayName("catalog-admin lists the two expired repositories in Due, deletes either, and refuses the one that has not expired and the unknown one")
        void shouldDeleteTheExpiredRepositories() {
            try (var client = MockClient.start("catalog-admin").login()) {
                var items = json(client.get("/api/v1/due")).path("items");
                assertEquals(2, items.size());
                assertEquals("isms-incidents-2018", items.get(0).path("repository").asText());
                assertEquals("pilot-notes", items.get(1).path("repository").asText());
                assertEquals(Map.of("directory", List.of("read", "edit", "approve", "administer-catalogs"), "samm-assessments", List.of("read")),
                        rights(client));
                for (String alias : List.of("isms-incidents-2018", "pilot-notes")) {
                    var deleted = client.change("POST", "/api/v1/repositories/" + alias + "/deletion", "{}");
                    assertEquals(200, deleted.statusCode());
                    assertEquals("DELETED", json(deleted).path("outcome").asText());
                    assertEquals(alias, json(deleted).path("alias").asText());
                    assertEquals("2026-11-26", json(deleted).path("deletedOn").asText());
                    assertEquals("repository-deletions.yaml", json(deleted).path("record").asText());
                }
                var notExpired = client.change("POST", "/api/v1/repositories/isms-incidents-2019/deletion", "{}");
                assertEquals(409, notExpired.statusCode());
                assertEquals("NOT_EXPIRED", json(notExpired).path("outcome").asText());
                assertEquals("2026-12-31", json(notExpired).path("endsOn").asText());
                assertChange(client, "POST", "/api/v1/repositories/nope/deletion", 404, "NOT_FOUND");
            }
        }

        @Test
        @DisplayName("no other profile lists an expired repository in Due")
        void shouldKeepTheDueListOfTheOthers() {
            for (String profile : List.of("workshop", "read-only", "empty", "degraded", "release", "no-rights")) {
                try (var client = MockClient.start(profile).login()) {
                    json(client.get("/api/v1/due")).path("items").forEach(item ->
                            assertNotEquals("expired", item.path("kind").asText(), profile));
                }
            }
        }
    }
}
