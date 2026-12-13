# Landing Analysis: PLAN-20 — One command starts the web app against a mock scenario of your choice, and one stops it

epic: quality-improvements
workstream: WS-01
pr: #121 (https://github.com/cuioss/Audit-Notary/pull/121), merge commit `ffe10755f00423712e72f5f899dcd2cf34bbce7a`, reviewed head `5173914017d909ad8507a2d910bd7638c32b7e24`

> Landing record for PLAN-20, run on the runbook lane (`rb-20-dev-start-stop`). Analysed 2026-12-08 on the operator's word
> "analyze landed", from the inbox message `rb-20-dev-start-stop-001` (a lead, corroborated below against git, the provider
> and the files) and read on three layers by one read-only leaf. The plan is the answer to the operator's request of
> 2026-12-07 (inbox `dev-start-stop-interactive-mock-001`), staged after a misreading that produced and retired PLAN-19.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| D1 `web-app/start.sh` and `stop.sh` | shipped-as-specified, plus a sourced helper | `web-app/start.sh` (122 lines), `web-app/stop.sh` (80), and the new `web-app/scripts/dev-server.sh` (115, sourced, mode 100644) that holds the tree and the guard; PID and log `web-app/target/web-app-<port>.pid` and `.log`; both ports exported (`holdsAssignedPort`, `web-app/vite.config.ts:93`); a recorded PID that is not this checkout's Vite is a stale record; TERM to the tree, KILL after 5 s; license header on every file |
| D2 interactive menu with a stop entry in `web-mock/start.sh` | shipped-as-specified, plus a sourced file and three additions | `web-mock/scripts/start-menu.sh` (254 lines, new) holds the menu functions (the spec left the place open; the PR body records the decision); `web-mock/start.sh` refactored into `prepare_launch` and `start_background`; entries from `primary.txt` at run time, descriptions by `sed`, default `workshop`, later choices `POST /mock/scenario`, last entry `stop`, `q` and Ctrl-D leave the mock; added beyond the spec: a mock already running is switched by the first choice, `-p 0` reads the real port from the log line, a failed build prints "the mock was not started" and exits 1 |
| D3 shell tests | shipped-as-specified | `web-mock/scripts/start-menu.test.sh` (361 lines) and `web-app/scripts/dev-server.test.sh` (394); run here at `ffe1075`: `start-menu.test.sh: all 93 checks passed`, `dev-server.test.sh: all 97 checks passed`; no CI job, as the spec said |
| D4 documentation | shipped-as-specified, with a heading defect (L2-1) | `web-mock/README.adoc` (+68), `web-app/README.adoc` (+71), `doc/development/README.adoc` (+18/-3); flags, variables, file names and the 5 s wait agree with the scripts (leaf, re-read) |

Surface: 8 paths declared (4 OBSERVED, 4 HYPOTHESIS), 10 touched. All four hypothesised new files exist at the declared paths. The two extra files are the sourced helpers `web-mock/scripts/start-menu.sh` and `web-app/scripts/dev-server.sh`; the spec left the place of the functions open. No Java, `pom.xml`, `package.json`, workflow or dependency change (`git diff 0c37981 ffe1075 -- pom.xml '*/pom.xml' web-app/package.json web-app/package-lock.json .github` is empty). The merge tree equals the reviewed head (`git diff 5173914 ffe1075 -- web-app web-mock doc .github pom.xml` is empty).

## Three-Layer Analysis

