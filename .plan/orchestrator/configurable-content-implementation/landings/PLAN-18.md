# Landing Analysis: PLAN-18 — The validation refuses what the library refuses

epic: configurable-content-implementation
workstream: WS-02
pr: #263, merged through the merge queue as `087865c8` on 2026-12-26 (01:32:45Z), 22 files, 832 lines added, 106 removed

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-18-validation-refuses-what-the-library-refuses-001.md`, checked against the merge commit, GitHub, CI, the library's source and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The refusals are violations | shipped | `LibraryRepositoryRules.java:42-95`, `PolicyReader.java:61-67`, `:108-116` |
| 2. The tests | shipped | `LibraryRepositoryRulesTest.java:286-292`, `EntryPointTest.java:58-76` |
| 3. The pages | shipped, with L3-2 | `rest-api.adoc:6803-6812`, `configuration.adoc:512-519` |
| 4. The slow web test | shipped; the test changed, not the view | `persons.test.ts:382-403` |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read L3-1, L3-2, L3-3 and R-1 at their lines. The rest is the leaf's.
- **Verdict:** layer 1 sound with one refuted hypothesis; layer 2 complete; layer 3 two minors and one rule minor. No blocker, no major. By reading only.

### Layer 1 — Specified

Five claims hold. The hypothesis (index 5) is refuted: `ArchitectureTest` keeps the library out of `config`. The run put the interface `RepositoryRules` into `config` and its implementation into `service`. L1-1 (info): the spec did not name the `file:` URL beside an HTTPS one, which was accepted as well.

### Layer 2 — Implemented

Every deliverable is met. Two "Done when" items were not measured by this analysis: the duration of the web test, and that the end-to-end refusals were seen failing before.
L2-1 (info): `rest-api.adoc:6806` promises `detail.with`; the server's `Violation` has no detail and names the first pointer in its text. No configuration endpoint exists that would answer it.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `FailureHandler.java:70-79`, `QueryStringLogTest.java:156` | a client resets the connection during an upload | the handler logs the closed connection once per call and has no guard. The leaf read in the Vert.x source that a reset calls it twice; the late second line then falls into the next test case. Not reproduced; older than this change (#238) | minor |
| L3-2 | `configuration.adoc:512-515` | — | names the relative path of a `file:` URL as part of the library's normalised form; Audit Notary makes that path absolute itself (`RepositoryService.java`, `libraryRemote`) | minor |

Info: `rest-api.adoc:6810` says "the first repository's" origin, the code compares with the first remote it can read. `file://localhost/srv/a.git` is read as the path `/localhost/srv/a.git`, and a bare `file:` as the working directory (leaf, older than this change).

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | a comment on external behaviour cites its source | R-1, minor | `RepositoryService.java:116`, `:171-174` name what the library, `URI.create` and `Path.of` do, without a source |
| `AGENTS.md`, Conventions | no dependency, no history, terms, Javadoc | conforms | the merge diff |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | reviews at `196d487` and `308246c`; 1 of 1 thread resolved |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 4 of 4 |
| CI at `087865c8` | Maven Build, Integration Tests, Scorecard and E2E Sweeps succeeded on `main` |
| Tokens | unknown; not reported by the lane |

- `review-gate` counted 0 findings in the review bodies; the run counted 3.
- `QueryStringLogTest.closedByClient` failed once in CI; L3-1 is the likely cause.

## Reconciliation Actions

- Row `queue/PLAN-18.json`: `running` to `shipped`, stamped, archived with its spec; WS-02 goes back to the archive.
- `epic.md`: the watch on `persons.test.ts` closes; the flaky test becomes a watch.

## Follow-Ups

- L3-1 is a watch. L3-2, L2-1 and R-1 stay in this record.
