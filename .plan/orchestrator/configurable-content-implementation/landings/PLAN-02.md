# Landing Analysis: PLAN-02 — The server answers an unhandled exception itself and never logs a query string

epic: configurable-content-implementation
workstream: WS-02
pr: #238, merged through the merge queue as `4fe2140e` on 2026-12-24 (16:13:50Z), 17 files

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-opus-5-6`, effort not named). Written by the
> `analyze` verb from the inbox message `rb-02-no-query-string-in-a-log-001.md`, checked against the merge commit, GitHub, CI,
> Sonar, the progress file and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The handler | shipped, wider than asked | `web/FailureHandler.java`: one failure route on the application router and one on the management router; `LoggedFailure` keeps types and stack traces and drops the texts; record `AUDIT-NOTARY-202` with its row in `LogMessages.adoc` |
| 2. The test that no log line holds a query string | shipped, wider than asked | `QueryStringLogTest` with the root logger at `DEBUG` and a probe; the control `QuarkusErrorHandlerLogTest` runs without the handler and finds the marker. Eight logger categories stay at `INFO` in `application.properties` |
| 3. The page states what is built | shipped | `data-protection.adoc:274-290`, the row `500 UNEXPECTED` in `rest-api.adoc`, `web-app.adoc`, `audit-notary/README.adoc` |

## Three-Layer Analysis

- **Dispatch:** one read-only `execution-context-level-3` leaf, because every landing is read by its own leaf. The orchestrator re-read
  L3-1 to L3-4 at their lines, L3-1 in the bytecode of token-sheriff-client 0.9.10 and L3-3 in the source of Vert.x Web 5.2.3. The infos below L3-4 are the leaf's.
- **Verdict:** layer 1 clean (one hypothesis refuted); layer 2 clean; layer 3 findings: one major beside the change, two minors, infos. By reading only: no
  build, no test run.

### Layer 1 — Specified

The hypothesis "a second mechanism is needed outside REST" is refuted: Quarkus REST hands an exception no mapper takes to the routing context, so one
failure route per router is enough. Both observed claims hold. The estimate of 10 files was low (17), and each file is explained.

### Layer 2 — Implemented

Each deliverable traces to code and to a test that can fail. **Not shown by reading:** the handler in the native image. The 27 native
integration tests passed locally and in the merge queue, and none of them makes a request fail.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `LoginService.java:215`, in Token Sheriff's `IssValidator` | a login callback whose `iss` is not the provider's | the library writes the `iss` value, sanitized, into a `WARN` record. The sender chooses the value, and the web app never puts a name there. Older than this change | minor |
| L3-2 | `FailureHandler.java:102` | the client has gone, then the application fails with an unrelated `IOException` (a full disk) | taken for a closed connection: one `DEBUG` line without type or stack, so nothing at the default level. No endpoint of today was seen to do it | minor |
| L3-3 | `FailureHandler.java:59` | `GET /api/v1/x%zz` | the match of a route throws, no failure route runs: a bare 400 and Vert.x's own `ERROR`. No query leaks. The landing says that no route can cause this; the gate's `/api/v1/*` can | info |
| L3-4 | HTTP server metrics, not in the diff | a request without a matched template: 401 at the gate, a page of the web app, a reset | the tag `uri` at `/q/metrics` holds the address **with its query string**; `suppress4xx-errors` is `false` by default. Read in Quarkus 4.0.2.1 (`HttpCommonTags.uri`, `HttpRequestMetric`), not run | major, latent: no request with a name in its query is on the server yet |

Further infos: a request without `Host` and an exhausted worker pool each give an `ERROR` with a stack; an `UncheckedIOException` around a closed connection
is logged at `ERROR`; no test sends `HEAD`.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | a comment on an external product cites its source | deviates, minor | `FailureHandler.java:55` and `:96`; `application.properties:16-17` names versions and no address; `data-protection.adoc:286` cites the logging guide only |
| `AGENTS.md`, Conventions | no dependency, `project.yml` untouched, ADR-0004 files unchanged, no history | conforms | the merge stat |
| `AGENTS.md` step 6 | `coderabbit` reviewed, no open thread | conforms | one review at `6ff57f67`, one thread resolved, its body finding answered in a comment |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 3 of 3 |
| CI at `4fe2140e` | Maven Build, Integration Tests and Scorecard succeeded; the merge group as well |
| Sonar | 0 open findings, 0 hotspots to review, re-read at the provider |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |

- **`review-gate` counted 0 findings in the review bodies and there was 1** (CodeRabbit, _Architecture Findings_). The run found and handled it by hand.
- Commit `1f758765` was seen by no reviewer; `AGENTS.md` step 6 allows it.
- The run used Opus 5.6, not Fable as the hand-off says.
- `verify -Ppre-commit` ended once as `timeout` at its learned bound of 381 s while other builds ran.

## Reconciliation Actions

- Row `queue/PLAN-02.json`: `running` to `shipped`, stamped with `pr` and `landing`, archived with its spec.
- `epic.md`: the defect of the error handler closed; the metrics defect added and given to PLAN-04; the watch on `review-gate` updated.
- PLAN-04: deliverable 6 (L3-4), `LogMessages.adoc` in the surface, the order of the edits beside PLAN-01.

## Follow-Ups

Routing by the plan profile `default`, _Handling leftovers_:

- L3-4: deliverable 6 of PLAN-04, on the owner's word of 2026-12-24.
- L3-1, L3-2, L3-3, the uncited comments and the infos stay in this record.
