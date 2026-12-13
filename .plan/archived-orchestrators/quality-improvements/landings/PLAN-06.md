# Landing Analysis: PLAN-06 — Build and test duration

epic: quality-improvements
workstream: WS-03
pr: #73 (merge commit 315a123160c694c0ee53edc4158f1caa3d6c9602, merged 2026-11-30T17:53:25Z, squash through the merge queue)

> Landing record for one shipped plan. Written by the `analyze` verb after verifying the claims against git, the CI
> abstraction and the merged files — the landing message is a lead, not a fact. Source of the narrative: inbox message
> `plan-06-build-pipeline-duration-011` (kind `landing`, `landing-check`: `complete: false`, missing
> `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, all three reported `unknown`).

## Deliverable Fidelity vs Spec

PR #73 changes 14 files (+696 −60); `git diff 14c8c01 315a123` was read by the three-layer leaf. No file of the 14 is
unexplained by a deliverable. `origin/main` differs from the merge commit only by #74 (two Java test files), so every
`file:line` below holds on both.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 Baseline, targets, re-measure | shipped-modified | `doc/development/README.adoc` § Build duration (heading at :136) holds baseline at `14c8c01`, targets and the re-measure command per number. The spec's two hypotheses are refuted there (:264-267) and the plan re-measured first, as the verify-first clause asks. No head column for the three targets (:156-170). |
| 2 Local reactor, no duplicated work | shipped-modified | `.mvn/maven.config:1` is `-T 1C` (measured: modules after the Web App about 28 s faster, full `verify` 3:30 / 3:15 against a 3:15 baseline, README :296-302). The npm-ci skip guard (`check-npm-install`, `web-app/pom.xml:190`, `web-e2e/pom.xml` antrun 3.2.0). The other two measured levers are dropped and named. No new profile for a fast loop: README states `./mvnw test` already is one. |
| 3 Vitest runner | shipped-as-specified (nothing kept) | `web-app/vite.config.ts` changes only `testTimeout`; no pool, isolate or environment setting survived the measurement. |
| 4 Integration lane | shipped-as-specified | `.github/workflows/integration-tests.yml:24` passes `-Dskip.surefire=true -Dskip.npm.test=true -Dskip.lint=true -Dskip.typecheck=true`; `-Pintegration-tests` and the failsafe ITs stay (no `-DskipTests`, no `-Dmaven.test.skip`). `integration-tests/scripts/build-native-if-needed.sh` gets `-Dskip.npm.test=true` for its nested build. |
| 5 CI levers | shipped-modified | (a) applied: `integration-tests.yml:8-11` triggers are `merge_group`, `push: main`, `workflow_dispatch` (no `pull_request`). (b) folded into cuioss/cuioss-organization#351, `.github/project.yml` untouched. (c) found already provided. |
| 6 Slow Vitest files | shipped-as-specified | Three test files changed (`configuration.test.ts`, `leave.test.ts`, `editors.test.ts`): queries scoped to the holder of the property (`data-pointer`, `.table__add`); the assertion diff swaps the query only. `testTimeout` 20 s → 15 s (`vite.config.ts:126`), not Vitest's 5 s, because the slowest tests take about 7.5-8.5 s. |

## Three-Layer Analysis

The landing was read on three layers — the spec, the deliverable trace and the merged code — by one read-only leaf
(`execution-context-level-3`, `orchestrator.analyze`), and the orchestrator re-read every point recorded as `checked`
at `file:line` on `origin/main` (re-read: `integration-tests.yml:1-30`, `integration-tests/README.adoc:8-9`,
`.mvn/maven.config:1`, `vite.config.ts:118-128`, `README.adoc:136`, `:156-170`, `:264-267`, `:296-302`, `:440-444`,
`:483-484`, `pom.xml:60-72` and `:139-142`, `web-e2e/pom.xml:120-130`, `web-app/pom.xml:186-194`,
`configuration.test.ts:60-68`, and the assertion lines of the test diff). Not re-read, kept as the leaf's reading and
not as a fact of this record: `web-app/pom.xml` guard behaviour in detail, `build-native-if-needed.sh` quoting,
`NativeRegistrationTest` wiring at `audit-notary/pom.xml:210-217`, `SchemaField.svelte:131-168`,
`DataTable.svelte:212`. The reading is **by reading, no build, no test run, no write**: what only a run could show is
tagged `not shown by reading`.

- **Dispatch:** one read-only leaf per landing — reason: this landing's merged code (a workflow, three poms, a script
  and three test files) is read for defects, which is the depth the dispatch rule exists for.
- **Verdict:** layer 1 findings — 2 (one major, one minor); layer 2 findings — 2 (both minor), 1 not shown by reading;
  layer 3 not shown by reading — 3 (minor), no confirmed defect.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | Done-when 3 ("the integration lane at the PR's own CI run no longer runs the upstream tests … shown by its log") cannot hold once lever (a) removes the lane from `pull_request`: the PR's own run has no lane log. The README admits the proof moves to the merge-queue run. | checked | refutes | `.github/workflows/integration-tests.yml:8-11`; `doc/development/README.adoc:440-444` |
| L1-2 | The target "PR critical path under 5 min" needed `sonar-build` (baseline median 5:58) to fall under 5:00, and no deliverable targets `sonar-build`. | checked | refutes | `doc/development/README.adoc:163-169`, `:402-403`, `:483-484` |
| L1-3 | Hypothesis "2:50 healthy, 3:39 are Vitest time-outs" is refuted by the plan's own re-measure; the spec said to re-measure first and the plan did. | checked | refutes (the premise) | `doc/development/README.adoc:264-266` |
| L1-4 | Hypothesis "Web Mock's 48 s is mostly not its tests" is refuted: about 55 s, Surefire 43-44 s of it. | checked | refutes (the premise) | `doc/development/README.adoc:267-268` |

Persisted (Step 2b / Step 4 mapping, producer `quality-improvements/analyze`, `--checked-at 6cb175e`): claim 6 and claim
7 of the spec's `## Claim Labels` as `contradicted`, `rescoped: no`. L1-1 and L1-2 name no `## Claim Labels` claim
(they are Done-when and target conditions), so they persist no verdict.

**Layer 1 verdict:** findings — 4 (L1-1 major, L1-2 minor, L1-3 and L1-4 premises the plan itself refuted)

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `doc/development/README.adoc` | the re-measure commands | the Targets table keeps baseline columns only and still says the PR-path target is "not reached while native integration tests run on every pull request" (`:163-169`), which lever (a) made stale in the same landing | checked |
| 2 | `.mvn/maven.config:1`, `web-app/pom.xml:190`, `web-e2e/pom.xml:125-130` | none by reading (a build) | `web-e2e/pom.xml` is outside the spec's Expected Surface, explained by deliverable 2 | checked / not_shown_by_reading |
| 3 | `web-app/vite.config.ts:126` | the suite itself | none | checked |
| 4 | `integration-tests.yml:24`, `build-native-if-needed.sh:35` | the lane log, readable only after the first merge-queue run | `build-native-if-needed.sh` outside the Expected Surface, explained | checked |
| 5 | `integration-tests.yml:8-11` | none | `integration-tests/README.adoc:8-9` still says CI runs the profile "on pull requests" — not updated by the landing | checked |
| 6 | `configuration.test.ts:64-68` and the two other test files | the three test files | none | checked |

Not borne out by the repository: the narrative's "local `verify` faster than at base" (README has the 3:15 baseline and
the `-T 1C` full runs 3:30 / 3:15, so no measured full-run saving; the head figure may be in the PR body, which this
analysis does not read) — `not shown by reading`.