One read-only leaf per landing (`execution-context-level-3`, resolved on `orchestrator.analyze`; reason: reading about 1,600 lines of merged shell against the spec and a 20-point narrative is the depth the dispatch rule names). The leaf returned 19 findings and a list of four observable differences of `web-mock/start.sh`; the orchestrator re-read the points recorded below at their `file:line` (the menu parser, the `read` at end of input, the stop entry's port, the test temp directories, the stop guard, the heading structure of both READMEs, `MockEngine.java:657-680`, `ScenarioRegistry.java:44`) and read the whole `web-mock/start.sh` diff itself. The reading is by reading, no build and no test run beyond the two hand-run shell tests above.

- **Dispatch:** one read-only leaf — reason: merged code of a runbook landing, no plan directory, its evidence set (progress file, PR, provider) read by the orchestrator beside it.
- **Verdict:** layer 1 findings (one minor, one claim not shown by reading); layer 2 findings (four minors, one info); layer 3 findings (six minors); no blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| (premise) | `POST /mock/scenario` takes `{"scenario": name}`, answers 200 with the state body, 404 `MOCK_UNKNOWN_SCENARIO`, 422 `MOCK_INVALID_SCENARIO`, and keeps sessions | checked | confirms | `MockEngine.java:657-680` |
| (premise) | the dev server holds the port it is given when `AUDIT_NOTARY_WEB_PORT` is set | checked | confirms | `web-app/vite.config.ts:93`, `web-app/src/lib/ports.ts:50` |
| (premise) | `primary.txt` lists six entries, every scenario file carries a `"description"` | checked | confirms | `primary.txt:2-7`, `ScenarioRegistry.primaryNames` |
| (premise) | no other file shadows the new scripts | checked | confirms | `web-e2e/playwright.config.js:89`, `.claude/skills/execute-plan/scripts/e2e.sh:42` start Vite themselves |
| (premise) | the process `npm run dev` starts is npm, then node running `<checkout>/web-app/node_modules/.bin/vite` | not_shown_by_reading | none | lane progress file lines 9 and 13 report it from a real run on macOS; `web-app/scripts/dev-server.sh:65-76` matches that shape; a command line is shown only by a run |
| L1-1 | the spec names no web port for the stop entry, and its constraint "curl and lsof only" is overtaken by D1's own tree stop (`pgrep -P`, `ps`) | checked | none | spec D2 and Standing Constraints; `web-app/scripts/dev-server.sh:46` |

Verdicts persisted by `corpus set-verdict` (producer `quality-improvements/analyze`, head `ffe1075`): claim 5 `corroborated`, claim 6 `unverifiable`, claim 7 `corroborated`. Claims 0-4 stay as stamped at `0c37981` (they describe the tree before the plan and stay true of it).

**Layer 1 verdict:** findings — 1 (minor); 1 claim not shown by reading.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1 | `web-app/start.sh`, `stop.sh`, `scripts/dev-server.sh` | `dev-server.test.sh` (97 checks): no PID file, stale PID, plain `sleep` refused and alive, another checkout's Vite, `vitest`, non-node, tree stop, KILL, leading zeros; the lane's mutation (guard loosened) failed 12 checks | none | checked |
| D2 | `web-mock/start.sh:63-76,160-196`, `scripts/start-menu.sh` | `start-menu.test.sh` (93 checks): listing equals `primary.txt` plus stop, empty line, number, invalid entry re-listed, `q`, end of input, stop entry, the POST against a stand-in | the glue in `start.sh` (running-mock branch, `-f` branch, `menu_stop_all`) is driven by no test (L2-3) | checked |
| D3 | the two `*.test.sh` | each is its own test | none | checked |
| D4 | three `.adoc` files | AsciiDoc validation and link check (lane report, not re-run) | heading structure (L2-1) | checked, validation not shown by reading |

- **L2-1 (minor).** `web-mock/README.adoc:26` opens `=== Scenario Menu` inside `== Start and Stop` (`:14`); the next `==` is `:117`, so the paragraphs about PID and log files, the incremental build, the log line and the options table (about `:90`) now belong to the menu subsection. `web-app/README.adoc:311` opens `=== Dev Server in the Background`, the next `==` is `:393`, so the unrelated "Maven runs the build, the tests …" paragraph (`:380`) sits under it. Content and flags are right; only the structure is wrong.
- **L2-2 (minor).** The lane's commit says the test directories moved "under .plan/temp"; `web-app/scripts/dev-server.test.sh:22` and `web-mock/scripts/start-menu.test.sh:24` use `${TMPDIR:-<repo>/.plan/temp}`, and macOS always sets `TMPDIR`, so on the operator's machine the tests write under `/var/folders/…`, not `.plan/temp` (`AGENTS.md`: "Use `.plan/temp/` for all temporary files"). The cleanup removes only the `mktemp` directory.
- **L2-3 (minor).** No test drives `web-mock/start.sh` itself. The spec's Done-when asked that "`-s`, `-f`, `-p`/`-t` or no terminal behave as at `0c37981`" be "read from the diff and shown by the test of the no-terminal path"; the test covers `menu_applies` and `start.sh -h`. The behaviour is shown by the diff, which the orchestrator read in full (below), and by the lane's real runs.
- **L2-4 (minor).** Comments that explain reliance on external behaviour carry no citation, against the `AGENTS.md` rule: `web-mock/start.sh:115` ("on the left of `||`, where bash ignores `set -e`"), `web-mock/scripts/start-menu.sh:44-46` (`sed`, `q`, `pipefail`), `web-app/scripts/dev-server.sh:19-20` cites the Linux man pages for a macOS statement and "the macOS `ps(1)` has the same keyword" cites nothing.
- **L2-5 (info).** The PR body counts 68 and 55 checks and the squash message 90 and 87; the merged tests have 93 and 97 (run here).
- **Observable differences of `web-mock/start.sh` against `0c37981`** (read by the orchestrator line by line, confirmed by the leaf): the order of the checks, every message and the exit codes 0, 1, 2 are unchanged for `-s`, `-f`, `-p`, `-t` and a start without a terminal. Four differences: (1) `-h` prints one more line on stderr; (2) a failed build prints "Error: the build of web-mock failed; the mock was not started." and always exits 1, where it ended with `mvnw`'s own status and no message; (3) `scripts/start-menu.sh` is sourced before `getopts`, so a missing file fails every call including `-h`; (4) with no `-s`, a terminal and a mock already running, the menu starts and the first choice switches the running mock where the script printed "already running" and exited 0 (with `-f` it still exits 0). The leaf found no caller of the e2e suite that depends on any of them (`web-e2e/global-setup.js:81` and `run-shards.js:33` pass `-s`, so they meet no menu); the exit status of a failed build was not traced through those callers.

**Layer 2 verdict:** findings — 4 minors and 1 info.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-mock/scripts/start-menu.sh:141` | type `3`, then Ctrl-D with no newline | `IFS= read -r choice` returns 1 for an unterminated last line, so the typed text is dropped and the menu ends as at end of input; `menu_load_scenarios` (`:72`) handles the same case with `|| [ -n "$line" ]` | minor |
| L3-2 | `web-mock/scripts/start-menu.sh:73-76` | a `primary.txt` line `Workshop` or `a_b` | the menu accepts `[A-Za-z0-9_-]`, the Java catalogue only `[a-z0-9][a-z0-9-]*` (`ScenarioRegistry.java:44`); the entry is listed and sent and the mock answers 404; no injection, the characters are restricted | minor |
| L3-3 | `web-mock/scripts/start-menu.sh:206-222` | `web-app/start.sh -p 5200`, then `stop` in the menu | the stop entry looks only for the PID file of `AUDIT_NOTARY_WEB_PORT` or 5173, so the dev server on 5200 keeps running and nothing is printed; the documents say so ("a dev server on another port is stopped with `web-app/stop.sh -p <port>`") | minor |
| L3-4 | `web-app/stop.sh:60-69`, `web-app/scripts/dev-server.sh:79-89` | a recorded PID reused by a parent (shell, tmux) that holds a hand-started `npm run dev` below it | the guard accepts when any process of the tree runs this checkout's Vite, then sends TERM and KILL to the PID and everything below it; the parent would die with it; unlikely, and the tree-below-npm design needs the rule | minor |
| L3-5 | `web-app/stop.sh:54`, `web-app/start.sh:66` | a recorded PID owned by another user | `kill -0` fails with EPERM and the PID is reported as stale and its record removed; the process is untouched; the message is wrong (`web-mock/stop.sh` behaves the same, as before) | minor |
| L3-6 | `web-app/start.sh:96-97,116` | two starts on one port at once | the second overwrites the PID file, its Vite fails on `strictPort` and removes the file; the first server runs unrecorded and `stop.sh` says "not running"; the lane answered this with a reason and left it | minor |

**Layer 3 not shown by reading:** the real Vite and npm command line on another platform (the tests use a stand-in `node`); bash 3.2 behaviour (nothing seen that fails there); BSD against GNU `sed` in `menu_description` and `ps` truncation; whether Vite's colour output hides the `Local:` line (the listener fallback in `start.sh` covers it); `curl` with a proxy in the environment (`start-menu.sh:175` has no `--noproxy`; a switch call to `127.0.0.1` would go through an `http_proxy` without a `no_proxy`); AsciiDoc validation and link check.

**Layer 3 verdict:** findings — 6 (all minor); none blocks and none touches a caller of the e2e suite.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` Conventions | license header on every shell file | conforms | all six new shell files carry it in lines 1-4 (grep) |
| `AGENTS.md` Project | a code comment that relies on external behaviour cites its source | deviates | L2-4 |
| `AGENTS.md` Temporary Files | `.plan/temp/` for temporary files | deviates | L2-2 (on a machine that sets `TMPDIR`) |
| `AGENTS.md` Conventions | never add a dependency | conforms | no `pom.xml`, `package.json` or workflow change; `pgrep` and `ps` are tools of the OS, named in the README |
| `AGENTS.md` Git Workflow step 6 | `coderabbit` reviewed the head that is merged | conforms | `coveredCommitId` `5173914017d909ad8507a2d910bd7638c32b7e24` read at the provider (summary comment, `ci pr comments --pr-number 121`) equals the merged head |
| `CLAUDE.md` Documentation | documentation work loads the documentation skills | conforms | the PR body names the skills; validation totals equal the base (lane report) |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 | minor | spec D2, `web-app/scripts/dev-server.sh:46` |
| L2-1 | minor | `web-mock/README.adoc:26`, `web-app/README.adoc:311` |
| L2-2 | minor | `web-app/scripts/dev-server.test.sh:22`, `web-mock/scripts/start-menu.test.sh:24` |
| L2-3 | minor | `web-mock/scripts/start-menu.test.sh:300` |
| L2-4 | minor | `web-mock/start.sh:115`, `web-mock/scripts/start-menu.sh:44-46`, `web-app/scripts/dev-server.sh:19-20` |
| L2-5 | info | PR body, squash message |
| L3-1 to L3-6 | minor | see Layer 3 |
| M-1 (outside the surface, named by the lane, not edited) | info | `.claude/skills/audit-notary-design/SKILL.md:444-459` still shows `web-mock/start.sh -s workshop` and `(cd web-app && npm run dev)`; both work, nothing is false there |

## Metrics and Anomalies

- Tokens: `unknown` (the runbook lane wrote `unknown`; recorded as unobserved, not zero). Model and effort stamp `unknown` (the `resolve` re-run at landing returned `unknown`).
- Duration: the pull request was open from 2026-12-07 22:28Z to the merge about 00:45Z on 2026-12-08, with two rate-limit waits of CodeRabbit (22:55Z and 23:44Z); the review round of 21 + 3 threads cost five fix commits.
- Anomalies: (1) the lane reported `sonar_open_new_issues=n/a` for a project that has a green `sonar-build` check; read here at the pull request through the SonarQube MCP: quality gate OK, no issue, so the measured figure is 0 (a measured read, not a failed one). Same lane report shape as #116 and #117; the producer (`runbook_lane`) does not recognise the project's Sonar. (2) `ci pr comments` reports `unresolved: 12` for the pull request while all 56 inline threads are resolved: the 12 are the nine issue comments and the three review bodies, which carry no thread state; the count is a reading artefact, not an open thread.

## Routing and Merge Behavior

- Review: CodeRabbit (required): reviewed `3b68442` (22:38Z), was rate limited at 22:55Z and 23:44Z, reviewed `f8c7c62` (23:40Z, 2 findings), and after the reset reviewed `5173914` ("no actionable comments", summary `coveredCommitId` `5173914017d909ad8507a2d910bd7638c32b7e24`, read at the provider by the orchestrator: equal to the merged head). Sourcery (optional): 13 findings on the first head, no open finding at the merge: nine fixed (`bd68950`, `53b1f5e`), four answered with a reason and left (no kill on a readiness timeout, no per-port start lock, the stop entry on a non-default web port, no Maven wrapper for the shell tests). CodeRabbit's 21 + 3 comments (the lane's count over both bots' threads): the lane left one on a reason (serialise startup per port; CodeRabbit accepted it) and CodeRabbit withdrew another (a mock without a PID file); the rest were fixed. The three review numbers re-read at 2026-12-08 through `runbook_lane review-gate --pr-number 121`: `unresolved_review_threads` 0, `review_body_findings_total` 0, `merge_allowed: true`, reason `all_handled`; the landing says 0 and 0; no review record is newer than the merge (last `created_at` `2026-12-08T00:33:19Z`, the bot's reply to the lane's last `@coderabbitai review`), so there is no difference to classify. `review_body_findings_handled` (0 of 0) is not re-verified from the run's `finding:` lines (nothing to count).
- CI/merge: 15 checks green on the head (`build / build (25)`, `(27)`, `sonar-build`, `quarkus-alignment`, `dependency-review`, CodeRabbit, Sourcery, CLA); squash through the merge queue as `ffe10755f00423712e72f5f899dcd2cf34bbce7a`; no rebase conflict; the branch `chore/dev-start-stop` and its worktree were removed by the lane (`cleanup_owed=false`, branch gone, `main` at `ffe1075`).
- **Merge-head rule:** the spec carried the rule (read `coveredCommitId`, never merge on an earlier head) and the lane obeyed it, waiting out two rate-limit windows and re-triggering the review; this is the second plan of the epic (after #117) that merged on a reviewed head, and the first whose spec had the rule written in. The gap in the barrier itself (`review-gate` answers `merge_allowed: true` through the credit of an earlier head) is unchanged: it was met here by the plan reading the marker, not by the gate.
- Sonar: see Anomalies; the measured figure is 0 new issues, quality gate OK.
- The first post-merge run of the default end-to-end target on `ffe1075` (the workflow of #117) is UNREAD: the CI abstraction cannot list runs on `main`. It is the one real exercise of the refactored non-interactive `web-mock/start.sh` in CI.

## Reconciliation Actions

- [x] `landing-check` on `rb-20-dev-start-stop-001.md` — complete
- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-20 --status shipped`
- [x] row `pr` stamped `121`
- [x] row `landing` stamped `landings/PLAN-20.md`
- [x] row `plan_marshall_plan_id` stamped `rb-20-dev-start-stop`
- [x] layer-1 verdicts persisted: claim 5 `corroborated`, claim 6 `unverifiable`, claim 7 `corroborated`
- [x] `epic.md` reconciled: queue annotation, decision, Watch 'PLAN-20 residue', Watch 'The shell tests have no CI job', merge-head Watch updated, the Open Defect 'Development page says the default target runs only by hand' stays open (not touched by the plan)
- [x] resume anchor updated, view regenerated, the message archived, the pair archived

## Follow-Ups

Routing applied: the `default` plan profile (`standards/plan-profiles/default.md`, Handling leftovers). A layer-3 defect is reported to the operator in the turn it is recorded and becomes a spec only on the operator's word; minors and infos stay in this record; no follow-up becomes a spec without the operator's word.

- L2-1 (the two heading structures), L2-2 and L3-1/L3-2 (the temp directory, the `read` at end of input, the name pattern) are the four small defects a single shell-and-documentation fix could carry; recorded in Watch 'PLAN-20 residue', not staged.
- L3-3 (the stop entry and a non-default web port) is disclosed in the documents and is the spec's own decision (d); recorded in the same Watch.
- The shell tests have no CI job (the spec said so): recorded as Watch 'The shell tests have no CI job'.
- The false sentences of the development page about the default target (`doc/development/README.adoc:862`, the CI table row near `:146-164`) are unchanged by this plan; the Open Defect stays open and belongs to the documentation plan the operator has not decided (option (a)).
- `.claude/skills/audit-notary-design/SKILL.md:444-459` could name the two scripts (M-1): part of the same undecided documentation set.
- The unread first runs of the default target and of the sweeps (`05b3bd1`, `3850bb3`) now include a third, `ffe1075`: they need the operator's run id.
