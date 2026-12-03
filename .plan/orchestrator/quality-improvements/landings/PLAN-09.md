# Landing: PLAN-09 — Web-app unit tests that time out under load

epic: quality-improvements
plan: PLAN-09 (plan-marshall plan `plan-09-slow-tests-under-load`)
pr: #79, merged by the merge queue as `9b57a17` on 2026-12-02 (16 changed files, 427 insertions, 82 deletions)
landing message: `inbox/plan-09-slow-tests-under-load-014.md` (kind `landing`; `landing-check`: `complete: true`, no missing key)

> Read from the message, `git diff 5c35a99 9b57a17`, `gh pr view 79`, and `origin/main` at `9b57a17`
> (`doc/development/README.adoc` § Baseline at `5c35a99` and the runs after the change, `web-app/vite.config.ts`,
> `web-e2e/tests/{samm,incidents}.spec.js`). Not re-run by the orchestrator: any test, and the figures of the documents.

## Deliverable fidelity

The operator narrowed the plan twice during execute, each time on measured evidence (message 014), so the shipped plan is not
the staged spec.

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Measure the slow tests alone and under load | Baseline read from CI run `46702738076` (`5c35a99`: 2,962 tests, 132 files, Vitest 102.4 / 99.3 / 123.6 s); local figures each carry their load average (19 to 54, never idle). `doc/development/README.adoc` § Baseline at `5c35a99` | Changed: no idle figure was possible; CI is the base |
| 2 Make the slow tests cheap, limit stays 15,000 | 7 unit-test files: `editors`, `sheet`, `lens`, `persons`, `configuration`, `leave`, `release`, `catalogue`; the 200-threat and 100-person limits proven in `threats/model.test.ts` and `directory/directory.test.ts` | Narrowed: 6 files of the spec's 13 not touched (`wizard`, `transfer`, `forms/table`, `forms/pickers`, `isms/risk-new`, `categories/editor`), because CI showed none above 4 s and the loaded local run named 12 tests in 7 files |
| 3 Settle the three Playwright failures | `samm.spec.js` (waits for the practice read before switching state) and `incidents.spec.js` (the preview's render request left out of "nothing was sent") fixed as races; `documents.spec.js:762` passed 5 of 5 alone and is left as load | Done, with the verdict per failure below |
| 4 Documents | `doc/development/README.adoc`, `web-app/README.adoc`, `web-e2e/README.adoc`, and the comment above `testTimeout` | Done; the unmet targets are stated in the documents |

## Three-layer analysis

- **Specified.** Done-when: the limit stays 15,000, the test count does not fall, no assertion weakens, the slowest test of
  a changed file stays under 7.5 s, five clean full-suite runs on a loaded machine. The first two hold (below); the last
  two are **not met** and the documents say so (Targets).
- **Implemented.** `testTimeout` is `15_000` at `9b57a17` (`web-app/vite.config.ts:131`; only the comment above it
  changed). Test-case count of the changed unit-test files: `editors.test.ts` 40 → 39 (the two 200-row limit tests merged
  into one that draws 3 rows), `model.test.ts` 35 → 36, `directory.test.ts` 14 → 15, the others unchanged, so the net is
  +1 (2,962 → 2,963 reported by the plan). The real limits (200 threats, 100 persons) are proven in tests that draw no
  table. Whether "no test removed" holds for the merged `editors.test.ts` pair is a reading: two tests became one, and the
  proof moved to `model.test.ts`.
- **Correct.** Not shown by reading; read in the plan's results and the provider:
  - **Weakened assertions, found by the bot and not by the plan.** CodeRabbit's three review comments (PR #79) were real:
    speed-motivated replacements of role queries by text or raw `tr` counts dropped the accessible-name and visibility
    checks, in `configuration.test.ts`, `release.test.ts`, `lens.test.ts` and `sheet.test.ts`. Fixed in TASK-9 (`68c1a2a`)
    and answered on the PR. The plan's own "no weaker assertion" check did not catch them (candidate lessons 006 to 008,
    filed as one lesson).
  - **One residual.** The rights test of `configuration.test.ts` times out at a load of about 40 (19.2 s, 26.0 s;
    15.5 s alone, 6.0 s in a quieter run). CI at head is green. Q-Gate finding 812132 accepted by the operator. The
    plan's own diagnosis: its time is two dialogs of the row editor and the save of the whole form, what it tests.
  - **Playwright, per failure.** `samm.spec.js:98` and `incidents.spec.js:1355` failed once in five runs alone before the
    change and passed 5 of 5 after: races, fixed at the cause. `documents.spec.js:762` passed 5 of 5 alone: load.
    PLAN-08's reading ("load or real is not decided") is thereby decided for all three.