**Layer 2 verdict:** findings — 2 (both minor: stale Targets row, stale `integration-tests/README.adoc:8-9`); not shown by reading — 1

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| none confirmed | — | — | — | — |

**Layer 3 not shown by reading:**
- L3-1: `-T 1C` in `.mvn/maven.config:1` applies to every build — the quality gate (`-Ppre-commit` rewrites files), CI, the
  nested native build and any IDE or build-server run. Plugin thread-safety is not shown by reading; the README itself
  shows no measured full-run gain (`:296-302`). What only a run could show: a flake or a race in a parallel run.
- L3-2: the new limit `testTimeout: 15_000` (`vite.config.ts:126`) has a 1.76× margin over the slowest test (7.5-8.5 s),
  while the README records a 1.7× slowdown of the whole suite on a loaded machine. The two 200-row `editors.test.ts`
  tests, and coverage runs, can still time out under load. The three green head runs show no flake.
- L3-3: the `check-npm-install` lock-file skip (`web-app/pom.xml:190`) is documented to miss three cases (a change
  within Ant's 1 s leeway, in-tree edits of `node_modules`, a `node_modules` from another OS or CPU; `-Dskip.npm=false`
  forces the reinstall). Whether npm writes `.package-lock.json` after `package-lock.json` in every flow is not shown.

