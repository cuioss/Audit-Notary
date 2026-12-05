# History

## PLAN-01 and PLAN-04 — the PR-size watch (retired 2026-12-05)

- The PR-size rule (≤ 100 files) for PLAN-01 and PLAN-04 — re-check each landing's file count. [decided 2026-11-29:
  stands until the landings of PLAN-01 and PLAN-04 — see Decisions, handle-open watches] [2026-12-03: PLAN-01 changed
  156 unique files and shipped as four stacked PRs (78, 72, 39, 18), three of them by hand outside finalize, which ships one
  PR per plan branch; one merged with an unresolved thread and an open Sonar issue. PLAN-03 and PLAN-04 now state the PR
  grouping at outline and carry the duties of a hand-shipped slice. Re-check PLAN-04's count at its landing.] [RETIRED 2026-12-05 on a positive account: PLAN-01 shipped as #82, #84, #86, #87 (78, 72, 39, 18 files), PLAN-04 as #96 and #98 (4 and 63), re-read with `gh pr view`; PLAN-03 60, PLAN-05 15, PLAN-10 7; PLAN-11 carries the cap as a Standing Constraint — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-01 to PLAN-05, PLAN-10 — the CodeRabbit rate-limit watch (retired 2026-12-05)

- CodeRabbit, the required reviewer of a plan-marshall merge, was often rate-limited or skipping in the bootstrap
  (report of 2026-11-30) — check at the landings of PLAN-01 and PLAN-02 whether it held either merge up. [2026-12-03:
  CodeRabbit reviewed #81 (three rounds) and #82, #84, #86, #87; PLAN-01's note: a bot with a one-review-per-hour allowance
  reviews the new head an hour after a review-fix commit (lesson `2026-12-03-15-004`). Neither merge was held up beyond that;
  retire after PLAN-03 and PLAN-04. 2026-12-03, PLAN-10: it DID hold a merge up. CodeRabbit's account-scoped quota notice kept #85
  waiting about five hours (four armed waits, the same notice for every window after the second, 57 percent of the plan's tokens
  in 6-finalize), until the operator closed #85 and opened #88 on the same head; the quota did not reset, and the findings of #85
  came back as foreign unanswered findings at the barrier (lessons `2026-12-03-17-002`, `-003`, `-004`). PLAN-05, 03 and 04 are
  exposed to the same account quota; keep this Watch until they land. 2026-12-04, PLAN-05 (#93, beside PLAN-03): no quota stop; CodeRabbit reviewed with no actionable comment, but its
  in-place edited summary reopened a triaged finding twice at the barrier and the plan's own status comment was ingested as a finding (lessons `2026-12-04-07-002`, `-003`).] [RETIRED 2026-12-05 on a positive account: no quota stop after PLAN-10; `gh api pulls/N/reviews` lists CodeRabbit reviews on #93, on #94 (`4dd6aaf`, `18d9def`, and an in-thread reply on the final head `6f8ef5c` at 13:37, merged 13:43; the PLAN-03 landing's "never reviewed the final head" was wrong and is corrected) and on #98 (`8aac15a`, `988b22a`, `d339842`) — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-06 — Done-when 3, the integration lane runs no upstream tests (retired 2026-12-05)

- PLAN-06 landing (2026-11-30): Done-when 3 (the integration lane runs no upstream tests, Vitest, lint or type check)
  is shown only by the first merge-queue run of `integration-tests / test` after #73, since pull requests no longer run
  the lane. Read it in the merge-queue run of the next pull request and record it here; closes when recorded. [RETIRED 2026-12-05 on a positive account: the merge-queue run 47512150433 of #98 ran `verify -Pintegration-tests -pl integration-tests -am -Dskip.surefire=true -Dskip.npm.test=true -Dskip.lint=true -Dskip.typecheck=true`, its only npm step is `npm run build`, no Vitest, lint or type check ran, and its 27 failsafe tests passed (success) — Decisions 2026-12-05 (cleanup and handle-open)]

## PLAN-08 — the first E2E Sweeps run on main (retired 2026-12-05)

- E2E Sweeps first run on `main` (2026-12-01, run 46702737918 on `5c35a99`, sweeps target): not finished when PLAN-08 was
  reconciled. CLOSED 2026-12-01: the run ended `completed/success` (the job fails on a finding, so the sweeps are clean on `5c35a99`); `sweep-result.json` itself not read by the orchestrator. Later findings go through `/e2e-sweep-findings`. [RETIRED 2026-12-05 on a positive account: run 46702737918 `completed/success` at `5c35a99` (re-read with `gh run view`). The LATER runs are red: see Open Defects, the red sweep — Decisions 2026-12-05 (cleanup and handle-open)]
