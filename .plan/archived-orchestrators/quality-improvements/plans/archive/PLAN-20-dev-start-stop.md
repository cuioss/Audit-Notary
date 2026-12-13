# PLAN-20: One command starts the web app against a mock scenario of your choice, and one stops it

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-20-dev-start-stop.md` and is queued as one row file, `queue/PLAN-20.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Source: the operator's request of 2026-12-07 (inbox message `dev-start-stop-interactive-mock-001`, archived under
> `inbox/archive/dev-start-stop-interactive-mock/`), confirmed by the operator in this session ("drain, stage, land and emit.
> For the plan: Do not forget to update the documentation"; "confirmed"). The message is a lead; every fact below was read at
> `0c37981`. This is a request, not a defect.

## Objective

Testing the web app in a browser takes three commands in two directories today (`web-mock/start.sh -s workshop`, then
`(cd web-app && npm run dev)` in a terminal that blocks, then `web-mock/stop.sh`), and the mock starts `workshop` unless told
otherwise. This plan adds a start and a stop script for the web app's dev server beside the mock's, and an interactive scenario
menu to `web-mock/start.sh`: started with no scenario from a terminal, it lists the primary scenarios, starts the mock with the
one chosen, shows the list again so that the scenario can be changed without restarting anything, and ends on a stop entry.
Every flag and every non-interactive caller of `web-mock/start.sh` behaves as before, and the documentation changes with the
scripts (the operator's word: do not forget to update the documentation).

## Deliverables

1. **A start and a stop script for the dev server of `web-app`.** New files `web-app/start.sh` and `web-app/stop.sh`, modelled
   on `web-mock/start.sh` and `web-mock/stop.sh` (read both first):
   - `start.sh [-p <port>] [-m <mock port>] [-f]`: starts `npm run dev` (Vite) in the background, with the PID and the log in
     `web-app/target/web-app-<port>.pid` and `.log` (the port keys both, as the mock's do; `target/` is git-ignored); the web
     port comes from `AUDIT_NOTARY_WEB_PORT` (default 5173) and the mock port the dev server proxies to from
     `AUDIT_NOTARY_MOCK_PORT` (default 7420), the two names `web-app/src/lib/ports.ts` reads, and the script exports both
     before it starts Vite so that the dev server holds the port it was given (`holdsAssignedPort` is true only when
     `AUDIT_NOTARY_WEB_PORT` names a port; without it Vite moves to the next free one, and the script would print the wrong
     address). It refuses a port that is already in use, reports a dev server already running on its port as the mock's script
     does, waits for readiness (the "Local" address line of Vite in the log, or the port answering), prints the address, the
     PID, the log and the stop command, and fails with the tail of the log when the server exits. `npm ci` is not run for the
     person: a missing `node_modules` is reported with the command to run. `-f` runs it in the foreground.
   - `stop.sh [-p <port>]`: stops the dev server of that port only, refuses a PID whose command line is not the Vite dev server
     of this checkout (the mock's script refuses a PID that is not `WebMockCli`; do the equivalent and read the actual command
     line of the process before writing the pattern), removes a stale PID file, escalates from TERM to KILL after a bounded
     wait. The process `npm run dev` starts is a tree (npm, node, Vite): stop the whole tree it started, not only the
     top PID, and say how the script found it.
   - Both carry the license header of `src/license/header.txt` by hand (`AGENTS.md`, Conventions), are executable and use
     `set -euo pipefail` like the mock's scripts.
   - Skills: none
   - Persona: implementer
2. **An interactive scenario menu in `web-mock/start.sh`, with a stop entry.** The menu is modelled on the "Dynamic scenario
   selection" section of `/Users/oliver/git/pm-mcp-clients/pm-mock-runtime/start.sh` (read it first; it is a reference on the
   operator's machine, not part of this repository, so the plan copies no text it cannot cite and writes the menu in this
   repository's own words), with the operator's additions:
   - It appears only when NO scenario is given (`-s` absent) and standard input is a terminal. A script, a CI step, a pipe
     or a redirect keeps today's behaviour exactly: it starts `workshop` and prints no menu. `-s`, `-p`, `-t`, `-f` and every
     caller (`web-e2e/global-setup.js` and `web-e2e/scripts/run-shards.js` start and stop one mock per shard with `-s`) stay as
     they are.
   - The entries are the primary scenarios listed in `web-mock/src/main/resources/scenarios/primary.txt` (read at run time, so
     the menu cannot drift from the file the Java catalogue reads; today `workshop`, `first-login`, `read-only`, `degraded`,
     `empty`, `no-rights`), each with the one-line `"description"` of its scenario file read with `sed`, no `jq`; the default
     entry is `workshop` (the answer to an empty line). The other seven scenarios stay reachable by `-s <name>` only.
   - After a choice the mock is started (first choice) or switched (later choices), and the list is shown again, so the
     scenario can be changed as often as wanted. A later choice calls the control plane the mock already has,
     `POST /mock/scenario` with `{"scenario": "<name>"}` (`MockEngine.java`, `switchScenario`; it keeps the sessions and clears
     the acts), so no Java change is needed and the browser tab keeps working; the script reads `GET /mock/state` or the answer
     to confirm which scenario is active and prints it, and prints the mock's own refusal if the switch fails. Read
     `switchScenario` and `GET /mock/scenarios` before writing the calls: the script uses `curl`, which the repository's
     scripts may assume (`lsof` is already assumed).
   - The last entry of every listing is **stop**: it stops the mock (`stop.sh -p <port>`), also stops the dev server of the web
     app when `web-app/stop.sh` finds one of this checkout on the web port (it prints what it stopped, and nothing if none
     ran), and ends the script. End of input (Ctrl-D) and `q` end the menu and leave the running mock as it is, like a
     background start today. An invalid entry is reported and the list is shown again; it does not default to a scenario.
   - With `-f` (foreground) and no scenario the menu is shown ONCE, before the mock starts (a foreground mock cannot show a
     menu afterwards), and the stop entry is not offered.
   - The menu logic is a function that reads from standard input, so a test can drive it from a pipe or a here-document
     without a terminal; where the functions live (a sourced file in `web-mock/scripts/` or inside `start.sh` guarded by a
     "sourced" test) is the plan's decision, recorded in the PR body, and `start.sh` stays one command for the person.
   - Skills: none
   - Persona: implementer
3. **A test of the menu logic and of the stop guards, without a terminal.** New shell tests beside the scripts, in the pattern
   of `/Users/oliver/git/pm-mcp-clients/pm-mock-runtime/scripts/mock-device-secret.test.sh` (read it for the pattern only):
   `web-mock/scripts/start-menu.test.sh` covers the listing built from `primary.txt` (six entries, descriptions present,
   `workshop` default), an empty line, a valid number, an invalid number (reported, listed again), `q` and end of input, the
   stop entry, the no-terminal path (no menu, `workshop`), and the switch call against a stand-in (a function that records the
   request, or a throwaway local listener the test starts and stops; no real mock and no Maven build in the test);
   `web-app/scripts/dev-server.test.sh` covers `stop.sh`'s guards (no PID file, a stale PID, a PID that is not the dev server —
   a plain `sleep` process the test starts and ends — and that it kills nothing it does not own). The tests run by hand
   (`bash web-mock/scripts/start-menu.test.sh`); no CI job runs them and none is added (a workflow change is a plan of its
   own), and the README says how to run them.
   - Skills: none
   - Persona: module-tester
4. **The documentation changes with the scripts (the operator's word: do not forget to update the documentation).** Load the
   documentation skills first (`AGENTS.md`, Conventions).
   - `web-mock/README.adoc`: the usage block (lines about 18-22: the menu form, the `stop` entry, what a later choice does to
     sessions and acts) and the options table (the menu appears with no `-s` from a terminal; `-s` and the non-interactive
     behaviour are unchanged; the default of a non-interactive start is `workshop`); the section on the control plane names
     the menu as a consumer of `POST /mock/scenario`.
   - `web-app/README.adoc`: the commands block (around line 302): `web-app/start.sh` and `stop.sh` with their flags, the
     variables, where the PID and the log are, and that `npm run dev` stays the way to run it in a terminal.
   - `doc/development/README.adoc`, _Working on the Web App_ (lines about 90-100): the three commands become the one or two
     that the scripts make of them (start the web app, start the mock with the menu, stop), with the same two ports and the
     note that `-s <name>` skips the menu.
   - Every other place that tells a person how to start the mock and the dev server by hand (search `README.md`, `AGENTS.md`,
     `doc/`, `web-e2e/README.adoc`, `.claude/skills/` for `web-mock/start.sh`, `npm run dev` and `stop.sh`) is read, and a
     statement the scripts make wrong is corrected; a hit outside the surface below is listed in the PR body and the inbox
     message, not edited. The way the end-to-end suite starts its mock (`-s workshop`, `-t ordered`) must stay documented as it is.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
   - Done when (holds at `0c37981` for what is not touched, and is checked at the PR head for what is): `web-mock/start.sh` run
     with `-s <name>`, with `-f`, with `-p`/`-t`, or with no terminal behaves as at `0c37981` (read from the diff and shown by the
     test of the no-terminal path); the menu test passes and lists exactly the entries of `primary.txt` plus the stop entry; the
     two new scripts start and stop a dev server on a non-default port in the plan's own run and leave no process behind (the
     plan reports the commands and the output of that run); `web-app/stop.sh` refuses a PID that is not the dev server; the
     AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` report no new finding on the changed `.adoc` files;
     the three documents agree with the scripts' `-h` output and with each other on flags, variables and file locations; no
     Java, no `pom.xml`, no `package.json`, no workflow and no dependency changes.

## Standing Constraints

- The scripts and their tests are shell; the documentation is AsciiDoc; no Java change is needed for the switch (the control
  plane exists). No dependency (`jq` is not assumed; `curl` and `lsof` are the only tools beyond the shell and `sed`), no
  `package.json` or `pom.xml` change (so no new `npm` script and no Maven wiring), no workflow, NOT `.github/project.yml`.
- The flags and the non-interactive behaviour of `web-mock/start.sh` stay as they are; the menu appears only with no scenario
  and a terminal on standard input. The end-to-end suite starts a mock per shard through these scripts: its commands, ports and
  the PID and log naming of the mock (`web-mock/target/web-mock-<port>.pid`) do not change.
- Every shell file carries the license header of `src/license/header.txt` by hand (`AGENTS.md`, Conventions).
- Load the documentation skills BEFORE the first documentation edit: `pm-documents:ref-documentation`,
  `pm-documents:ref-asciidoc`, `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter`.
- **Update the documentation the change touches (the operator's word of 2026-12-07).** Deliverable 4 is part of the plan, not an
  afterthought; the PR body lists, per script flag or behaviour that changed, every file that states it and what was done there.
- Every statement about an external product keeps the source it was checked against (Vite's behaviour with a port that is taken,
  `curl`'s options); no unverified statement.
- Decisions the operator left open in the request and that this plan takes, to be checked against the diff before launch (the
  operator may overrule any of them): (a) two scripts, the menu only in the mock's; (b) the menu lists the six primary
  scenarios; (c) a later choice switches the running mock with `POST /mock/scenario` and the sessions stay; (d) the stop entry
  also stops this checkout's dev server through `web-app/stop.sh`. If the plan finds one of them wrong on reading the code, it
  stops and reports instead of choosing another.
- One pull request, under 100 files (the plan changes about nine, two or three of them new test scripts). Branch
  `chore/dev-start-stop`. The commit trailer is the one the lane resolves (`runbook_lane resolve`); the pull request body
  carries no "Generated with" footer.
- **Review and merge (the rule of `AGENTS.md`, Git Workflow, step 6, and the operator's word for the plans of this epic):** the
  review bots stay on (no `skip-bot-review`). Every CodeRabbit comment is answered and resolved (step 5); a review-body finding is
  disposed through the lane's `review-gate --disposition`. The plan hands the pull request to the merge queue only when ALL of
  these hold: the checks are green, no thread is open, and `coderabbit` has reviewed THE HEAD THAT IS MERGED.
  **`review-gate` answering `merge_allowed: true` is not that proof**: it also answers it through the
  `review_complete_after_handling` credit of an EARLIER head (#116 merged that way). Read the head at the provider:
  CodeRabbit's summary comment on the pull request carries `coveredCommitId`; it must equal the head SHA that is merged. A commit
  pushed after the review (a fix for a comment included) makes the head a new one: re-trigger the review, wait for it, and read
  the marker again. If CodeRabbit cannot review that head (its rate limit, for example), the plan STOPS, reports the head, the
  covered head and the refusal, and asks the operator; it does not merge on an earlier head and does not wait for a waiver that
  nobody gave. A comment the plan is not 100 % sure about is not guessed: the plan stops there and reports it. The plan never
  touches `release.current-version`, never enables auto-merge any other way and never merges a second pull request.
- Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): an open Sonar
  finding at the head is fixed in a pushed commit, or dismissed only on the operator's selection; the read at the head is
  reported as a number, with `unknown` for a failed read and never `0`.

## Claim Labels

- OBSERVED: `web-mock/start.sh` (128 lines) starts the mock in the background with `-s` (default `workshop`), `-p`, `-t`, `-f`,
  keys `target/web-mock-<port>.pid` and `.log` by the port, waits for the line "Web mock listening on" for up to 15 s and
  asks nothing; `web-mock/stop.sh` stops only the mock of a port and refuses a PID whose command is not `*WebMockCli*` — read at
  `0c37981` on 2026-12-07.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: web-mock/start.sh (128 lines) and stop.sh (66 lines) read in full at 0c37981: options -s -p -t -f, default workshop, pid and log keyed by port, 15 s readiness, stop refuses a PID whose command is not *WebMockCli*
- OBSERVED: `web-app` has no shell script; its dev server is `npm run dev` (`web-app/package.json:13`, `vite`), its ports come
  from `AUDIT_NOTARY_WEB_PORT` (default 5173) and `AUDIT_NOTARY_MOCK_PORT` (default 7420) through `web-app/src/lib/ports.ts`,
  and `holdsAssignedPort` is true only when `AUDIT_NOTARY_WEB_PORT` is set — read at `0c37981`.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: web-app/package.json:13 dev is vite; web-app/src/lib/ports.ts read: AUDIT_NOTARY_WEB_PORT 5173, AUDIT_NOTARY_MOCK_PORT 7420, holdsAssignedPort true only when the web port variable is set; git ls-files lists no web-app shell script
- OBSERVED: the mock's control plane has `GET /mock/state`, `GET /mock/scenarios` and `POST /mock/scenario`
  (`web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java:625-632`); `primary.txt` lists `workshop`,
  `first-login`, `read-only`, `degraded`, `empty`, `no-rights`, and each of the twelve scenario `.json` files at the top of `scenarios/` carries a `"description"` line
  (`grep -c`; `workshop` reads one at line 4) — read at `0c37981`; the plan reads each of the six texts when it writes the menu.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: MockEngine.java:625-632 routes GET /mock/state, GET /mock/scenarios, POST /mock/scenario; primary.txt read: workshop first-login read-only degraded empty no-rights; grep -c description reads 2 to 167 hits in each of the twelve scenario json files
- OBSERVED: the end-to-end suite starts and stops the mock through `web-mock/start.sh` and `stop.sh -p <port>`
  (`web-e2e/global-setup.js:81,90`, `web-e2e/scripts/run-shards.js:33`), always with `-s`; the reference menu is at
  `/Users/oliver/git/pm-mcp-clients/pm-mock-runtime/start.sh` (section 3, "Dynamic scenario selection", about lines 160-230) and
  uses `[ -t 0 ]`, `sed` for the description and a default entry — read at `0c37981`.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: web-e2e/global-setup.js:81,90 and run-shards.js:33 call web-mock/start.sh and stop.sh -p; reference start.sh lines 160-235 read: uses [ -t 0 ], sed for the description, a default entry, primary.txt
- OBSERVED: the three-command block is at `doc/development/README.adoc:93-101`, the mock's usage block at
  `web-mock/README.adoc:18-22`, the web app's `npm run dev` line at `web-app/README.adoc:302` — read at `0c37981`.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: doc/development/README.adoc:93-101 three-command block, web-mock/README.adoc:18-22 usage block, web-app/README.adoc:302 npm run dev, read at 0c37981
- HYPOTHESIS: `POST /mock/scenario` accepts `{"scenario": "name"}` for the six primary names and answers with a body the
  script can read for success or refusal — confirm/refute at `MockEngine.java` § `switchScenario` and its test (verify-at-outline).
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: MockEngine.java:657-680 switchScenario reads the scenario field, answers 200 with the state body, 404 MOCK_UNKNOWN_SCENARIO, 422 MOCK_INVALID_SCENARIO, 422 REQUIRED for a blank name; re-read by the orchestrator and by the three-layer leaf
- HYPOTHESIS: the `npm run dev` process tree can be found and stopped from the PID the script records (npm, then node, then
  Vite as children), and the Vite process's command line names `vite` and the checkout — confirm/refute by starting it once and
  reading `ps` (verify-at-outline; the mock's guard pattern `*WebMockCli*` has no counterpart yet).
  - verdict: unverifiable | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: the real npm to node to Vite process tree and its command line are shown only by a run: the lane's progress file lines 9 and 13 report node <checkout>/web-app/node_modules/.bin/vite under PID 74427 (npm) on macOS, and dev-server.sh:65-76 matches that shape, but no reading settles it and the orchestrator did not start a dev server
- HYPOTHESIS: no other file in the repository starts the dev server by a script that this plan would shadow
  (`web-e2e/scripts/` start Vite themselves) — confirm/refute by searching `web-e2e/scripts`, `web-e2e/playwright.config.js`
  and `.claude/skills/` for `vite` and `npm run dev` (verify-at-outline).
  - verdict: corroborated | checked_at: ffe10755f00423712e72f5f899dcd2cf34bbce7a | by: quality-improvements/analyze | rescoped: n/a | evidence: grep over web-e2e/scripts, web-e2e/playwright.config.js and .claude/skills at ffe1075: web-e2e/playwright.config.js:89 and .claude/skills/execute-plan/scripts/e2e.sh:42 start Vite by npm run dev themselves, .claude/skills/audit-notary-design/SKILL.md:455 shows the manual command; no file calls or is shadowed by web-app/start.sh
- Verify-first clause: before it writes the menu, the plan reads `web-mock/start.sh`, `web-mock/stop.sh`, the reference menu and
  `switchScenario`, and before the web-app scripts it runs `npm run dev` once by hand and reads the process tree and the
  readiness line. A premise that no longer holds is reported, not worked around.

## Expected Surface

- OBSERVED: `web-mock/start.sh`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `doc/development/README.adoc`
- HYPOTHESIS: `web-app/start.sh`
- HYPOTHESIS: `web-app/stop.sh`
- HYPOTHESIS: `web-mock/scripts/start-menu.test.sh`
- HYPOTHESIS: `web-app/scripts/dev-server.test.sh`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none in flight (the queue holds no other live row). `doc/development/README.adoc` is also named by the retired,
  unlaunched PLAN-19 (`plans/archive/PLAN-19-docs-corrections.md`); if the operator restores PLAN-19, the two touch different
  hunks of that page and run one after the other.
- Adjacent to: `web-e2e/global-setup.js`, `web-e2e/scripts/run-shards.js` (they call the mock's scripts with `-s` and must not
  change behaviour), `web-app/vite.config.ts` and `web-app/src/lib/ports.ts` (read, not edited), the mock's Java sources (not
  edited), and `web-mock/stop.sh` (read; edited only if the stop entry needs a flag, and then without changing its current
  behaviour).

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-20-dev-start-stop.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
