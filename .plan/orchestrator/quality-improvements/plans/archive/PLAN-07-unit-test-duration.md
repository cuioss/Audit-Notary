# PLAN-07: Unit test duration — the slowest Vitest files without the waits

> **SUPERSEDED 2026-11-30 — do NOT launch.** Merged into `PLAN-06-build-pipeline-duration.md` as its deliverable 6, on
> the operator's decision; the queue row is `superseded`. This file is kept as the record of the original cut.

epic: quality-improvements
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-07-unit-test-duration.md` and is queued as one row file, `queue/PLAN-07.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

The Web App's Vitest suite is the largest part of a local build (about 60 s of the Web App module's 1:33 min on
2026-11-29, up from 18 s on 2026-11-26, with ~60 % of it in the tests themselves). The test files wait in real time:
374 `waitFor(` calls, a global `testTimeout` of 20 s (`web-app/vite.config.ts`), real-time draft delays (1.2 s in the
documents lens). Once the view plans (PLAN-03, PLAN-04) and the forms plan (PLAN-05) have changed these tests, and
PLAN-06 has tuned the runner, make the slowest files fast without weakening what they assert.

This plan answers the owner's point 164 (`doc/concepts/web-app.adoc` § Decided with the completion: "a higher limit or
smaller files for the two heavy tests") with neither a higher limit nor a split for its own sake: the heavy files
stop waiting in real time and the limit comes down. Where the PR settles it, it updates point 164's entry in
`doc/concepts/web-app.adoc` and `doc/specification/rest-api.adoc` § Decided with the completion.

## Deliverables

1. **The slowest files, measured and fixed.**
   - Measure per file and per test at the plan's base (`vitest run --reporter=json` or the verbose reporter's slow
     list) and take the files that make up the top 80 % of the test time; the 2026-11-29 runs named
     `views/configuration/configuration.test.ts` and `views/threats/editors.test.ts` first.
   - Per file, remove waiting in real time: fake timers for debounce and draft delays (`vi.useFakeTimers` with
     `advanceTimersByTimeAsync`), `await tick()` / a resolved promise where a `waitFor` only waits for one render,
     fixtures read once per file instead of once per test, and no reliance on the 20 s timeout.
   - Every assertion stays; a test that cannot be made fast without losing what it checks stays as it is and is named
     in the PR body with its time.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **The default timeout back to normal.**
   - Lower `testTimeout` in `web-app/vite.config.ts` to the value the fixed suite needs (Vitest's default of 5 s if it
     holds), so a hanging test fails fast instead of costing 20 s each.
   - Record the new suite time in the *Build duration* section PLAN-06 added to `doc/development/README.adoc`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Done when:
- The PR body has the per-file before/after table of every file changed, and the suite's total `Duration` at base and
  head, each the median of three local runs.
- The suite passes three times in a row at the head with the lowered `testTimeout`.
- No assertion was removed (the PR body lists every test whose body changed, and each still checks what it checked).
- The quality gate passes (canonical commands of `CLAUDE.md`).
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).

## Standing Constraints

- No new dependency (npm or Maven) without the owner's approval.
- Tests keep testing behaviour the person sees; a speed-up never replaces a rendered check with an implementation
  detail.
- No pull request changes more than 100 files (owner's rule); if the slow files exceed it, ship stacked PRs by lens.
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: 374 `waitFor(` calls in the Web App's tests — read at `web-app/src` § `waitFor(` in `*.test.ts`
  (2026-11-29)
- OBSERVED: `testTimeout: 20_000` — read at `web-app/vite.config.ts` § `test:`
- OBSERVED: the Vitest `Duration` grew from 18 s (2026-11-26, `.plan/temp/verify-ui.log`) to about 60 s
  (2026-11-29, `.plan/temp/verify.log`)
- HYPOTHESIS: the two files that timed out on 2026-11-29 (`views/configuration/configuration.test.ts`,
  `views/threats/editors.test.ts`) are also the slowest when they pass — confirm/refute by deliverable 1's
  measurement at the plan's base (verify-at-outline)
- HYPOTHESIS: the documents lens's 1.2 s draft delay runs in real time in its tests — confirm/refute at
  `web-app/src/lib/views/documents/` tests § `setTimeout` / fake timers (verify-at-outline)
- Verify-first clause: before scoping, re-measure at the plan's base commit; the file list comes from that measurement,
  not from this spec.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/`
- OBSERVED: `web-app/src/lib/forms/`
- OBSERVED: `web-app/src/lib/components/`
- OBSERVED: `web-app/vite.config.ts`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/concepts/web-app.adoc` (point 164)
- OBSERVED: `doc/specification/rest-api.adoc` (point 164)

## Dependencies and Sequencing

- Depends on: PLAN-03, PLAN-04, PLAN-05 (they change the tests of the views and the forms kit), PLAN-06 (runner
  configuration and the *Build duration* section)
- Overlaps with: every plan that changes `*.test.ts` under `web-app/src/lib/` — all sequenced before it by the
  dependencies above; PLAN-01 and PLAN-02 land before PLAN-03 and PLAN-04 start.
- Overlaps with: PLAN-04 on `doc/specification/rest-api.adoc` (a different section) — sequenced by the dependency.
- Adjacent to: `web-app/src/setupTests.ts` (PLAN-06).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-07-unit-test-duration.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
