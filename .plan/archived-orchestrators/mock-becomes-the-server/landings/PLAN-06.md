# Landing Analysis: PLAN-06 — The start of the test server, its answers list and the placement validation say what is true

epic: mock-becomes-the-server
workstream: WS-01
pr: #312 (https://github.com/cuioss/Audit-Notary/pull/312), merged as `1af61934`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-06-ratchet-and-placement-defects-001.md`, after its claims were checked against git, the pull request, the
> result files of CI and the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The start script | shipped-as-specified | `test-server/start.sh`, `prepare_launch` passes the host and the configuration directory; `scenario_reference` names a relative file from the directory of the caller; `test-server/README.adoc` states both |
| 2. The tests of the answers list and of the test server | shipped-as-specified | `AnswersTest.rowsAreTheRequestsOfTheSpecification`, `rowBehindAPlaceholder`, `rowWithAnAnchor`, `statusWithoutAdditions`; `AdditionsTest.addedMembersAreCarried`, `replacedOnPurpose`; exact status 502 and 200 in `TestServerTest`; two routes added to `NoTestServerTest` |
| 3. The placement validation | shipped-as-specified | `PlacementReader.missing` and `reserved`, `ConfigurationLoader.elementIds`, `LibraryRepositoryRules.KEY_AS_PATH`, with four tests |

The merge commit changes twelve files: the eleven of the declared surface and `config/RepositoryRules.java`, which the
message names (`Placement.hasDefaultPath()`).

## Three-Layer Analysis

- **Dispatch:** inline — reason: twelve files and 407 new lines, read whole by the orchestrator.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 clean for the change — no blocker, no major. The reading is by reading only, with one run of the refusal in `start.sh`.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 | the four hypotheses of the spec | checked | confirms | the message, each with a run or a line of the code |
| L1-2 | "the library names the first refusal only" | checked | corrects | no statement of the library behind it, so the comment dropped it, as the spec allows |

**Layer 1 verdict:** clean

### Layer 2 — Implemented

| Deliverable | Test that can fail | Unexplained file | Verdict |
|-------------|--------------------|------------------|---------|
| 1 | none; the runs of the message. The refusal for a directory with a `#` was repeated by the orchestrator: message and exit 2 | none | checked |
| 2 | the tests are the deliverable; four mutations of the message, each naming the test that failed | none | checked |
| 3 | `elementNamedLikeAMissingEntry`, `missingEntriesInTheOrderOfCategories`, `keyThatIsNoPath`, `placementsKeyAsPath` | none | checked |

- L2-1 (info): the start script still has no shell test, although `web-mock` and `web-app` have one each for their scripts. The spec did not ask for one.

**Layer 2 verdict:** clean

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 (older than the plan) | `test-server/start.sh` | standard output closed after the readiness line, as `\| head -1` does | the script hangs, the server stays up and the lock stays behind; named by the message, not repeated | minor |

**Layer 3 verdict:** clean for the change

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | a statement about an external product cites its source | conforms | the order of the configuration sources cites the Quarkus guide, in the script and in the README |
| AGENTS.md | nothing for tests in `audit-notary`; no history in the documents; no dependency | conforms | the diff |
| The spec | no code of violation, key or row added, removed or changed | conforms | the diff; `answers.txt` is not in it |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L3-1, the hang with a closed output | minor | `test-server/start.sh` |
| L2-1, no shell test of the script | info | `test-server/scripts/` |
| a scenario file below a directory with a `#` is refused; lifting it needs `ScenarioRegistry` of `web-mock` | info | `test-server/start.sh`, `scenario_reference` |

## Metrics and Anomalies

- Tokens: `unknown`; the harness measured none, so the landing check reports the message as incomplete in that one key.
- Duration: merged 2026-12-29T16:45Z, landing sent 17:37Z after the end-to-end run.
- Anomalies: the review of gate 2 read a commit that did not compile; the mutation run found it after 23 minutes in the queue.

## Routing and Merge Behavior

- Review: CodeRabbit reviewed `c784c683`; all five threads are resolved. It checked the fixes in the threads, and no full review saw `7484a2bc` and `d914cbc7`. Sourcery did not review.
- CI/merge: the checks passed on Java 25 and 27; merged through the merge queue.
- End-to-end at the merge commit, run 52568657513, read from both result files: default `passed` (1104 of 1104), sweeps `passed` (1318 of 1318), none flaky.
- Native integration tests at the merge commit, run 52568658202: the job `integration-tests / test` is `success`.
- Halt-answer provenance: none.
- Sonar: 0 open findings and the quality gate `OK`, as the message says; the check `build / sonar-build` passed.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` reconciled: both defects this plan closes moved to `history.md`, the queue annotation, `total_tokens`
- [x] resume anchor updated, `queue-view.md` regenerated
- [x] message archived, then the row and the spec archived

## Follow-Ups

Routed by the profile `default`.

- **The minors** — kept here, no spec. The next plan that changes `test-server/start.sh` takes the hang.
