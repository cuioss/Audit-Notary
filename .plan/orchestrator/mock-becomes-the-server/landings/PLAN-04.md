# Landing Analysis: PLAN-04 — The placement map is read and validated by the application

epic: mock-becomes-the-server
workstream: WS-01
pr: #286 (https://github.com/cuioss/Audit-Notary/pull/286), merged as `f0a9b47e`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-04-placement-map-read-and-validated-001.md`, after its claims were checked against git, the pull request and the
> merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The map is read | shipped-as-specified | `config/PlacementReader.java:59-80`, `config/PlacementMap.java:63-89`, `AuditNotaryConfiguration.placement()`; `PlacementRulesTest` (default layout, rollover before and after the day, document type) |
| 2. A wrong map is refused | shipped-as-specified | `PlacementReader.java:64-105`, `service/LibraryRepositoryRules.java:135-196`; `PlacementRulesTest.refused` (48 rows), `EntryPointTest.validatePlacement` (six cases, exit 1); three new codes in `rest-api.adoc` |
| 3. Every configuration has a map | shipped-modified | the example of the unit tests and both configurations of the integration tests have one; `test-server` did not exist on `main` at the merge, so its configuration has none (owed by PLAN-01, see Follow-Ups) |
| 4. The tests and the pages | shipped-modified | tests as above; `configuration.adoc`, `rest-api.adoc`, ADR-0008 and `audit-notary/README.adoc` changed. Five passages on other pages and in ADR-0008 still describe the map as not built (layer 2) |

The merge commit `f0a9b47e` (first parent `e8905268`, 2026-12-27T17:08:58Z) changes 22 files, as the message says.
Three of them are outside the declared surface: `audit-notary/README.adoc`,
`audit-notary/src/test/java/de/cuioss/notary/audit/EntryPointTest.java` and
`audit-notary/src/test/java/de/cuioss/notary/audit/security/LoginServiceTest.java`. Each is explained by a deliverable
or forced by the new component of `AuditNotaryConfiguration`.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read the points named below at
`f0a9b47e` before writing them here. The reading is by reading only: no build, no test run, no write.

- **Dispatch:** one read-only leaf per landing — reason: the landing is 1,207 added lines of code, tests and pages, and it is the only landing of this drain.
- **Verdict:** layer 1 findings; layer 2 findings; layer 3 findings — no blocker and no major on any layer.

Re-read by the orchestrator: L1-2, L1-8, L2-1 to L2-6, L3-1, L3-2, L3-4 and the two conformance deviations. Not
re-read: L3-3's statement about the id rule of a category (`canonical-addresses.json`), recorded as a lead.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | No main class read `placement` before this merge | checked | confirms | `config/PlacementReader.java:62` is new |
| L1-2 | The spec's "an unknown key is refused as `UNKNOWN_PROPERTY`" is false for a top-level key of `audit-notary.yaml`: the loader ignores the keys it does not read | checked | refutes | `doc/specification/configuration.adoc:1048-1049` |
| L1-3 | Only `service` may depend on the library, so `config` declares `RepositoryRules` | checked | confirms | `ArchitectureTest.java:42` |
| L1-4 | No code for a placement existed; `REFERENCE_NOT_FOUND` and `ENTRY_MISSING` did | checked | confirms | `doc/specification/rest-api.adoc:6926` |
| L1-5 | The library answers paths and days without opening a repository | checked | confirms | `service/LibraryRepositoryRules.java:140` |
| L1-6 | The rules that cannot be built here are named | checked | confirms | `doc/specification/configuration.adoc:1050-1052` |
| L1-8 | Deliverable 1 asked for dated entries, which ADR-0008 schedules as part 6 "after R7", and the record still calls R7 unanswered; the spec did not say to update either | checked | refutes | ADR-0008:70-73, 657-664 |
| L1-10 | "The integration tests pass" | not_shown_by_reading | none | — |

**Layer 1 verdict:** findings — 2

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `PlacementReader.java:59-80`, `PlacementMap.java:63-89` | `PlacementRulesTest` (`defaultLayout`, `rollover`, `documentType`) | none | checked |
| 2 | `PlacementReader.java:64-105`, `LibraryRepositoryRules.java:135-196` | `PlacementRulesTest.refused`, `LibraryRepositoryRulesTest`, `EntryPointTest.validatePlacement` | none | checked |
| 3 | the three YAML files and `ExampleConfiguration` | L2-1: the map added to the invalid fixture is not pinned. `verify-invalid-config-fails.sh:54-56` lists no place under `/placement`; the script only compares the start with `--validate-config` | none | checked |
| 4 | `configuration.adoc`, `rest-api.adoc`, ADR-0008, `audit-notary/README.adoc` | — | L2-2 to L2-6 below | checked |

Pages that still describe the map as not built:

| Finding | Place | What it says |
|---------|-------|--------------|
| L2-2 | `doc/specification/data-protection.adoc:57` | "Not built yet: the placement map" |
| L2-3 | `doc/specification/directory.adoc:27-29` | the `persons` entry "is applied by no code" |
| L2-4 | `doc/specification/rest-api.adoc:6457` | "until `placement` is built, and a server refuses it as an unknown key" |
| L2-5 | ADR-0008:657-664 and 70-73 | part 6 still lists the dated entry that part 1 built; R7 is called unanswered |
| L2-6 | ADR-0008:549-550 | "the part that builds the placement map settles" the carry-over; part 1 is built and settles nothing |

