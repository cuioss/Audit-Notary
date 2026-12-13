# PLAN-09: Tests that time out under load

epic: quality-improvements
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-09-slow-tests-under-load.md` and is queued as one row file, `queue/PLAN-09.json`,
> in the epic ledger. Once the landing is reconciled the pair is relocated to
> `plans/archive/` and `queue/archive/`, so a pointer to this spec names a LIVE
> `plans/PLAN-09-slow-tests-under-load.md` path; the archived file stays in the tracked tree
> as the audit record and is readable there, and `orchestrator archive-plan
> --restore` is what brings it back to the live path.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

A fixed set of web-app unit tests fails with `Test timed out in 15000ms` whenever the machine is busy, and three
Playwright tests failed in a sharded local run. PLAN-08's own runs hit the Vitest timeouts six times (4, 5, 4, 27, 1 and 2
of 2,962 tests), so the operator had to skip the web-app tests in the pre-push gate. PLAN-06 named the cause as a Watch
(`testTimeout: 15_000`, a 1.76× margin over the slowest test, `editors.test.ts` with 200 rows) and its rule is that a
test near the limit is made cheaper, not given more time. This plan makes those tests cheap enough to pass under load
without raising the limit, removing a test or weakening what it proves, and settles whether the three Playwright
failures are load or a real race.

## Deliverables

1. **Measure which tests are slow, alone and under load.** From PLAN-08's archived logs the repeat offenders are known
   (below); the plan measures them: the time of each test in a full `vitest run` on an idle machine, and in one run
   while a sharded `-Pe2e` run occupies the machine, and records the table in `doc/development/README.adoc` § *The
   slowest Vitest files* (replacing its figures where they changed). A test is *slow* here when it takes more than
   half the limit (7.5 s) in either run.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **Make every slow test cheap, keeping what it proves.** The recorded offenders are the two `ThreatTable` tests that
   render 200 threats (`threats/editors.test.ts`: "refuses a new threat when the model holds the most it may" and
   "… that the list filled up for while the dialog was open"), the 100-person import (`directory/persons.test.ts`: "takes
   at most 100 persons at once, and says so at the act that would add more"), the German wording of the threats sheet
   (`threats/sheet.test.ts`), the actions of a right as a table (`configuration/configuration.test.ts`), and, in the run
   with 27 failures, `configuration/leave.test.ts`, `forms/table.test.ts`, `threats/wizard.test.ts`,
   `threats/transfer.test.ts`, `samm/release.test.ts`, `isms/risk-new.test.ts`, `categories/editor.test.ts`,
   `i18n/catalogue.test.ts` and `forms/pickers.test.ts`. For each, find where the time goes (rendering 200 rows, a full
   catalogue, `userEvent` typing, repeated `render`) and remove the cost: render fewer rows through the unit that owns
   the limit with the limit lowered for the test where the limit is a constant it can inject, prove the real limit (200,
   100) in a test that does not render a table, share one render between assertions, use `fireEvent` where typing is not
   what the test is about. A fix that raises `testTimeout`, a per-test timeout, `retry`, `skip` or `todo` is not one.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
3. **Decide whether the three Playwright failures are load or a race.** `documents.spec.js:762` (a local user is asked
   for the password before a step that declares step-up), `incidents.spec.js:1355` (the same for the review of an
   incident) and `samm.spec.js:98` (a save by another assessor refreshes the practice) failed in a 4-shard local run
   (1,002 passed, 3 failed) and passed or were not reached in others. Run each alone and in the shard, at least five
   times each; a failure that happens alone is fixed at its cause (a wait on a state, not on time; a mock state not reset);
   one that happens only under load is recorded with its measured times in `web-e2e/README.adoc` and the shard default
   (`min(4, floor(CPUs / 2))`) is checked against it. Sweep tests that exceed 6 s under load are out of scope here (they
   are the sweeps' own target and `/e2e-sweep-findings` handles their findings).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: module-tester
4. **Say what is now true.** `doc/development/README.adoc` (the slowest-files table, the Watch's two numbers: the margin
   of the slowest test and the failure count under load) and `web-app/README.adoc` where it names the 15 s limit.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

Four deliverables: under the scope-bloat guard, so no split is needed.

Done when:

- No test of the web app takes more than 7.5 s (half of `testTimeout`) in a full `vitest run` on an idle machine at the
  head, and the recorded offenders are under 5 s. The baseline is the measurement of deliverable 1 at the base sha, where
  the offenders take 16 to 44 s under load. New at this plan, so the offenders fail it at the base sha.
- Five consecutive full web-app test runs on an idle machine, and one run beside a sharded `-Pe2e` run, end with no
  `Test timed out`. At the base sha the loaded run fails (PLAN-08's runs).
- `testTimeout` in `web-app/vite.config.ts` is 15,000 at the head, the number of tests is not lower than at the base sha
  (2,962) and no test is skipped, retried or marked `todo` that was not. Preservation: holds at the head.
- Each of the three Playwright tests passes in five runs alone and in five runs in a shard at the head, or its failure under
  load is recorded with the measured times and the reason it was not fixed.
- The documents name the same figures.

Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): the
Done-when also lists the open-finding read at the head (the pull request's open new-code findings, issues plus the
security hotspots still to review, and the rules left open, `unknown` for a failed read and never `0`).

## Standing Constraints

- **The limit stays.** `testTimeout: 15_000` (`web-app/vite.config.ts:126`) and the Playwright `timeout: 30_000` are not
  raised, and no test gets a timeout of its own: the rule of PLAN-06 stands.
- **No test is removed or weakened.** Every assertion of a changed test is still made, on the real limits (200 threats, 100
  persons); a lowered limit is only ever in a test of the rendering, never the only proof of the real one.
- The test files of the threats, directory and configuration views are also edited by PLAN-03 and PLAN-04. This plan
  runs first and changes the tests' cost, not their subject; PLAN-03 and PLAN-04 rebase onto it.
- Measure on an otherwise idle machine, with `-T 1C` as the build runs it, and say so; a loaded measurement is labelled
  loaded.
- No new dependency (owner's approval, `AGENTS.md`); do not touch `.github/project.yml`; no workflow change.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an open Sonar
  finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the question tool names each
  finding key, the progress record records the selection as `operator-selected: {issue-key}: {reason}`, and the chosen
  key is transmitted through the plan-less transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest
  transition --issue-key {key} --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own,
  and `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a silent pass.
  The merge gate reads the open-finding count at the head — `0` confirmed, or every remaining finding's key selected by
  the operator — and an `undecidable` read blocks.