Checked clean: the lane still runs the failsafe ITs and keeps its `merge_group`, `push` and `workflow_dispatch`
triggers (`integration-tests.yml:8-24`); no property skips tests in the default `verify`, `quality-gate` or
`module-tests` (`pom.xml:60-72`, `:139-142`, `maven.test.skip` defaults to `false`); no assertion was removed or
weakened in the three test files (the leaf's one narrowing: the helpers no longer check that a label is unique over the
form, they read the first match inside the holder); `NativeRegistrationTest` still runs in the Application's own
`maven.yml` build on every pull request (the review concern is settled by the leaf's reading, `not re-read` here).

**Layer 3 verdict:** not shown by reading — 3; no confirmed defect (nothing to report to the operator as a defect)

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | Never add a dependency without owner approval | conforms | no dependency or extension; `maven-antrun-plugin` 3.2.0 is new to `web-e2e` and already used in `web-app` |
| AGENTS.md | `.github/project.yml` only with owner approval; never change `release.current-version` | conforms | neither is in the 14 files |
| AGENTS.md | Build and test only through the canonical commands | conforms | the README re-measure commands use the wrapper |
| AGENTS.md | License header on every source file | conforms | `build-native-if-needed.sh` lines 1-12; `.mvn/maven.config` is a one-line config |
| CLAUDE.md | A statement about an external product cites its source | conforms | URLs in the poms and the README (not fetched here) |
| AGENTS.md | At most 100 files per PR | conforms | 14 files |
| spec | Pinned reusable workflows unchanged | conforms | `@a7e76c8` (v0.46.0) unchanged |
| spec | No test-file edit in deliverable 3; test files only in 6; no assertion removed | conforms | three `*.test.ts` files, query swaps only |
| AGENTS.md | Documentation consistent with the code | deviates | `integration-tests/README.adoc:8-9` still says "on pull requests" |

## Metrics and Anomalies

- Tokens: 20,575,925 (the landing's `total_tokens`).
- Duration: 26,991 s wall clock (about 7.5 h), from `2026-11-30T10:32:30Z` to the merge at `17:53:25Z`.
- Anomalies: 10 `candidate-lesson` messages (filed as lessons, see the epic's Decisions); the first execute builds ran in
  process on a loaded machine (`resolved=in_process`), the tier of `verify` and `quality-gate` stayed orchestrator-tier
  after the orchestrator had run them, and the phase transition was refused twice with `execute_commits_unrecorded`;
  a review finding about `NativeRegistrationTest` was first accepted, then overruled, and was correct.

## Routing and Merge Behavior

- Review: CodeRabbit (check state `NEUTRAL`) and Sourcery (approved). Re-read at 2026-11-30T19:20Z with
  `runbook_lane review-gate --pr-number 73`: `unresolved_review_threads: 0`, `review_body_findings_total: 4`,
  `review_body_findings_handled: 0`. The landing reports all three as `unknown`, so there is no number to contradict;
  the landing's own text says 13 distinct findings over two triage rounds, all dispositioned. The counts differ in
  population (the gate counts four body findings, the run counts thirteen findings) and `handled: 0` is **not
  re-verified**: the dispositions live in the run's progress file, which this analysis did not read. Not recorded as a
  difference.
- CI/merge: merged through the merge queue as a squash (merge commit `315a123`); every check `SUCCESS` or `SKIPPED`
  (`ci checks status --pr-number 73`: `build (25)` 196 s, `build (27)` 236 s, `sonar-build` 299 s,
  `quarkus-alignment` 95 s). No integration lane ran on the pull request, by design (lever (a)).
- Sonar: the landing says `sonar_open_new_issues=0` (issues only, hotspots not counted). `sonar-build` is green on the
  PR. The count itself was not re-read from the provider in this run.
- Numeric targets: the narrative's "4:59 min against under 5:00 min, one CI run" is borne out by `sonar-build` at 299 s
  in that run; it is the longest job of that run and an unchanged job whose baseline median is 5:58 min
  (`README.adoc:402-403`), so the figure is a single-run reading and not a result of the plan's levers. The Vitest and
  local `verify` targets are not reached, as the narrative says.
- Surface collision: none observed. PLAN-06's deliverable 6 edited three test files that PLAN-01 and PLAN-02 (parked at
  the time, running again now) share by branch; the parked plans rebase over it on resume.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-06 --status shipped`
- [x] row `pr` stamped — `#73`
- [x] row `landing` stamped — `landings/PLAN-06.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-06-build-pipeline-duration` (already set at launch)
- [x] epic.md narrative reconciled (queue annotation, Open Defect for the incomplete landing, Watches)
- [x] Open Defect: landing `-011` incomplete (three required keys `unknown`)
- [x] Watches opened: `integration-tests/README.adoc:8-9` stale; the first merge-queue run of the lane is the proof of
      Done-when 3; the `-T 1C` and `testTimeout: 15_000` risks of L3-1 and L3-2
- [x] resume anchor updated in `resume_anchor.md`
- [x] `queue-view.md` regenerated

## Follow-Ups

- `integration-tests/README.adoc:8-9` says the lane runs "on pull requests": a one-line repository doc edit, left to the
  next plan that touches `integration-tests/` or to a hand edit (an orchestrator never edits repository source). Watch.
- The Targets table in `doc/development/README.adoc:156-170` has no head column and one stale sentence (`:167-169`).
  Same route. Watch.
- Done-when 3 (the lane's log shows no upstream tests) is proved only by the first `merge_group` run of the lane after
  #73; read `integration-tests / test` in the merge-queue run of the next pull request and record it. Watch.
- Owner point 164 is settled by this plan (`doc/concepts/web-app.adoc`, `rest-api.adoc` § Decided with the completion);
  PR #74 (`6cb175e`, "restore the JaCoCo branch ratio of the Application module") addresses the inherited red
  `verify -Pcoverage` the landing names; it was not re-run here.
- Ten candidate lessons: filed as lessons `2026-11-30-19-001` to `-010` (the `lessons` verb routes them out).