Claims of the lane's report the diff does not bear out exactly: `LoginServiceTest` changed in five lines (+4/−1), not
one; `RESERVED_ID` at `/placement/configuration` is reported only when `placement` has a `configuration` entry (L3-1).

**Layer 2 verdict:** findings — 6

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `config/PlacementReader.java:71-73` | `categories` has an element named `configuration`, `catalogs` or `persons`, and `placement` has no entry of that name | the id is in both streams, so `ENTRY_MISSING` is reported twice at one pointer, and `RESERVED_ID` only once the entry is added | minor |
| L3-2 | `config/ConfigurationLoader.java:107-108` | two or more content elements without an entry | the ids are collected into an unordered set, so the order of the `ENTRY_MISSING` records is unspecified and can differ between starts | minor |
| L3-3 | `config/PlacementReader.java:175-177` | a category id with `.` or `_` and an entry without `path` | the key is the default path; the library refuses it, and `PATTERN` is reported for a path nobody wrote | minor |
| L3-4 | `service/LibraryRepositoryRules.java:36-40` | — | the class comment says every answer comes from the conversion of `repositories`; `placements` and `inForce` build their own entries. The comment at line 130 states a behavior of the library without citing it | minor |

Infos: an empty `from:` or `path:` counts as absent (`PlacementReader.java:185`); an unset placeholder gives
`PLACEHOLDER` and `TYPE` at one pointer (`:140`); `PlacementMap` has no `equals`.

**Layer 3 not shown by reading:** the behavior in the native image, the behavior against the snapshot of the library
the build resolves, and that the tests, the coverage and the quality gate pass.

**Layer 3 verdict:** findings — 4

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md, Conventions | null safety, results instead of exceptions, logging | conforms | `config` and `service` are `@NullMarked`; a bad day becomes `PATTERN` (`PlacementReader.java:191-196`) |
| AGENTS.md | Javadoc on every public type and method | conforms | `PlacementMap`, `Place`, the new members of `RepositoryRules` |
| AGENTS.md | a page is updated together with the pages that correspond | deviates | L2-2 to L2-6 |
| AGENTS.md, Project | a comment on the behavior of an external product cites its source | deviates | `LibraryRepositoryRules.java:130`, `:55` |
| `ArchitectureTest` | `config` does not depend on the library | conforms | imports of `PlacementReader` and `PlacementMap` |
| ADR-0004 | no new capability in the login and session classes | conforms | no main source under `security/` or `web/` changed |
| spec | stay out of `security/` | deviates | `LoginServiceTest.java`, forced by the record's new component |
| `testing.adoc` | coverage thresholds | not_shown_by_reading | — |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L3-1 | minor | `config/PlacementReader.java:71` |
| L3-2 | minor | `config/ConfigurationLoader.java:108` |
| L3-3 | minor | `config/PlacementReader.java:177` |
| L3-4 | minor | `service/LibraryRepositoryRules.java:36`, `:130` |
| L2-1 | minor | `integration-tests/scripts/verify-invalid-config-fails.sh:54` |
| empty `from:` counts as absent | info | `config/PlacementReader.java:185` |
| `PLACEHOLDER` and `TYPE` at one pointer | info | `config/PlacementReader.java:140` |
| `PlacementMap` has no `equals` | info | `config/PlacementMap.java:27` |

## Metrics and Anomalies

- Tokens: `unknown`; the harness measured none, so the landing check reports the message as incomplete in that one key.
- Duration: not recorded. The lane reports about two hours of waiting in the build queue over twelve builds.
- Anomalies: two compile failures from an implementer of the changed interface that was missed; `QueryStringLogTest.closedByClient` failed once under load, which PLAN-01 fixes.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed `b22873ba`; Sourcery did not review (allowance used up). Re-read at 2026-12-27T17:23:49Z:
  `unresolved_review_threads` 0 and `review_body_findings_total` 2, both as the landing says. Both threads are resolved,
  and every record but one edit of CodeRabbit's summary comment (17:18:33Z) is older than the merge.
  `review_body_findings_handled` 2 is **not re-verified**: the progress file has no `finding:` line.
- CI/merge: merged through the merge queue; no conflict.
- Halt-answer provenance: none.
- Sonar: the landing says `0`. The re-read is undecidable (`head_revision_unavailable`); the analysed revision is
  `fa46f28a`, the head the landing names. Not re-verified.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped `#286`
- [x] row `landing` stamped `landings/PLAN-04.md`
- [x] row `plan_marshall_plan_id` stamped `04-placement-map-read-and-validated`
- [x] claim verdicts of the spec persisted (claim 0 contradicted, claims 1 to 4 corroborated)
- [x] `epic.md` reconciled: queue annotations, a defect for the incomplete landing, watches
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default` (`standards/plan-profiles/default.md`, _Handling leftovers_).

- **The pages that still say "not built" (L2-2 to L2-6, L1-8)** — folded into PLAN-02, deliverable 4, which rewrites the same pages; its surface gains `doc/specification/directory.adoc`.
- **The map of the test server's configuration** — owed by PLAN-01, which had not landed; the message in its mailbox says so, and PLAN-02's deliverable 3 names the configuration again.
- **L3-1 to L3-4 and L2-1** — reported to the owner; kept here, no spec.
- **A document type switched off by `exclude-kinds` is accepted as a key** — a watch: an open question for the owner.
- **The three rules that need the applied configuration** — a watch; `configuration.adoc`, _State of the Bootstrap_, names them.
- **For the runbook** (search every implementer before a submit; `@CsvSource` trims a column; waits in the build queue) — lessons for `/land-spec`, not work of this epic; reported to the owner.
