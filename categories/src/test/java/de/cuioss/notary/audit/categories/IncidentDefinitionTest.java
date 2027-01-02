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
package de.cuioss.notary.audit.categories;

import de.cuioss.git.document.forms.Deadlines.Status;
import de.cuioss.git.document.forms.Deadlines.Tracked;
import de.cuioss.git.document.forms.FormsOutcome;
import de.cuioss.git.document.forms.Stage;
import de.cuioss.git.document.forms.Stages;
import de.cuioss.git.document.store.DocumentKey;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.nio.file.Path;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static de.cuioss.notary.audit.categories.MockData.map;
import static de.cuioss.notary.audit.categories.MockData.maps;
import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("The definition of the incident reports (AUN-IR-1 to AUN-IR-3)")
class IncidentDefinitionTest {

    private static final String INCIDENT = "incident";
    private static final String INCIDENT_ID = "01JZE5B7D9F1H3K5N7Q9S1V3X5";
    private static final List<String> STAGES = List.of("triage", "privacy-assessment", "response", "notifications",
            "review");

    /** The organisation became aware of the example at 2026-11-10T08:00:00Z. */
    private static final Instant IN_24_HOURS = Instant.parse("2026-11-11T08:00:00Z");
    private static final Instant IN_72_HOURS = Instant.parse("2026-11-13T08:00:00Z");

    private static final Map<String, String> NARRATIVE = Map.of(
            "course", "The course of the incident.",
            "root-cause-analysis", "The analysis of the root cause.",
            "lessons", "The lessons.");

    private static final ModuleDefinition INCIDENTS = ModuleDefinition.of("incident-reports");

    @TempDir
    private Path temp;

    @Test
    @DisplayName("an incident goes from draft to in-review to released, once, and its release needs the step-up")
    void workflow() {
        assertEquals(Steps.RELEASED_ONCE, Steps.of(INCIDENTS.document(INCIDENT).units()));
    }

    @Test
    @DisplayName("each stage has the part of its name; only the completion of the review needs the step-up")
    void stages() {
        var definition = INCIDENTS.document(INCIDENT);
        var stages = definition.stages().stages();

        assertAll(
                () -> assertEquals(STAGES, stages.stream().map(Stage::name).toList()),
                () -> assertEquals(STAGES, stages.stream().map(Stage::part).toList()),
                () -> assertEquals(STAGES, definition.schema().splitProperties()),
                () -> assertEquals(List.of("review"), stages.stream().filter(stage -> stage.complete().stepUp())
                        .map(Stage::name).toList()),
                () -> assertEquals(Set.of("edit"), stages.stream().flatMap(stage -> Stream.of(
                        stage.complete().right(), stage.reopen().right())).collect(Collectors.toSet())));
    }

    @ParameterizedTest
    @CsvSource({
            "false, false, triage response review",
            "true, false, triage privacy-assessment response notifications review",
            "false, true, triage response notifications review"})
    @DisplayName("the privacy assessment applies to personal data, the notifications to personal data or NIS2")
    void applicableStages(boolean personalData, boolean significant, String open) {
        var data = Map.of("title", "An incident", "triage",
                Map.of("personal-data-affected", personalData, "nis2-significant", significant));

        assertEquals(List.of(open.split(" ")), new Stages(INCIDENTS.document(INCIDENT)).openStages(data));
    }

