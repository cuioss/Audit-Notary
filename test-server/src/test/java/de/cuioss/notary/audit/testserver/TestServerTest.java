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
package de.cuioss.notary.audit.testserver;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.mock.runtime.MockEngine;
import de.cuioss.notary.audit.security.SessionStore;
import de.cuioss.notary.audit.web.Cookies;
import io.quarkus.test.junit.QuarkusTest;
import io.restassured.RestAssured;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;
import jakarta.inject.Inject;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.Predicate;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@QuarkusTest
@DisplayName("The test server: the application with the scenario around it (AUN-TEST-1)")
class TestServerTest {

    private static final String ORIGIN = "http://127.0.0.1:5173";
    private static final String SESSION = "/api/v1/session";
    private static final String DUE = "/api/v1/due";
    private static final String OUTCOME = "outcome";
    private static final String CSRF_HEADER = "X-CSRF-Token";
    private static final String CSRF_TOKEN = "csrfToken";
    private static final String ORIGIN_HEADER = "Origin";
    private static final String CONFIRMATION = "/api/v1/directory/me/confirmation";
    private static final String SESSION_REPLACED = "/mock/goto/session-replaced";

    @Inject
    Clock clock;

    @Inject
    LiveStreams streams;

    @Inject
    LiveSessions sessions;

    @Inject
    SessionStore store;

    @BeforeEach
    void startScenario() {
        given().contentType("application/json").body(Map.of("scenario", "workshop")).post("/mock/scenario").then()
                .statusCode(200);
        given().post("/mock/sessions/clear").then().statusCode(200);
    }

    /** Signs in through the test login and returns the value of the session cookie. */
    private static String login() {
        Response response = given().redirects().follow(false).get("/api/v1/auth/login?return=/");
        assertEquals(200, response.statusCode());
        String cookie = response.getCookie(Cookies.SESSION);
        assertNotNull(cookie, "the test login sets the session cookie of the application");
        return cookie;
    }

    private static RequestSpecification with(String cookie) {
        return given().cookie(Cookies.SESSION, cookie);
    }

    private static String csrfToken(String cookie) {
        return with(cookie).get(SESSION).then().statusCode(200).extract().jsonPath().getString(CSRF_TOKEN);
    }

    @Nested
    @DisplayName("The configuration a test chooses")
    class ChosenConfiguration {

        private static final String CONFIGURATION = "/mock/configuration";
        private static final String CHOSEN = "configuration";
        private static final String RAIL = "/api/v1/rail";
        private static final String FIRST_ENTRIES = "groups[0].entries.element";

        private static void choose(String name, int status) {
            given().contentType("application/json").body(Map.of(CHOSEN, name)).post(CONFIGURATION).then()
                    .statusCode(status);
        }

        @Test
        @DisplayName("the control route names the chosen configuration and all of them, with the mark of the test server")
        void named() {
            var answer = given().get(CONFIGURATION).then().statusCode(200).extract();

            assertEquals("default", answer.jsonPath().getString(CHOSEN));
            assertEquals("default", answer.jsonPath().getList("configurations").getFirst());
            assertTrue(answer.jsonPath().getList("configurations").contains("module-off"));
            assertEquals(ORIGIN, answer.header(TestServerRoutes.MARK));
        }

        @Test
        @DisplayName("the application answers the rail of the chosen configuration to an open session, without a restart")
        void chosen() {
            var cookie = login();
            var before = with(cookie).get(RAIL).then().statusCode(200).extract().jsonPath().getList(FIRST_ENTRIES);

            choose("module-off", 200);
            var after = with(cookie).get(RAIL).then().statusCode(200).extract().jsonPath().getList(FIRST_ENTRIES);

            assertEquals(List.of("due", "samm", "threat-models", "incident-reports", "isms"), before);
            assertEquals(List.of("due", "samm", "incident-reports", "isms"), after);
            assertEquals("module-off", given().get(CONFIGURATION).then().extract().jsonPath().getString(CHOSEN));
        }

        @Test
        @DisplayName("a switch of the scenario chooses the default configuration again")
        void scenarioSwitchResets() {
            choose("module-off", 200);

            given().contentType("application/json").body(Map.of("scenario", "workshop")).post("/mock/scenario").then()
                    .statusCode(200);

            assertEquals("default", given().get(CONFIGURATION).then().extract().jsonPath().getString(CHOSEN));
        }

