# PLAN-10: The rights test that still times out under load

epic: quality-improvements
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-10-rights-test-under-load.md` and is queued as one row file, `queue/PLAN-10.json`,
> in the epic ledger. Once the landing is reconciled the pair is relocated to
> `plans/archive/` and `queue/archive/`, so a pointer to this spec names a LIVE
> `plans/PLAN-10-rights-test-under-load.md` path; the archived file stays in the tracked tree
> as the audit record and is readable there, and `orchestrator archive-plan
> --restore` is what brings it back to the live path.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

PLAN-09 (#79) made the slow web-app unit tests cheap and cut the failures of a full run under load from twelve to one.
The one that remains is the rights test of `configuration.test.ts` ("edits the actions of a right as a table of one
column inside the row, and adds a right that can be completed"): it timed out at a load of about 41 (26.0 s against the
15 s limit), took 32.8 s in the first sharded run, 15.5 s alone and 6.0 s in a quieter run, and PLAN-09 stopped there
because "fixing that needs a component-side or concurrency change". Yet in CI, on the baseline `5c35a99`, the slowest test
of the whole file took 0.90 to 1.39 s. This plan finds out why the same test costs 1 s in CI and 6 to 33 s on the
developer machine, and removes the cost, without raising the limit, weakening the test, or skipping it. The slowest test of
the suite, `views/threats/sheet.test.ts` ("changes in its row, keeps the draft for the person, and saves the whole list for
everyone", 8.6 s in PLAN-09's loaded run) is above PLAN-09's own line of 7.5 s and is measured the same way.

## Deliverables

1. **Find where the time of the two tests goes.** Profile the rights test and the `sheet.test.ts` test alone, then in a
   full `vitest run`, then with the machine loaded (a sharded `-Pe2e` run beside it), and write the figures with their
   load averages into `doc/development/README.adoc` § *The slowest Vitest files*. Split the time of the rights test into
   its parts (render of the whole form, the first dialog, the nested dialog, the two `waitFor`s of `dialogNamed`, the
   click on Add, the save and its re-validation) and say which part grows with the load. Explain the factor between CI
   (about 1 s) and the local machine in the same figures.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **Remove the cost, keeping what the tests prove.** Where the cost is in the test, cut it as PLAN-09 did: scope the
   query, share a render, draw fewer rows, read elements directly. Where it is in the component (the row editor's
   validation of a nested table on every input; a derivation that runs per row; the form re-validated for a dialog that
   changes one row) or in the runner (the workers beside `-T 1C`, the fake timers with `shouldAdvanceTime`, which make
   `waitFor` poll), change that, and say so in the commit. A fix that raises `testTimeout`, gives a test its own
   timeout, retries, skips or marks `todo` is not one.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
3. **Keep what PLAN-09 learned.** Every query replaced for speed keeps the accessible-name and visibility checks the
   role query made (lesson `2026-12-02-16-002`: CodeRabbit found three weakened assertions in #79); the task sweeps the
   whole change for them before the commit and lists the replaced queries in the pull request.
   - Skills: pm-dev-frontend:jest-testing
   - Persona: module-tester
4. **Say what is now true.** `doc/development/README.adoc` (the slowest-files table, the figures of the rights test and
   the Watch's failure count under load) and `web-app/README.adoc` where it names the residual. Also correct the two
   sentences PLAN-08 left behind: since #78 the accessibility sweep is its own target (`-Pe2e-sweeps`) and is not part of
   the default end-to-end run, so "the accessibility sweep adds about 20 minutes to the full end-to-end run" is no longer
   true in `doc/concepts/web-app.adoc` (open question 165, near line 466) and in `doc/specification/rest-api.adoc` (the
   point near line 7885, "costs about 20 minutes of the full end-to-end run"). Keep the owner's question itself (drop the
   German-light pass, or run the phone pass in the phone project) and say that it now concerns the sweep target and the
   `E2E Sweeps` run on `main`, whose duration is in `doc/development/README.adoc`. The figures come from that document,
   not from a new run; the sweep target is not run for this.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter

Four deliverables: under the scope-bloat guard, so no split is needed.

Done when:

- The rights test takes under 5 s in a full `vitest run` at a load average of 40 or more from other projects, or the
  figure it does take is recorded with the load it ran under and the part that cannot be removed. The baseline is
  PLAN-09's record: 6.0 s at a load of about 11 to 35 and 26.0 s at about 41. New at this plan, so the rights test fails
  it at the base sha.
- Five consecutive full web-app test runs on a loaded machine end with no `Test timed out`. At the base sha the loaded
  run fails (PLAN-09's record).
- No test of the web app takes more than 7.5 s in a full run (the line PLAN-09 set and did not meet: 8.6 s).
- `testTimeout` in `web-app/vite.config.ts` is 15,000 at the head, the number of tests is not lower than at the base sha
  (2,963) and no test is skipped, retried or marked `todo` that was not. Preservation: holds at the head.
- The documents name the same figures, and what is not met is said in them.
- `doc/concepts/web-app.adoc` and `doc/specification/rest-api.adoc` no longer say that the accessibility sweep is part of
  the full end-to-end run, and `git grep -n "20 minutes"` over `doc/` names no sentence that does. New at this plan, so
  the two sentences fail it at the base sha.

Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): the
Done-when also lists the open-finding read at the head (the pull request's open new-code findings, issues plus the
security hotspots still to review, and the rules left open, `unknown` for a failed read and never `0`).

## Standing Constraints

- **The limit stays.** `testTimeout: 15_000` (`web-app/vite.config.ts:131`) and the Playwright `timeout: 30_000` are not
  raised, and no test gets a timeout of its own: the rule of PLAN-06 stands.
- **No test is removed or weakened.** Every assertion of the changed tests is still made. A component change keeps the
  behaviour the tests, the specification and the end-to-end tests assert; the end-to-end tests of the configuration
  editor (`web-e2e/tests/`) are run alone for the changed view before the pull request.
- Measure with the load average written next to every figure; the machine is shared with other projects and is never
  assumed idle (memory: judge timing on CI when in doubt, and read the CI log of the pull request for the same tests).
- No new dependency (owner's approval, `AGENTS.md`); do not touch `.github/project.yml`; no workflow change.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an open Sonar
  finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the question tool names each
  finding key, the progress record records the selection as `operator-selected: {issue-key}: {reason}`, and the chosen
  key is transmitted through the plan-less transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest
  transition --issue-key {key} --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own,
  and `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a silent pass.
  The merge gate reads the open-finding count at the head — `0` confirmed, or every remaining finding's key selected by
  the operator — and an `undecidable` read blocks.
