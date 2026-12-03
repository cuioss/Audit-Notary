# PLAN-08: Duration of the local end-to-end run

epic: quality-improvements
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-08-e2e-duration.md` and is queued as one row file, `queue/PLAN-08.json`,
> in the epic ledger. Once the landing is reconciled the pair is relocated to
> `plans/archive/` and `queue/archive/`, so a pointer to this spec names a LIVE
> `plans/PLAN-08-e2e-duration.md` path; the archived file stays in the tracked tree
> as the audit record and is readable there, and `orchestrator archive-plan
> --restore` is what brings it back to the live path.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

The full end-to-end suite (`./mvnw verify -Pe2e -pl web-e2e -am`, the `e2e` canonical command) runs about 2,240
Playwright tests one after the other in a single worker and takes one to two hours on the operator's machine; it holds
a build-daemon slot for that time, so the plans that run it block each other and every queued build behind them. PLAN-06
shortened the CI path and the Vitest loop, but CI does not run this suite at all (`skipPlaywrightTests` is `true`
unless `-Pe2e`), so its 4-minute figures say nothing about it. This plan makes the local full run several times
shorter without removing or weakening a test, and makes a red run stop early instead of after the full hour.

## Deliverables

1. **Baseline and targets for the full run.** Measure one full run on an otherwise idle machine on `main` (the Watch
   "Full end-to-end baseline" of the epic closes with it): wall time, the time per spec file and per project
   (`desktop`, `phone`), the test count, and the failures with their durations. Write them as a new table in
   `doc/development/README.adoc` § *Build duration* next to the existing Web E2E rows, state a target for the wall
   time after deliverable 2 (at least a halving, or the measured floor with the reason), and record that CI runs none
   of it. A failure of the baseline run is recorded with its test name and not fixed here.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **Run the suite in shards, each with its own mock and its own dev server.** The suite is serial because the mock
   is one shared instance whose profile the tests switch (`web-e2e/playwright.config.js` comment). Run N shard
   processes of `playwright test --shard=i/N`, each on its own pair of ports, with its own mock instance and its own
   Vite dev server, and `workers: 1` inside each shard. Needed for that: the port helper derives both ports from the
   shard index (`web-e2e/tests/helpers/ports.js`, `web-e2e/scripts/guard-ports.js` keeps naming the ports in one file);
   `web-mock/start.sh` and `stop.sh` key the PID and log file by port, because today one PID file per checkout
   (`web-mock/target/web-mock.pid`) makes a second start report "already running"; the global setup starts and stops the
   shard's own mock; a runner script under `web-e2e/scripts/` starts the shards, forwards the output with a shard
   prefix, and exits non-zero when any shard does; `web-e2e/pom.xml` runs it in the `playwright-test` execution. The
   shard count defaults from the machine's CPU count, with a ceiling, and a property sets it (`-Daudit-notary.e2e.shards=1`
   is today's behaviour). The spec files stay unchanged unless a test is found to depend on another test's state, which
   is then fixed in the test and recorded.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
3. **Balance the shards and make a red run stop early.** `theme-readability.spec.js` (893 tests) and
   `a11y-sweep.spec.js` (341) are 55 % of the tests and about two thirds of the time; if Playwright assigns whole files
   to a shard, one shard is as long as the file. Balance them (the sharding mode of Playwright or a split of the two
   generated matrices into several files that keep every case), and give the run a `maxFailures` limit with a property
   to lift it, so a run that is already red after a few minutes does not run for an hour (two runs on 2026-11-30 had
   4 and 9 failures at 55 % and 75 % progress).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
4. **Document the run.** `web-e2e/README.adoc` (running, the shards, the ports, the stop-early limit, how to run one
   spec or one shard) and `doc/specification/testing.adoc` where it describes the e2e run, so both say what the run
   does now.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

Four deliverables: under the scope-bloat guard, so no split is needed.

Done when:

- The test count of the full run is the same before and after (`playwright test --list` reports the same total and the
   same per-file counts at the baseline sha and at the head). Preservation: holds at the head.
- Two full runs on an otherwise idle machine, serial (`-Daudit-notary.e2e.shards=1`) and sharded, end with the same
   set of passed and failed tests; the wall time of the sharded run meets the target of deliverable 1 or states the
   measured floor.
- Two shards started at once do not share a mock PID file, a port or a log file: `web-mock/start.sh -p A` and
   `-p B` run side by side and `stop.sh -p A` leaves B running. New at this plan, so it fails at the baseline sha.
- A run with a test forced to fail stops after the `maxFailures` limit and reports it; a run with the limit lifted does
   not. New at this plan, so it fails at the baseline sha.
- The README, the testing specification and the Build duration section of `doc/development/README.adoc` name the same
   shard property, the same default and the same limit.

Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): the
Done-when also lists the open-finding read at the head (the pull request's open new-code findings, issues plus the
security hotspots still to review, and the rules left open, `unknown` for a failed read and never `0`).

## Standing Constraints

- **No test is removed, skipped or weakened, and no case is dropped from a generated matrix.** The coverage choices of
  owner point 165 (drop the German-light pass of the accessibility sweep, run its phone pass in the phone project) are
  the owner's and are not part of this plan; the plan makes the same tests faster.
- **No change to what CI runs.** Placing the Playwright suite in CI (a merge-queue lane, a nightly run) adds a lane and
  cost and needs the owner's approval; it is a Watch of the epic, not a deliverable. Do not touch `.github/project.yml`
  (`AGENTS.md`, _Releases_) and add no workflow.
- No new dependency (owner's approval, `AGENTS.md`); the runner script uses Node and the tools already present.
- Measure on an otherwise idle machine, and say so in the record: a run that shares the machine with other builds
  reads slower and times tests out (the failing tests of the 2026-11-30 runs took 5 to 14 s against 3 s).
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an open Sonar
  finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the question tool names each
  finding key, the progress record records the selection as `operator-selected: {issue-key}: {reason}`, and the chosen
  key is transmitted through the plan-less transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest
  transition --issue-key {key} --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own,
  and `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a silent pass.
  The merge gate reads the open-finding count at the head — `0` confirmed, or every remaining finding's key selected by
  the operator — and an `undecidable` read blocks.
