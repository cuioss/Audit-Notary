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

- In scope: the poms, `.mvn/`, the Vitest runner configuration and the test files' waiting, the repository's own
  workflow files, and — only with the owner's approval — `.github/project.yml`.
- Out of scope: the reusable workflows of `cuioss/cuioss-organization` (an issue there, not a change from here); new
  build dependencies or extensions without the owner's approval.

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-06-build-pipeline-duration | staged | Baseline and targets, the Maven reactor, the Vitest runner, the integration lane, the CI levers the operator picks, and (deliverable 6) the slowest Vitest files without real-time waits and the default timeout back to normal |
| PLAN-07-unit-test-duration | superseded | Merged into PLAN-06 deliverable 6 on 2026-11-30; row and spec archived |

## Sequencing and Surface Notes

- PLAN-06 depends on nothing. Deliverables 1 to 5 share no declared file with PLAN-01 to PLAN-05; deliverable 6 edits
  test files that the parked PLAN-01 and PLAN-02 and the later PLAN-03 to PLAN-05 also change, so PLAN-06 runs first
  and the others rebase onto it or start after it.