- Builds go through the build server, one slot. Do not run the pre-push gate with `-Dskip.npm.test=true`.
- The measurement is the first task and may need a machine that is not loaded by other projects; if there is no such
  window, say which source governs (the CI log of the head) and ask once, before the first run, not inside the leaf
  after it (lesson `2026-12-02-16-004`).

## Claim Labels

- OBSERVED: the rights test timed out at 26.0 s in a full run at a load average of 41.3 / 38.2 / 40.7, took 32.8 s in the
  first sharded run, 15.5 s alone and 6.0 s in a quieter full run — `doc/development/README.adoc` at `9b57a17`
  (§ *The slowest Vitest files*, the runs after the change).
- OBSERVED: on CI, run `46702738076` of the baseline `5c35a99`, the slowest test of `configuration.test.ts` took 0.94,
  0.90 and 1.39 s in the three jobs, the file 16.6, 17.2 and 23.2 s — same document. That was before PLAN-09 changed this
  file, and the slowest test named there is not necessarily the rights test.
- OBSERVED: the slowest test of the suite in PLAN-09's first loaded run was "changes in its row, keeps the draft for the
  person, and saves the whole list for everyone" of `views/threats/sheet.test.ts`, 8.6 s, 6.4 s below the limit — same
  document and message 014 of PLAN-09.
- OBSERVED: `doc/concepts/web-app.adoc:466` and `doc/specification/rest-api.adoc:7885` at `9b57a17` say the accessibility
  sweep "adds about 20 minutes to the full end-to-end run" / "costs about 20 minutes of the full end-to-end run"; the
  sweeps left the default run in #78 — `doc/development/README.adoc` and `AGENTS.md` at `9b57a17`.
- OBSERVED: the rights test opens a form with 12 rights, an outer dialog (a right) and an inner dialog (its actions),
  and saves the whole form — `web-app/src/lib/views/configuration/configuration.test.ts:211-252`; the suite pins the
  clock with `vi.useFakeTimers({ shouldAdvanceTime: true })` in `beforeEach` (`:17-20`).
- HYPOTHESIS: most of the local cost is the `waitFor` of `dialogNamed` and `findByTestId`, which poll on a timer the
  fake clock advances, so each poll costs a full interval under load — confirm/refute by timing the test with real timers
  at `web-app/src/lib/views/configuration/configuration.test.ts` (verify-at-outline).
- HYPOTHESIS: the row editor validates the nested table of actions on every input of the outer row, so the cost grows
  with the rows of the form — confirm/refute with a profile at `web-app/src/lib/forms/RowEditor.svelte` and
  `web-app/src/lib/forms/validate.ts` (verify-at-outline).
- HYPOTHESIS: the number of Vitest workers beside the build's `-T 1C` oversubscribes the machine, so a CPU-bound jsdom
  test is slower by the factor of the run queue, and a lower worker count is the whole fix for the load — confirm/refute
  at `web-app/vite.config.ts` and `.mvn/maven.config` (verify-at-outline; a change here is a runner change, the limit
  stays).
- Verify-first clause: the whole Expected Surface and the part of the time each hypothesis explains are settled against
  the implementing source and the measurement at outline before scoping; a refuted hypothesis loops back.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/configuration/configuration.test.ts`
- OBSERVED: `web-app/src/lib/views/threats/sheet.test.ts`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- HYPOTHESIS: `web-app/src/lib/forms/RowEditor.svelte`, `web-app/src/lib/forms/TableField.svelte` and
  `web-app/src/lib/forms/validate.ts` — only if the cost is in the component (verify-at-outline, deliverable 2)
- HYPOTHESIS: `web-app/src/lib/views/configuration/ConfigurationView.svelte` — only if the cost is in the view
  (verify-at-outline, deliverable 2)
- HYPOTHESIS: `web-app/vite.config.ts` — only if the cost is in the runner's workers or timers; the value of `testTimeout`
  stays (verify-at-outline, deliverable 2)

## Dependencies and Sequencing

- Depends on: none (PLAN-09 shipped as #79).
- Overlaps with: PLAN-03 and PLAN-04 edit the views and tests of the directory, configuration and threats screens, and
  PLAN-01 and PLAN-02 (parked, with open worktrees) edit the forms kit (`forms/`), where a component change of this plan
  would land. A change only in the two test files is a rebase cost for them; a change in `forms/` is a conflict to
  settle, so the operator decides at emit whether PLAN-01 and PLAN-02 resume before or after this plan.
- Adjacent to: the Watch on `-T 1C` and `testTimeout` (retired when PLAN-01 and PLAN-02 run the suite clean), and the
  Playwright-in-CI decision (a Watch, not this plan).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-10-rights-test-under-load.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
