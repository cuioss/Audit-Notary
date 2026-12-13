# PLAN-16: The default end-to-end target runs after every merge on main, beside the sweeps, without gating

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-16-e2e-default-on-push.md` and is queued as one row file, `queue/PLAN-16.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-06, handle-open item 4, proposal 1): "run the default target in CI after every
> merge on main that touches the web code, non-gating, so that its flake rate builds up; decide a merge-queue or nightly
> lane from that data".

## Objective

The default end-to-end target (`-Pe2e`: every test outside the two sweeps, about 2,240 tests) runs in no CI job unless
someone dispatches it by hand: one dispatched run exists (run `47640014364`, 19 min 10 s, success), and one run says
nothing about flakiness. This plan adds the default target to the push trigger of `.github/workflows/e2e-sweeps.yml`, in its
own job beside the sweeps, so that every merge to `main` that touches the web code produces one run of it and the flake rate
accumulates without anyone dispatching. The run gates nothing, and it must not change what the sweeps job, the badge, the
`/e2e-sweep-findings` skill or the release runbook read.

## Deliverables

1. **The workflow runs the default target on a push, as a job that cannot turn the run red.**
   - `.github/workflows/e2e-sweeps.yml`: on a push the matrix is `["default","sweeps"]` instead of `["sweeps"]`; a manual
     run keeps following its `target` input as it does today.
   - The default job on a push does not fail the workflow run: the job carries `continue-on-error` for exactly the
     combination of a push and the target `default`, so the run's conclusion, the latest commit status of `main` and the
     badge in the root `README.md` stay those of the sweeps job. The job itself still ends red when its result says
     `failed` or `infrastructure_error` (the existing last step is not weakened), so a flake is visible in the run's job list
     and in its summary. The manual `default` run keeps failing the run as before.
   - The default job on a push runs with `-Daudit-notary.e2e.maxFailures=0`, as the sweeps do, so that each run lists every
     failing test and `counts.flaky` of its `sweep-result.json` is complete; the manual default run keeps the limit of
     `run-shards.js`.
   - The artifact of a push of the default target is `e2e-sweeps-default` (the existing pattern `e2e-sweeps-<target>`); the
     artifact `e2e-sweeps-sweeps` of the sweeps job, its name, its content and the step that writes it are NOT changed: the
     two project skills read it by name.
   - The header comment of the workflow is rewritten where it says that a push runs the sweeps only, and keeps saying that
     the workflow does not run on `pull_request`, `merge_group` or `schedule` and is no required check.
   - Done when (holds at the merge commit, read in the diff): the sweeps job's steps and artifact are unchanged except for
     the matrix entry; the two skills `.claude/skills/e2e-sweep-findings/SKILL.md` and `.claude/skills/release/SKILL.md`
     read `e2e-sweeps-sweeps` and the run's conclusion, and neither needs a change; `actionlint`, when the machine has it, or
     a read of the matrix expression and the `continue-on-error` expression against the GitHub Actions documentation reports
     no error; the workflow file is the only file outside documentation that changes.
   - Skills: none
   - Persona: implementer