        @Test
        @DisplayName("a session that a switch of the scenario keeps reads the rail of the user of the new scenario")
        void railAfterSwitch() {
            var cookie = login();

            given().contentType("application/json").body(Map.of("scenario", "no-rights")).post("/mock/scenario").then()
                    .statusCode(200);
            var none = with(cookie).get(RAIL).then().statusCode(200).extract().jsonPath();
            given().contentType("application/json").body(Map.of("scenario", "release")).post("/mock/scenario").then()
                    .statusCode(200);
            var approver = with(cookie).get(RAIL).then().statusCode(200).extract().jsonPath();

            assertEquals(List.of("due"), none.getList(FIRST_ENTRIES));
            assertEquals(List.of("due", "samm", "isms"), approver.getList(FIRST_ENTRIES));
        }

        @Test
        @DisplayName("a switch to a scenario that does not exist keeps the chosen configuration")
        void refusedSwitchKeepsIt() {
            choose("module-off", 200);

            given().contentType("application/json").body(Map.of("scenario", "no-such-scenario")).post("/mock/scenario")
                    .then().statusCode(404);

            assertEquals("module-off", given().get(CONFIGURATION).then().extract().jsonPath().getString(CHOSEN));
        }

        @Test
        @DisplayName("a name no configuration has is answered 404 and changes nothing, and so is a body without a name")
        void unknown() {
            choose("module-off", 200);

            choose("no-such-configuration", 404);
            given().contentType("application/json").body("{\"configuration\": 7}").post(CONFIGURATION).then().statusCode(404);
            given().contentType("application/json").body("no json").post(CONFIGURATION).then().statusCode(404);

            assertEquals("module-off", given().get(CONFIGURATION).then().extract().jsonPath().getString(CHOSEN));
        }

        @Test
        @DisplayName("another method is refused")
        void otherMethod() {
            given().delete(CONFIGURATION).then().statusCode(405);
        }

        @Test
        @DisplayName("the rail is the application's: it asks for a session, and a session without a right gets the fixed lenses")
        void railOfTheApplication() {
            given().get(RAIL).then().statusCode(401);
            given().contentType("application/json").body(Map.of("scenario", "no-rights")).post("/mock/scenario").then()
                    .statusCode(200);

            var entries = with(login()).get(RAIL).then().statusCode(200).extract().jsonPath()
                    .getList("groups.entries.element");

            assertEquals(List.of(List.of("due"), List.of("catalogs", "reports", "settings")), entries);
        }
    }

    @Nested
    @DisplayName("The clock a test moves")
    class MovedClock {

        private static final String CLOCK = "/mock/clock";
        private static final String INSTANT = "instant";

        private static void move(String instant) {
            var answer = given().contentType("application/json").body(Map.of(INSTANT, instant)).post(CLOCK).then()
                    .statusCode(200).extract();
            assertEquals(instant, answer.jsonPath().getString(INSTANT));
            assertEquals(ORIGIN, answer.header(TestServerRoutes.MARK));
        }

        @Test
        @DisplayName("the application reads the new instant, and the first one again after a switch of the scenario")
        void moved() {
            move("2027-03-01T08:30:00Z");

            assertEquals(Instant.parse("2027-03-01T08:30:00Z"), clock.instant());
            assertEquals(clock.instant(), store.use(login()).orElseThrow().created(),
                    "a session the application opens now begins at the new instant");
            assertEquals("2027-03-01T08:30:00Z", given().get(CLOCK).then().statusCode(200).extract().jsonPath()
                    .getString(INSTANT));

            startScenario();

            assertEquals(Surroundings.NOW, clock.instant());
            assertEquals(Surroundings.NOW, store.use(login()).orElseThrow().created());
        }

        @Test
        @DisplayName("a session ends when the clock is moved past its limit")
        void sessionLimit() {
            var cookie = login();
            with(cookie).get(SESSION).then().statusCode(200);

            move("2026-11-27T10:00:00Z");

            with(cookie).get(SESSION).then().statusCode(401);
        }

        @Test
        @DisplayName("a refused switch and a change of the state keep the moved clock")
        void kept() {
            move("2026-11-26T10:10:00Z");

            given().contentType("application/json").body(Map.of("scenario", "no-such-scenario")).post("/mock/scenario")
                    .then().statusCode(404);
            given().post("/mock/reset").then().statusCode(200);

            assertEquals(Instant.parse("2026-11-26T10:10:00Z"), clock.instant());
        }