- Builds go through the build server, one slot. Do not run the pre-push gate with `-Dskip.npm.test=true`: the web-app
  tests are what this plan makes passable.

## Claim Labels

- OBSERVED: the web-app unit tests timed out with `Test timed out in 15000ms` in six of PLAN-08's runs — 4, 5, 4, 27, 1
  and 2 of 2,962 tests — read in the archived logs
  `.plan/local/archived-plans/2026-12-01-quality-improvements-plan-08-e2e-duration/build-results/{default,web-e2e}/`.
- OBSERVED: the failing files, counted over those runs: `threats/editors.test.ts` 11, `configuration/configuration.test.ts` 10,
  `threats/sheet.test.ts` 6, `directory/persons.test.ts` 4, `configuration/leave.test.ts` 3, `forms/table.test.ts` 2 and one each
  for `threats/wizard`, `threats/transfer`, `samm/release`, `isms/risk-new`, `categories/editor`, `i18n/catalogue` and
  `forms/pickers` — same logs.
- OBSERVED: the same tests take 16 to 44 s under load (`editors.test.ts` 42.0 s and 44.2 s, `persons.test.ts` 16.6 to 26.8 s)
  and the whole web-app suite took 231.6 s in the run with 27 failures and 576.4 s in the run with 4 (`Duration` lines of the same logs) — the time of one run varies by a factor of 2.5 with the load, and which run was the loaded one is not recorded.
- OBSERVED: two of the offenders render 200 threats (`web-app/src/lib/views/threats/editors.test.ts:175-192`, `MAX_THREATS`
  at `threats/ThreatTable.svelte:236`).
- OBSERVED: in a 4-shard local run 1,002 tests passed and 3 failed (`documents.spec.js:762`, `incidents.spec.js:1355`,
  `samm.spec.js:98`) — `web-e2e/maven-2026-12-01-090555.log`.
- HYPOTHESIS: the cost of the 200-row and 100-person tests is the render of the rows, not the logic — confirm/refute with a
  per-test profile at `web-app/src/lib/views/threats/ThreatTable.svelte` and `directory/persons.test.ts` (verify-at-outline).
- HYPOTHESIS: the limit constants can be injected or exercised without a rendered table — confirm/refute at
  `web-app/src/lib/forms/` (the `MAX_*` limits and `form.table.max`) (verify-at-outline).
- HYPOTHESIS: the three Playwright failures are load, not races — confirm/refute by the repeat runs of deliverable 3 at
  `web-e2e/tests/documents.spec.js`, `incidents.spec.js`, `samm.spec.js` (verify-at-outline).
- Verify-first clause: the whole Expected Surface, the list of slow tests and the three Playwright causes are settled
  against the implementing source and the measurement at outline before scoping; a refuted hypothesis loops back.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/threats/editors.test.ts`
- OBSERVED: `web-app/src/lib/views/threats/sheet.test.ts`
- OBSERVED: `web-app/src/lib/views/threats/wizard.test.ts`
- OBSERVED: `web-app/src/lib/views/threats/transfer.test.ts`
- OBSERVED: `web-app/src/lib/views/directory/persons.test.ts`
- OBSERVED: `web-app/src/lib/views/configuration/configuration.test.ts`
- OBSERVED: `web-app/src/lib/views/configuration/leave.test.ts`
- OBSERVED: `web-app/src/lib/forms/table.test.ts`
- OBSERVED: `web-app/src/lib/forms/pickers.test.ts`
- OBSERVED: `web-app/src/lib/views/samm/release.test.ts`
- OBSERVED: `web-app/src/lib/views/isms/risk-new.test.ts`
- OBSERVED: `web-app/src/lib/views/categories/editor.test.ts`
- OBSERVED: `web-app/src/lib/i18n/catalogue.test.ts`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `doc/development/README.adoc`
- HYPOTHESIS: `web-e2e/tests/documents.spec.js`, `web-e2e/tests/incidents.spec.js` and `web-e2e/tests/samm.spec.js` — only if a failure is
  a real race (verify-at-outline, deliverable 3)
- HYPOTHESIS: `web-app/src/lib/views/threats/ThreatTable.svelte` — only if the cost is in the component, not the test (verify-at-outline,
  deliverable 2)

## Dependencies and Sequencing

- Depends on: none (PLAN-08 shipped as #78).
- Overlaps with: PLAN-03 and PLAN-04 edit tests of the directory, configuration and threats views (and `web-e2e/`). This plan
  changes how those tests are built, not what they prove, so PLAN-01 to PLAN-05 start after it lands and rebase onto it, as
  after PLAN-06 and PLAN-08. PLAN-01 and PLAN-02 are parked.
- Adjacent to: `web-app/vite.config.ts` (the limit, untouched), the sweeps (their findings go through `/e2e-sweep-findings`),
  and the Playwright-in-CI decision (a Watch, not this plan).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-09-slow-tests-under-load.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