2. **The documentation says where the default target runs and how to read its flake rate.**
   - `web-e2e/README.adoc`, _The sweeps in CI_: the first paragraph says that a push runs the default target too, in its own
     job that does not turn the run red, and that the manual start is unchanged; the paragraph "How to read a run" names the
     job `e2e (default)`, the artifact `e2e-sweeps-default` and `counts.flaky` of its `sweep-result.json` as the flake reading,
     and says that the badge and the latest status of `main` follow the sweeps job only.
   - `doc/specification/testing.adoc`, the End-to-end row of "Lanes" and the paragraph around line 62 ("never on a pull request
     and never as a required check"): the default target now also runs after a merge, non-gating. The rule that nothing gates
     stays true and stays stated.
   - Done when: both pages agree with the workflow (a statement-by-statement check, listed in the PR body: statement, where
     the workflow carries it); the AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on
     the two files.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- The plan changes `.github/workflows/e2e-sweeps.yml` and two documentation files, nothing else: no source, no test, no
  dependency, NOT `.github/project.yml`, no other workflow, no change to `web-e2e/scripts/sweep-report.js` or
  `playwright.config.js`. It adds no required check and no merge-queue or schedule trigger.
- The plan does NOT dispatch the workflow: the push of its own merge starts a run (the workflow file is in the `paths` filter),
  and the orchestrator reads that run afterwards.
- Load the documentation skills BEFORE the first documentation edit (`pm-documents:ref-documentation`,
  `pm-documents:ref-asciidoc`, `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`).
- Every statement about GitHub Actions behavior keeps the documentation page it was checked against (as a link in the
  AsciiDoc, as a comment in the workflow where the line relies on it); a claim that cannot be checked is dropped.
- One pull request, under 100 files (the plan changes three). Branch `chore/e2e-default-on-push`. The commit trailer is the one
  the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the operator's rule of 2026-12-06, handle-open item 3):** the review bots stay on (no `skip-bot-review`).
  Every CodeRabbit comment is answered and resolved as `AGENTS.md` (Git Workflow, step 5) says; a review-body finding is
  disposed through the lane's `review-gate --disposition`. When `review-gate` answers `merge_allowed: true` with
  `all_handled`, `coderabbit` has reviewed THE MERGING HEAD (read at the provider, not an exemption), the checks are green and
  no thread is open, the plan hands the pull request to the merge queue itself (`gh pr merge --squash`, the queue merges) and
  stops at `MERGED`. If CodeRabbit has not reviewed the head, the plan STOPS and reports it. A comment the plan is not sure
  about (not 100 %) is NOT guessed: the plan stops there and reports it. The plan never touches `release.current-version`,
  never enables auto-merge any other way and never merges a second pull request.

## Claim Labels

- OBSERVED: on a push the matrix is `["sweeps"]` and a manual run follows its `target` input (`.github/workflows/e2e-sweeps.yml`,
  the `strategy.matrix.target` expression; read 2026-12-06 at `8c9e8d2`).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat 8c9e8d2 adc70ff over .github, .claude/skills/e2e-sweep-findings, .claude/skills/release, web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte reads empty; the workflow's matrix is unchanged
- OBSERVED: `-Daudit-notary.e2e.maxFailures=0` is added only when `E2E_TARGET` is `sweeps`; the artifact is
  `e2e-sweeps-${{ matrix.target }}`; the last step ends the job red when `sweep-result.json` says `failed` or
  `infrastructure_error` or is missing (same file, read 2026-12-06).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat 8c9e8d2 adc70ff over .github, .claude/skills/e2e-sweep-findings, .claude/skills/release, web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte reads empty; maxFailures, artifact name and last step unchanged
- OBSERVED: the header of the workflow says it does not run on `pull_request`, `merge_group` or `schedule`, and
  `web-e2e/README.adoc` § _The sweeps in CI_ (line 96) and `doc/specification/testing.adoc` (around lines 62-64) repeat that
  (read 2026-12-06).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: workflow header unchanged (git diff --stat 8c9e8d2 adc70ff over .github, .claude/skills/e2e-sweep-findings, .claude/skills/release, web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte reads empty); web-e2e/README.adoc:101 and doc/specification/testing.adoc:70 at adc70ff still say it runs on no pull request and in no merge queue (line numbers moved from 96)
- OBSERVED: both project skills read the artifact `e2e-sweeps-sweeps` (`.claude/skills/e2e-sweep-findings/SKILL.md:58`,
  `.claude/skills/release/SKILL.md:92`) and the run list by `conclusion` (`SKILL.md:39-40`); neither reads the default target
  (read 2026-12-06).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat 8c9e8d2 adc70ff over .github, .claude/skills/e2e-sweep-findings, .claude/skills/release, web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte reads empty; both skills unchanged
- OBSERVED: the one dispatched default run is `47640014364`, job `e2e (default)`, success in 19 min 10 s, on `fad2563`
  (recorded in the epic Watch 'Playwright in CI', 2026-12-06).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: carried from the ledger Watch; run 47640014364 not re-read
- HYPOTHESIS: a job-level `continue-on-error` whose expression is `github.event_name == 'push' && matrix.target == 'default'`
  keeps the workflow run's conclusion green when only that job fails, and the `matrix` context is available in that
  expression — confirm/refute against the GitHub Docs page on `jobs.<job_id>.continue-on-error` and "Running variations of
  jobs in a workflow", § Handling failures (verify-at-outline; cite the page in the workflow comment). A refutation changes
  the mechanism (a separate job or workflow file), not the line: the badge stays the sweeps'.
  - verdict: unverifiable | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: the GitHub Docs page on continue-on-error with a matrix expression was not checked in this step; the plan settles it at outline
- HYPOTHESIS: `sweep-report.js --target=default` writes a `sweep-result.json` with `counts.flaky` for the default target as
  it does for the sweeps — confirm/refute at `web-e2e/scripts/sweep-report.js` and the dispatched run's artifact
  `e2e-sweeps-default` of run `47640014364` (verify-at-outline).
  - verdict: corroborated | checked_at: 05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea | by: quality-improvements/analyze | rescoped: n/a | evidence: web-e2e/scripts/sweep-report.js:196-200 counts status flaky into counts.flaky for every test, with no use of the target (the target is a label of the result, header :12); web-e2e/playwright.config.js:73 sets retries 1 when CI is set, so a flaky status can occur; read at 05b3bd1 by the orchestrator and the three-layer leaf
- HYPOTHESIS: the `concurrency` group (`cancel-in-progress: true`) cancels a default job that a newer merge replaces, so a
  burst of merges yields fewer default runs than merges — confirm/refute at the workflow's `concurrency` block; state the
  consequence in the README sentence if it holds (verify-at-outline).
  - verdict: corroborated | checked_at: adc70ff3c0fde4f6f327747a7e9b478874dac48f | by: quality-improvements/analyze | rescoped: n/a | evidence: git diff --stat 8c9e8d2 adc70ff over .github, .claude/skills/e2e-sweep-findings, .claude/skills/release, web-e2e/tests, web-e2e/playwright.config.js, web-e2e/scripts, tokens.css, AnswerScale.svelte reads empty; the concurrency block is unchanged

## Expected Surface

- OBSERVED: `.github/workflows/e2e-sweeps.yml`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `doc/specification/testing.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-15
- Overlaps with: PLAN-15 rewrites parts of `doc/specification/testing.adoc` and `web-e2e/README.adoc`; this plan runs after it lands and reads the lines it left. PLAN-13 (running) touches `doc/development/` only.
- Adjacent to: `.github/workflows/integration-tests.yml` and every other workflow, `web-e2e/scripts/sweep-report.js` and `web-e2e/playwright.config.js`, which stay untouched; the merge-queue or nightly lane is decided later from the flake reading this plan makes possible (the epic Watch 'Playwright in CI').

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-16-e2e-default-on-push.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