        @ParameterizedTest
        @ValueSource(strings = {"{\"instant\": \"tomorrow\"}", "{\"instant\": 7}", "{}", "no json", ""})
        @DisplayName("a body without an instant is answered 400 and moves nothing")
        void unreadable(String body) {
            given().contentType("application/json").body(body).post(CLOCK).then().statusCode(400);

            assertEquals(Surroundings.NOW, clock.instant());
        }

        @Test
        @DisplayName("another method is refused")
        void otherMethod() {
            given().delete(CLOCK).then().statusCode(405);
        }
    }

    @Nested
    @DisplayName("The answers of the application")
    class Application {

        @Test
        @DisplayName("the status carries the version of the application and the members of the scenario")
        void status() {
            var body = given().when().get("/api/v1/status").then().statusCode(200).extract().jsonPath();
            assertNotNull(body.getString("version"));
            assertEquals("oidc", body.getString("loginProvider"));
            assertFalse(body.getBoolean("degraded"));
        }

        @Test
        @DisplayName("the status follows the state of the scenario")
        void statusOfTheState() {
            given().contentType("application/json").body(Map.of("scenario", "degraded")).post("/mock/scenario").then()
                    .statusCode(200);

            assertTrue(given().get("/api/v1/status").then().statusCode(200).extract().jsonPath()
                    .getBoolean("degraded"));
        }

        @Test
        @DisplayName("the messages hold the catalogue of the web app and the labels of the fixture categories")
        void messages() {
            Map<String, String> english = given().get("/api/v1/messages").then().statusCode(200).extract().jsonPath()
                    .getMap("");
            Map<String, String> german = given().get("/api/v1/messages?lang=de").then().statusCode(200).extract()
                    .jsonPath().getMap("");

            assertTrue(english.containsKey("settings.theme"), "a key of the web app catalogue");
            assertTrue(english.keySet().stream().anyMatch(key -> key.contains("test-note")),
                    "a label of a fixture category");
            assertNotEquals(english, german);
            given().get("/api/v1/messages?lang=fr").then().statusCode(400);
        }

        @Test
        @DisplayName("the application takes its time from the clock of the test server")
        void time() {
            assertEquals(Surroundings.NOW, clock.instant());
        }

        @Test
        @DisplayName("a request without a session is refused by the gate of the application")
        void unauthenticated() {
            given().get(SESSION).then().statusCode(401);
            assertEquals("UNAUTHENTICATED", given().get(DUE).then().statusCode(401).extract().jsonPath()
                    .getString(OUTCOME));
        }
    }

    @Nested
    @DisplayName("The test login")
    class Login {

        @Test
        @DisplayName("opens a session of the application for the user of the scenario")
        void session() {
            var body = with(login()).get(SESSION).then().statusCode(200).extract().jsonPath();

            assertEquals("Alex Example", body.getString("user.name"));
            assertNotNull(body.getString("user.pseudonym"));
            assertNotNull(body.getString(CSRF_TOKEN));
            assertEquals(List.of("incident-reports", "isms", "meeting-minutes", "samm", "test-note", "threat-models"),
                    body.getList("rights.element").stream().filter(Objects::nonNull).toList(),
                    "the rights per content element are those the configuration grants the groups of the user");
            assertEquals(List.of("read", "edit"), body.getList("rights.find { it.element == 'samm' }.actions"));
            assertTrue(body.getList("rights.repository").contains("samm-assessments"),
                    "the rights per repository of the scenario stay beside them");
            assertFalse(body.getBoolean("firstLoginRequired"));
            assertNotNull(body.get("directoryConfirmationDue"));
        }

        @Test
        @DisplayName("a session that a switch of the scenario keeps answers the rights of the user of the new scenario")
        void rightsAfterSwitch() {
            var cookie = login();
            given().contentType("application/json").body(Map.of("scenario", "no-rights")).post("/mock/scenario").then()
                    .statusCode(200);

            var kept = with(cookie).get(SESSION).then().statusCode(200).extract().jsonPath();
            assertEquals("Sam Outsider", kept.getString("user.name"));
            assertEquals(List.of(), kept.getList("rights"), "the group of the user of no-rights maps no right");

            given().contentType("application/json").body(Map.of("scenario", "read-only")).post("/mock/scenario").then()
                    .statusCode(200);
            var reader = with(cookie).get(SESSION).then().statusCode(200).extract().jsonPath();
            assertEquals(List.of("read"), reader.getList("rights.find { it.element == 'isms' }.actions"),
                    "the rights per content element are those of the groups of the user of the scenario");
        }

