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
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.security.RightsMapper;
import de.cuioss.notary.audit.security.SessionStore;
import de.cuioss.notary.audit.web.SessionResource.SessionBody;
import de.cuioss.notary.audit.web.StatusResource.Status;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.nio.file.Path;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.fail;

@DisplayName("The additions: a row of the answers decides what the test server adds (AUN-TEST-1)")
class AdditionsTest {

    private static final String REQUEST = "/api/v1/session";
    private static final String METHOD = "GET";
    private static final String MESSAGES = "/api/v1/messages";
    private static final String WITH_ADDITIONS = "application with additions | ";
    private static final String STATUS = "/api/v1/status";
    private static final String USER_NAME = "user.name";

    /**
     * The members of the status and of the session the application answers itself and the test server replaces on
     * purpose, by what the scenario states. A member the rows add and the application answers is in this list, and
     * the list holds no other.
     */
    private static final Set<String> REPLACED_ON_PURPOSE = Set.of("degraded", "repositories", USER_NAME,
            "user.pseudonym", "rights", "firstLoginRequired");

    private static ObjectNode own() {
        ObjectNode own = JsonNodeFactory.instance.objectNode().put("csrfToken", "own");
        own.putObject("user").put("name", "own").put("pseudonym", "own");
        return own;
    }

    private static ObjectNode scripted() {
        ObjectNode scripted = JsonNodeFactory.instance.objectNode().put("csrfToken", "scripted").put("extra", true);
        scripted.putObject("user").put("name", "scripted").putNull("pseudonym");
        scripted.putArray("rights").add("read");
        return scripted;
    }

    private static Answers row(String rest) {
        return Answers.parse(List.of(METHOD + " " + REQUEST + " | " + rest));
    }

    /** What each scenario of {@code web-mock} states in the state it starts in, by the configuration of the module. */
    private static List<ObjectNode> ofEveryScenario(Function<ScriptedAnswers, ObjectNode> body) {
        var read = new ConfigurationLoader(_ -> null, RepositoryRules.NONE).read(Path.of("config"));
        assertEquals(List.of(), read.violations());
        var configuration = Objects.requireNonNull(read.configuration(), "the configuration of the module");
        var clock = Clock.systemUTC();
        List<ObjectNode> bodies = new ArrayList<>();
        for (Path file : AnswersTest.scenarioFiles()) {
            var name = file.getFileName().toString();
            var scenario = new ScriptedAnswers(name.substring(0, name.length() - ".json".length()), "ordered",
                    "http://127.0.0.1:5173", new LiveSessions(new SessionStore(configuration, clock), clock),
                    new RightsMapper(configuration), new LiveStreams());
            try {
                bodies.add(body.apply(scenario));
            } finally {
                scenario.close();
            }
        }
        return bodies;
    }

    /** The members none of the bodies carries; a member stated as null is carried. */
    static List<String> notCarried(List<String> members, List<ObjectNode> bodies) {
        return members.stream().filter(member -> bodies.stream().noneMatch(body -> carries(body, member))).toList();
    }

    private static boolean carries(JsonNode body, String member) {
        int dot = member.indexOf('.');
        if (dot < 0) {
            return body.has(member);
        }
        var inner = body.get(member.substring(0, dot));
        return inner != null && carries(inner, member.substring(dot + 1));
    }

    /**
     * The members among those named that an answer of the application has, by the components of its record and of the
     * records below it. A member below a component that is no record counts as not answered.
     */
    static Set<String> answeredByTheApplication(Class<?> answer, List<String> members) {
        return members.stream().filter(member -> hasComponent(answer, member))
                .collect(Collectors.toCollection(TreeSet::new));
    }

    private static boolean hasComponent(Class<?> answer, String member) {
        int dot = member.indexOf('.');
        var name = dot < 0 ? member : member.substring(0, dot);
        if (!answer.isRecord()) {
            return false;
        }
        var component = Arrays.stream(answer.getRecordComponents())
                .filter(candidate -> candidate.getName().equals(name)).findFirst();
        return component.isPresent()
                && (dot < 0 || hasComponent(component.get().getType(), member.substring(dot + 1)));
    }

    @Test
    @DisplayName("at least one scenario carries every member the rows of the status and of the session add")
    void addedMembersAreCarried() {
        var answers = Answers.load();

        assertEquals(List.of(),
                notCarried(Additions.additions(answers, METHOD, STATUS), ofEveryScenario(ScriptedAnswers::status)));
        assertEquals(List.of(),
                notCarried(Additions.additions(answers, METHOD, REQUEST), ofEveryScenario(ScriptedAnswers::session)));
    }

    @Test
    @DisplayName("a member no scenario carries is found, a member of a member too")
    void memberNoScenarioCarries() {
        var members = List.of(USER_NAME, "user.pseudonym", "nobody", "user.nobody", "rights.nobody");

        assertEquals(List.of("nobody", "user.nobody", "rights.nobody"),
                notCarried(members, ofEveryScenario(ScriptedAnswers::session)));
    }

    @Test
    @DisplayName("the added members the application answers itself are those replaced on purpose, and no other")
    void replacedOnPurpose() {
        var answers = Answers.load();

        var answered = answeredByTheApplication(Status.class, Additions.additions(answers, METHOD, STATUS));
        answered.addAll(answeredByTheApplication(SessionBody.class, Additions.additions(answers, METHOD, REQUEST)));

        assertEquals(new TreeSet<>(REPLACED_ON_PURPOSE), answered);
    }

