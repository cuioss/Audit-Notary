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
package de.cuioss.notary.audit.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.dataformat.yaml.YAMLFactory;
import de.cuioss.notary.audit.SigningKeyFiles;
import de.cuioss.notary.audit.config.ConfigurationLoader;
import de.cuioss.notary.audit.config.ConfigurationProducer;
import de.cuioss.notary.audit.config.ExampleConfiguration;
import de.cuioss.notary.audit.config.InvalidConfigurationException;
import de.cuioss.notary.audit.config.KeyRules;
import de.cuioss.notary.audit.config.RepositoryRules;
import de.cuioss.notary.audit.config.RepositorySettings;
import de.cuioss.notary.audit.config.Violation;
import de.cuioss.notary.audit.config.ViolationCode;
import de.cuioss.notary.audit.service.RepositoryService.ServiceResult;
import io.smallrye.config.SmallRyeConfigBuilder;
import org.jspecify.annotations.Nullable;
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
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("LibraryRepositoryRules: what the Git library refuses is a violation (AUN-CONF-1)")
class LibraryRepositoryRulesTest {

    private static final String REPOSITORIES = "/repositories";
    /** The aliases of the entries, in order; the first is the one the rights of the example name. */
    private static final List<String> ALIASES = List.of("samm-assessments", "second", "third", "fourth");

    @TempDir
    private Path directory;

