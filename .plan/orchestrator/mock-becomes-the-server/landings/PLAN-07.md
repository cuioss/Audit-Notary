# Landing Analysis: PLAN-07 — A release asks for the native integration tests

epic: mock-becomes-the-server
workstream: WS-01
pr: #318 (https://github.com/cuioss/Audit-Notary/pull/318), merged as `c266a312`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-07-release-asks-for-the-integration-tests-001.md`, after its claims were checked against git, the pull request,
> the runs of CI and the merged text.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The release runbook | shipped-as-specified | `.claude/skills/release/SKILL.md`, Step 0, _The native integration tests_: one guarded block, the cases, the closing rule for both parts; Step 4, the guard of Path B, the report and _Critical rules_ name it |
| 2. The pages | shipped-as-specified | `AGENTS.md`, _Build_; `releasing.adoc`; `doc/development/README.adoc` (both rows, the paragraph on the sweeps, lever (a)); `testing.adoc`; the source of the reusable workflow is cited |
| 3. The gaps of `/land-spec` | shipped-as-specified | `references/ci-after-merge.md`: `cancelled` and a failure outside the tests are cases of their own; `land-spec/SKILL.md`, _Tooling_ |

The merge commit changes seven files, the seven of the declared surface.

## Three-Layer Analysis

- **Dispatch:** inline — reason: seven files and 219 new lines, read whole by the orchestrator.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 two minors — no blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 | a run by hand on a commit of documents skips the tests | read, not run | confirms | the message cites the README of `dorny/paths-filter` v4.0.3; no such run exists |
| L1-2 | the workflow counts `*.adoc`, `*.md` and `.plan/` as documents | checked by the lane | widens | its list is longer (`doc/**`, `.claude/**`, `.github/project.yml`, `.gitignore` and others); the runbook keeps the three patterns, as the spec says |

**Layer 1 verdict:** clean

### Layer 2 — Implemented

The orchestrator took the block out of the landed skill and ran it under bash, 2026-12-29:

| Case | Expected | Result |
|------|----------|--------|
| `main` at `c266a312` | pass, from an earlier run | status 0; run 52610792451 skipped, run 52605578737 of `e7ba1d75` `success` |
| `RELEASE_SHA=bdd8230e` | pass, from an earlier run | status 0; run 52526569146 of `951e752f` |
| `RELEASE_SHA=6fc56634 IT_RUN_ID=52526569146` | stop, a file that is no document | status 1; names the files |
| `IT_RUN_ID=52417970636` | stop, a failed run | status 1; `the native integration tests failed` |

**Layer 2 verdict:** clean

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `.claude/skills/release/SKILL.md`, Step 0 with Path B | the merge of a version-bump PR is on `main` and its release run failed; Path B is the recovery | the merge changed `.github/project.yml` only, so its run skipped the tests, and the block stops for a file that is no document until a later merge runs the tests | minor: it stops, it never lets a release through |
| L3-2 | the same place, Path A | every release by a version-bump PR | no run tests the merge commit before it publishes; the runbook says so and allows the two version lines only | minor; the end-to-end part had the same limit before |

The first release (`0.1.0`) meets neither: it is a dispatch of a commit of `main`, and `project.yml` declares the version already.

**Layer 3 verdict:** two minors

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | a statement about an external product cites its source | conforms | the GitHub documentation, `dorny/paths-filter` and the reusable workflow, each with its version |
| AGENTS.md | no history in the documents; no change of `.github/project.yml` | conforms | the diff |
| The spec | no workflow is changed, nothing is dispatched | conforms | the diff; the runs of `integration-tests.yml` on `main` are pushes |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L3-1 and L3-2 | minor | decided: `epic.md`, _Decisions_, handle-open items 20 and 21 |
| the head comment names the two end-to-end results only as the condition of a release; the spec forbade the file | info | `.github/workflows/e2e-sweeps.yml:8-9` |
| the block reads the last 40 push runs; more than 40 merges of documents in a row end in a stop | info | `.claude/skills/release/SKILL.md`, Step 0 |

## Metrics and Anomalies

- Tokens: `unknown`; the harness measured none, so the landing check reports the message as incomplete in that one key.
- Duration: merged 2026-12-29T20:47Z, landing sent 20:50Z.
- Anomalies: none.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed `72caf423`; all seven threads are resolved. It did not mark L3-2, which it raised as major, as addressed; the answer in the thread gives the reason. No reviewer read the two fix commits as a whole; the orchestrator read the merged text. Sourcery did not review.
- CI/merge: every check that applies passed; the build jobs were skipped for a change of documents; merged through the merge queue.
- End-to-end at the merge commit: none owed, no path of `e2e-sweeps.yml` changed.
- Native integration tests at the merge commit, run 52610792451: the job `integration-tests / test` is `skipped`, a change of documents only.
- Halt-answer provenance: none.
- Sonar: not run, documents only.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` reconciled: the watch on releases moved to `history.md`, the queue annotation, `total_tokens`
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default`.

- **L3-1** — a watch in `epic.md`: due before the second release, not before the first.
- **The minors** — kept here, no spec. The next plan that changes `e2e-sweeps.yml` takes its head comment.