    @Test
    @DisplayName("a member the application answers is told from one it does not answer, a member of a member too")
    void memberTheApplicationAnswers() {
        assertEquals(Set.of("version", "degraded"), answeredByTheApplication(Status.class,
                List.of("version", "degraded", "loginProvider", "degraded.inner")));
        assertEquals(Set.of("csrfToken", USER_NAME), answeredByTheApplication(SessionBody.class,
                List.of("csrfToken", USER_NAME, "user.nobody", "directoryConfirmationDue")));
    }

    @Test
    @DisplayName("adds the members the row names, a member of a member too, and no other member of the scenario")
    void namedMembers() {
        var answer = Additions.extended(row(WITH_ADDITIONS + USER_NAME + ", rights, absent, gone.inner"), METHOD,
                REQUEST, own(), AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"scripted\",\"pseudonym\":\"own\"},"
                + "\"rights\":[\"read\"]}", answer.toString());
    }

    @Test
    @DisplayName("adds a member the scenario states as null")
    void nullMember() {
        var answer = Additions.extended(row(WITH_ADDITIONS + "user.pseudonym"), METHOD, REQUEST, own(),
                AdditionsTest::scripted);

        assertEquals("{\"csrfToken\":\"own\",\"user\":{\"name\":\"own\",\"pseudonym\":null}}", answer.toString());
    }

    @Test
    @DisplayName("leaves the answer of a row the application answers alone, and does not ask the scenario")
    void unchanged() {
        var answer = Additions.extended(row("application"), METHOD, REQUEST, own(),
                () -> fail("the scenario is not asked"));

        assertEquals(own(), answer);
    }

    @Test
    @DisplayName("names the additions of a row, and none for a row the application answers alone")
    void additionsOfARow() {
        assertEquals(List.of("redirect"), Additions.additions(row(WITH_ADDITIONS + "redirect"), METHOD, REQUEST));
        assertEquals(List.of(), Additions.additions(row("application"), METHOD, REQUEST));
        assertEquals(List.of(), Additions.additions(row(WITH_ADDITIONS + "redirect"), "POST", REQUEST));
    }

    @Test
    @DisplayName("the row of the messages names the addition the test server makes to them")
    void messagesRow() {
        assertEquals(List.of(Additions.FIXTURE_LABELS),
                Additions.additions(Answers.load(), METHOD, MESSAGES));
    }

    @Test
    @DisplayName("adds the labels to the messages when the row names them, and keeps a message of the application")
    void labelsAdded() {
        var answer = Additions.withAdditions(List.of(Additions.FIXTURE_LABELS), MESSAGES, Map.of("a", "own"),
                () -> Map.of("a", "label", "b", "label"));

        assertEquals(Map.of("a", "own", "b", "label"), answer);
    }

    @Test
    @DisplayName("leaves the messages alone when the row does not name the labels, and does not ask for them")
    void labelsNotNamed() {
        Map<String, String> body = Map.of("a", "own");

        assertSame(body, Additions.withAdditions(List.of("other"), MESSAGES, body, () -> fail("not asked")));
        assertSame(body, Additions.withAdditions(List.of(), MESSAGES, body, () -> fail("not asked")));
    }

    @Test
    @DisplayName("names the page after the logout when the row names the redirect")
    void redirectAdded() {
        var answer = Additions.withAdditions(List.of("redirect"), Additions.LOGOUT_REQUEST,
                Map.of("redirect", "/"), Map::of);

        assertEquals(Map.of("redirect", Additions.SIGNED_OUT), answer);
    }

    @Test
    @DisplayName("leaves the logout alone when the row does not name the redirect or the application sends none")
    void redirectNotNamed() {
        Map<String, String> body = Map.of("redirect", "/");
        Map<String, String> without = Map.of();

        assertSame(body, Additions.withAdditions(List.of("other"), Additions.LOGOUT_REQUEST, body, Map::of));
        assertSame(body, Additions.withAdditions(List.of(), Additions.LOGOUT_REQUEST, body, Map::of));
        assertSame(without, Additions.withAdditions(List.of("redirect"), Additions.LOGOUT_REQUEST, without, Map::of));
    }

    /** A record as an answer of the application has them: a text, a truth value, a list, a record, nothing. */
    private record Outer(String text, boolean flag, List<Inner> items, List<String> names, @Nullable String nothing) {
    }

    private record Inner(String name) {
    }

    @Test
    @DisplayName("writes a record of the application by its components, so a new component needs no change")
    void treeOfARecord() {
        var tree = Additions.tree(new Outer("a", true, List.of(new Inner("b")), List.of("c"), null));

        assertEquals("{\"text\":\"a\",\"flag\":true,\"items\":[{\"name\":\"b\"}],\"names\":[\"c\"],\"nothing\":null}",
                tree.toString());
    }

    @Test
    @DisplayName("refuses a value whose JSON form it does not know, and does not guess one")
    void treeOfAnUnknownType() {
        var value = new Object();

        assertThrows(IllegalStateException.class, () -> Additions.tree(value));
    }

    @Test
    @DisplayName("leaves the answer of a request without a row alone")
    void noRow() {
        var answer = Additions.extended(row(WITH_ADDITIONS + USER_NAME), METHOD, "/api/v1/other", own(),
                () -> fail("the scenario is not asked"));

        assertEquals(own(), answer);
    }
}