        @Test
        @DisplayName("returns to the checked address, and to the start page for a foreign one")
        void returnAddress() {
            assertTrue(given().get("/api/v1/auth/login?return=/samm").asString().contains("href=\"/samm\""));
            assertTrue(given().get("/api/v1/auth/login?return=https://evil.example").asString()
                    .contains("href=\"/\""));
        }

        @Test
        @DisplayName("a login the scenario lets fail opens no session")
        void loginTrouble() {
            given().contentType("application/json").body(Map.of("scenario", "login-trouble")).post("/mock/scenario")
                    .then().statusCode(200);

            Response response = given().redirects().follow(false).get("/api/v1/auth/login?return=/");

            assertEquals(502, response.statusCode());
            assertNull(response.getCookie(Cookies.SESSION));
        }

        @Test
        @DisplayName("the form login signs in with the password of the scenario and refuses a wrong one")
        void formLogin() {
            given().contentType("application/json").body(Map.of("scenario", "local")).post("/mock/scenario").then()
                    .statusCode(200);
            var form = given().header(ORIGIN_HEADER, ORIGIN).header("X-Forwarded-Host", "127.0.0.1:5173");

            form.formParam("j_username", "alex").formParam("j_password", "wrong")
                    .post(TestServerRoutes.SECURITY_CHECK).then().statusCode(401);
            String cookie = given().header(ORIGIN_HEADER, ORIGIN).header("X-Forwarded-Host", "127.0.0.1:5173")
                    .formParam("j_username", "alex").formParam("j_password", "local-password")
                    .post(TestServerRoutes.SECURITY_CHECK).then().statusCode(200).extract()
                    .cookie(Cookies.SESSION);

            with(cookie).get(SESSION).then().statusCode(200);
            assertEquals("local", given().get("/api/v1/status").jsonPath().getString("loginProvider"));
            given().redirects().follow(false).get("/api/v1/auth/login?return=/samm").then().statusCode(302);
        }

        @Test
        @DisplayName("the form login refuses a foreign origin")
        void formLoginForeignOrigin() {
            given().contentType("application/json").body(Map.of("scenario", "local")).post("/mock/scenario").then()
                    .statusCode(200);

            given().header(ORIGIN_HEADER, "https://evil.example").formParam("j_username", "alex")
                    .formParam("j_password", "local-password").post(TestServerRoutes.SECURITY_CHECK).then()
                    .statusCode(403);
        }

        @Test
        @DisplayName("the logout of the application ends the session and names the signed-out page")
        void logout() {
            String cookie = login();

            var body = with(cookie).header(CSRF_HEADER, csrfToken(cookie)).header(ORIGIN_HEADER, ORIGIN)
                    .post(Additions.LOGOUT_REQUEST).then().statusCode(200).extract().jsonPath();

            assertEquals(Additions.SIGNED_OUT, body.getString("redirect"));
            with(cookie).get(SESSION).then().statusCode(401);
        }
    }

    @Nested
    @DisplayName("The scripted answers")
    class Scripted {

        @Test
        @DisplayName("see the session of the application")
        void behindTheGate() {
            assertNotNull(with(login()).get(DUE).then().statusCode(200).extract().jsonPath().getList("items"));
        }

        @Test
        @DisplayName("a state-changing request needs the anti-CSRF token and the origin of the application")
        void csrf() {
            String cookie = login();
            String token = csrfToken(cookie);

            assertEquals("CSRF_REJECTED", with(cookie).post(CONFIRMATION).then().statusCode(403).extract().jsonPath()
                    .getString(OUTCOME));
            with(cookie).header(CSRF_HEADER, token).header(ORIGIN_HEADER, "https://evil.example").post(CONFIRMATION)
                    .then().statusCode(403);
            assertEquals(200, with(cookie).header(CSRF_HEADER, token).header(ORIGIN_HEADER, ORIGIN)
                    .post(CONFIRMATION).statusCode());
        }