## Targets

| Target | Result |
|---|---|
| Limit stays 15,000, Playwright 30,000 | **Met** (vite config at `9b57a17`; no Playwright config in the diff) |
| No test removed or weakened | Met in the diff after TASK-9; the `editors.test.ts` merge is the one reading above |
| No workflow, dependency or `.github/project.yml` change | **Met** (none in the 16 files) |
| Every changed file's slowest test under 7.5 s | **Not met**: the slowest took 8.6 s (`sheet.test.ts`, loaded run); idle figure not measured |
| Whole suite passes under load | Partly: 12 time-outs before at a load of 30 to 50, 0 in three clean runs at 10 to 40, 1 (the residual) in one run at about 41 |
| Five clean full-suite runs on a loaded machine | **Not met**: three clean runs and one with a single time-out |
| Sharded e2e runs finish cleanly | **Not met**: 2 of 5 made, neither finished cleanly at a load of about 40 |

## Conformance

- **Scope.** 12 of the 16 files are in the staged surface; 4 are outside: `directory/directory.test.ts` (new tests for
  the 100-person limit), `threats/model.test.ts` (the 200-threat limit), `threats/lens.test.ts`, and `web-app/vite.config.ts`
  (the comment only; the spec said "the limit, untouched" and the value is untouched). The message names two of the four
  (`directory.test.ts`, `lens.test.ts`). Six staged test files were not touched, the intended outcome of the narrowing.
  No file of PLAN-01/02's open worktrees was edited by this plan.
- **Review.** Reviewed this time: CodeRabbit left three comments (fixed, answered); the provider also lists a Sourcery
  `APPROVED` review, where the message says Sourcery refused on a quota and is optional (a later review, not re-checked).
  `landing-check` complete: `unresolved_review_threads=0`, `review_body_findings_total=2`, `review_body_findings_handled=2`.
  The incomplete-landing defect of PLAN-06 and PLAN-08 did **not** recur here.
- **Pre-push gate.** Reused the whole-tree quality-gate and module-tests runs on the same commit instead of re-running
  every arm; its record says the per-bundle sweep was not run (message 014). A `quarkus-alignment` job once failed on a
  Maven Central HTTP 429 and passed on re-run.

## Metrics

21,540,675 tokens, 46,633 s wall (12.95 h), 6 of 6 deliverables, `claude-sonnet-5-5`, effort `medium`. Message 012 says the
5-execute row was over-covered by summed cumulative dispatch rows (6.85M, non-cumulative read about 1.04M); the landing's
21.5M was not re-derived by the orchestrator. 5-execute took 36,570 s of wall time for 222 s worked (message 013).

## Routing

- Nine messages are plan-marshall or project defects, filed in the local store as six lessons (`2026-12-02-16-001..006`):
  001+002 → phase-3-outline (declare a measurement-gated edit as a file to survey); 006+007+008 → a project lesson on the
  web-app tests (keep visibility and accessible name when a query is made cheaper); 009+010 → build-maven classification of
  load-driven timeouts; 011 → phase-5-execute measurement-first specs; 012 → manage-metrics cumulative dispatch rows;
  013 → re-attach to a queued build job. Route them out with the `lessons` verb.
- Epic knowledge, not lessons: 003 and 004 are two durable project facts about the architecture data (the documentation
  module has no `module_testing` profile; the web-app test and component sit under two modules, Maven and npm, so the
  test/impl validator flags every such pair); 005 repeats the owner's rule "judge timing on CI" (memory
  `use-ci-as-neutral-ground-for-timing`). See the epic Watches.

## Follow-ups

1. PLAN-01 and PLAN-02 are parked with open worktrees and now rebase onto `main` at `9b57a17`; resume them.
2. The residual rights test of `configuration.test.ts`: fixing it needs a component-side or concurrency change outside
   this plan (message 014; PR non-goals). Whether to stage that is the operator's choice.
3. The `-T 1C` and `testTimeout` Watch (PLAN-06) is answered in part: the failures went from 12 to 1 under load; retire it
   after PLAN-01 and PLAN-02 run the suite clean.
4. The 18-minute CI floor for the default e2e target stays the owner's decision (landing PLAN-08).
