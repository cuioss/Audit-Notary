# PLAN-04: The placement map is read and validated by the application

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

ADR-0008 places the data by a map. The configuration does not say today which repository holds a content element, so neither the rail nor any document can be served. This plan reads the map and refuses a wrong one. The rights per content element and the session follow in PLAN-02,
which needs the test server; this part does not, so it runs beside PLAN-01.

## Deliverables

1. **The map is read.** `placement` in `audit-notary.yaml` as `configuration.adoc`, _Placement_, states it: an entry for every content element, for `configuration`, `catalogs` and `persons`, one of its own for a document type (`<element>/<type>`), and further entries from a date on. The applied configuration answers, for an
   element, a document type and an instant, the repository and the path.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **A wrong map is refused.** The rules on `placement` of `configuration.adoc`, _Validation_, that need no applied configuration before this one, each with its code and its pointer, by the application at start and by `--validate-config`. The rules on the form of a path, on overlapping paths and on days are the library's (GDR-STORE-30, GDR-STORE-31): asked through
   `RepositoryRules`, not written again. A rule without a code in the table of `rest-api.adoc`, _The Codes of a Violation_, gets one there first.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **Every configuration of the repository has a map.** The example of the unit tests, both configurations of the integration tests, and that of `test-server` when PLAN-01 has landed before this plan.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The tests and the pages.** A test per rule with its code and pointer, and one per form of an entry. `configuration.adoc` and ADR-0008 say what is built; the record's _Implementation Order_ has the server in the place of the mock, and its part 2 names the rights as open.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester

## Standing Constraints

- No third-party dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- ADR-0004: `security/SessionStore`, `LoginTransactions`, `LoginService`, `web/RequestGate`, `web/Cookies` and `web/AuthResource` get no new capability.
- Nothing for tests goes into the module `audit-notary`: no profile, no switch, no route. A seam it gets is one production needs as well (a clock, a service interface).
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- `rights` stays per repository here, and no answer of the API changes.
- PLAN-01 (in `web/`, `security/`, the poms and `testing.adoc`) and PLAN-19 of `configurable-content-implementation` (`web-mock`, `web-app`, `web-e2e` and pages) run beside this plan. Stay out of their files; in `configuration.adoc`, `rest-api.adoc` and ADR-0008 touch only the sections on the placement and its codes.
- When PLAN-01 lands first, rebase and give the test server's configuration its map: every element explicitly in the repositories the scripted answers name.
- **Size:** about 30 files.

## Owner's Choices

1. The default layout is decided (2026-12-09), and ADR-0008 is _Accepted_ (2026-12-25).
2. The map is built in the server and not in the mock, and it is split from the rights so that it can run beside PLAN-01 and PLAN-19 (2026-12-27).

## Done when

- A configuration without `placement`, with an unknown alias, a missing element, an entry for an element the configuration does not have, overlapping paths or a dated entry for `catalogs` is refused with the register's code at its pointer, and `--validate-config` ends with 1 for each.
- The default layout of `configuration.adoc` is accepted, with two repositories and with one per element.
- A test asks for the place of an element before and after the day of a rollover and gets both.
- No rule on the form or the overlap of a path is written in `config`.
- The integration tests pass.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: no class of `audit-notary/src/main` reads `placement`; an unknown key is refused as `UNKNOWN_PROPERTY`, read at `1ba07ff6`.
  - verdict: contradicted | checked_at: f0a9b47e | by: mock-becomes-the-server/analyze | rescoped: no | evidence: no main class read placement before the merge, but a top-level key the loader does not read is ignored, not refused: doc/specification/configuration.adoc:1048-1049 (landings/PLAN-04.md L1-2)
- OBSERVED: `config` declares `RepositoryRules` and `service` implements it with the library, because `config` may not depend on it (`ArchitectureTest`), read at `1ba07ff6`.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: ArchitectureTest.java:42 lets only service depend on the library; config declares RepositoryRules
- OBSERVED: the table of codes has no code of its own for a placement, read at `1ba07ff6`; `REFERENCE_NOT_FOUND` and `ENTRY_MISSING` exist.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: rest-api.adoc:6926: the three placement codes are new; REFERENCE_NOT_FOUND and ENTRY_MISSING existed
- HYPOTHESIS: the library can be asked about paths and days without opening a repository; its registry answers a refusal as `MALFORMED` with the position of the entry and the rule (GDR-STORE-30), which has to be turned into a pointer.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: LibraryRepositoryRules.java:140 asks RepositoryRegistry.of without opening a repository and turns the position into a pointer
- HYPOTHESIS: a rule that compares with the applied configuration or with `repository-deletions.yaml` cannot be built here, because the application applies one mounted file; name each one left out in the landing message.
  - verdict: corroborated | checked_at: f0a9b47e | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: configuration.adoc:1050-1052 names the three rules left out

## Expected Surface

- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/service/LibraryRepositoryRules.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/service/LibraryRepositoryRulesTest.java`
- OBSERVED: `audit-notary/src/test/resources/config/audit-notary.yaml`
- OBSERVED: `integration-tests/src/main/docker/audit-notary-config/audit-notary.yaml`
- OBSERVED: `integration-tests/src/main/docker/audit-notary-config-invalid/audit-notary.yaml`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-19 of `configurable-content-implementation` in the three pages, in other sections; the configuration of the test server, which PLAN-01 creates.
- Adjacent to: the rights per content element and the session (PLAN-02).

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-04-placement-map-read-and-validated.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