        @Test
        @DisplayName("a request in no row is answered 404 TEST_SERVER_NO_ROW")
        void noRow() {
            assertEquals(TestServerRoutes.NO_ROW, with(login()).get("/api/v1/no-such-request").then().statusCode(404)
                    .extract().jsonPath().getString(OUTCOME));
        }

        @Test
        @DisplayName("a body above the limit of the scenario is answered 413")
        void bodyTooLarge() {
            String cookie = login();
            var body = new byte[12 * 1024 * 1024 + 4096];

            with(cookie).header(CSRF_HEADER, csrfToken(cookie)).header(ORIGIN_HEADER, ORIGIN)
                    .contentType("application/octet-stream").body(body).post("/api/v1/render/asciidoc").then()
                    .statusCode(413);
        }
    }

    @Nested
    @DisplayName("The control routes")
    class Control {

        @Test
        @DisplayName("name the scenario and its state")
        void state() {
            var body = given().get("/mock/state").then().statusCode(200).header(TestServerRoutes.MARK, ORIGIN)
                    .extract().jsonPath();

            assertEquals("workshop", body.getString("scenario"));
        }

        @Test
        @DisplayName("end the sessions of the application")
        void clearSessions() {
            String cookie = login();

            given().post("/mock/sessions/clear").then().statusCode(200);

            with(cookie).get(SESSION).then().statusCode(401);
        }

        @Test
        @DisplayName("a state that ends the session ends the one of the application")
        void sessionEnded() {
            String cookie = login();

            given().post("/mock/goto/session-ended").then().statusCode(200);

            with(cookie).get(SESSION).then().statusCode(401);
        }

        @Test
        @DisplayName("a state that replaces the session gives the browser a new one with another anti-CSRF token")
        void sessionReplaced() {
            String cookie = login();
            String token = csrfToken(cookie);

            given().post(SESSION_REPLACED).then().statusCode(200);
            Response response = with(cookie).get(SESSION);

            assertEquals(200, response.statusCode());
            assertNotEquals(token, response.jsonPath().getString(CSRF_TOKEN));
            String next = response.getCookie(Cookies.SESSION);
            assertNotNull(next, "the answer sets the cookie of the new session");
            assertNotEquals(cookie, next);
            assertEquals(response.jsonPath().getString(CSRF_TOKEN), csrfToken(next));
            with(cookie).header(CSRF_HEADER, token).header(ORIGIN_HEADER, ORIGIN).post(CONFIRMATION).then()
                    .statusCode(403);
        }

        @Test
        @DisplayName("a session that was replaced twice leads the browser to the newest one")
        void sessionReplacedTwice() {
            String cookie = login();

            given().post(SESSION_REPLACED).then().statusCode(200);
            given().post("/mock/reset").then().statusCode(200);
            given().post(SESSION_REPLACED).then().statusCode(200);

            with(cookie).get(SESSION).then().statusCode(200);
        }

        @Test
        @DisplayName("a session that was logged out is not replaced: its cookie stays refused")
        void loggedOutIsNotReplaced() {
            String cookie = login();
            with(cookie).header(CSRF_HEADER, csrfToken(cookie)).header(ORIGIN_HEADER, ORIGIN)
                    .post(Additions.LOGOUT_REQUEST).then().statusCode(200);

            given().post(SESSION_REPLACED).then().statusCode(200);

            with(cookie).get(SESSION).then().statusCode(401);
        }

        @Test
        @DisplayName("a logout the application answered for a session replaced in between ends the replacement too")
        void loggedOutAfterTheReplacement() {
            String cookie = login();
            given().post(SESSION_REPLACED).then().statusCode(200);

            sessions.loggedOut(cookie);

            with(cookie).get(SESSION).then().statusCode(401);
        }

        @Test
        @DisplayName("a logout of the newest session leaves no way to it from the cookie it replaced")
        void replacedThenLoggedOut() {
            String cookie = login();
            given().post(SESSION_REPLACED).then().statusCode(200);
            String next = with(cookie).get(SESSION).then().statusCode(200).extract().cookie(Cookies.SESSION);
            assertNotNull(next, "the answer sets the cookie of the replacement");
            with(next).header(CSRF_HEADER, csrfToken(next)).header(ORIGIN_HEADER, ORIGIN)
                    .post(Additions.LOGOUT_REQUEST).then().statusCode(200);

            with(next).get(SESSION).then().statusCode(401);
            with(cookie).get(SESSION).then().statusCode(401);
            assertTrue(sessions.successor(cookie).isEmpty(), "the logout forgot the way to the session it ended");
        }
    }

