# Landing Analysis: PLAN-01 — The end-to-end suite runs against the application, with a test login

epic: mock-becomes-the-server
workstream: WS-01
pr: #289 (https://github.com/cuioss/Audit-Notary/pull/289), merged as `b8dc4c32`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-01-test-server-001.md`, after its claims were checked against git, the pull request, the run of the suite on
> `main` and the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The module | shipped-as-specified | `test-server/pom.xml:22` (not deployed), no native profile, `start.sh`, `stop.sh`, `application.properties:11` (`127.0.0.1`) |
| 2. The test login | shipped-as-specified | `TestServerRoutes.java:131-164`, `LiveSessions.java`; session, CSRF and `Origin` stay with `RequestGate` |
| 3. The clock | shipped-as-specified | `ClockProducer.java:34`, `Surroundings.java:39` |
| 4. The ratchet | shipped-modified | `answers.txt:19-30`. The message catalogue and the logout are answered with additions, not in full; the additions of the status and the session replace members the application has (L1-1) |
| 5. The suite and the measurements | shipped-as-specified | `web-e2e/global-setup.js:106-117`, `e2e-sweeps.yml`; the reset measurement runs on demand (`ResetMeasurementTest.java:83`) |
| 6. One record per closed connection, and the pages | shipped-modified | `FailureHandler.java:79-84`; ADR-0003 rewritten; pages and skills that still name the mock or the old paths remain (layer 2) |

The merge commit `b8dc4c32` (first parent `3e5820ea`, 2026-12-28T09:23:23Z) changes 70 files, +4529/−202, as the
message says. Production code outside the declared surface: `ClockProducer.java` and `EventStream.java` (L1-3).

The run 52266961853 of `e2e-sweeps.yml` at `b8dc4c32` was read by the orchestrator, both result files: sweeps `passed`
(1310 of 1310), default `passed` (1102 of 1102), 0 flaky and 0 skipped in each.

## Three-Layer Analysis

- **Dispatch:** one read-only leaf per landing — reason: the landing is 4,529 added lines, and it is the only landing of this drain.
- **Verdict:** layer 1 findings; layer 2 findings; layer 3 findings — no blocker; four majors, none in the production module.

By reading only: no build, no test run. Re-read by the orchestrator at the merge: L1-1, L1-3, L2-1 to L2-6, L2-8, L3-1,
L3-2, L3-4 to L3-7. Not re-read, recorded as leads: L3-3 (16 of 104 rows), L3-8, L3-9.

### Layer 1 — Specified

| Finding | Claim | Verdict | Severity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec defines additions as members the application lacks. The scenario also replaces members it has: `degraded` and `repositories` of the status, `user.name`, `rights` and `firstLoginRequired` of the session. The message names the rights and the name, not the others; `test-server/README.adoc:89` says it. A wrong value of the application in one of them passes the suite | refutes | major | `answers.txt:19,21`, `Additions.java:154-169` |
| L1-2 | "the READMEs, `AGENTS.md` and the two skills updated" overstates it; the spec named two skills and missed those that gate on the list of paths | refutes | minor | L2-1, L2-2, L2-4 to L2-6 |
| L1-3 | `EventStream` writes the status with the injected `JsonMapper` in place of an `ObjectMapper` of its own. The message does not name it. It is a seam production uses | not declared | minor | `web/EventStream.java:41-70,128` |
| L1-4 | "with its tests unchanged" and "a request for the control routes … is answered `404`" could not be met as written. The message says that the owner accepted the reading of the second on 2026-12-28; the ledger holds no other record of it | refutes | info | `NoTestServerTest.java:35-51` |

Claims and hypotheses: the four OBSERVED claims hold as far as read (`DueResource.java:34`, `SessionStore.java:82`,
`RequestGate.java:75`, `RepositoryService.java:166`); the hypotheses were answered by runs of the lane, H3 half true.

**Layer 1 verdict:** findings — 4

### Layer 2 — Implemented

| Finding | Severity | Place | What it says |
|---------|----------|-------|--------------|
| L2-1 | major | `.claude/skills/release/SKILL.md:90,105`; `doc/development/releasing.adoc:31` | the guard before a release compares `web-app web-e2e web-mock` only. A change of `audit-notary` or `test-server` after the run of the suite goes unseen, and a release cannot be withdrawn |
| L2-2 | major | `.claude/skills/land-spec/SKILL.md:554`; `.claude/skills/e2e-sweep-findings/SKILL.md:10,61`; `web-e2e/README.adoc:210` | the results on `main` are read only after a change of `web-app`, `web-e2e` or `web-mock`. A plan that changes the server alone, as the next ones of this epic, would not read them, and a red default target leaves the run green |
| L2-3 | major | ADR-0003:71-72 | the session, the message catalogue, the event stream and the logout "cannot differ between the suite and production": all but the event stream carry additions, and the event stream sends the status with them |
| L2-4 | minor | `web-mock/README.adoc:3167-3168` | the end-to-end suite "starts the mock" |
| L2-5 | minor | `doc/development/README.adoc:915` | the runner stops the mock with `web-mock/stop.sh`; it calls `test-server/stop.sh` |
| L2-6 | minor | `web-e2e/pom.xml:14`, `web-e2e/playwright.config.js:13`, `doc/UseCases.adoc:26` | `web-mock` is what the suite runs against |
| L2-7 | minor | ADR-0003:57,75 | "the list only shrinks on the scripted side", "a test keeps it true": no test stops a row that goes back, and L3-2 to L3-4 |
| L2-8 | minor | `MockEngine.java:376-385` | the Javadoc of `restricted` stands above `unauthenticated` |