    @Test
    @DisplayName("a stage is completed after its predecessor and with its mandatory fields, and can be reopened")
    void stagesAreCompletedAndReopened() {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var key = store.key(INCIDENT, INCIDENT_ID);
            save(store, key, without(INCIDENTS.example(INCIDENT), "triage", "severity"));

            var early = store.complete(INCIDENT, key, "response");
            var refused = store.complete(INCIDENT, key, "triage");
            save(store, key, INCIDENTS.example(INCIDENT));
            Steps.performed(store.complete(INCIDENT, key, "triage"));
            var again = store.complete(INCIDENT, key, "triage");
            Steps.performed(store.reopen(INCIDENT, key, "triage"));

            assertAll(
                    () -> assertEquals(FormsOutcome.STAGES_OPEN, early.outcome()),
                    () -> assertEquals(Steps.missing("/triage/severity"), refused),
                    () -> assertEquals(FormsOutcome.TRANSITION_REFUSED, again.outcome()),
                    () -> Steps.performed(store.complete(INCIDENT, key, "triage")));
        }
    }

    @Test
    @DisplayName("an incident is released once, after every applicable stage is completed")
    void incidentIsReleased() {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var key = store.key(INCIDENT, INCIDENT_ID);
            save(store, key, INCIDENTS.example(INCIDENT));
            var open = store.perform(INCIDENT, key, "submit");
            STAGES.stream().filter(stage -> !"review".equals(stage))
                    .forEach(stage -> Steps.performed(store.complete(INCIDENT, key, stage)));
            store.verified(false);
            var unverified = store.complete(INCIDENT, key, "review");
            store.verified(true);
            Steps.performed(store.complete(INCIDENT, key, "review"));
            Steps.performed(store.perform(INCIDENT, key, "submit"));
            store.verified(false);
            var unverifiedRelease = store.perform(INCIDENT, key, "release");
            store.verified(true);
            var released = Steps.performed(store.perform(INCIDENT, key, "release"));

            assertAll(
                    () -> assertEquals(FormsOutcome.STAGES_OPEN, open.outcome()),
                    () -> assertEquals(FormsOutcome.IDENTITY_NOT_VERIFIED, unverified.outcome()),
                    () -> assertEquals(FormsOutcome.IDENTITY_NOT_VERIFIED, unverifiedRelease.outcome()),
                    () -> assertEquals(1, released.version().number()),
                    () -> assertEquals(INCIDENTS.exampleOutput(INCIDENT).replace("State:: draft", "State:: released"),
                            store.output(INCIDENT, released)));
        }
    }

    @Test
    @DisplayName("an incident without its title is refused into review")
    void titleIsMandatory() {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var key = store.key(INCIDENT, INCIDENT_ID);
            var untitled = new LinkedHashMap<>(INCIDENTS.example(INCIDENT));
            untitled.remove("title");
            save(store, key, untitled);
            STAGES.forEach(stage -> Steps.performed(store.complete(INCIDENT, key, stage)));

            assertEquals(Steps.missing("/title"), store.perform(INCIDENT, key, "submit"));
        }
    }

    @Test
    @DisplayName("AUN-IR-2: the three notices due from the time of awareness are open before and missed from the due time")
    void deadlines() {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var unsent = new LinkedHashMap<>(INCIDENTS.example(INCIDENT));
            unsent.remove("notifications");
            save(store, store.key(INCIDENT, INCIDENT_ID), unsent);

            var before = store.deadlines(INCIDENT, IN_24_HOURS.minusSeconds(1));
            var between = store.deadlines(INCIDENT, IN_24_HOURS);

            assertAll(
                    () -> assertEquals(List.of(IN_24_HOURS, IN_72_HOURS, IN_72_HOURS),
                            before.stream().map(Tracked::due).toList()),
                    () -> assertEquals(Set.of("/notifications/nis2-early-warning/sent-at",
                            "/notifications/nis2-notification/sent-at",
                            "/notifications/supervisory-authority/sent-at"), before.stream()
                            .map(tracked -> tracked.deadline().metBy()).collect(Collectors.toSet())),
                    () -> assertEquals(List.of(Status.OPEN, Status.OPEN, Status.OPEN), statuses(before)),
                    () -> assertEquals(List.of(Status.MISSED, Status.OPEN, Status.OPEN), statuses(between)));
        }
    }

    @Test
    @DisplayName("AUN-IR-2: each state declares the same three rules")
    void deadlinesOfEachState() {
        var states = INCIDENTS.document(INCIDENT).units().states();
        var declared = maps(ModuleDefinition.tree(INCIDENTS.directory().resolve("incident/stages.yaml"))
                .get("deadlines"));

        assertEquals(Stream.of(
                rule("gdpr-art33", "PT72H", "supervisory-authority", "personal-data-affected"),
                rule("nis2-early-warning", "PT24H", "nis2-early-warning", "nis2-significant"),
                rule("nis2-notification", "PT72H", "nis2-notification", "nis2-significant"))
                .flatMap(rule -> states.stream().map(state -> {
                    Map<String, Object> entry = new HashMap<>(rule);
                    entry.put("state", state);
                    return entry;
                })).toList(), declared);
    }

    private static Map<String, Object> rule(String id, String offset, String notice, String condition) {
        return Map.of("x-id", id, "field", "/triage/aware-at", "offset", offset,
                "met-by", "/notifications/" + notice + "/sent-at",
                "when", Map.of("field", "/triage/" + condition, "equals", true));
    }

    @ParameterizedTest
    @CsvSource({"false, false, 0", "true, false, 1", "false, true, 2"})
    @DisplayName("AUN-IR-2: the notice to the authority depends on personal data, the two of NIS2 on its significance")
    void deadlinesFollowTheTriage(boolean personalData, boolean significant, int expected) {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var incident = new LinkedHashMap<>(INCIDENTS.example(INCIDENT));
            var triage = new LinkedHashMap<>(map(incident.get("triage")));
            triage.put("personal-data-affected", personalData);
            triage.put("nis2-significant", significant);
            incident.put("triage", triage);
            save(store, store.key(INCIDENT, INCIDENT_ID), incident);

            assertEquals(expected, store.deadlines(INCIDENT, IN_24_HOURS).size());
        }
    }

    /**
     * The gap of the library the pages name: AUN-IR-2 keeps the deadline of a notice sent after its due time missed,
     * the library counts every value of {@code met-by}
     * (https://github.com/cuioss/git-document-repository/blob/main/doc/requirements/git-forms.adoc#GDR-FORMS-6). The test fails when the library compares the two times, and the
     * pages and this test are then corrected.
     */
    @Test
    @DisplayName("the library reads a notice sent after its due time as met, which AUN-IR-2 does not")
    void lateNoticeIsMetForTheLibrary() {
        try (var store = ModuleStore.open("incident-reports", temp)) {
            var late = new LinkedHashMap<>(INCIDENTS.example(INCIDENT));
            late.put("notifications", Map.of("nis2-early-warning", Map.of(
                    "sent-at", IN_24_HOURS.plusSeconds(3600).toString(),
                    "recipient", "catalogs/external/bsi-bbk-reporting-office",
                    "channel", "catalogs/notification-channel/reporting-portal")));
            save(store, store.key(INCIDENT, INCIDENT_ID), late);

            assertEquals(Status.MET, store.deadlines(INCIDENT, IN_72_HOURS).getFirst().status());
        }
    }

    private static List<Status> statuses(List<Tracked> deadlines) {
        return deadlines.stream().map(Tracked::status).toList();
    }

    private static void save(ModuleStore store, DocumentKey key, Map<String, ?> data) {
        Steps.performed(store.perform(INCIDENT, key, "save", data, NARRATIVE));
    }

    private static Map<String, Object> without(Map<String, Object> data, String part, String field) {
        var changed = new LinkedHashMap<>(data);
        var content = new LinkedHashMap<>(map(data.get(part)));
        content.remove(field);
        changed.put(part, content);
        return changed;
    }
}
