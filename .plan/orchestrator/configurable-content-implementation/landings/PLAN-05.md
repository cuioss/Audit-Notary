# Landing Analysis: PLAN-05 — The rail, the phone bar, the palette and the go-to keys read one list from the configuration

epic: configurable-content-implementation
workstream: WS-03
pr: three parts through the merge queue: #271 as `9b6f84cf` (2026-12-26, 67 files), #274 as `9b12ec12` (2026-12-27, 74 files), #276 as `9cebf7fd` (2026-12-27, 100 files)

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-05-rail-from-the-configuration-001.md`, checked against the merge commits, GitHub, CI, SonarCloud and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The mock serves the rail | shipped | `Rail.java`; `rail` in every configuration that has content; the six states; `RailTest.java` |
| 2. The module registry | shipped in part | `modules/registry.ts`, `AppRouter.svelte`; no configuration view per module (L1-1) |
| 3. One list, four readers | shipped | `stores/rail.ts`, `AppShell.svelte` |
| 4. The tests | shipped, with small gaps (L2-1) | `rail.test.ts`, `shell.test.ts`, `rail.spec.js` |
| 5. The pages | shipped | L3-6 |
| 6. The failures of a lens | shipped | `reads/failures.svelte.ts`, `FailedReads.svelte`, `failedReads.test.ts` over the seven views |

Every line of _Done when_ is met.

## Three-Layer Analysis

- **Dispatch:** two read-only reviewers, one for the web app and one for the mock with the pages; the orchestrator confirmed L3-1 and L3-2 in the code.
- **Verdict:** no blocker, one major that matters before a release (L3-1). By reading only; no test was run again.

### Layer 1 — Specified

The five claims held. L1-1: deliverable 2 names a configuration view per module, which PLAN-08 builds; the pages say that it is not built.

### Layer 2 — Implemented

L2-1, info: no test enters the state `rail-icon-unknown`; `rail.spec.js` sends `configuration-applied` itself, so the event of the state `rail-reordered` is not covered; the palette and the keys have no test
in the failed state; no test has a newer read that fails before an older one succeeds.

### Layer 3 — Correct

| Id | Severity | Finding |
|----|----------|---------|
| L3-1 | **major, before a release** | The application does not answer `GET /api/v1/rail`. The web app it serves shows the fixed lenses only and, on every page, the notice that the navigation could not be read; *Try again* fails each time. The modules open by a typed address only. Before #276 the rail linked them, and the application does not answer their requests either. Stated by the run as residue |
| L3-2 | minor, not reachable yet | The shell adds a last group with the id `registers` (`Rail.java:83`, `rest-api.adoc`, the row). `ContentReader.groupId` accepts a configured group of that id, and `NavRail.svelte:114` keys by it: two equal keys, and Svelte refuses to draw (inferred). PLAN-07 lets an administrator name groups |
| L3-3 | minor, a decision of the run | A module that is switched off while its page is open takes the page away at once; input that is not saved is lost without a question (`AppRouter.svelte`, AUN-WEB-3) |
| L3-4 | minor | After `configuration-applied` a failed read of the rail is silent and is not repeated before the next read of the session (`rail.ts`); an older answer can then stand |
| L3-5 | minor | `client.ts`: when the logout fails after a parallel read got `401`, the held login is followed; when the person stays on the page, a `401` within 15 s is held and not replayed. Token Sheriff replaces it |
| L3-6 | minor | The row of `rest-api.adoc` does not name the read after a break of the event stream; `configurable-content.adoc:83` still names the removed entry *Documents* |
| L3-7 | info | No page gives the order of several elements that no group lists; `configuration.adoc:382` says that the groups `work` and `documents` always exist, and nothing checks it. A category that is switched off is titled by its id. In the collapsed rail an unknown icon leaves an empty target |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Conventions | no dependency, texts in both languages, terms | conforms | the merge diffs; the `pom.xml` change on `main` is #275 |
| `AGENTS.md`, Conventions | a stopgap names the module or requirement of Token Sheriff | R-1, minor | the comment in `client.ts` names the epic only |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | reviewed in each part; 6 of 6, 0 and 5 of 5 threads resolved; the findings in the review bodies answered in comments. The last heads were not reviewed in full, as the rule allows |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 6 of 6, the second in part |
| CI | Maven Build, Integration Tests and Scorecard succeeded at the three merge commits |
| E2E Sweeps | `9b6f84cf` and `9b12ec12`: default 1086 of 1086, sweeps 1304 of 1304; `9cebf7fd` (run 52054899853): default 1102 of 1102, sweeps 1310 of 1310; no flaky |
| Sonar | 0 open issues on each pull request |
| Flaky | `QueryStringLogTest.closedByClient(false)` failed in run 52012830891 (Java 27, #274): 1 record expected, 2 found. Not of this change |
| Tokens | unknown; not reported by the lane |

## Reconciliation Actions

- Row `queue/PLAN-05.json`: `running` to `shipped`, stamped, archived with its spec.
- `epic.md`: L3-1 is an open defect, L3-2 a watch; the small behaviours of the lenses close; the watches on signing out and on `closedByClient` are updated.
- PLAN-08 and PLAN-14 name `web-app/src/lib/modules/` as a folder that exists.

## Follow-Ups

- For the owner: L3-1 (when the server answers the rail), L3-2 (which plan reserves the id), L3-3 (whether to ask before the page goes), and a fix of `closedByClient`. The other findings stay in this record.
