# PLAN-18: A Vitest test that runs longer than 7.5 s shows in the CI log

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-18-vitest-slow-tests.md` and is queued as one row file, `queue/PLAN-18.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-06, handle-open item 6, proposal 2): "make the 7.5 s part of the `forms/` trigger
> readable in CI".

## Objective

The trigger for a `forms/` plan (the epic Watch 'Residual (PLAN-09)') reads: stage one when the rights test, or any test,
times out or runs above 7.5 s in a CI run, or in a run at a load of 40 or more. The timeout half is visible (the limit is
`testTimeout: 15_000` in `web-app/vite.config.ts:132`, and a timeout fails the build). The 7.5 s half is not: the CI log of
#112 (run `47681440977`, job `build / build (25)`) shows the file total of `configuration.test.ts` (58 tests, 25,582 ms) and
the summary (`Test Files 138 passed`), and no per-test duration. This plan makes a test above 7.5 s appear in the CI log of
the Vitest run, with its file and duration, so that the trigger can be read without a local run.

## Deliverables

1. **The Vitest run reports a slow test in the log.**
   - `web-app/vite.config.ts`, the `test` block: set the Vitest option that marks a test as slow to 7_500 ms (candidate:
     `slowTestThreshold: 7_500`) so that the reporter that runs in CI prints each such test with its duration. The
     comment next to it says what it is for (the `forms/` trigger of the epic is not named in the repository; the comment
     says: a test that needs more than half of `testTimeout` is a query or a drawing to make cheap, not a limit to
     raise — the sentence the file already carries).
   - If the default reporter prints the duration only in a TTY, or does not print it for a passing test in CI, the plan
     picks the smallest change that makes it appear in a non-TTY log (a reporter option or the `verbose` reporter for the CI
     script `test:ci` only, never for `npm test`) and states which in the PR body. It adds no dependency and writes no
     custom reporter; if that is the only way, the plan stops and reports.
   - Verified by a throwaway test in `.plan/temp/` (not committed) that sleeps 8 s in a copy of the config, run the way CI
     runs Vitest (`npm run test:ci`, output piped to a file so that it is not a TTY): the log names the test and its duration.
     The throwaway test is deleted before the commit.
   - Done when (holds at the merge commit): the threshold is set in the one config; a pass of `npm run test:ci` on the real
     suite prints no new line for any real test (no test is above 7.5 s on this machine) and fails no test; the diff touches no
     test and no source file.
   - Skills: none
   - Persona: implementer
2. **The one document that talks about slow Vitest files says where to read it.**
   - `doc/development/README.adoc`, § _The slowest Vitest files_ (around line 364): one sentence that a test above 7.5 s is
     named in the CI log of the Vitest step (what to search for, taken from the throwaway run), and that the limit of the
     config is 15 s. The sentence cites the Vitest documentation page it was checked against (`slowTestThreshold`).
   - Done when: the page agrees with the config and the log line the plan observed (listed in the PR body); the AsciiDoc
     validation and link check of `pm-documents:ref-asciidoc` report no new finding on the file.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- The plan changes `web-app/vite.config.ts` and `doc/development/README.adoc`, nothing else: no test, no source, no
  dependency, NOT `.github/project.yml`, no workflow, no change to `testTimeout`, to the coverage thresholds or to the
  include list.
- Load the documentation skills BEFORE the doc edit (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`). Every statement about Vitest keeps the
  documentation page it was checked against.
- One pull request, under 100 files (the plan changes two). Branch `chore/vitest-slow-tests`. The commit trailer is the one the
  lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the operator's rule of 2026-12-06, handle-open item 3):** the review bots stay on (no `skip-bot-review`).
  Every CodeRabbit comment is answered and resolved as `AGENTS.md` (Git Workflow, step 5) says; a review-body finding is
  disposed through the lane's `review-gate --disposition`. When `review-gate` answers `merge_allowed: true` with
  `all_handled`, `coderabbit` has reviewed THE MERGING HEAD (read at the provider, not an exemption), the checks are green and
  no thread is open, the plan hands the pull request to the merge queue itself (`gh pr merge --squash`, the queue merges) and
  stops at `MERGED`. If CodeRabbit has not reviewed the head, the plan STOPS and reports it. A comment the plan is not sure
  about (not 100 %) is NOT guessed. The plan never touches `release.current-version`, never enables auto-merge any other way and
  never merges a second pull request.

## Claim Labels

- OBSERVED: `web-app/vite.config.ts:122-134` has the `test` block with `testTimeout: 15_000` and no `slowTestThreshold` or
  `reporters` (read 2026-12-06 at `8c9e8d2`).
  - verdict: corroborated | checked_at: fd0e7593710632429a4b5571fd0a5abf07a85a2f | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff 8c9e8d2 fd0e759 touches only doc/development/*; web-app/vite.config.ts unchanged, so its test block still has testTimeout 15_000 and no slowTestThreshold or reporters
- OBSERVED: `web-app/package.json:17-19` runs `vitest run` for `test` and `test:ci` (read 2026-12-06).
  - verdict: corroborated | checked_at: fd0e7593710632429a4b5571fd0a5abf07a85a2f | by: quality-improvements/analyze | rescoped: n/a | evidence: web-app/package.json unchanged by fd0e759 (diff lists two doc files); test and test:ci still run vitest run
- OBSERVED: the CI log of run `47681440977`, job `build / build (25)`, holds `configuration.test.ts (58 tests) 25582ms`, the
  line `Test Files  138 passed (138)` and no per-test duration, and no "timed out" line (`ci checks logs --scope full --match`,
  2026-12-06).
  - verdict: corroborated | checked_at: fd0e7593710632429a4b5571fd0a5abf07a85a2f | by: quality-improvements/analyze | rescoped: n/a | evidence: a CI log read, not a file: run 47681440977 job 'build / build (25)' read 2026-12-06; unaffected by fd0e759
- OBSERVED: `doc/development/README.adoc:364` is the heading `The slowest Vitest files` (read 2026-12-06).
  - verdict: corroborated | checked_at: fd0e7593710632429a4b5571fd0a5abf07a85a2f | by: quality-improvements/analyze | rescoped: n/a | evidence: doc/development/README.adoc at origin/main (fd0e759) still has '=== The slowest Vitest files' at line 364 (git show origin/main:doc/development/README.adoc)
- HYPOTHESIS: Vitest's `slowTestThreshold` option marks a test slower than the threshold and the default reporter prints its
  duration in a non-TTY log — confirm/refute against the Vitest documentation (config `slowTestThreshold`, reporters) and by the
  throwaway run (verify-at-outline; the installed version is the one in `web-app/package-lock.json`, `vitest` ^5.0.4 in
  `package.json`).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: doc/development/README.adoc at 013b5e7:422-429 already states that the default reporter printed the time of each test above the 300 ms default in the CI logs of run 46702738076; web-app/package.json:17-19 test and test:ci are 'vitest run'; the plan's throwaway run (8003 ms line) is its own observation, not re-run

## Expected Surface

- OBSERVED: `web-app/vite.config.ts`
- OBSERVED: `doc/development/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none in files with PLAN-15 to PLAN-17. PLAN-13 landed a record under `doc/development/` and may have appended to `doc/development/README.adoc`: the plan reads the file as it is on `main` at outline.
- Adjacent to: the `forms/` code, the rights test and `testTimeout`, which stay untouched; the trigger itself stays in the epic ledger.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-18-vitest-slow-tests.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
