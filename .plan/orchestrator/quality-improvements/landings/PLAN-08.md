# Landing: PLAN-08 — Duration of the local end-to-end run

epic: quality-improvements
plan: PLAN-08 (plan-marshall plan `quality-improvements-plan-08-e2e-duration`)
pr: #78, merged by the merge queue as `5c35a99` on 2026-12-01 (49 changed files, 2,281 changed lines)
landing message: `inbox/quality-improvements-plan-08-e2e-duration-014.md` (kind `landing`; `landing-check`: review counts `unknown`)

> Read from the message, the archived plan (`.plan/local/archived-plans/2026-12-01-…-plan-08-e2e-duration`: its build
> logs, request, outline) and `origin/main` at `5c35a99` (`doc/development/README.adoc`, `web-e2e/playwright.config.js`,
> `web-app/vite.config.ts`, `.github/workflows/e2e-sweeps.yml`). What the orchestrator did not re-run is said so.

## Deliverable fidelity

The operator changed the target during execute (2026-12-01; message 006), so the shipped plan is not the staged spec.

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Baseline and targets | Baseline from `playwright test --list` counts and the spec's figures; no new serial run. `doc/development/README.adoc` § End-to-end suite | Changed by the operator (no 40-minute serial run) |
| 2 Shards, each with own mock and dev server | `web-e2e/scripts/run-shards.js`, ports derived from the shard, `AUDIT_NOTARY_VITE_CACHE_DIR` per shard (`web-app/vite.config.ts:26`) | Done, plus the Vite cache per shard (operator's answer at the outline) |
| 3 Balance and stop early | `maxFailures` default 10, interrupts the others only when a shard stops at the limit (message 007) | Done |
| 4 Docs | `web-e2e/README.adoc`, `doc/development/README.adoc`, `doc/specification/testing.adoc`, `web-app/README.adoc` | Done |
| not staged | Playwright project `sweeps`, `-Pe2e-sweeps`, `npm run test:sweeps`: the two sweeps leave the default run | Added by the operator; no test removed |
| not staged | `.github/workflows/e2e-sweeps.yml` (post-merge, on `main`, never required), `sweep-report.js`, skill `/e2e-sweep-findings`, release check, AGENTS.md, CLAUDE.md, README badge | Added by the operator, tasks 12–16 |

## Three-layer analysis

- **Specified.** Done-when 2 (serial and sharded runs end with the same passed and failed set) was replaced by the
  per-file `--list` identity. The target of the replacement, under 10 minutes for the default run, was **not reached**
  (below). The spec's hypothesis that the machine carries four shards without timeouts is **refuted** by the plan's own
  runs: see layer 3.
- **Implemented.** `main` carries the sharded runner, the `sweeps` project and the stop-early limit; the documented
  figures are in `doc/development/README.adoc` § End-to-end suite. Not re-run by the orchestrator: the 2,239 total
  across both targets (`--list` needs a checkout of `5c35a99`). The CI run of the sweeps on `main`
  (`E2E Sweeps`, run 46702737918) had not finished when this was written.
- **Correct.** Not shown by reading, and read in the plan's own logs instead:
  - **Vitest timeouts under load, recurring.** Six of the plan's runs of the web-app unit tests failed with
    `Test timed out in 15000ms`: 4, 5, 4, 27, 1 and 2 of 2,962 tests (27 on one run, 13 files). The same tests fail
    again and again: `threats/editors.test.ts` (`ThreatTable`: "refuses a new threat when the model holds the most it
    may", "… that the list filled up for while the dialog was open" — 200 rows each; 16 to 44 s against the 15 s
    limit), `directory/persons.test.ts` ("takes at most 100 persons at once"), `threats/sheet.test.ts` (German
    wording), `configuration/configuration.test.ts` (actions of a right as a table). This is the Watch PLAN-06 left
    (`testTimeout: 15_000`, margin 1.76×, `editors.test.ts` 200 rows), now observed. The pre-push gate was run with
    `-Dskip.npm.test=true` by the operator because of it; the pull-request CI ran the tests.
  - **Playwright failures in the sharded runs, three kinds:** non-sweep tests that failed in a 4-shard local run
    (`documents.spec.js:762` step-up, `incidents.spec.js:1355` step-up, `samm.spec.js:98` a save by another assessor;
    1,002 passed, 3 failed), and sweep tests at 6 to 33 s each against 3 s alone (a11y-sweep, theme-readability: 5, 3
    and 4 failures per shard). Load or real is not decided: no run was repeated alone.

## Targets

| Target | Result |
|---|---|
| Default local run under 10 min (aim 5) | **Not reached.** Measured CI floor about 18 min at 2 shards on a 4-CPU runner (`doc/development/README.adoc`). Local 4-shard full run 17 min 2 s (1,002 passed, 3 failed) |
| Test count unchanged, 2,239 | Stated by the plan (default and sweeps together); not re-run here |
| A red run stops early | Done (`maxFailures` 10); behaviour for a shard below the limit fixed at the outline (message 007) |
| Sweeps out of the default run | Done; they run on `main` after a merge (non-gating, turns the commit status red on a finding) |

## Conformance

- **Scope.** 33 of the 49 files are outside the outline: 24 `-Ppre-commit` rewrites (commit `7e6cb6a`) and 9 files the
  operator added in tasks 12–16. The spec's Standing Constraint "no CI lane, no workflow" was changed by the operator's
  instruction, and the Watch "Playwright in CI" is answered in part: the sweeps run on `main` after a merge; the default
  target still runs in no CI job.
- **Review.** Merged without a bot review on the operator's instruction (`skip-bot-review`, grant `barrier-ask-override`
  at `b8066b7`; CodeRabbit absent, Sourcery refused 2,281 lines over its 150,000-character cap). 13 CI checks green.
  `landing-check`: `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled` are
  `unknown` — the incomplete-landing defect of PLAN-06 again (fold into the existing Open Defect).

## Metrics

44,803,348 tokens, 75,390 s wall (21 h), 6 of 6 deliverables, `claude-sonnet-5-5`. Six full web-app test runs failed in
this plan and the plan looped back from execute to outline once.

## Routing

- Eight candidate lessons are plan-marshall defects (messages 001–005, 011–013): filed in the local store, to be routed out
  with the `lessons` verb. Three messages are epic knowledge (006, 007, 008) and two are not defects (009, 010): see the
  epic Decisions entry of this landing.

## Follow-ups

1. The recurring Vitest timeouts: staged as PLAN-09 (make the tests cheaper, not the limit longer).
2. The result of the first `E2E Sweeps` run on `main`: read it when it ends; its findings go through the skill
   `/e2e-sweep-findings`.
3. The 18-minute CI floor for the default target: the owner's decision whether the default target runs in CI at all.
