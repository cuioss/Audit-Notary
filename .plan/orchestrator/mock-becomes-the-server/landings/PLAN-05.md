# Landing Analysis: PLAN-05 — The checks on `main` cover the application and the test server

epic: mock-becomes-the-server
workstream: WS-01
pr: #307 (https://github.com/cuioss/Audit-Notary/pull/307), merged as `227c1ce5`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-05-checks-on-main-cover-the-server-001.md`, after its claims were checked against git, the pull request, the
> result files of CI and the merged documents.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The release guard | shipped-as-specified | `.claude/skills/release/SKILL.md:93-94` and the passages around it; `doc/development/releasing.adoc:31`. Repeated by the orchestrator: `197c0082..177ffe22` lists 43 files, 16 of `audit-notary` and 4 of `test-server` |
| 2. The other two skills | shipped-as-specified | `land-spec/SKILL.md:554`, `e2e-sweep-findings/SKILL.md:3,10,62` |
| 3. `/land-spec` reads the native integration tests | shipped-modified | `land-spec/SKILL.md`, _After the merge_ 3; it also reads the job `integration-tests / config`, which the spec does not name. Repeated: `failure` for run 52417970636, `skipped` for 52490781015 |
| 4. The pages that repeat it | shipped-as-specified | the second grep of the spec finds `doc/specification/rest-api.adoc:9607` only |

The merge commit `227c1ce5` (first parent `50529e2c`, 2026-12-29T11:52:53Z) changes the ten files of the declared surface
and no other.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read the points named below before
writing them here. The reading is by reading only: no build, no test run, no write.

- **Dispatch:** one read-only leaf per landing — reason: the skills are runbooks an agent executes, so their commands and cross references are read as code.
- **Verdict:** layer 1 clean; layer 2 findings (info); layer 3 findings — no blocker and no major on any layer.

Re-read by the orchestrator at `227c1ce5`: L2-1, L3-1, L3-2, L3-3 and the conformance deviation. The premises of layer 1 were
checked by the orchestrator itself.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | the six paths are those the workflow starts for; `integration-tests.yml` runs on `merge_group`, on push to `main` and by hand | checked | confirms | `.github/workflows/e2e-sweeps.yml`, `on.push.paths`; `.github/workflows/integration-tests.yml`, `on` |
| L1-2 | "The validation reports nothing" cannot be met as written: the pages carry older findings on `main`. The run compared the counts, which did not grow | not_shown_by_reading | none | the message of the lane; not repeated |

**Layer 1 verdict:** clean

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 to 4 | the table above | none: documents and skills; the greps and the two commands of the Done-whens stand in for one | none unexplained; L2-2 | checked |

- L2-1 (info): the head comment of `e2e-sweeps.yml` (lines 1 to 3) still says "every merge on main that touches the web code". The spec allowed no change of a workflow.
- L2-2 (info): the message counts nine places that hold the six paths; there are ten files, some with more than one.

**Layer 2 verdict:** findings — 2

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `land-spec/SKILL.md:597-598` | the native tests hang and the job reaches its limit of 45 minutes, which shows as `cancelled` (line 536 of the same skill) | the landing reports a missing result; nothing asks whether the change caused it. A cancelled `config` job counts as a failure, a cancelled `test` job as missing | minor |
| L3-2 | `land-spec/SKILL.md:600-604` | a failure outside the tests (a download, a container, the `config` job) | the step asks for "the test, its error", which does not exist; step 2 has the case of a broken run, step 3 has none | minor |
| L3-3 | `land-spec/SKILL.md:63-66` | — | the section on the tools lists the runs that are read with `gh run`: the Release run and `e2e-sweeps.yml`. The run of `integration-tests.yml` is missing | minor |

**Layer 3 not shown by reading:** the behaviour of the reusable workflow for a failed `config` job.

**Layer 3 verdict:** findings — 3

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md, Project | a statement about an external product cites its source | deviates (minor) | `testing.adoc:91-95` and `doc/development/README.adoc:285-288` state how the reusable workflow treats a change of documents and cite nothing; observed in runs 52490781015 and 52515067555 |
| AGENTS.md | no history in the documents; naming; releases; _Git Workflow_ 6 | conforms | the diff |
| The spec | no source, workflow, POM or `project.yml`; no rule weakened | conforms | the ten files |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L3-1, L3-2, L3-3 | minor | `.claude/skills/land-spec/SKILL.md:597`, `:600`, `:63` |
| the missing citation | minor | `doc/specification/testing.adoc:91`, `doc/development/README.adoc:285` |
| L2-1, L2-2 | info | `.github/workflows/e2e-sweeps.yml:2` |

## Metrics and Anomalies

- Tokens: `unknown`; the harness measured none, so the landing check reports the message as incomplete in that one key.
- Duration: started and merged on 2026-12-29 (11:54Z), landing sent 12:33Z after the end-to-end run.
- Anomalies: `web-e2e/README.adoc` started both end-to-end targets, about 45 minutes of CI for a page, and cancelled the run of #306.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed `f7bb6f35` with two findings, one taken (`adfc9146`), one declined with a reason it accepted. Re-read on
  2026-12-29: `unresolved_review_threads` 0, `review_body_findings_total` 0, `review_body_findings_handled` 0, as the landing says.
- CI/merge: `build / conclusion` green; merged through the merge queue.
- End-to-end at the merge commit, run 52515067151, read from both result files: default `passed` (1103 of 1103), sweeps `passed` (1314 of 1314).
- Native integration tests at the merge commit, run 52515067555: `skipped`, the tests did not run (documents only). They passed at `50529e2c` (52508763165), and at `951e752f` (52526569146).
- Halt-answer provenance: none.
- Sonar: not analysed; `build / sonar-build` was skipped.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` reconciled: the queue annotations, the defect and the watch that this plan closes, `total_tokens`
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default`.

- **Whether a release also asks for the native integration tests** — a watch and a question to the owner: Step 0 of the release runbook names them nowhere.
- **The minors** — kept here, no spec.