    private List<Violation> validate(String text, RepositoryRules rules) throws IOException {
        ExampleConfiguration.copyTo(directory);
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME), text);
        return new ConfigurationLoader(name -> "CLIENT_ID".equals(name) ? "audit-notary-web" : null, rules)
                .read(directory).violations();
    }

    /** The example with other repositories. */
    private static String withRepositories(List<String> entries) throws IOException {
        var text = Files.readString(ExampleConfiguration.DIRECTORY.resolve(ConfigurationLoader.FILE_NAME));
        return text.substring(0, text.indexOf("repositories:")) + "repositories:\n" + String.join("", entries)
                + text.substring(text.indexOf("rights:"));
    }

    private static String entry(String alias, String remote) {
        return "  - {alias: " + alias + ", remote: \"" + remote
                + "\", confidentiality: restricted, retention: unlimited, credential-ref: \"file:/run/secrets/git\"}\n";
    }

    private static List<String> entries(String remotes) {
        var urls = remotes.replace("{cwd}", Path.of("").toAbsolutePath().toString()).split(" ; ");
        var entries = new ArrayList<String>();
        for (int index = 0; index < urls.length; index++) {
            entries.add(entry(ALIASES.get(index), urls[index]));
        }
        return entries;
    }

    private static ServiceResult<RepositoryService> create(List<RepositorySettings> repositories) {
        return RepositoryService.create(StoreFixtures.withoutKeys(repositories), Path.of("target"), Clock.systemUTC());
    }

    /** The producer of the configuration with a service level whose files are not read. */
    private ConfigurationProducer producerOfDirectory() {
        var settings = SigningKeyFiles.in(directory.resolve("keys")).settings();
        return new ConfigurationProducer(directory.toString(), new LibraryRepositoryRules(), KeyRules.UNREAD,
                new SmallRyeConfigBuilder().withDefaultValues(settings).build());
    }

    private static List<String> places(List<Violation> violations) {
        return violations.stream().map(violation -> violation.pointer() + " " + violation.code()).toList();
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "one spelling|https://git.example.org/a.git ; https://git.example.org/a.git|/repositories/1/remote",
            "without .git|https://git.example.org/a.git ; https://git.example.org/a|/repositories/1/remote",
            "the case of the host|https://git.example.org/a.git ; https://GIT.Example.org/a.git|/repositories/1/remote",
            "the default port|https://git.example.org/a.git ; https://git.example.org:443/a.git|/repositories/1/remote",
            "file: relative and absolute|file:target/a.git ; file:{cwd}/target/a.git|/repositories/1/remote",
            "file: with an empty host|file:/srv/a.git ; file:///srv/a|/repositories/1/remote",
            "each later one|file:/srv/a ; file:/srv/b ; file:/srv/a ; file:/srv/a.git|/repositories/2/remote /repositories/3/remote"})
    @DisplayName("two entries that name one repository: DUPLICATE_REMOTE at the later one, naming the first")
    void duplicateRemote(String name, String remotes, String pointers) throws Exception {
        var violations = validate(withRepositories(entries(remotes)), new LibraryRepositoryRules());

        assertEquals(Stream.of(pointers.split(" ")).map(pointer -> pointer + " DUPLICATE_REMOTE").toList(),
                places(violations), name);
        assertTrue(violations.stream().allMatch(violation -> violation.rule().contains("/repositories/0/remote")), name);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "another host|https://git.example.org/a.git ; https://other.example.org/b.git",
            "another port|https://git.example.org/a.git ; https://git.example.org:8443/b.git",
            "the first of two others|https://git.example.org/a.git ; https://b.example.org/b.git ; https://c.example.org/c.git",
            "a local repository beside an https one|https://git.example.org/a.git ; file:/srv/b.git",
            "an https repository beside a local one|file:/srv/a.git ; https://git.example.org/b.git"})
    @DisplayName("remotes of more than one origin: REMOTE_ORIGIN at the first remote of another one")
    void remoteOrigin(String name, String remotes) throws Exception {
        assertEquals(List.of("/repositories/1/remote REMOTE_ORIGIN"),
                places(validate(withRepositories(entries(remotes)), new LibraryRepositoryRules())), name);
    }

    @Test
    @DisplayName("the alias catalogs: RESERVED_ALIAS")
    void reservedAlias() throws Exception {
        var text = withRepositories(List.of(entry("samm-assessments", "file:/srv/a.git"), entry("catalogs", "file:/srv/b.git")));

        assertEquals(List.of("/repositories/1/alias RESERVED_ALIAS"), places(validate(text, new LibraryRepositoryRules())));
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://", "https:///a.git", "https://git.example.org:99999/a.git",
            "https://git.example.org:99999999999/a.git", "https://git_host/a.git", "https://git.example.org/%zz.git",
            "https://user:s3cret@git.example.org/a.git", "https://git.example.org?s3cret@other.example.org/a.git",
            "file:/srv/\\0.git"})
    @DisplayName("a remote the library cannot read: PATTERN, without the remote, and no exception at the start")
    void unreadable(String remote) throws Exception {
        var text = withRepositories(entries(remote + " ; https://git.example.org/b.git"));

        var violations = validate(text, new LibraryRepositoryRules());

        assertEquals(List.of("/repositories/0/remote PATTERN"), places(violations));
        var refused = create(settings(text));
        assertNull(refused.value());
        for (String part : List.of("s3cret", "git.example.org", "git_host", "srv")) {
            assertFalse(violations.getFirst().rule().contains(part), violations.getFirst().rule());
            assertFalse(String.valueOf(refused.detail()).contains(part), refused.detail());
        }
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
            "two repositories of one origin|https://git.example.org/a.git ; https://GIT.example.org:443/b.git",
            "two local repositories|file:target/a.git ; file:///srv/b.git",
            "a space in the path|https://git.example.org/a b.git"})
    @DisplayName("accepts what the library accepts")
    void accepted(String name, String remotes) throws Exception {
        var text = withRepositories(entries(remotes));

        assertEquals(List.of(), validate(text, new LibraryRepositoryRules()), name);
        var created = create(settings(text));
        assertNotNull(created.value(), created.detail());
    }

    @Test
    @DisplayName("checks the remote of an entry that lacks another key")
    void incompleteEntry() throws Exception {
        var text = withRepositories(List.of(entry("samm-assessments", "file:/srv/a.git"),
                "  - {remote: \"file:/srv/a\", confidentiality: restricted, retention: unlimited}\n"));

        assertEquals(List.of("/repositories/1/alias REQUIRED", "/repositories/1/remote DUPLICATE_REMOTE"),
                places(validate(text, new LibraryRepositoryRules())));
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "https://git.example.org/${A}.git ; https://git.example.org/${B}.git|0 PLACEHOLDER, 1 PLACEHOLDER",
            "https://${A}/a.git|0 PLACEHOLDER",
            "${A}|0 PLACEHOLDER",
            "https://${A}/a.git ; https://git.example.org/a.git ; https://other.example.org/b.git|0 PLACEHOLDER, 2 REMOTE_ORIGIN",
            "file:/srv/${A} ; file:/srv/a.git ; file:/srv/a|0 PLACEHOLDER, 2 DUPLICATE_REMOTE"})
    @DisplayName("a remote with a placeholder without a value is reported as that only, and the others are checked")
    void unresolvedPlaceholder(String remotes, String expected) throws Exception {
        assertEquals(Stream.of(expected.split(", ")).map(place -> place.replace(" ", "/remote "))
                        .map(place -> "/repositories/" + place).toList(),
                places(validate(withRepositories(entries(remotes)), new LibraryRepositoryRules())));
    }

    @Test
    @DisplayName("a placeholder without a value beside the remotes leaves their check as it is")
    void unresolvedCredential() throws Exception {
        var text = withRepositories(entries("https://git.example.org/a.git ; https://other.example.org/b.git"))
                .replaceFirst("credential-ref: [^,}\n]+", "credential-ref: \"file:\\${A}\"");

        assertEquals(List.of("/repositories/0/credential-ref PLACEHOLDER", "/repositories/1/remote REMOTE_ORIGIN"),
                places(validate(text, new LibraryRepositoryRules())));
    }

    @Test
    @DisplayName("an https remote with a placeholder without a value still needs its credential")
    void unresolvedRemoteWithoutCredential() throws Exception {
        var text = withRepositories(entries("https://${A}/a.git")).replaceFirst(", credential-ref: [^,}\n]+", "");

        assertEquals(List.of("/repositories/0/remote PLACEHOLDER", "/repositories/0/credential-ref REQUIRED"),
                places(validate(text, new LibraryRepositoryRules())));
    }

    @ParameterizedTest
    @ValueSource(strings = {"x", "", "ssh://git@git.example.org/a.git", "http://git.example.org/a.git"})
    @DisplayName("the start refuses a remote of another scheme without an exception")
    void otherScheme(String remote) {
        var created = create(List.of(new RepositorySettings("notes", remote, "restricted", null, null)));

        assertNull(created.value());
        assertEquals("a remote cannot be read", created.detail());
    }

    @Test
    @DisplayName("stops the boot in the producer of the configuration")
    void producer() throws Exception {
        ExampleConfiguration.copyTo(directory);
        var producer = producerOfDirectory();
        assertTrue(producer.configuration().repositories().getFirst().isLocal());
        Files.writeString(directory.resolve(ConfigurationLoader.FILE_NAME),
                withRepositories(entries("file:/srv/a.git ; file:/srv/a")));

        assertThrows(InvalidConfigurationException.class, producer::configuration);
    }

    /** Rules that find nothing in the remotes and refuse every list. */
    private static final RepositoryRules REFUSING = new RepositoryRules() {
        @Override
        public boolean isReservedAlias(String alias) {
            return false;
        }

        @Override
        public List<Finding> remotes(List<Remote> remotes) {
            return List.of();
        }

        @Override
        public Optional<String> refusal(List<RepositorySettings> repositories) {
            return Optional.of("repositories[0]: a new rule");
        }

        @Override
        public List<Finding> placements(List<Placement> placements, Set<String> withoutStart) {
            return List.of();
        }

        @Override
        public OptionalInt inForce(List<@Nullable LocalDate> days, Instant at) {
            return OptionalInt.empty();
        }
    };

    @Test
    @DisplayName("a refusal no rule foresees is a violation of the list, and only when no rule found anything")
    void unforeseenRefusal() throws Exception {
        var violations = validate(withRepositories(entries("file:/srv/a.git")), REFUSING);

        assertEquals(List.of(REPOSITORIES + " PATTERN"), places(violations));
        assertTrue(violations.getFirst().rule().contains("repositories[0]: a new rule"));
        assertEquals(List.of("/repositories/0/alias PATTERN"),
                places(validate(withRepositories(List.of(entry("No_Alias", "file:/srv/a.git"))), REFUSING)).stream()
                        .filter(place -> place.startsWith(REPOSITORIES)).toList());
    }

    @Test
    @DisplayName("hands on the reason of the library for a list, and none for a list it takes")
    void refusal() {
        var rules = new LibraryRepositoryRules();

        assertEquals(Optional.of("repositories[0]: reserved alias"), rules.refusal(
                List.of(new RepositorySettings("catalogs", "file:/srv/a.git", "restricted", null, null))));
        assertEquals(Optional.empty(), rules.refusal(
                List.of(new RepositorySettings("notes", "file:/srv/a.git", "restricted", null, null))));
    }

    static Stream<String> testConfigurations() throws IOException {
        var texts = new ArrayList<>(List.of(ExampleConfiguration.VALID, ExampleConfiguration.LOGIN));
        for (Path root : List.of(Path.of("src/test/resources"), Path.of("../integration-tests/src"))) {
            try (var files = Files.walk(root)) {
                for (Path file : files.filter(path -> path.endsWith(ConfigurationLoader.FILE_NAME)).toList()) {
                    texts.add(Files.readString(file));
                }
            }
        }
        // The example, and the valid and the invalid configuration of the integration tests.
        assertTrue(texts.size() >= 5, "a configuration of the tests is not found: " + texts.size());
        return texts.stream();
    }

    @ParameterizedTest
    @MethodSource("testConfigurations")
    @DisplayName("the library answers every list of repositories of the test configurations as the validation does")
    void sameAnswer(String text) throws Exception {
        var refused = places(validate(text, new LibraryRepositoryRules())).stream()
                .filter(place -> place.startsWith(REPOSITORIES)).toList();
        var created = create(settings(text));

        assertEquals(refused.isEmpty(), created.value() != null, refused + " / " + created.detail());
    }

    /** The repositories of a configuration as they are written, also those the validation refuses. */
    private static List<RepositorySettings> settings(String text) throws IOException {
        JsonNode list = new ObjectMapper(new YAMLFactory()).readTree(text).get("repositories");
        return StreamSupport.stream(list.spliterator(), false)
                .map(entry -> new RepositorySettings(entry.get("alias").asText(), entry.get("remote").asText(),
                        entry.get("confidentiality").asText(), null, null)).toList();
    }

    private static RepositoryRules.Placement placement(String pointer, String subject, String repository, String path,
            @Nullable String from) {
        return new RepositoryRules.Placement(pointer, pointer + "/path", subject, repository, path,
                from == null ? null : LocalDate.parse(from));
    }

    private static List<String> findings(RepositoryRules.Placement... placements) {
        return new LibraryRepositoryRules().placements(List.of(placements), Set.of()).stream()
                .map(finding -> finding.pointer() + " " + finding.code()).toList();
    }

    @Test
    @DisplayName("placements: paths of one repository that do not overlap, one path in two repositories, a rollover")
    void placementsAccepted() {
        assertEquals(List.of(), findings(placement("/a", "a", "content", "a", null),
                placement("/b", "b", "content", "b/c", null), placement("/c", "c", "other", "a", null),
                placement("/d", "a", "content", "a-2027", "2027-01-01"), placement("/e", "a", "other", "e", "2028-01-01")));
        assertEquals(List.of(), findings());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {"equal|a|a", "inside|a/b|a", "around|a|a/b", "the root around a path||a"})
    @DisplayName("placements: two paths of one repository that overlap are PATH_OVERLAP at the later entry")
    void placementsOverlap(String name, String first, String second) {
        assertEquals(List.of("/second PATH_OVERLAP"),
                findings(placement("/first", "a", "content", first == null ? "" : first, null),
                        placement("/second", "b", "content", second, null)), name);
    }

    @ParameterizedTest
    @ValueSource(strings = {"A", "/a", "a/", "a//b", "../a", "a b", "a.git", "ä"})
    @DisplayName("placements: a path of another form is PATTERN at the path")
    void placementsPath(String path) {
        assertEquals(List.of("/a/path PATTERN"), findings(placement("/a", "a", "content", path, null)));
    }

    @Test
    @DisplayName("placements: a key that serves as the path and has another form is PATTERN at the entry")
    void placementsKeyAsPath() {
        var entry = new RepositoryRules.Placement("/a", "/a", "a", "content", "a.b", null);

        var findings = new LibraryRepositoryRules().placements(List.of(entry), Set.of());

        assertEquals(List.of(new RepositoryRules.Finding("/a", ViolationCode.PATTERN, "has a key that cannot serve as "
                + "the path, which the Git library takes as segments of [a-z0-9-]+, separated by /: the entry needs a "
                + "path")), findings);
    }

    @Test
    @DisplayName("placements: the days of one subject, each refusal once, and every refusal of one list")
    void placementsDays() {
        assertEquals(List.of("/b ROLLOVER_DAY"), findings(placement("/a", "a", "content", "a", null),
                placement("/b", "a", "content", "b", null)));
        assertEquals(List.of("/c ROLLOVER_DAY"), findings(placement("/a", "a", "content", "a", null),
                placement("/b", "a", "content", "b", "2027-01-01"), placement("/c", "a", "content", "c", "2027-01-01")));
        assertEquals(List.of("/a ROLLOVER_DAY"), findings(placement("/a", "a", "content", "a", "2027-01-01"),
                placement("/b", "a", "content", "b", "2028-01-01"), placement("/c", "c", "content", "c", null)));
        assertEquals(List.of("/a/path PATTERN", "/c PATH_OVERLAP", "/d ROLLOVER_DAY", "/e ROLLOVER_DAY"),
                findings(placement("/a", "a", "content", "A", null), placement("/b", "b", "content", "b", null),
                        placement("/c", "c", "content", "b/c", null), placement("/d", "b", "content", "d", null),
                        placement("/e", "e", "content", "e", "2027-01-01")));
    }

    @Test
    @DisplayName("placements: a subject that lost its first entry to another refusal is not said to have none")
    void placementsStartRefused() {
        assertEquals(List.of("/a/path PATTERN"), findings(placement("/a", "a", "content", "A", null),
                placement("/b", "a", "content", "b", "2027-01-01")));
        assertEquals(List.of("/b PATH_OVERLAP"), findings(placement("/a", "a", "content", "a", null),
                placement("/b", "b", "content", "a", null), placement("/c", "b", "content", "c", "2027-01-01")));
    }

    @Test
    @DisplayName("placements: a dated entry that is refused leaves the missing start a finding of its own")
    void placementsDatedRefused() {
        assertEquals(List.of("/a/path PATTERN", "/b ROLLOVER_DAY"),
                findings(placement("/a", "a", "content", "A", "2027-01-01"),
                        placement("/b", "a", "content", "b", "2027-02-01")));
    }

    @Test
    @DisplayName("placements: a subject whose entry to start with could not be read is not said to have none")
    void placementsStartUnread() {
        var findings = new LibraryRepositoryRules().placements(List.of(placement("/a", "a", "content", "A", "2027-01-01"),
                placement("/b", "b", "content", "b", "2027-01-01")), Set.of("a"));

        assertEquals(List.of("/a/path PATTERN", "/b ROLLOVER_DAY"),
                findings.stream().map(finding -> finding.pointer() + " " + finding.code()).toList());
    }

    @Test
    @DisplayName("stops the boot in the producer of the configuration for a wrong placement map")
    void producerPlacement() throws Exception {
        ExampleConfiguration.copyTo(directory);
        var producer = producerOfDirectory();
        assertEquals(7, producer.configuration().placement().entries().size());
        ExampleConfiguration.place(directory.resolve(ConfigurationLoader.FILE_NAME), "isms",
                "  isms: {repository: samm-assessments, path: samm}\n");

        assertThrows(InvalidConfigurationException.class, producer::configuration);
    }

    @Test
    @DisplayName("placements: no rule names a value")
    void placementsRule() {
        var findings = new LibraryRepositoryRules().placements(List.of(placement("/a", "subject-x", "alias-x", "Path-x",
                        null), placement("/b", "subject-x", "alias-x", "path-y", null), placement("/c", "c", "alias-x", "path-y",
                        null), placement("/d", "d", "alias-x", "d", "2027-01-01"), placement("/e", "subject-x", "alias-x", "e", null)),
                Set.of());

        assertEquals(4, findings.size());
        for (String value : List.of("subject-x", "alias-x", "Path-x", "path-y", "2027")) {
            assertTrue(findings.stream().noneMatch(finding -> finding.rule().contains(value)), value);
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"repository a: malformed remote", "repositories[7]: invalid path", "repositories[x]: invalid path",
            "repositories[1]"})
    @DisplayName("placements: a refusal that names no entry of the list is a violation of the map, and the last one")
    void placementsUnforeseenDetail(String detail) {
        var findings = new ArrayList<RepositoryRules.Finding>();
        var open = new ArrayList<>(List.of(placement("/a", "a", "content", "a", null)));

        LibraryRepositoryRules.refuse(open, detail, findings, new HashSet<>());

        assertEquals(List.of(new RepositoryRules.Finding("/placement", ViolationCode.PATTERN,
                "is refused by the Git library: " + detail)), findings);
        assertEquals(List.of(), open);
    }

    @Test
    @DisplayName("placements: a rule the library adds is a violation of the entry it names, with the rule")
    void placementsUnforeseenRule() {
        var findings = new ArrayList<RepositoryRules.Finding>();
        var open = new ArrayList<>(List.of(placement("/a", "a", "content", "a", null),
                placement("/b", "b", "content", "b", null)));

        LibraryRepositoryRules.refuse(open, "repositories[1]: a new rule", findings, new HashSet<>());

        assertEquals(List.of(new RepositoryRules.Finding("/b", ViolationCode.PATTERN,
                "is refused by the Git library: a new rule")), findings);
        assertEquals(List.of(placement("/a", "a", "content", "a", null)), open);
    }

    @Test
    @DisplayName("inForce: the entry without a day until the first day, then the latest day reached, the day in UTC")
    void inForce() {
        var rules = new LibraryRepositoryRules();
        var days = new ArrayList<@Nullable LocalDate>(List.of(LocalDate.parse("2028-01-01")));
        days.add(null);
        days.add(LocalDate.parse("2027-01-01"));

        assertEquals(OptionalInt.of(1), rules.inForce(days, Instant.parse("2026-12-31T23:59:59.999Z")));
        assertEquals(OptionalInt.of(2), rules.inForce(days, Instant.parse("2027-01-01T00:00:00Z")));
        assertEquals(OptionalInt.of(2), rules.inForce(days, Instant.parse("2027-12-31T23:59:59Z")));
        assertEquals(OptionalInt.of(0), rules.inForce(days, Instant.parse("2028-01-01T00:00:00Z")));
        assertEquals(OptionalInt.empty(), rules.inForce(List.of(), Instant.EPOCH));
        assertEquals(OptionalInt.empty(), rules.inForce(List.of(LocalDate.parse("2027-01-01")), Instant.EPOCH));
    }

    @Test
    @DisplayName("the rules that find nothing find nothing in a placement and name no entry in force")
    void none() {
        assertEquals(List.of(), RepositoryRules.NONE.placements(List.of(placement("/a", "a", "content", "A", null)),
                Set.of()));
        assertEquals(OptionalInt.empty(), RepositoryRules.NONE.inForce(new ArrayList<>(), Instant.EPOCH));
    }
}