**Layer 2 verdict:** findings — 8

### Layer 3 — Correct

No defect was found in the production module by reading. Everything below is in the test infrastructure.

| Defect | Severity | File:line | Effect |
|--------|----------|-----------|--------|
| L3-1 | minor | `test-server/start.sh:218-224` | neither the host nor `audit-notary.config.dir` is pinned on the command line, so `QUARKUS_HTTP_HOST` or `AUDIT_NOTARY_CONFIG_DIR` of the shell can win over `application.properties`; the login needs no credentials. No test asserts the loopback bind. That the variables win is suspected, not run |
| L3-2 | minor | `AnswersTest.java:56,159-163` | the exemption for a scripted route is given to the path of the status, not to its `who`: the row changed to plain `application` beside the scripted routes passes |
| L3-3 | minor | `Answers.java:194-196` | 16 of 104 rows can be removed unseen, because a row with a placeholder matches too (lead) |
| L3-4 | minor | `Additions.java:154-169` | an addition the scenario does not carry is skipped, and one the application has learned to answer still hides its value; no test tells |
| L3-5 | minor | `test-server/start.sh:218` | `-s some/file.json` is resolved against `test-server/`, not against the caller's directory, although the README says that the options are those of the mock |
| L3-6 | minor | `TestServerTest.java:184,251-252` | the failed login asserts "not 200", the accepted CSRF token "not 403": a 500 passes both |
| L3-7 | minor | `NoTestServerTest.java:27-42` | `POST /mock/broadcast` and `POST /mock/goto/{state}` are not checked; two of the three class names could not be on the class path in any case |
| L3-8 | info | `web/EventStream.java:110-119` | a late status of the timer can overwrite a scripted `status` event; a possible cause of a flaky test (suspected) |
| L3-9 | info | `TestServerRoutes.java:92-95` | `/mock/*` takes requests of any local page, as in the mock; dummy data only |

**Layer 3 not shown by reading:** the native image with the injected mapper, `closedByClient` failing at the base, the
measurements, the coverage.

**Layer 3 verdict:** findings — 9

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | nothing for tests in `audit-notary` | conforms | no profile, switch or route; the clock and the mapper are seams of production |
| ADR-0004 | no new capability in the login and session classes | conforms | `SessionStore` and `LoginTransactions` take a `Clock`, nothing else |
| AGENTS.md | no new dependency; `project.yml` untouched | conforms | `test-server/pom.xml` |
| AGENTS.md | a page is updated together with the pages that correspond | deviates | L2-1 to L2-6 |
| spec | `web-mock` gets no new feature | conforms | `EngineEffects`, `MockEngine.behind`: the seam the test server calls |
| spec | the clock grep finds the producer only | conforms | `ClockProducer.java:34` |
| spec | at most 100 files | conforms | 70 |

## Metrics and Anomalies

- Tokens: `unknown`; the landing check reports the message as incomplete in that one key.
- Measurements, as the lane states them, not repeated: default target 15m 52s against 16m 15s at the base `1ba07ff6`
  (ratio 0.98); start 4.0 to 5.4 s against 1.5 to 1.8 s; one reset of real Git data (200 documents, 3 revisions, 2
  repositories) 192.7 ms at the median of 21. The limits were 1.25 and 300 ms.
- Anomalies: port 8081 held by a build of another worktree; failures under a load above 40 that pass alone; a
  segmentation fault of Node in one shard. Five pushes for review findings, each about 50 minutes of gates.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed five times and then paused; its last reviewed commit is `1d2d2be0`, and the head
  `d9f81509` saw no review, which `AGENTS.md`, step 6, allows. Re-read at 2026-12-28T15:00:16Z:
  `unresolved_review_threads` 0. The gate counts 17 body findings, the lane 16 and explains the difference.
  `review_body_findings_handled` is **not re-verified**: the progress file has no `finding:` line.
- Sourcery declined the pull request for its size; it is optional.
- CI/merge: merged through the merge queue.
- Sonar: the landing says `0`. The re-read is undecidable (`head_revision_unavailable`); the analysed revision is
  `d9f81509`, the head the landing names. Not re-verified.

## Reconciliation Actions

- [x] row `status` → `shipped`; `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] claim verdicts of the spec persisted
- [x] `epic.md` reconciled: queue annotations, defects, watches
- [x] PLAN-02, PLAN-03 and the charter brought to what this plan built
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default` (`standards/plan-profiles/default.md`, _Handling leftovers_).

- **L2-1 and L2-2, the lists of paths in three skills and two pages** — reported to the owner, who decides on the
  skills; an open defect until then. PLAN-02 and PLAN-03 ask for both results at their merge commit themselves.
- **L2-3 to L2-8, L1-1** — folded into PLAN-03, deliverable 6, which writes the pattern of a moved area and changes the
  same pages.
- **L3-1 to L3-7** — reported to the owner; kept here, no spec. L3-2 to L3-4 weaken the ratchet every later step rests on.
- **The placement of the test server's configuration** (every element in `samm-assessments`) — PLAN-02, deliverable 3.
- **For the runbook:** every push that answers a review costs about 50 minutes of gates; the fixed ports 8081 and 9001
  collide between worktrees. Lessons for `/land-spec`, reported to the owner.
