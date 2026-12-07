envelope_version=1
sender_type=plan
sender_id=rb-18-vitest-slow-tests
epic=quality-improvements
kind=landing
created=2026-12-07T06:06:18Z

```landing-facts
schema=landing-facts/1
plan_id=rb-18-vitest-slow-tests
epic=quality-improvements
pr=#116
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
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=n/a
step.sonar-roundtrip.open_issue_rules=n/a
```

guard: present

PR #116 (https://github.com/cuioss/Audit-Notary/pull/116) landed through the merge queue as merge commit
`adc70ff3c0fde4f6f327747a7e9b478874dac48f` (`settle: merged`, merge-group run 47760368446 green). The branch is
`chore/vitest-slow-tests`, the name the spec's Standing Constraints give; the lane would have derived
`chore/18-vitest-slow-tests`. Merge head: `3a18ccc`. The review-gate numbers above are from the read taken on that head
with `--required-reviewer coderabbit`.

## 1. Deliverables

All `order` fields below are `none`: both deliverables add or document a log line, so there is no fix to revert and no
failing run was captured. The PR body's **Test evidence** section carries the same lines for a reader after the branch
is gone.

- D1, "the threshold is set in the one config": met. Test: a throwaway test sleeping 8 s, run with
  `--reporter=default` and the output in a file; it printed `✓ throwaway slow test (8 s) 8003ms` under its file line and
  no line for the fast test (log `npm-2026-12-06-230213.log`). Throwaway deleted, never committed. Order: `none`.
  Commit `47ba468` (`web-app/vite.config.ts`, `slowTestThreshold: 7_500`); comment reworded in `6b8c2f2` and given its
  Vitest source in `f87a1b8`.
- D1, "a pass of `npm run test:ci` on the real suite prints no new line for any real test and fails no test": met. 138
  files, 3,500 tests passed in the worktree with `--reporter=default`, no per-test line (log
  `npm-2026-12-06-230421.log`); `main`'s unedited config printed a line for every test above 300 ms (log
  `npm-2026-12-06-230236.log`). Order: `none`.
- D1, "the diff touches no test and no source file": met. The diff lists `web-app/vite.config.ts` and
  `doc/development/README.adoc` only. Order: `none`.
- D2, "the page agrees with the config and the log line the plan observed": met. Commits `99ad3f8`, `57d8c9e` (rewrap),
  and the self-review and CodeRabbit corrections `7ec6456`, `9d97ca9`, `6b8c2f2`, `3a18ccc`. Order: `none`.
- D2, "AsciiDoc validation and link check report no new finding": met. `asciidoc validate` reports the same 2 errors
  and 11 warnings on the page before and after, at shifted lines (re-run at `3a18ccc`: unchanged); `verify-links`: 8
  links, 0 broken. Order: `none`.

Per-head build runs (`quality-gate`, `verify -Ppre-commit`, 1,167 tests, no file rewritten each time): `99ad3f8`
success; `6b8c2f2` success on the second attempt; `f87a1b8` success; `3a18ccc` success (245 s). No `module-tests` or
`test-compile` run: the quality gate is the project's single gate canonical.

## 2. Personas and skills

- Setup, build and review steps: `persona-plan-marshall-agent` base.
- D1: `persona-implementer`; skills: none named.
- D2: `persona-documenter`; skills `pm-documents:ref-asciidoc`, `pm-documents:ref-documentation`, plus
  `pm-documents:ref-narrative-styles` for the voice, as the Standing Constraints require.
- Skills added: `pm-documents:ref-narrative-styles`, reason: the project's AGENTS.md loads it for every documentation
  change.

## 3. Hypotheses

- Vitest's `slowTestThreshold` with the `default` reporter prints a test with its duration in a non-TTY log:
  confirmed (throwaway run above; the docs page https://vitest.dev/config/slowtestthreshold, read for Vitest 5.1.2,
  names neither the reporter nor the non-TTY behaviour, so the page cites the observation as Vitest 5.1.1).
  `web-app/vite.config.ts:138`.