    @Nested
    @DisplayName("The event stream of the application")
    class Events {

        @Test
        @DisplayName("starts with the status of the scenario, carries a scripted event and ends with the streams")
        void stream() throws Exception {
            // The stream is closed before the client: closing the client waits for a stream that is still open.
            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("\"loginProvider\"")),
                        "the first status event carries the members of the scenario");
                assertEquals(1, streams.count());

                given().contentType("application/json")
                        .body(Map.of("event", "document-changed", "data", Map.of("id", "R-042")))
                        .post("/mock/broadcast").then().statusCode(200);
                assertNotNull(lines.await("event: document-changed"::equals));
                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("R-042")));

                given().post("/mock/goto/session-ended").then().statusCode(200);
                lines.readToEnd();
                assertEquals(0, streams.count(), "the stream ends with the session");
            }
        }

        @Test
        @DisplayName("a stream opened after the streams were ended carries the next scripted event")
        void streamAfterTheEnd() throws Exception {
            try (var client = HttpClient.newHttpClient()) {
                try (var first = open(client, login())) {
                    assertNotNull(first.await(line -> line.startsWith("data:")));
                    given().post("/mock/goto/session-ended").then().statusCode(200);
                    first.readToEnd();
                }
                given().post("/mock/reset").then().statusCode(200);

                // The second stream is still open at the end, so it is closed before the client.
                try (var second = open(client, login())) {
                    assertNotNull(second.await(line -> line.startsWith("data:")));
                    given().contentType("application/json")
                            .body(Map.of("event", "document-changed", "data", Map.of("id", "R-043")))
                            .post("/mock/broadcast").then().statusCode(200);

                    assertNotNull(second.await(line -> line.startsWith("data:") && line.contains("R-043")));
                    assertEquals(1, streams.count());
                }
            }
        }

        @Test
        @DisplayName("a changed status of the application does not reach a stream whose scenario scripts the status")
        void scriptedStatusStays() throws Exception {
            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("\"loginProvider\"")));
                // The status of the application changes with the scenario, and the application has not sent it yet.
                given().contentType("application/json").body(Map.of("scenario", "degraded")).post("/mock/scenario")
                        .then().statusCode(200);
                broadcast("status", "scripted");
                assertNotNull(lines.await(line -> line.contains("\"scripted\"")));

                // A new connection makes the application send a changed status to every open stream.
                try (var second = open(client, login())) {
                    assertNotNull(second.await(line -> line.startsWith("data:") && line.contains("\"loginProvider\"")),
                            "a new stream starts with the status");
                    broadcast("document-changed", "marker");

                    assertEquals("event: document-changed", lines.await(line -> line.startsWith("event:")),
                            "the next event of the first stream is the one sent behind the status of the application");
                }
            }
        }

        @Test
        @DisplayName("the status of the application is sent again once a scenario is chosen that scripts none")
        void statusOfTheApplicationAgain(@TempDir Path directory) throws Exception {
            var file = withoutStatusRoute(directory, List.of());

            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("\"loginProvider\"")));
                broadcast("status", "scripted");
                assertNotNull(lines.await(line -> line.contains("\"scripted\"")));

                given().contentType("application/json").body(Map.of("scenario", file.toString()))
                        .post("/mock/scenario").then().statusCode(200);

                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("\"version\"")
                        && !line.contains("loginProvider")), "the application sends its changed status within its interval");
            }
        }

        @Test
        @DisplayName("the status of the application is sent again although it has not changed meanwhile")
        void unchangedStatusOfTheApplicationAgain(@TempDir Path directory) throws Exception {
            var scenario = Map.of("scenario", withoutStatusRoute(directory, List.of()).toString());
            given().contentType("application/json").body(scenario).post("/mock/scenario").then().statusCode(200);

            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                var first = lines.await(line -> line.startsWith("data:"));
                broadcast("status", "scripted");
                assertNotNull(lines.await(line -> line.contains("\"scripted\"")));

                given().contentType("application/json").body(scenario).post("/mock/scenario").then().statusCode(200);

                assertEquals(first, lines.await(line -> line.startsWith("data:")));
            }
        }

        @Test
        @DisplayName("a status a scenario sends as an event only stays as well")
        void statusAsAnEventOnly(@TempDir Path directory) throws Exception {
            var file = withoutStatusRoute(directory,
                    List.of(Map.of("after_ms", 0, "event", "status", "data", Map.of("version", "scripted"))));

            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                assertNotNull(lines.await(line -> line.startsWith("data:") && line.contains("\"loginProvider\"")));
                given().contentType("application/json").body(Map.of("scenario", file.toString()))
                        .post("/mock/scenario").then().statusCode(200);
                assertNotNull(lines.await(line -> line.contains("\"scripted\"")));

                try (var second = open(client, login())) {
                    assertNotNull(second.await(line -> line.startsWith("data:")), "a new stream starts with the status");
                    broadcast("document-changed", "marker");

                    assertEquals("event: document-changed", lines.await(line -> line.startsWith("event:")));
                }
            }
        }

        /** The scenario {@code workshop} without its route for the status, with the events of its first state. */
        private static Path withoutStatusRoute(Path directory, List<Map<String, Object>> events) throws IOException {
            var mapper = new ObjectMapper();
            JsonNode scenario;
            try (var in = MockEngine.class.getClassLoader().getResourceAsStream("scenarios/workshop.json")) {
                scenario = mapper.readTree(in);
            }
            scenario.findParents("GET /api/v1/status")
                    .forEach(routes -> ((ObjectNode) routes).remove("GET /api/v1/status"));
            ((ObjectNode) scenario.path("states").path(scenario.path("start").asText()))
                    .set("events", mapper.valueToTree(events));
            return Files.writeString(directory.resolve("without-status.json"), scenario.toString());
        }

        private static void broadcast(String event, String version) {
            given().contentType("application/json").body(Map.of("event", event, "data", Map.of("version", version)))
                    .post("/mock/broadcast").then().statusCode(200);
        }

        @Test
        @DisplayName("a stream that sends nothing more is given up at the time limit and closed, with a read still waiting")
        @Timeout(30)
        void stalledStream() throws Exception {
            try (var client = HttpClient.newHttpClient(); var lines = open(client, login())) {
                assertNotNull(lines.await(line -> line.startsWith("data:")));

                assertThrows(TimeoutException.class, () -> lines.await("never sent"::equals, 1));
            }
        }

        /**
         * The lines of an event stream. Closing it closes the body of the response and not the reader: a read that
         * still waits holds the lock of the reader, and closing the body is what ends that read.
         */
        private record Lines(InputStream body, BufferedReader reader) implements AutoCloseable {

            /** The first line that matches, read with a time limit of 20 seconds; fails when the stream ends first. */
            String await(Predicate<String> wanted) throws Exception {
                return await(wanted, 20);
            }

            String await(Predicate<String> wanted, int seconds) throws Exception {
                return CompletableFuture.supplyAsync(() -> {
                    try {
                        String line = reader.readLine();
                        while (line != null && !wanted.test(line)) {
                            line = reader.readLine();
                        }
                        return line;
                    } catch (IOException _) {
                        return null;
                    }
                }).get(seconds, TimeUnit.SECONDS);
            }

            /** Reads to the end of the stream; fails with a timeout when it does not end. */
            void readToEnd() throws Exception {
                CompletableFuture.runAsync(() -> {
                    try {
                        while (reader.readLine() != null) {
                            // read to the end
                        }
                    } catch (IOException _) {
                        // A connection that was closed is an ended stream too.
                    }
                }).get(20, TimeUnit.SECONDS);
            }

            @Override
            public void close() throws IOException {
                body.close();
            }
        }

        /** Opens the event stream of the application with a session and returns its lines. */
        private static Lines open(HttpClient client, String cookie) throws Exception {
            var request = HttpRequest.newBuilder(URI.create("http://localhost:" + RestAssured.port
                    + TestServerRoutes.EVENTS_REQUEST)).header("Cookie", Cookies.SESSION + "=" + cookie)
                    .timeout(Duration.ofSeconds(30)).build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofInputStream());
            assertEquals(200, response.statusCode());
            return new Lines(response.body(), new BufferedReader(new InputStreamReader(response.body(),
                    StandardCharsets.UTF_8)));
        }
    }
}
