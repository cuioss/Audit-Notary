envelope_version=1
sender_type=plan
sender_id=rb-16-e2e-default-on-push
epic=quality-improvements
kind=landing
created=2026-12-07T08:04:30Z
revision=1
amended=2026-12-07T08:29:47Z

```landing-facts
schema=landing-facts/1
plan_id=rb-16-e2e-default-on-push
epic=quality-improvements
pr=#117
merge_state=merged
cleanup_owed=false
deliverables_total=2
deliverables_done=2
total_tokens=unknown
harness=claude
model=unknown
effort=unknown
plugin_version=0.1.2248
executor_version=0.1.2248
steps=setup:done,implement:done,build-gate:done,self-review:budget-exhausted,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=n/a
step.sonar-roundtrip.open_issue_rules=n/a
```

Revision of `rb-16-e2e-default-on-push-001`: the first message said `merge_state=open`; the plan has since merged. It also stated that CodeRabbit's refusal notice carried no wait time; that was wrong, the notice said "More included reviews will be available in 23 minutes" (my wait read had truncated it).

guard: present (the resolve result says a guard is installed); `.plan/temp/guard.log` does not exist, so the log records no line for this run. That is not a statement that every rule was kept (see Rule check).

**Merged:** PR #117, merge commit `05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea`, head `d9c0ca5`, through the merge queue (`settle: merged`; the merge_group run 47779908854 was still in progress when the settle read ended, the PR state was `merged`). The main checkout is at the merge commit.

## Deliverables

