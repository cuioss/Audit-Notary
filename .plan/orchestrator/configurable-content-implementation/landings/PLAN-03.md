# Landing Analysis: PLAN-03 — The incidents follow the contract

epic: configurable-content-implementation
workstream: WS-06
pr: #247, merged through the merge queue as `78c4f04b` on 2026-12-26 (00:36:59Z), 55 files, 1952 lines added, 206 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-03-incidents-follow-the-contract-001.md`, checked against the merge commit, GitHub, CI and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The mock: `repository` on every row, the states of a year | shipped | every row of `incidents-year-*.json`; `IncidentsTest.java:537`, `:561` |
| 2. The web app reads the repository | shipped | `repositoryOf` is gone; `IncidentsView.svelte:143-155`, `IncidentSheet.svelte:150`, `:167` |
| 3. The years column | shipped | `YearsColumn.svelte:35-39`, three wordings in both languages |
| 4. The tests | shipped | `lens.test.ts`, `new.test.ts:136`, the end-to-end test in `incidents-release.spec.js` |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L3-1 at `IncidentsView.svelte` and `model.ts` in `78c4f04b`. The rest is the leaf's.
- **Verdict:** layer 1 sound with one omission; layer 2 complete; layer 3 two minors. No blocker, no major. By reading only.

### Layer 1 — Specified

The three claims hold. L1-1 (minor, repaired by the run): the spec did not name the member `year` of the create request, without which a report of the year before is listed under the year of today. L1-2 (info): the spec's rule for matching events causes L3-1.

### Layer 2 — Implemented

Every deliverable and every "Done when" is met. Info: `incidents.years.none.body` still speaks of "the repository of the year".

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `IncidentsView.svelte:245-250`, `model.ts:72-83` | a past year with reports in two repositories; someone else saves one in the repository no loaded list names | the counts of that year stay stale until the next read; `document-saved` and `document-transitioned` carry no `kind` | minor |
| L3-2 | `ReleaseFlow.svelte:224`, `AssessmentSheet.svelte:60`, `stepUp.ts:225-236` | the view is left while a request runs that then asks for a step-up | the browser leaves for the identity provider; older than this change (the leaf's reading, whether the views block leaving was not read) | minor |

Info: a re-read that blocks an open form of a new incident removes the form and its text without asking; a year without a repository that holds incidents lets every event read the lists again.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Conventions | no dependency, register before use, no history, terms, both languages | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | reviews at four heads, the last at `0175fcf`; 3 of 3 threads resolved |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 4 of 4 |
| CI at `78c4f04b` | Maven Build, Integration Tests, Scorecard and E2E Sweeps succeeded on `main`; default 1086 and sweeps 1304 passed (run 51871867072, read by the leaf) |
| Sonar | 0 issues and 0 hotspots, read by the leaf after the merge |
| Tokens | unknown; not reported by the lane |

- `review-gate` counted 0 findings in the review bodies; the run counted 11.
- `main` moved nine times while the gates ran, each time with a new round of them.
- `configuration.test.ts` (*asks last, keeps the edit across the detour*) passed its limit of 15 s under load.

## Reconciliation Actions

- Row `queue/PLAN-03.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: the watch on slow web tests, the watch on step-up after leaving a view.

## Follow-Ups

- L3-1 stays in this record. L3-2 is a watch: it belongs to Token Sheriff's step-up (ADR-0004).
