envelope_version=1
sender_type=plan
sender_id=rb-20-dev-start-stop
epic=quality-improvements
kind=landing
created=2026-12-08T00:47:45Z

```landing-facts
schema=landing-facts/1
plan_id=rb-20-dev-start-stop
epic=quality-improvements
pr=#121
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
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

guard: none on this harness (unenforced)

Merged as `ffe10755f00423712e72f5f899dcd2cf34bbce7a` (squash, merge queue) from head `5173914017d909ad8507a2d910bd7638c32b7e24`.
The model and effort stamp is `unknown`: the re-run `resolve` at landing time returned `model: unknown` and `effort: unknown`.

## Deliverables

- **D1 `web-app/start.sh` + `stop.sh`** — met. Test: `web-app/scripts/dev-server.test.sh` (97 checks at the merged head). Order: `mutation-after`; the stop guard was loosened to the old pattern and the test failed with 12 FAIL lines (re-done after the review round, log `mutation-loose-guard.log` in the session scratchpad). A real run on ports 5199/5198 (npm → node Vite tree, stop of the whole tree, second stop "not running", port in use) is in the progress file. Commits on the branch (squashed in the merge): ce7ff5d, then bd68950, 53b1f5e, e102acc after review.
- **D2 interactive scenario menu with stop entry in `web-mock/start.sh`** — met. Menu in the sourced `web-mock/scripts/start-menu.sh`. Real-terminal run (pty): list of 6 entries + stop, first choice starts, later choice switches with `POST /mock/scenario`, invalid entries re-list, stop entry stops the mock and the dev server. Non-terminal path (`-s`, pipe, redirect) starts `workshop` without a menu. Order: `none` for the no-terminal path (no failing output captured). Commits: 4512104, then f8c7c62 and 5173914 after review.
- **D3 shell tests** — met. `web-mock/scripts/start-menu.test.sh` (93 checks at the merged head) and `web-app/scripts/dev-server.test.sh` (97). Order: `mutation-after` for both (stop guard loosened → 12 failures; menu normalisation of the web port removed → 1 failure; menu invalid-entry defaulting mutated → failures). No test-first commit (commit-order `none`). Commit 1d88f2f and the review commits above.
- **D4 documentation** — met. `web-mock/README.adoc`, `web-app/README.adoc`, `doc/development/README.adoc`. AsciiDoc validation totals equal the base (3/47, 4/12, 2/11 for web-mock, web-app and doc/development), verify-links 0 broken, docs review 0 issues. Order: `none`. Commit 50ed708, then the review-round README edits.

Per-head quality gates (`verify -Ppre-commit`, 1167 tests, nothing rewritten by pre-commit): 50ed708, 3b68442, bd68950-state, 53b1f5e, e102acc, f8c7c62, 5173914. No `module-tests` or `test-compile` run on its own; the gate covers compile, lint and test.

## Personas and skills

- D1, D2: `persona-implementer`, skills none named.
- D3: `persona-module-tester`, skills none named.
- D4: `persona-documenter`, `pm-documents:ref-asciidoc`, `pm-documents:ref-documentation`, plus `pm-documents:ref-narrative-styles` from the Standing Constraints.
- Self-review and review triage: `persona-code-reviewer`.

## Hypotheses

- D2: `POST /mock/scenario` takes `{"scenario":"<name>"}`, answers 200 with the state body, 404 `MOCK_UNKNOWN_SCENARIO`, 422 `MOCK_INVALID_SCENARIO`; a body without Content-Type is parsed as JSON — confirmed, `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java:657-680` (parseBody 753-767).
- D1: `npm run dev` is npm → `node <checkout>/web-app/node_modules/.bin/vite`, the `Local:` line carries the address, TERM to npm alone ends both — confirmed by a hand run on port 5199 (Vite 8.3.8, npm 11.20; Vite's `printServerUrls`, `web-app/node_modules/vite/dist/node/chunks/node.js:14796`).
- D1: no other script shadows the new ones — confirmed: `web-e2e/playwright.config.js:89` and `.claude/skills/execute-plan/scripts/e2e.sh:42` start Vite themselves; no web-app shell script existed.

## Findings

Self-review round 1 fixed in 3b68442 (vacuous pipe assertion, `-p 0`/already-running port, exact guard pattern, doc qualifications); round 2 clear.

Review comments (21 on the first head, 3 more later, all replied and resolved):

- Sourcery (13): stop guard too loose — fixed bd68950; stale PID blocks start — fixed bd68950; readiness timeout leaves the server running — not changed, the server is alive and recorded, the message names the stop command (reason stated); concurrent starts — not changed, not a supported flow (reason stated); menu stop with a nondefault web port — not changed, documented `AUDIT_NOTARY_WEB_PORT`/5173 (reason stated); unrelated listener reported ready — fixed bd68950; leading-zero ports — fixed bd68950; stop failures appear successful — fixed bd68950; lost response misreports state — fixed bd68950; listing descriptions not asserted — fixed bd68950; shell tests outside Maven/JUnit — not changed, the spec says no CI job runs them and none is added, and a wrapper needs a pom/dependency change (reason stated); test temp dirs under /tmp — fixed 53b1f5e; external-behaviour comments without citations — fixed bd68950, 53b1f5e.
- CodeRabbit (8 + 3): wait for the stand-in fixture tree — fixed bd68950, then the timeout path in e102acc; oversized port — fixed bd68950; leading-zero port — fixed bd68950, then `stop.sh` in e102acc, then the menu's web-port lookup in f8c7c62 (with the real function tested); verify ownership before reporting a running server — fixed bd68950; serialise startup per port — not changed (reason stated; CodeRabbit accepted it and added a learning); exact Vite argument match — fixed bd68950; trim primary.txt lines — fixed bd68950; mock without PID file — not changed, `start.sh` already refuses a busy port (CodeRabbit withdrew the finding); failed build started the previous mock from the menu (`set -e` is ignored under `||`) — fixed 5173914; test inherited `AUDIT_NOTARY_WEB_PORT` — fixed 5173914.
- Low findings left on purpose (self-review): a mock that dies after the first choice keeps reporting "did not answer"; `q`/Ctrl-D before the first choice in a background start ends the menu without starting.

## Reviewers

- CodeRabbit (required, quota-limited): reviewed the first head 3b68442 (22:38Z); rate limited at 22:55Z and again at 23:44Z; reviewed f8c7c62 at 23:40Z (2 findings); after the limit reset, `@coderabbitai review` at 00:32Z produced "No actionable comments" and its summary comment's `coveredCommitId` is `5173914017d909ad8507a2d910bd7638c32b7e24`, the merged head. Standing review authorization: the head reviewed equals the head merged.
- Sourcery (optional): reviewed 3b68442 (13 inline findings) and the later heads (check green); no finding open at merge.
- review-gate at the merge head: `merge_allowed: true`, reason `all_handled`, 0 unresolved threads, 0 body findings.

## Operator questions

None asked.

## Rule check

- guard: none on this harness (unenforced); no guard log read.
- Spec read: `spec_source: ledger_worktree`, no `spec_differ`. `executor-skew`: `match` (0.1.2248 / 0.1.2248).
- No Grep tool in this session; searches were done with bash `grep`.
- The shell calls ran as `cd <repo> && …` compound commands because the shell started in `web-mock`.
- A throwaway pty feeder used `sleep` between input lines for the real-terminal menu run; background waits used `until … sleep` loops to wait for CodeRabbit's rate-limit window.
- Review replies were written to the `ci-bodies` paths by a short Python driver (one prepare-comment, body write, thread-reply and resolve-thread per thread) instead of one tool call each; several file edits in the worktree were made with Python string replacement in a heredoc, and the mutation checks used `sed -i` on a copy that was restored from a saved original each time (git status clean afterwards).
- A scratch base copy of the three READMEs for the AsciiDoc comparison lives in the session scratchpad, not in a worktree.

## Build server

- Preflight at setup: `ready`.
- Eight quality-gate builds, all `daemon_longpoll`, none `in_process_fallback`. The first build at 50ed708 hit the 330 s supervisory bound (1098 tests passed) and was resubmitted with `--timeout 590`; that was not a launch fault. No job was `killed`. `build-routing` answered `auto` (executor present in the worktree).
- `runtime_stamp_reason`: not carried by the resolve result; model and effort are `unknown`.

## Residue

- The two Sourcery/CodeRabbit points answered with a reason and left as they are: no per-port start lock; no Maven/JUnit wrapper for the shell tests.
- Not edited, listed in the PR body for a later change: `.claude/skills/audit-notary-design/SKILL.md` §6, `.claude/skills/execute-plan/SKILL.md:130`, `.claude/skills/execute-plan/scripts/e2e.sh:42`; the web-e2e docs and scripts are unchanged.
- Worktree removed (clean, no force), branch `chore/dev-start-stop` pruned locally and on the remote, `main` pulled to `ffe10755`.
