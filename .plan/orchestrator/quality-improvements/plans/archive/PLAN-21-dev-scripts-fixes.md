# PLAN-21: The start and stop scripts of PLAN-20 lose their six defects and two false statements

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-21-dev-scripts-fixes.md` and is queued as one row file, `queue/PLAN-21.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Source: the minors and infos of the landing of PLAN-20 (`landings/PLAN-20.md`, #121, merge commit `ffe1075`), read on
> three layers and re-read by the orchestrator, and the operator's word of 2026-12-08 ("fix the minor defects directly and
> land the changes"). The orchestrator writes no repository source, so the fix is this plan. Every fact below was read at
> `ffe1075`. This is a fix of a landed plan, not a feature.

## Objective

PLAN-20 added `web-app/start.sh` and `stop.sh` and a scenario menu to `web-mock/start.sh`. Its landing analysis found no
blocker and a handful of minors: a menu that drops the text typed before Ctrl-D, a name check wider than the Java catalogue's,
a stop entry that forgets a dev server on another port, a message that calls another user's process stale, two README
subsections that swallow the paragraphs after them, tests that write to the system temp directory although the rule says
`.plan/temp`, and code comments that rely on external behaviour without a source. This plan fixes exactly those, with a test for
each behaviour that changes, and leaves everything else of the two scripts as it is.

## Deliverables

1. **Three fixes in the menu (`web-mock/scripts/start-menu.sh`).**
   - End of input after typed text: the choice read at `start-menu.sh:141` (`IFS= read -r choice`) is dropped when the last
     line has no newline, because `read` returns non-zero for it although it has set the variable; the loader at `:72` already
     handles the same case with `|| [ -n "$line" ]`. A choice typed and followed by Ctrl-D is taken as that choice; a Ctrl-D on an
     empty line still ends the menu as today (status 2, no output change).
   - The name check of the loader (`:73-76`, `[A-Za-z0-9_-]`) is brought to the rule of the Java catalogue
     (`ScenarioRegistry.java:44`, `[a-z0-9][a-z0-9-]*`; `primaryNames` at `:99-101` trims each line and skips empty lines and
     lines starting with `#`, which the loader already does), so a `primary.txt` line that the catalogue would not read as a
     name is refused with the existing error text rather than listed and answered 404.
   - The stop entry (`menu_stop_servers`, `:206-222`) stops the dev server of this checkout on EVERY port it finds a PID file
     for (`web-app/target/web-app-<port>.pid`), each through `web-app/stop.sh -p <port>`, not only the one of
     `AUDIT_NOTARY_WEB_PORT` or 5173; it prints what it stopped and nothing when none runs, and still returns a failure status
     when one stop refused or failed.
   - Skills: none
   - Persona: implementer
2. **A true message for a process the script may not signal, and the missing sources in the comments.**
   - `web-app/stop.sh:54` and `web-app/start.sh:66` test a recorded PID with `kill -0`, which also fails (EPERM) for a live
     process of another user and is then reported as a stale PID whose record is deleted. They tell a process that does not exist
     from one that exists and may not be signalled (read `ps -p <pid>` or an equivalent that exists on macOS and Linux before
     writing it): the second is reported as such, is never signalled, and its record is left alone; the behaviour for a
     PID that does not exist (stale record, removed) does not change.
   - Every code comment that explains why code works around or relies on the behaviour of an external product cites the
     documentation it was checked against (`AGENTS.md`, Project), or drops the claim: `web-mock/start.sh:115` ("where bash ignores
     `set -e`"), `web-mock/scripts/start-menu.sh:44-46` (`sed`, `q` and `pipefail`), `web-app/scripts/dev-server.sh:18-20` (the
     macOS `ps(1)` "has the same keyword" cites nothing, and the Linux man pages cited for it are not the macOS ones). Read the source
     before citing it; a statement that cannot be checked is dropped.
   - Skills: none
   - Persona: implementer
3. **Tests for what changed, and the temporary directory of the tests.**
   - `web-mock/scripts/start-menu.test.sh` gains a case for each of the three menu fixes (a choice followed by end of input
     without a newline; a `primary.txt` with an uppercase name and one with an underscore are refused; two PID files of the
     web-app directory with different ports are both stopped by the stop entry, a failed one still gives a failure status).
     `web-app/scripts/dev-server.test.sh` gains the case of a live process of another user, or its closest stand-in on a machine
     where the test cannot create one (say which in the test), left running and reported as not signalled.
   - Both tests use `<repo>/.plan/temp` for their temporary directories as `AGENTS.md` (Temporary Files) says, and no
     longer fall back from `TMPDIR` (`dev-server.test.sh:22`, `start-menu.test.sh:24`, which on macOS always use the system
     temp directory); the cleanup still removes only the directory the test made.
   - Both tests still run by hand (`bash <file>`) and still pass at the head; no CI job is added.
   - Skills: none
   - Persona: module-tester
4. **The documentation says what the scripts now do, and each paragraph sits under its own heading.** Load the documentation
   skills first (`AGENTS.md`, Conventions).
   - `web-mock/README.adoc`: `=== Scenario Menu` (`:26`) sits inside `== Start and Stop` (`:14`) and the next `==` is `:117`,
     so the paragraphs about the PID and log files, the incremental build, the log line and the options table after the menu
     belong to the menu subsection. Restructure so that each paragraph is under the heading it is about (the menu subsection ends
     where the menu ends), with every cross-reference and anchor still resolving.
   - `web-app/README.adoc`: `=== Dev Server in the Background` (`:311`) is followed by `== Tests` at `:393`, so the paragraph
     "Maven runs the build, the tests …" at `:380` is under it; the same restructuring.
   - The statements about the stop entry (`web-app/README.adoc:372`, `doc/development/README.adoc:103-104`, and the menu
     bullets of `web-mock/README.adoc`) say that it stops the dev server of this checkout on any port it finds a record for, and
     the sentence "a dev server on another port is stopped with `web-app/stop.sh -p <port>`" goes where it is no longer true; the
     statement about a foreign process of D2 appears where `stop.sh` is described.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
   - Done when (holds at `ffe1075` for what is not touched, and is checked at the PR head for what is): the three fixes of D1 and
     the message of D2 are shown by the new test cases (each fails against the code of `ffe1075`, which the plan shows by
     running the new case against it once and reporting the output); `bash web-mock/scripts/start-menu.test.sh` and
     `bash web-app/scripts/dev-server.test.sh` pass at the head; no `.sh` of the two scripts changes behaviour other than the four
     above (read from the diff); the AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` report no new finding on
     the three changed `.adoc` files and the two README subsections end where their content ends; the three documents agree with
     the scripts' `-h` output and with each other on the stop entry; no Java, no `pom.xml`, no `package.json`, no workflow and no
     dependency changes.

## Standing Constraints

- Decisions this plan takes that the operator may overrule before launch (the plan stops and reports instead of choosing another
  if reading the code shows one is wrong): (a) the stop entry stops every dev server of this checkout it finds a PID file for
  (the landing's L3-3 left it as documented; the operator's word "fix the minor defects" is read to include it); (b) the guard of
  `stop.sh` that accepts any PID whose tree holds this checkout's Vite (L3-4) and the missing per-port start lock (L3-6) are NOT
  changed: both were answered with a reason in #121 and CodeRabbit accepted the second; (c) no test drives `web-mock/start.sh`
  itself (L2-3), which needs a Maven build and is its own decision, and the stale check counts of the pull request body and the
  squash message (L2-5) cannot be changed; (d) `web-mock/stop.sh`, which reports a foreign PID as stale as it did before PLAN-20, is
  not edited.
- The scripts and their tests are shell; the documentation is AsciiDoc. No dependency (`jq` is not assumed; `curl`, `lsof`,
  `pgrep`, `ps` and `sed` are the tools beyond the shell), no `package.json` or `pom.xml` change, no workflow, NOT
  `.github/project.yml`. The flags, the messages and the exit codes of `web-mock/start.sh`, `web-app/start.sh` and `web-app/stop.sh`
  that this plan does not name stay as they are; the end-to-end suite starts a mock per shard through these scripts with `-s` and
  must see no difference.
- Every shell file carries the license header of `src/license/header.txt` by hand (`AGENTS.md`, Conventions).
- Load the documentation skills BEFORE the first documentation edit: `pm-documents:ref-documentation`,
  `pm-documents:ref-asciidoc`, `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter`.
- Every statement about an external product keeps the source it was checked against (the bash manual on `read` and on `set -e`,
  `ps`, `curl`); no unverified statement (`AGENTS.md`, Project).
- One pull request, under 100 files (the plan changes about ten). Branch `chore/dev-scripts-fixes`. The commit trailer is the one
  the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the rule of `AGENTS.md`, Git Workflow, step 6, and the operator's word for the plans of this epic):** the
  review bots stay on (no `skip-bot-review`). Every CodeRabbit comment is answered and resolved (step 5); a review-body finding is
  disposed through the lane's `review-gate --disposition`. The plan hands the pull request to the merge queue only when ALL of
  these hold: the checks are green, no thread is open, and `coderabbit` has reviewed THE HEAD THAT IS MERGED.
  **`review-gate` answering `merge_allowed: true` is not that proof**: it also answers it through the
  `review_complete_after_handling` credit of an EARLIER head. Read the head at the provider: CodeRabbit's summary comment on the pull
  request carries `coveredCommitId`; it must equal the head SHA that is merged. A commit pushed after the review (a fix for a comment
  included) makes the head a new one: re-trigger the review, wait for it, and read the marker again. If CodeRabbit cannot review
  that head (its rate limit, for example), the plan STOPS, reports the head, the covered head and the refusal, and asks the operator;
  it does not merge on an earlier head and does not wait for a waiver that nobody gave. A comment the plan is not 100 % sure about
  is not guessed: the plan stops there and reports it. The plan never touches `release.current-version`, never enables auto-merge any
  other way and never merges a second pull request.
- Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): an open Sonar
  finding at the head is fixed in a pushed commit, or dismissed only on the operator's selection; the read at the head is reported as
  a number, with `unknown` for a failed read and never `0`. The orchestrator measured a green gate and no issue at #121 although the
  lane reported `n/a`: report what the read returns.

## Claim Labels

- OBSERVED: `web-mock/scripts/start-menu.sh:141` reads the choice with `IFS= read -r choice` and ends the menu with status 2 when it
  fails, while `:72` reads `primary.txt` with `|| [ -n "$line" ]` for the unterminated last line — read at `ffe1075` on 2026-12-08.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: start-menu.sh:72 read loop with the || [ -n line ] clause and :141 if ! IFS= read -r choice then return 2, read in full at ffe1075
- OBSERVED: the loader accepts `[A-Za-z0-9_-]` (`start-menu.sh:73-76`) while `ScenarioRegistry.java:44` defines the name as
  `[a-z0-9][a-z0-9-]*`, and `:105` reads any other reference as a file; `primaryNames` (`:99-101`) trims lines and skips empty ones
  and those starting with `#` — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: ScenarioRegistry.java:44 Pattern NAME, :99-101 primaryNames filter, :105 NAME.matcher(target).matches() branch; start-menu.sh:73-76 case pattern, read at ffe1075
- OBSERVED: `menu_stop_servers` (`start-menu.sh:206-222`) looks for `web-app/target/web-app-<port>.pid` of `AUDIT_NOTARY_WEB_PORT`
  (default 5173, leading zeros removed) only, and `web-app/start.sh` keys the file by its own `-p` port — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: start-menu.sh:206-222 read in full: web_port from AUDIT_NOTARY_WEB_PORT or 5173, one -f test of target/web-app-web_port.pid; web-app/start.sh PID_FILE keyed by the port
- OBSERVED: `web-app/start.sh:66` and `web-app/stop.sh:54` use `kill -0` as the test that a recorded PID is alive; a failure is read as
  a stale PID and the record is removed — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: stop.sh:50-58 if ! kill -0 PID then stale PID and rm -f; start.sh:60-70 kill -0 EXISTING_PID, else the record is treated as stale, read at ffe1075
- OBSERVED: the comments at `web-mock/start.sh:115`, `web-mock/scripts/start-menu.sh:44-46` and `web-app/scripts/dev-server.sh:18-20` state
  external behaviour (bash and `set -e`, `sed` `q` under `pipefail`, `ps` keywords on macOS) and the third cites Linux man pages
  only — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: grep at ffe1075: web-mock/start.sh:115 where bash ignores set -e; start-menu.sh:45 q ends sed there under pipefail; dev-server.sh:18-20 man7.org links and the macOS ps(1) has the same keyword
- OBSERVED: `web-app/scripts/dev-server.test.sh:22` and `web-mock/scripts/start-menu.test.sh:24` build the temporary directory as
  `${TMPDIR:-<repo>/.plan/temp}`, and `AGENTS.md` (Temporary Files) says to use `.plan/temp/` — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: dev-server.test.sh:22 TEMP_ROOT=TMPDIR or APP_DIR/../.plan/temp, start-menu.test.sh:24 TEMP_ROOT=TMPDIR or MOCK_DIR/../.plan/temp, AGENTS.md Temporary Files, read at ffe1075
- OBSERVED: `web-mock/README.adoc:26` opens `=== Scenario Menu` under `== Start and Stop` (`:14`, next `==` at `:117`) and
  `web-app/README.adoc:311` opens `=== Dev Server in the Background` (next `==` at `:393`), so the paragraphs after each belong to the
  subsection; the stop entry is described at `web-app/README.adoc:372`, `doc/development/README.adoc:103-104` and in the menu
  bullets of `web-mock/README.adoc` — read at `ffe1075`.
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: heading lines of both READMEs at ffe1075 (web-mock 14, 26, 117; web-app 298, 311, 393) and the stop-entry statements at web-app/README.adoc:372 and doc/development/README.adoc:103-104
- HYPOTHESIS: `read` returns non-zero at the end of a line without newline although the variable is set, and `set -e` is ignored in
  a command that is the left side of `||` — confirm/refute against the GNU Bash Reference Manual (Bash Builtins: `read`; The Set
  Builtin: `-e`) and cite the section in the comments and the PR body (verify-at-outline).
- HYPOTHESIS: a live process of another user can be told from a process that does not exist with `ps -p <pid>` on macOS and Linux
  — confirm/refute by reading the macOS and the Linux `ps(1)` and by running it on a PID of `launchd` (PID 1, not signalled) and on
  an unused PID (verify-at-outline).
- Verify-first clause: before it edits a script, the plan runs each of the new test cases against the code of `ffe1075` and reports
  that it fails; a premise that no longer holds is reported, not worked around.

## Expected Surface

- OBSERVED: `web-mock/scripts/start-menu.sh`
- OBSERVED: `web-mock/scripts/start-menu.test.sh`
- OBSERVED: `web-mock/start.sh`
- OBSERVED: `web-app/start.sh`
- OBSERVED: `web-app/stop.sh`
- OBSERVED: `web-app/scripts/dev-server.sh`
- OBSERVED: `web-app/scripts/dev-server.test.sh`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `doc/development/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Base: PLAN-20 is shipped (#121, `ffe1075`); its files are the base of this plan.
- Overlaps with: none in flight (the queue holds no other live row). `doc/development/README.adoc` is also named by the retired,
  unlaunched PLAN-19 (`plans/archive/PLAN-19-docs-corrections.md`); if the operator restores PLAN-19, the two touch different hunks of
  that page (this plan: lines 103-104; PLAN-19: lines 146-164 and 862) and run one after the other.
- Adjacent to: `web-e2e/global-setup.js` and `web-e2e/scripts/run-shards.js` (they call the mock's scripts with `-s` and must not
  change behaviour), `web-mock/stop.sh` (read, not edited), `web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/ScenarioRegistry.java`
  (read, not edited).

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-21-dev-scripts-fixes.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