- **D1, workflow** (commit `6341a53`): met. Test: none (a workflow file); order `none`; no failing run exists or is cited. Evidence is a read of the matrix and `continue-on-error` expressions against the GitHub Actions documentation, the diff (matrix, job-level `continue-on-error`, `maxFailures` condition and header comment are the only changes; the artifact step and the last step are untouched) and both skills (`e2e-sweep-findings/SKILL.md:58`, `release/SKILL.md:92` read `e2e-sweeps-sweeps`). `actionlint` was not run. The shared "Run the target" step text changed by the spec's own third bullet (the `maxFailures` condition); the sweeps job's behaviour is unchanged. Per-head runs: `verify -Ppre-commit` (the quality gate) green at `790b4d0`, 1167 tests, no pre-commit rewrite; `module-tests` green at `d7d1f9b` and at `d9c0ca5` (the merged head); no separate `test-compile` run was made (the gate run's log reports `analyses examined: compile, lint, test`).
- **D2, documentation** (commits `790b4d0`, `d7d1f9b`, `d9c0ca5`): met. Order `none`. `asciidoc validate` reports on both pages exactly the findings `main` has (4 and 2 header errors, 6 and 6 list warnings, only their line numbers moved); `verify-links` reports 0 broken links (15 valid in `testing.adoc`, none in the README). Logs: `.plan/temp/rb-16-e2e-default-on-push/links-readme.md`, `links-testing.md`. The statement-by-statement table is in the PR body. Beyond the spec's list, the _Budgets_ bullet of `web-e2e/README.adoc` ("on CI the default target runs only by hand") would have become false and is updated.
- The PR body's **Test evidence** section is where a later reader checks the order once the branch is gone.

## Personas and skills

D1: `persona-implementer`, skills: none named. D2: `persona-documenter`, `pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`, `pm-documents:ref-narrative-styles` (the last by the Standing Constraints). Review and triage: `persona-code-reviewer`. skills added: none.

## Hypotheses

- `continue-on-error` with a matrix expression keeps the run green and `matrix` is available there: **confirmed** against the docs (contexts availability table row `jobs.<job_id>.continue-on-error` lists `matrix`; workflow syntax: "Prevents a workflow run from failing when a job fails"). The docs do not say how such a job is drawn in the job list, so spec D1's "visible in the run's job list" is not claimed anywhere.
- `sweep-report.js --target=default` writes `counts.flaky`: **confirmed**, `web-e2e/scripts/sweep-report.js:158-199, 330` (target-agnostic). `counts.flaky` is only a number; flaky tests are not in `failures[]`.
- `concurrency` with `cancel-in-progress: true` cancels a replaced run: **confirmed**, `.github/workflows/e2e-sweeps.yml` concurrency block and the docs page "Control the concurrency of workflows and jobs"; the group is workflow name and ref, so a manual start on `main` also replaces a running push run. The README states it.

## Findings

Self-review (two rounds, one sub-agent, `persona-code-reviewer`):
1. major: `doc/development/README.adoc` (lines about 846-847, and the CI table row for `e2e-sweeps.yml` at about 146-165) is now false or stale. **Open, outside the plan's write boundary, not edited.**
2. minor: `.claude/skills/e2e-sweep-findings/SKILL.md` lines 18-19 and 27 name only `e2e-sweeps-sweeps` / `target: sweeps` on a push. **Open, outside the boundary (the plan says the skills need no change; functionally true).**
3. minor: the badge claim had no link: fixed in `d7d1f9b` (status-badge page, read).
4. nit: legacy matrix URL in the workflow comment: left (the page was read at that URL).
5. nit: "see below" twice: fixed in `d7d1f9b`.
6. nit: placement of the flake paragraph: left.
7. nit: name of the last step: left (the spec forbids touching it).

`self-review` is reported as `budget-exhausted` only because `clear` is not allowed while findings 1 and 2 are open; the loop did not hit its round limit.

PR review (all seven threads replied and resolved; `review-gate --required-reviewer coderabbit` on the merge head `d9c0ca5`: `merge_allowed: true`, `all_handled`, 0 threads, 0 body findings):
- coderabbit inline (README: flaky tests are not in `failures[]`): fixed, `d9c0ca5`.
- sourcery x2 (concurrency cancels active runs / manual runs drop merge samples): not changed, the block predates the plan and the plan documents the consequence; `d9c0ca5` names the manual start.
- sourcery x2 (90-minute timeout): not changed, predates the plan; the reference default run took 19 min 10 s.
- sourcery x2 (`doc/development/README.adoc`): valid, outside the boundary; follow-up.

## Reviewers

- **coderabbit (required):** reviewed `d7d1f9b` at 07:22Z (1 minor finding, handled). The fix `d9c0ca5` (README only) is newer. Re-triggered at 07:54Z: refused, "Review rate limited ... available in 23 minutes". Re-triggered again at 08:17Z on the operator's instruction (below): **reviewed `d9c0ca5`**, no actionable comments, summary marker `kind=reviewed`, `coveredCommitId` `d9c0ca5` (read at the provider, in the walkthrough comment). The spec's rule that CodeRabbit must have reviewed the merging head was therefore met, not exempted by `review_complete_after_handling`.
- **sourcery (optional):** reviewed `d7d1f9b` (6 inline comments, 2 review bodies, all handled); its check on `d9c0ca5` shows success linked to the same review; no new comment was read after the last push.

## Operator questions

none asked (no question tool call was made). Free-text operator messages: "try again. if it fails again, sleep for 90 mins" (after the first landing message). It was followed as a re-trigger of CodeRabbit at 08:17Z, **23 minutes after the 07:54Z refusal, not 90**: the lane's quota policy says to re-trigger no sooner than 90 minutes after a refusal, and the operator's free text asked for the earlier retry; the refusal's own notice named 23 minutes. A free-text instruction is not a question-tool selection, so this is recorded as a rule bend made on the operator's word. The retry was answered with a review, so no 90-minute wait was needed (the lane forbids `sleep` in any case; the wait would have used `pr wait-for-comments`).

## Rule check

- `spec_source`: `ledger_worktree`; **`spec_differ: true`** (the main checkout's copy differs from the ledger worktree copy that was read; the copy not read was not looked at). `executor-skew`: `match` (0.1.2248 / 0.1.2248).
- Shell file operations of the run's own that the Shell rule says to do with file tools: one `ls` (resume check at the start), two `grep -n` (locating the sections in the two docs, and `flaky` in `sweep-report.js`), three `tail` and one `wc -l` on build logs / the guard log, two `date -u`. Each was read-class, none wrote. No refusal by the guard was seen. The sub-agent (self-review) used file tools and read-only `git -C <worktree>` calls only, as told, and reported no break.
- The retrigger timing above (23 minutes instead of 90) is the one rule bend.
- No `git stash/restore/rebase/force-push`, no base worktree was created (no Done-when uses a failing-at-sha clause), no `.plan/` write outside `.plan/temp/` and the ci body slots, no edit under `.plan/orchestrator/`.
- Mailbox: read four times (setup, before self-review, before the first landing, before the enqueue): `no_mailbox`, count 0 each time.
- Sub-agents: one self-review agent (resumed once for round 2); three `web-fetch` agents for documentation lookups (GitHub contexts / workflow syntax / matrix guide; concurrency; status badge). No restarts, no killed agents.

## Build server

Setup preflight `ready` (worktree). Builds: `daemon_longpoll`: 4 (quality-gate x2, module-tests x2). The first quality-gate hit the 330 s resolved bound (`timeout`, in the web-app lint step) and was re-submitted once with `--timeout 1800` and then passed in 349 s; both module-tests runs waited about 5 to 6 minutes in the daemon queue behind another job. No fallback to in-process, no launch fault, no killed job. `runtime_stamp_reason`: none returned; `model` and `effort` are `unknown` in the resolve result.

## Residue

- **Follow-up plan needed** for `doc/development/README.adoc` (the "default target only by hand" sentence and the CI table row; both now false on `main`) and optionally the two stale phrases in `.claude/skills/e2e-sweep-findings/SKILL.md`.
- The PR body is slightly stale: its concurrency row says "a newer push replaces a run" (the README says push or manual start), and its quality-gate line names `790b4d0` rather than the merged head.
- **The push of the merge commit `05b3bd1` starts the first E2E Sweeps run with both jobs** (the workflow file is in its `paths` filter). The orchestrator reads that run; the plan did not dispatch anything. Not read by the plan.
