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
import de.cuioss.notary.audit.mock.scenario.ScenarioRegistry;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.SequencedMap;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The incident fixtures of the web mock as the tests read them: the data files, the nine incidents and the derivation of
 * <em>Where the Figures Come From</em> (doc/specification/rest-api.adoc, <em>Incident Report Requests</em>), implemented a
 * second time and small, so that a file that drifts from its parts fails a test and not only the generator.
 */
final class IncidentFixtures {

    static final ClassLoader CLASS_LOADER = IncidentFixtures.class.getClassLoader();
    static final String FIRST_YEAR = "isms-incidents-2026";
    static final String SECOND_YEAR = "isms-incidents-2025";

    /** The nine incidents of the brief, in its order. */
    static final List<String> SLUGS = List.of("card-data", "credential-stuffing", "phishing-link", "notification-outage",
            "archive-access", "wrong-recipient", "suspicious-logins", "lost-laptop", "newsletter-list");
    static final Map<String, String> IDS = Map.of("card-data", "01JZ9T4M6Q8S0V2X4B6D8F0H2K",
            "credential-stuffing", "01JZ9V7P9S1T3W5Y7A9C1E3G5J", "phishing-link", "01JZA2B4D6F8H0K2N4Q6S8V0X2",
            "notification-outage", "01JZ8M3N5P7R9T1V3X5Z7B9D1F", "archive-access", "01JZ8K1M3P5R7T9V1X3Z5B7D9F",
            "wrong-recipient", "01JZ6Q8S0V2X4B6D8F0H2K4M6P", "suspicious-logins", "01JZA6D8F0H2K4M6P8R0T2W4Y6",
            "lost-laptop", "01JZ2A4C6E8G0J2M4P6R8T0W2Y", "newsletter-list", "01JZ3B5D7F9H1K3N5Q7S9V1X3Z");
    static final Set<String> RELEASED = Set.of("notification-outage", "lost-laptop", "newsletter-list");
    static final List<String> STAGES = List.of("triage", "privacy-assessment", "response", "notifications", "review");
    static final List<String> PARTS = List.of("data", "triage", "privacy-assessment", "response", "notifications", "review");
    static final Map<String, List<String>> AFTER = Map.of("triage", List.of(), "privacy-assessment", List.of("triage"),
            "response", List.of("triage"), "notifications", List.of("triage"), "review", List.of("response"));
    /**
     * The fixed level-2 headings of the report template, from English to German, in the order of the template. A heading
     * the template gains must be added here: the English report's headings are compared with the keys in order, and an
     * English heading the map does not hold fails the German report's check with its name.
     */
    static final SequencedMap<String, String> TEMPLATE_HEADINGS = templateHeadings();
    private static final Instant NEVER = null;

    private IncidentFixtures() {
    }

    private static SequencedMap<String, String> templateHeadings() {
        LinkedHashMap<String, String> headings = new LinkedHashMap<>();
        headings.put("Summary", "Zusammenfassung");
        headings.put("Affected services", "Betroffene Dienste");
        headings.put("Deadlines", "Fristen");
        headings.put("Notifications", "Meldungen");
        headings.put("Triage", "Ersteinschätzung");
        headings.put("Privacy assessment", "Datenschutzbewertung");
        headings.put("Response", "Reaktion");
        headings.put("Review", "Auswertung");
        headings.put("Course", "Verlauf");
        headings.put("Root-cause analysis", "Ursachenanalyse");
        headings.put("Lessons", "Erkenntnisse");
        return Collections.unmodifiableSequencedMap(headings);
    }