- A file with a failed test lists its passing tests with their times (CodeRabbit's claim): confirmed by a second
  throwaway run on 2026-12-07 (a passing 502 ms test printed under the failed one; a passing file printed only its file
  line). Throwaway deleted, never committed. `doc/development/README.adoc` paragraph before the baseline heading.

## 4. Findings

- Self-review round 1: stale baseline text ("the config does not set it") — fixed in `7ec6456`; ambiguous search hint
  (test line against file line) — fixed in `7ec6456`; two LOW notes, no action.
- Self-review round 2: re-measure line and "Vitest prints one time per test" read as if CI still printed tests above
  300 ms — fixed in `9d97ca9`.
- Self-review round 3: nothing at MEDIUM or above; the code comment overclaimed — reworded in `6b8c2f2`; the module-tests
  re-measure line — fixed in `6b8c2f2`. Clear after three rounds.
- CI: `build / quarkus-alignment` failed once on `6b8c2f2` with HTTP 429 from repo1.maven.org (infrastructure, not the
  diff); `ci checks rerun --run-id 47717078938`, then green. All 15 checks green on `3a18ccc` (run 47759258896).
- Sourcery inline `PRRT_kwDOV1sVzM7AaDmd` (the `vite.config.ts` comment cites no Vitest source): fixed in `f87a1b8`,
  replied, resolved.
- CodeRabbit inline `PRRT_kwDOV1sVzM7Aej7l` (re-measure shorter local tests with the JSON reporter): fixed in
  `3a18ccc`, replied, resolved.
- CodeRabbit inline `PRRT_kwDOV1sVzM7Aej7s` (a failed file also prints its passing tests): fixed in `3a18ccc` after
  checking it, replied, resolved.
- CodeRabbit inline `PRRT_kwDOV1sVzM7Aej71` (the JSON command is a local run, not the CI timings): fixed in `3a18ccc`,
  replied, resolved.

## 5. Reviewers

| Reviewer | Outcome | Head reviewed | History |
|----------|---------|---------------|---------|
| coderabbit (required, `quota_limited`, `review_complete_after_handling`) | reviewed | `f87a1b8` (3 inline Minor findings, all handled) | `@coderabbitai review` at 2026-12-06T23:35Z on `6b8c2f2`: refused, review limit reached. Re-triggered at 2026-12-07T05:41Z on `f87a1b8` (about 6 h after the refusal, past the 90-minute rule): accepted, review finished 05:48Z. |
| sourcery (optional) | reviewed | `6b8c2f2` (APPROVED twice, one inline LOW finding); its check passed on `f87a1b8` and `3a18ccc` | `@sourcery-ai review` at 2026-12-06T23:35Z; re-reviews on push automatically. |

Standing review authorization: not used. CodeRabbit is `review_complete_after_handling`, so its review of `f87a1b8`,
with every finding fixed in `3a18ccc`, replied to and resolved, is the review at the merge head `3a18ccc`
(`review-gate --required-reviewer coderabbit`: `merge_allowed: true`, `all_handled`); no re-trigger was posted for
`3a18ccc`. Merge head `3a18ccc` was not itself reviewed by CodeRabbit; its delta from `f87a1b8` is
`doc/development/README.adoc` only.

## 6. Operator questions

None asked. Free-text operator messages: the invocation `/plan-marshall:runbook-lane plan=…PLAN-18-vitest-slow-tests.md`
and, after the run had stopped at the CodeRabbit quota, "try again". The run did not treat the second message as a
selection or as approval to bend a gate: it re-triggered CodeRabbit under the quota policy and merged only on
`merge_allowed: true`.

## 7. Rule check

- `guard: present`; `.plan/temp/guard.log` does not exist (read on 2026-12-07), so there is no guard refusal and no
  guard-log line for this run. A count taken from the guard log alone is labelled as such.
- Shell file operations this run issued after the resume (2026-12-07): `grep -n` on the lane text and on the worktree
  `README.adoc`/`package.json` to find line numbers and the cleanup commands, `grep -o` on the session transcript to
  recover the throwaway run's command, `ls` of `.plan/temp/` (one call, large output), `rm -r` of the throwaway
  directory `.plan/temp/throwaway-18/`, `date -u`, and `git status --porcelain`, `git fetch`, `git merge-base`,
  `git commit`, `git push` and `git worktree remove` on the worktree. Operations before the resume are recorded in the
  progress file, not re-audited here. No sub-agent was dispatched after the resume; no restart or re-dispatch.
- `spec_source: ledger_worktree`; no `spec_differ` marker.
- `executor-skew` verdict: `match` (executor 0.1.2248, lane text 0.1.2248).
- The branch name came from the spec, not from the lane's derivation (above).
- The npm build seam resolved a relative `--working-dir` against the main checkout, so the first suite run used the
  unedited config; it was re-run with an absolute path and the main checkout stayed clean.

## 8. Build server

- Preflight at setup: `ready`.
- Builds by mechanism: `daemon_longpoll` x5 (quality gate at `99ad3f8` job 8244bb98; at `6b8c2f2` job 2739d308 ended
  `timeout` at the 330 s bound and job e8fd0601 succeeded with `--timeout 900`; at `f87a1b8` job e5b2c93b; at `3a18ccc`
  job 888fb499); `in_process_fallback` x7 (every npm build, reason `env_or_working_dir_set`: the npm build is not
  daemon-routed when `--working-dir` is set — six at setup time, one throwaway run on 2026-12-07 that was a build run
  of the failed-file check).
- Fallback retried: none. `killed` jobs: none. The `timeout` job 2739d308 was a load-time bound, not a kill; the re-run
  has its own job above.
- No `runtime_stamp_reason` was returned; `model` and `effort` are `unknown` because the runtime-info seam did not name
  them.

## 9. Residue

None open. Two things for the reader: the default threshold is 300 ms, and the `default` reporter already printed every
test above it in CI, so this change makes 7.5 s the line to look for rather than surfacing a new one, at the price that
the times between 0.3 and 7.5 s no longer appear in the log (the page says where to read them). GitHub's push notice
also reported 4 Dependabot alerts on the default branch (1 critical, 2 high, 1 low), which are outside this plan and
untouched.