- Builds go through the build server; the shards are processes of one Maven execution, so the plan holds one daemon slot
  while it runs them.

## Claim Labels

- OBSERVED: the suite runs 2,239 tests in 26 files with one worker, `fullyParallel: false` and no local retries — read
  at `web-e2e/playwright.config.js` and `npx playwright test --list`.
- OBSERVED: `theme-readability.spec.js` lists 893 tests and `a11y-sweep.spec.js` 341, of 2,239 — read from
  `npx playwright test --list` on `main`; at 1,752 tests of one run they took 1,576 s and 1,001 s of 3,865 s.
- OBSERVED: CI runs the module without Playwright: `skipPlaywrightTests` is `true` and only the `e2e` profile sets it to
  `false` — read at `web-e2e/pom.xml:23` and `:166`; no file under `.github/` names `-Pe2e`.
- OBSERVED: the mock keeps one PID file per checkout, so a second `start.sh` reports "already running" — read at
  `web-mock/start.sh` (`PID_FILE="$TARGET_DIR/web-mock.pid"`) and `web-mock/stop.sh`.
- OBSERVED: the Vite dev server proxies `/api` and `/mock` to the port that `resolvePorts()` returns, read from the
  environment variables `AUDIT_NOTARY_WEB_PORT` and `AUDIT_NOTARY_MOCK_PORT` — read at `web-app/vite.config.ts:20,92`
  and `web-e2e/tests/helpers/ports.js`.
- OBSERVED: `playwright test` was running two suites of the epic on 2026-11-30 for 66 and 48 minutes and held both
  daemon slots (`~/.plan-marshall/build-queue.json`, two `active`, `admitted_under_max_slots: 2`).
- HYPOTHESIS: no test depends on the order or the state a test before it leaves in the mock, so a shard of any subset
  passes alone — confirm/refute by running each spec file alone and one shard alone at
  `web-e2e/tests/helpers/mock.js` § the scenario reset (verify-at-outline).
- HYPOTHESIS: Playwright assigns whole files to a shard unless `fullyParallel` is true, so one shard is as long as
  `theme-readability.spec.js` — confirm/refute against https://playwright.dev/docs/test-sharding and with
  `playwright test --shard=1/4 --list` (verify-at-outline).
- HYPOTHESIS: `maxFailures` is a Playwright configuration key and a command-line option that stops the run after that
  many failures — confirm/refute at https://playwright.dev/docs/test-cli and `web-e2e/node_modules/@playwright/test`
  (verify-at-outline).
- HYPOTHESIS: the memory and CPU of the operator's machine carry 4 shards (a Vite dev server, a mock JVM and a headless
  Chromium each) without making tests time out — confirm/refute by the two full runs of Done-when 2 at
  `web-e2e/playwright.config.js` § `timeout` (verify-at-outline).
- Verify-first clause: the whole Expected Surface and the shard design are settled against the implementing source at
  outline before scoping; a refuted hypothesis loops back to re-scope.

## Expected Surface

- OBSERVED: `web-e2e/playwright.config.js`
- OBSERVED: `web-e2e/global-setup.js`
- OBSERVED: `web-e2e/tests/helpers/ports.js`
- OBSERVED: `web-e2e/scripts/guard-ports.js`
- OBSERVED: `web-e2e/package.json`
- OBSERVED: `web-e2e/pom.xml`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `web-mock/start.sh`
- OBSERVED: `web-mock/stop.sh`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- HYPOTHESIS: `web-e2e/scripts/run-shards.js` — the new runner (a new file; name settled at outline)
- HYPOTHESIS: `web-e2e/tests/theme-readability.spec.js` and `web-e2e/tests/a11y-sweep.spec.js` — only if the balance
  is done by splitting the two files (verify-at-outline, deliverable 3)

## Dependencies and Sequencing

- Depends on: none.
- Overlaps with: PLAN-01, PLAN-03 and PLAN-04 name the directory `web-e2e/` as a HYPOTHESIS surface for the Playwright
  checks they add (new or changed `*.spec.js` files). This plan changes the harness (config, setup, ports, scripts,
  poms, docs) and touches a spec file only in the split case of deliverable 3, so the files disjoint except in that
  case. PLAN-01 and PLAN-02 are parked; they and PLAN-03 to PLAN-05 start after this plan lands and rebase onto it, as
  after PLAN-06. They then run the suite sharded.
- Adjacent to: `.github/workflows/` and `.github/project.yml` (no Playwright in CI, constraint above); the `web-app`
  Vitest loop and the CI path (PLAN-06, shipped as #73); the choices of owner point 165 on the sweep's coverage.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-08-e2e-duration.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