    static JsonNode data(String name) {
        try {
            return MockClient.MAPPER.readTree(ScenarioRegistry.readDataFile(CLASS_LOADER, name).orElseThrow());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The names of the files of {@code scenarios/data} that start with {@code prefix}, sorted. */
    static List<String> dataFiles(String prefix) {
        try (var files = Files.list(Path.of("src/main/resources/scenarios/data"))) {
            return files.map(file -> file.getFileName().toString()).filter(name -> name.startsWith(prefix)).sorted().toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The JSON example that follows an anchor of the register, doc/specification/rest-api.adoc. */
    static JsonNode registerExample(String anchor) {
        String open = "[source,json]\n----\n";
        try {
            String adoc = Files.readString(Path.of("../doc/specification/rest-api.adoc"));
            int start = adoc.indexOf(open, adoc.indexOf("[#" + anchor + "]")) + open.length();
            return MockClient.MAPPER.readTree(adoc.substring(start, adoc.indexOf("\n----\n", start)));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** The names of the members of an object. */
    static Set<String> members(JsonNode node) {
        Set<String> names = new TreeSet<>();
        node.fieldNames().forEachRemaining(names::add);
        return names;
    }

    static int yearOf(String slug) {
        return RELEASED.contains(slug) && !"notification-outage".equals(slug) ? 2025 : 2026;
    }

    static String repositoryOf(String slug) {
        return "isms-incidents-" + yearOf(slug);
    }

    static JsonNode read(String slug) {
        return data("incident-" + slug + ".json");
    }

    static String text(JsonNode node) {
        return node == null || node.isMissingNode() || node.isNull() ? null : node.asText();
    }

    static List<String> texts(JsonNode array) {
        List<String> result = new ArrayList<>();
        array.forEach(item -> result.add(item.asText()));
        return result;
    }

    static List<String> texts(List<JsonNode> nodes) {
        return nodes.stream().map(JsonNode::asText).toList();
    }

    // ------------------------------------------------------------------------------------------- the catalog references
    /**
     * The five catalogs an incident refers to by a {@code catalogs/<catalog>/<id>} reference instead of a fixed value: the severity,
     * the kind of a response action, the channel and the recipient of a notice and the category of a root cause.
     */
    static final Set<String> REFERENCED_CATALOGS = Set.of("incident-severity", "response-action", "notification-channel",
            "external", "root-cause-category");
    /** The id part of a reference: lower-case words joined by single hyphens. */
    private static final Pattern ENTRY_ID = Pattern.compile("[a-z0-9]+(-[a-z0-9]+)*");

    /** One stored value of a read that refers to a catalog entry: where it is, the catalog it must name and the value. */
    record Reference(String pointer, String catalog, String value) {

        /** Whether the value is {@code catalogs/<catalog>/<id>} of this reference's catalog. */
        boolean wellFormed() {
            String prefix = prefix();
            return value.startsWith(prefix) && ENTRY_ID.matcher(value.substring(prefix.length())).matches();
        }

        /** The id of the entry the value names, or {@code null} when the value is not well formed. */
        String entryId() {
            return wellFormed() ? value.substring(prefix().length()) : null;
        }

        private String prefix() {
            return "catalogs/" + catalog + "/";
        }
    }

    private static void reference(List<Reference> out, String pointer, String catalog, JsonNode value) {
        if (!value.isMissingNode() && !value.isNull()) {
            out.add(new Reference(pointer, catalog, value.asText()));
        }
    }

    private static void notice(List<Reference> out, String pointer, JsonNode notice) {
        reference(out, pointer + "/recipient", "external", notice.path("recipient"));
        reference(out, pointer + "/channel", "notification-channel", notice.path("channel"));
    }

    /**
     * The values of the parts of a read that refer to a catalog: the severity of the triage, the kind of each response
     * action, the recipient and the channel of each notice and the category of each root cause, each with its pointer.
     */
    static List<Reference> references(JsonNode parts) {
        List<Reference> out = new ArrayList<>();
        reference(out, "/triage/severity", "incident-severity", parts.path("triage").path("value").path("severity"));
        var actions = parts.path("response").path("value").path("actions");
        for (int i = 0; i < actions.size(); i++) {
            reference(out, "/response/actions/" + i + "/kind", "response-action", actions.get(i).path("kind"));
        }
        for (var notice : parts.path("notifications").path("value").properties()) {
            String pointer = "/notifications/" + notice.getKey();
            if (notice.getValue().isArray()) {
                for (int i = 0; i < notice.getValue().size(); i++) {
                    notice(out, pointer + "/" + i, notice.getValue().get(i));
                }
            } else if (notice.getValue().isObject()) {
                notice(out, pointer, notice.getValue());
            }
        }
        var causes = parts.path("review").path("value").path("root-causes");
        for (int i = 0; i < causes.size(); i++) {
            reference(out, "/review/root-causes/" + i + "/category", "root-cause-category", causes.get(i).path("category"));
        }
        return out;
    }

    /** The ids of the entries of a catalog of the mock, from {@code catalog-<catalog>-entries.json}. */
    static Set<String> entryIds(String catalog) {
        Set<String> ids = new HashSet<>();
        data("catalog-" + catalog + "-entries.json").path("entries").forEach(entry -> ids.add(entry.path("id").asText()));
        return ids;
    }

    /** The name of an entry of a catalog of the mock, or {@code null} when the catalog has no such entry. */
    static String entryName(String catalog, String id) {
        for (var entry : data("catalog-" + catalog + "-entries.json").path("entries")) {
            if (id.equals(entry.path("id").asText())) {
                return entry.path("name").asText();
            }
        }
        return null;
    }

    // ------------------------------------------------------------------------------------------------ the stages
    /** What the derivation says about one stage. */
    record Derived(String id, String status, boolean unanswered, List<String> missing, List<String> blockedBy,
    boolean predecessorReopened) {
    }

    private static boolean truthy(JsonNode value) {
        return value.isBoolean() ? value.asBoolean() : !value.isMissingNode() && !value.isNull();
    }

    private static boolean applies(String stage, JsonNode triage) {
        return switch (stage) {
            case "privacy-assessment" -> truthy(triage.path("personal-data-affected"));
            case "notifications" -> truthy(triage.path("personal-data-affected")) || truthy(triage.path("nis2-significant"));
            default -> true;
        };
    }

    private static boolean unanswered(String stage, JsonNode triage) {
        return switch (stage) {
            case "privacy-assessment" -> !triage.has("personal-data-affected");
            case "notifications" -> !triage.has("personal-data-affected") && !triage.has("nis2-significant");
            default -> false;
        };
    }

    private static Set<String> ancestors(String stage) {
        Set<String> found = new HashSet<>();
        List<String> todo = new ArrayList<>(AFTER.get(stage));
        while (!todo.isEmpty()) {
            String next = todo.removeFirst();
            if (found.add(next)) {
                todo.addAll(AFTER.get(next));
            }
        }
        return found;
    }

    /** The stages of a read, derived from its parts and from the {@code required} of the schema. */
    static List<Derived> derive(JsonNode parts, JsonNode schema) {
        var properties = schema.path("kinds").get(0).path("schema").path("properties");
        var triage = parts.path("triage").path("value");
        LinkedHashMap<String, String> status = new LinkedHashMap<>();
        for (String stage : STAGES) {
            var value = parts.path(stage).path("value");
            status.put(stage, applies(stage, triage) ? value.has("completion") ? "completed" : "open" : "not-applicable");
        }
        List<Derived> out = new ArrayList<>();
        for (String stage : STAGES) {
            var value = parts.path(stage).path("value");
            boolean open = "open".equals(status.get(stage));
            List<String> missing = new ArrayList<>();
            if (open) {
                properties.path(stage).path("required").forEach(field -> {
                    if (!value.has(field.asText())) {
                        missing.add("/" + stage + "/" + field.asText());
                    }
                });
            }
            List<String> blocked = open ? AFTER.get(stage).stream().filter(a -> "open".equals(status.get(a))).toList() : List.of();
            boolean reopened = "completed".equals(status.get(stage))
                    && ancestors(stage).stream().anyMatch(a -> "open".equals(status.get(a)));
            out.add(new Derived(stage, status.get(stage), "not-applicable".equals(status.get(stage)) && unanswered(stage, triage),
                    missing, blocked, reopened));
        }
        return out;
    }

    // -------------------------------------------------------------------------------------------------- the deadlines
    /** One deadline as the read states it. */
    record Deadline(String rule, Integer element, String startedAt, String due, String status, String sentAt, String metBy) {
    }

    private static Instant instant(JsonNode value) {
        return value.isMissingNode() || value.isNull() ? NEVER : Instant.parse(value.asText());
    }

    private static String format(Instant value) {
        return value == null ? null : DateTimeFormatter.ISO_INSTANT.format(value);
    }

    private static Instant plusMonth(Instant value) {
        return ZonedDateTime.ofInstant(value, ZoneOffset.UTC).plusMonths(1).toInstant();
    }

    private static Deadline deadline(String rule, Integer element, Instant started, Instant due, Instant sent, Instant asOf,
            String metBy) {
        String status = due == null ? "OPEN" : sent != null && !sent.isAfter(due) ? "MET" : asOf.isAfter(due) ? "MISSED" : "OPEN";
        return new Deadline(rule, element, format(started), format(due), status, format(sent), metBy);
    }

    /** The six rules of the contract over the parts of a read at {@code asOf}. */
    static List<Deadline> deadlines(JsonNode parts, Instant asOf) {
        var triage = parts.path("triage").path("value");
        var notifications = parts.path("notifications").path("value");
        Instant resolved = instant(parts.path("response").path("value").path("resolved-at"));
        Instant aware = instant(triage.path("aware-at"));
        List<Deadline> out = new ArrayList<>();
        if (triage.path("personal-data-affected").asBoolean(false)) {
            out.add(deadline("gdpr-art33", null, aware, aware == null ? null : aware.plusSeconds(72 * 3600L),
                    instant(notifications.path("supervisory-authority").path("sent-at")), asOf,
                    "/notifications/supervisory-authority"));
        }
        if (triage.path("nis2-significant").asBoolean(false)) {
            out.add(deadline("nis2-early-warning", null, aware, aware == null ? null : aware.plusSeconds(24 * 3600L),
                    instant(notifications.path("nis2-early-warning").path("sent-at")), asOf, "/notifications/nis2-early-warning"));
            out.add(deadline("nis2-notification", null, aware, aware == null ? null : aware.plusSeconds(72 * 3600L),
                    instant(notifications.path("nis2-notification").path("sent-at")), asOf, "/notifications/nis2-notification"));
        }
        var intermediate = notifications.path("nis2-intermediate-reports");
        for (int i = 0; i < intermediate.size(); i++) {
            out.add(deadline("nis2-intermediate-report", i, null, instant(intermediate.get(i).path("due")),
                    instant(intermediate.get(i).path("sent-at")), asOf, "/notifications/nis2-intermediate-reports/" + i));
        }
        Instant notified = instant(notifications.path("nis2-notification").path("sent-at"));
        if (notified != null) {
            Instant due = plusMonth(notified);
            Instant finalSent = instant(notifications.path("nis2-final-report").path("sent-at"));
            Instant progress = instant(notifications.path("nis2-progress-report").path("sent-at"));
            Instant sent = finalSent;
            String metBy = "/notifications/nis2-final-report";
            if (progress != null && (resolved == null || resolved.isAfter(due)) && (sent == null || progress.isBefore(sent))) {
                sent = progress;
                metBy = "/notifications/nis2-progress-report";
            }
            out.add(deadline("nis2-final-report", null, notified, due, sent, asOf, metBy));
            if (asOf.isAfter(due) && (resolved == null || resolved.isAfter(due))) {
                out.add(deadline("nis2-final-report-after-handling", null, resolved, resolved == null ? null : plusMonth(resolved),
                        finalSent, asOf, "/notifications/nis2-final-report"));
            }
        }
        return out;
    }

    static List<Deadline> deadlinesOf(JsonNode read) {
        List<Deadline> out = new ArrayList<>();
        read.path("deadlines").forEach(node -> out.add(new Deadline(node.path("rule").asText(),
                node.path("element").isNull() ? null : node.path("element").asInt(), text(node.path("startedAt")),
                text(node.path("due")), node.path("status").asText(), text(node.path("sentAt")), node.path("metBy").asText())));
        return out;
    }

    /** The protection of a read: per dimension the highest effective need of the affected services and the first that decides. */
    static Map<String, Map<String, String>> protection(JsonNode triage, JsonNode services) {
        var rank = List.of("normal", "high", "very-high");
        Map<String, String> needs = new LinkedHashMap<>();
        Map<String, String> decided = new LinkedHashMap<>();
        for (String dimension : List.of("confidentiality", "integrity", "availability")) {
            String best = null;
            String by = null;
            for (var reference : triage.path("affected-services")) {
                String id = reference.asText().substring("catalogs/service/".length());
                for (var entry : services.path("entries")) {
                    if (id.equals(entry.path("id").asText())) {
                        String need = entry.path("effective").path("protectionNeeds").path(dimension).asText();
                        if (best == null || rank.indexOf(need) > rank.indexOf(best)) {
                            best = need;
                            by = reference.asText();
                        }
                    }
                }
            }
            if (best != null) {
                needs.put(dimension, best);
                decided.put(dimension, by);
            }
        }
        return needs.isEmpty() ? null : Map.of("needs", needs, "decidedBy", decided);
    }

    /** A write of a read: its instant (compared as an instant, the text kept for the assertions) and its actor. */
    record Write(Instant instant, String at, JsonNode by) {
    }

    /** The newest write of a read: the newest {@code savedAt} of its parts or the release, with the person who made it. */
    static Write newestWrite(JsonNode read) {
        Write newest = null;
        for (var part : read.path("parts")) {
            String at = text(part.path("savedAt"));
            if (at != null && (newest == null || Instant.parse(at).isAfter(newest.instant()))) {
                newest = new Write(Instant.parse(at), at, part.path("savedBy"));
            }
        }
        var release = read.path("release");
        if (!release.isNull() && !release.isMissingNode()
                && (newest == null || Instant.parse(release.path("at").asText()).isAfter(newest.instant()))) {
            newest = new Write(Instant.parse(release.path("at").asText()), release.path("at").asText(), release.path("by"));
        }
        return newest;
    }

    static String updatedOf(JsonNode read) {
        return newestWrite(read).at();
    }

    /** The {@code next} of a row: the dated OPEN deadline with the earliest due time, else an explicit null. */
    static void assertNext(JsonNode next, List<Deadline> deadlines) {
        var expected = deadlines.stream().filter(d -> "OPEN".equals(d.status()) && d.due() != null)
                .min(Comparator.comparing(d -> Instant.parse(d.due())));
        if (expected.isEmpty()) {
            assertTrue(next.isNull(), "next must be an explicit null: " + next);
        } else {
            assertTrue(next.isObject(), "next must be an object: " + next);
            assertEquals(expected.get().rule(), next.path("rule").asText());
            assertEquals(expected.get().due(), next.path("due").asText());
            assertEquals(2, next.size());
        }
    }

    /** The row of a list equals the read it summarises: classification, stages, deadline counts, next, time and release. */
    static void assertRow(JsonNode row, JsonNode read) {
        var triage = read.path("parts").path("triage").path("value");
        var deadlines = deadlinesOf(read);
        var write = newestWrite(read);
        assertAll(read.path("id").asText(),
                () -> assertTrue(row.path("repository").isTextual(), "the row names the repository that holds the incident"),
                () -> assertEquals(read.path("repository"), row.path("repository")),
                () -> assertEquals(read.path("title"), row.path("title")),
                () -> assertEquals(read.path("address"), row.path("address")),
                () -> assertEquals(read.path("state"), row.path("state")),
                () -> assertEquals(read.path("version"), row.path("version")),
                () -> assertEquals(read.path("frozen"), row.path("frozen")),
                () -> assertEquals(text(triage.path("severity")), text(row.path("severity"))),
                () -> assertEquals(texts(triage.path("categories")), texts(row.path("categories"))),
                () -> assertEquals(text(triage.path("personal-data-affected")), text(row.path("personalDataAffected"))),
                () -> assertEquals(text(triage.path("nis2-significant")), text(row.path("nis2Significant"))),
                () -> assertEquals(text(triage.path("aware-at")), text(row.path("awareAt"))),
                () -> assertEquals(text(read.path("parts").path("response").path("value").path("resolved-at")), text(row.path("resolvedAt"))),
                () -> assertEquals(STAGES, texts(row.path("stages").findValues("id"))),
                () -> assertEquals(texts(read.path("stages").findValues("status")), texts(row.path("stages").findValues("status"))),
                () -> assertEquals(deadlines.stream().filter(d -> "OPEN".equals(d.status())).count(), row.path("deadlines").path("open").asLong()),
                () -> assertEquals(deadlines.stream().filter(d -> "MET".equals(d.status())).count(), row.path("deadlines").path("met").asLong()),
                () -> assertEquals(deadlines.stream().filter(d -> "MISSED".equals(d.status())).count(),
                        row.path("deadlines").path("missed").asLong()),
                () -> assertTrue(row.path("deadlines").has("next")),
                () -> assertNext(row.path("deadlines").path("next"), deadlines),
                () -> assertFalse(row.path("requested").asBoolean()),
                () -> assertEquals(updatedOf(read), row.path("updatedAt").asText()),
                () -> assertEquals(write.by().path("pseudonym"), row.path("updatedBy").path("pseudonym")),
                () -> assertEquals(write.by().path("name"), row.path("updatedBy").path("name")),
                () -> assertEquals(read.path("release").isNull() ? null : read.path("release").path("tag").asText(),
                        text(row.path("release").path("tag"))),
                () -> assertEquals(triage.path("tags"), row.path("tags")),
                () -> assertTopicTags(row.path("tags")));
    }

    /** Every tag of an incident is an entry of the catalog {@code topic}, written {@code catalogs/topic/<entry>}. */
    static void assertTopicTags(JsonNode tags) {
        var topics = entryIds("topic");
        tags.forEach(tag -> assertTrue(tag.asText().startsWith("catalogs/topic/") && topics.contains(tag.asText().substring("catalogs/topic/".length())),
                "not a topic entry: " + tag.asText()));
    }
}
