# Landing Analysis: PLAN-03 — The application answers the rail, the first area that leaves the mock

epic: mock-becomes-the-server
workstream: WS-01
pr: #335 (https://github.com/cuioss/Audit-Notary/pull/335), merged as `2178e919`, after its part 1, #332 (https://github.com/cuioss/Audit-Notary/pull/332), merged as `fdcb3314`

> Landing record for one shipped plan. Written by the `analyze` verb from the inbox message
> `rb-03-rail-from-the-server-001.md`, after its claims were checked against git, the pull requests, the runs of CI and
> the merged code.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The rail in the application | shipped-as-specified | `RailResource`, `RailService`, `AppliedContent`, `ConfiguredContent`, `DisplayDescriptor`; the row is `SPECIFIED` |
| 2. The reserved group | shipped-as-specified | `ContentReader` refuses `registers` with `RESERVED_ID` |
| 3. The seed for its states | shipped-as-specified | `test-server/configurations.yaml` names eight configurations; `POST /mock/configuration` chooses one without a restart |
| 4. The recorded answers | shipped-as-specified | `web-app/src/test/recorded/rail.json`, held by `RecordedAnswersTest`; `scenarioFetch.ts` and `rail-fixture.ts` read it |
| 5. The mock without the rail | shipped-as-specified | at `620bb440` no `"handler": "rail"` in `web-mock/src/main`, no `Rail.java`, no `data/rail*`, no `railAnswer` |
| 6. The pages | shipped-as-specified | `testing.adoc`, _How an Area Moves from the Scenarios to the Application_; the corrections owed by PLAN-01 and PLAN-02 in part 2 |

Part 1 changes 92 files, part 2 twelve pages.

## Three-Layer Analysis

- **Dispatch:** inline; the production code, the configurations, the recorder and all pages were read by the orchestrator, `RailServiceTest` in part.
- **Verdict:** layer 1 clean; layer 2 clean; layer 3 minors only. No blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Evidence |
|---------|-------|---------|----------|
| L1-1 | "Done when" 1: the web app of the integration tests shows the modules | met at the level of the request, by the owner's decision | `integration-tests` has no browser; `WebLoginIT.rail` and `railWithoutRights` read the answer, `rail.spec.js` the page |
| L1-2 | both hypotheses of the spec | confirmed | `category.yaml` holds the descriptor; the running test server takes another configuration |

### Layer 2 — Implemented

The checks of "Done when" were repeated at `620bb440` and pass. `answers.txt` holds 2 rows `application`, 4 `application with additions`, 95 `scripted` and 3 `test login`.

### Layer 3 — Correct

| Defect | Place | Effect | Severity |
|--------|-------|--------|----------|
| L3-1 | `configuration.adoc`, _The Rail_: "The groups `work` and `documents` always exist" | the validation does not enforce it; `RailService` puts an unlisted category into the first group, and into `registers` without any | minor: the page claims more than the code; PLAN-09 corrects it |
| L3-2 | ADR-0008, _Context_ and _Consequences_ | two passages still speak of rights per repository | minor, kept here |
| L3-3 | the list of the fixed lenses in `RailService` | held against the web app by tests only | minor, kept here |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict |
|-------------|------|---------|
| AGENTS.md | nothing for tests in `audit-notary` | conforms: `AppliedContent` is the seam that step 12 needs as well |
| ADR-0004 | no new capability for the login and the session | conforms |
| AGENTS.md | at most 100 files; no history in the documents; no dependency | conforms |

## Minors kept here (no deliverable)

- L3-2 and L3-3. The plan that builds the reading paths of ADR-0008 takes L3-2.
- The states `workshop#category-two` and `workshop#category-only-switched-off` need `@category-two` in an end-to-end test; no test uses them.
- The variants `long-name` and `icon-unknown` repeat the whole descriptor.
- A page under `web-e2e` in a pull request of documents starts the long end-to-end run (accepted, handle-open item 16).
- `TestServerTest.streamAfterTheEnd` failed once locally, and one local end-to-end run had two pages that stayed blank after the login; not seen in CI.
- Findings on the lane, for its own maintainers: `review-gate` keeps a thread in which the reviewer only declines to mark the finding as addressed; the quality gate rewrites `throws IOException` of a test; a finding of a review body can stand in a collapsed block; `--baseline-ref` counts an old list warning as new when its line changed.

## Metrics and Anomalies

- Tokens: `unknown`; the landing check reports the message as incomplete in that one key.
- Duration: #332 merged 2026-12-31T03:42Z, #335 04:38Z, landing sent 05:16Z.

## Routing and Merge Behavior

- Review: 15 threads of CodeRabbit on #332 and 4 on #335, all resolved.
- End-to-end on `main`: at `fdcb3314` (run 52895781356) default 1106 of 1106 in 1350 s, sweeps 1318 of 1318 in 1992 s; at `2178e919` (run 52902744972) the same counts in 1271 s and 1947 s. No flaky test.
- Native integration tests: `success` at `fdcb3314` (run 52895781759); `skipped` at `2178e919`, documents only; `success` at `620bb440` (run 52916851167).
- Sonar: 0 open findings at the head of #332; #335 is documents only.

## Reconciliation Actions

- [x] row `status` → `shipped`, `pr`, `landing` and `plan_marshall_plan_id` stamped
- [x] `epic.md` reconciled: the defect on the rail and the watch on the user's own name moved to `history.md`
- [x] WS-01 closed, WS-02 opened for step 4
- [x] message archived, then the row and the spec archived

## Follow-Ups

- **L3-1** — a sentence of PLAN-09.
- **Step 4** — cut: PLAN-08 and PLAN-09 are staged; the catalogs and the persons wait for one answer of the owner (`workstreams/WS-02-persons-and-catalogs.md`).
