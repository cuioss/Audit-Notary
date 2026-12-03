# WS-03: Build duration — fast local builds and a short CI critical path

epic: quality-improvements

> Charter document for one workstream — a coherent slice of the epic with its own goal
> and surface. Lives at `workstreams/WS-03-build-duration.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`. See
> `persona-plan-orchestrator/standards/orchestration-model.md` for the tier contract.

## Charter

Make the builds fast and keep them measurably fast: the local Maven build and the Web App's unit test loop, and the CI
checks a pull request and its merge-queue run wait for. Source: the operator's request of 2026-11-29 and the baseline
the orchestrator read the same day (local `clean verify` 2:50 min, doubled in three days; the CI critical path, the
native integration-test lane, 8.6–9.8 min per run, paid twice per landing). The workstream closes when the targets in
`doc/development/README.adoc` § *Build duration* are met or each miss is stated with its measured floor.

## Scope

- In scope (added 2026-11-30 with PLAN-08): the local full end-to-end run (`web-e2e`: Playwright configuration, global
  setup, ports, runner scripts; `web-mock/start.sh` and `stop.sh`), because CI never runs it and PLAN-06's figures do
  not cover it.
- In scope: the poms, `.mvn/`, the Vitest runner configuration and the test files' waiting, the repository's own
  workflow files, and — only with the owner's approval — `.github/project.yml`.
- Out of scope: the reusable workflows of `cuioss/cuioss-organization` (an issue there, not a change from here); new
  build dependencies or extensions without the owner's approval.

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-06-build-pipeline-duration | shipped | #73 (`315a123`, 2026-11-30); landing `landings/PLAN-06.md`; row and spec archived |
| PLAN-07-unit-test-duration | superseded | Merged into PLAN-06 deliverable 6 on 2026-11-30; row and spec archived |
| PLAN-08-e2e-duration | shipped | #78 (`5c35a99`, 2026-12-01); landing `landings/PLAN-08.md`; row and spec archived. Sharded local e2e run, sweeps as their own target, stop-early limit |
| PLAN-09-slow-tests-under-load | shipped | #79 (`9b57a17`, 2026-12-02); landing `landings/PLAN-09.md`; row and spec archived. 8 unit-test files made cheap, limit stays 15,000, two Playwright races fixed, one residual under load |
| PLAN-10-rights-test-under-load | staged | The rights test of `configuration.test.ts` and the slowest test of the suite made cheap under load; the cost found in the test, the component or the runner; the limit stays |

## Sequencing and Surface Notes

- PLAN-06 depends on nothing. Deliverables 1 to 5 share no declared file with PLAN-01 to PLAN-05; deliverable 6 edits
  test files that the parked PLAN-01 and PLAN-02 and the later PLAN-03 to PLAN-05 also change, so PLAN-06 runs first
  and the others rebase onto it or start after it.
- PLAN-08 depends on nothing and runs first while PLAN-01 and PLAN-02 are parked (2026-11-30); they and PLAN-03 to
  PLAN-05 start after it lands and rebase onto it. It shares only the directory `web-e2e/` with the view plans'
  HYPOTHESIS surfaces; the files are disjoint unless PLAN-08 splits the two generated Playwright matrices.
- PLAN-09 depends on nothing and runs before PLAN-01 to PLAN-05 (2026-12-01); it edits test files that PLAN-01/02 (parked, with open worktrees) and PLAN-03/04 also touch, so they rebase onto it.
- PLAN-10 depends on nothing (2026-12-02); it may change `forms/RowEditor.svelte` and `forms/TableField.svelte`, which the parked PLAN-01 also changes, so the operator decides at emit whether PLAN-01 and PLAN-02 resume before or after it.
