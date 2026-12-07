# Landing Analysis: PLAN-16 — The default end-to-end target runs after every merge on main, beside the sweeps, without gating

epic: quality-improvements
workstream: WS-01
pr: #117 (https://github.com/cuioss/Audit-Notary/pull/117)

> Landing record for PLAN-16, shipped 2026-12-07 as #117 (`05b3bd127cff3f4a6b1665ef6c6ccbcd5c2352ea`, squash through the merge queue, 3 files, +81/-35: `.github/workflows/e2e-sweeps.yml`, `web-e2e/README.adoc`, `doc/specification/testing.adoc`). Written by the `analyze` inbox scan from `rb-16-e2e-default-on-push-001.md` (revision 1, amended 2026-12-07T08:29:47Z: the first text said `merge_state=open`). Lane: `runbook` (plan `rb-16-e2e-default-on-push`, plugin and executor `0.1.2248`; `model`, `effort` and `total_tokens` are `unknown`). The message's claims are leads; the facts below were read at `05b3bd1` and at the provider.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The workflow runs the default target on a push, as a job that cannot turn the run red | shipped-as-specified | `.github/workflows/e2e-sweeps.yml:78` the push matrix is `["default","sweeps"]` and the manual branch is unchanged; `:71` `continue-on-error: ${{ github.event_name == 'push' && matrix.target == 'default' }}` (false for the sweeps leg and for every manual run); `:133` `maxFailures=0` when the target is `sweeps` or the event is `push`, so a manual default run keeps the limit of `run-shards.js`; artifact name `e2e-sweeps-<target>` and the last step untouched; the header comment at the top of the file is rewritten and still names `pull_request`, `merge_group` and `schedule`; the two skills unchanged (`git diff --stat adc70ff 05b3bd1` lists three files). `actionlint` was not run (the message says so); the expressions were read against the GitHub documentation by the plan, and whether `matrix` is available in that context is not shown by reading here (layer 3). |
| 2. The documentation says where the default target runs and how to read its flake rate | shipped-as-specified, with one hunk the spec did not list | `web-e2e/README.adoc` first paragraph of _The sweeps in CI_ (`:96-114`), "How to read a run" (`:166-176`) and `doc/specification/testing.adoc:69-76` carry the statements and agree with the workflow, statement by statement. The `Budgets` bullet at `web-e2e/README.adoc:190-195` is rewritten: it said the default target runs on CI by hand only and would have become false. That hunk is outside the spec's list and is the one that closes the contradiction PLAN-15 left (see Routing). The AsciiDoc validation and link check were run by the plan (no finding beyond what `main` has); not re-run here. |

## Three-Layer Analysis

One read-only leaf read the landing by reading only; the orchestrator re-read the points marked `re-read` at `05b3bd1`. The leaf returned 23 findings (its header says 24; 23 rows were listed): 0 blocker, 2 major, 13 minor, 8 info; 4 findings not shown by reading, plus 3 conformance rows not shown.

- **Dispatch:** one read-only leaf per landing — reason: a workflow with two matrix legs and two documentation pages read against GitHub Actions semantics, the report script and the project skills.
- **Verdict:** layer 1 findings (1 major, 4 minor; 1 major not shown by reading); layer 2 findings (2 minor); layer 3 findings (the minors below, 3 not shown by reading).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec says "both pages agree with the workflow" and lists two documentation files. A third page states the opposite: `doc/development/README.adoc:846-847` says "the default target runs there only when that workflow is started by hand", and the CI table row for `e2e-sweeps.yml` (`:146-164`) describes a push run of the sweep target only, "a run of about 40 minutes" | checked | refutes | re-read at `05b3bd1`. The lane found it in its self-review and reported it (finding 1), outside its write boundary |
| L1-2 | The Done-when says the sweeps job's steps are "unchanged except for the matrix entry". D1 itself also needs the `maxFailures` condition in the shared step (`:133`) and a job-level `continue-on-error` (`:71`) on the shared job | checked | refutes | re-read; both hunks are justified, the sweeps leg is unchanged in effect, the wording is too narrow |
| L1-3 | H1 as far as the expression goes: it is false for the sweeps leg and for every manual run (`event_name` is `workflow_dispatch`) | checked | confirms | `:71` re-read |
| L1-4 | The objective says "the flake rate accumulates". Nothing aggregates it: each run leaves one `counts.flaky` in an artifact kept 30 days (`:194`), so accumulating means harvesting the artifacts by hand. The README states the reading procedure but not that no store exists | checked | refutes | `web-e2e/README.adoc:166-176` and the workflow `retention-days: 30` re-read |
| L1-5 | The objective says the latest COMMIT STATUS of `main` and the badge stay those of the sweeps job. The cited pages support "a run does not fail"; whether a red job under a job-level `continue-on-error` leaves its own check run and the commit's rollup green is not shown by reading | not_shown_by_reading | none | needs the first push run (see Metrics) |
| L1-6 | "Manual start unchanged" holds for concurrency: group is workflow plus ref. A manual dispatch of `main` (the release runbook's, for one) cancels an in-flight push run, which now includes the default job, and a push cancels a dispatched run. Spec H3 names only merges | checked | confirms | `:56-58` re-read; the README sentence at `:108-112` says "a push or a manual start" |

**Layer 1 verdict:** findings — 1 major (L1-1, a false statement left on `main` by a change that was correct), 4 minor; 1 major not shown by reading (L1-5).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `e2e-sweeps.yml:71,78,133` | none (a workflow file); the plan's evidence is a read against the documentation | none: every hunk traces to D1 or D2 | checked |
| 2 | `README.adoc:96-114,166-176,190-195`, `testing.adoc:69-76` | none | the `Budgets` hunk is not in the spec's list and is accurate | checked |

- The shared step reads `$GITHUB_EVENT_NAME`, a default variable of the runner, so the condition at `:133` holds (`:128-137` re-read). No state is shared by the two legs: the cache step is restore-only, the artifact, the Maven log and the profile are per target, `fail-fast: false` (`:75`) keeps a red default leg from cancelling the sweeps leg.
- The report claims hold: `counts.flaky` is incremented at `web-e2e/scripts/sweep-report.js:199` for every target and flaky tests are not in `failures[]`; `web-e2e/playwright.config.js:73` sets `retries` to 1 when CI is set, so a flaky status can occur. The leaf cited `:50` and `:76`; the lines are `:46` (`ANNOTATION_CAP`) and `:73`.
- Two stale descriptions outside the diff: `doc/development/README.adoc:146-164` (minor in the leaf's grading, the same page as L1-1) and `.claude/skills/e2e-sweep-findings/SKILL.md:18-19,26-27` ("on a push `e2e-sweeps-sweeps`", "`sweeps` (or `default` on a manual run)"): incomplete, not wrong in function, since the skill reads the artifact by name and the status in the result.

**Layer 2 verdict:** findings — 2 minor (the two stale descriptions); clean on trace.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-e2e/README.adoc:174` and the workflow header `:9-11` | a reader of "the latest status of `main`" | the phrase has no cited source (the badge is cited, the commit status is not); `AGENTS.md` asks a source for every statement about an external product | minor |
| L3-2 | `e2e-sweeps.yml:133` with `:64` | `main` broken so that the dev server never starts | the default leg has no failure limit on a push: about 1,005 tests at up to 30 s and one retry could run to the 90-minute timeout; a run stays `in_progress` that long and the release runbook and `/e2e-sweep-findings` wait on a newer in-progress run. The sweeps leg has the same shape. Whether the `always()` steps still write the result after a timeout kill needs a run | minor, not shown by reading |
| L3-3 | `web-e2e/scripts/sweep-report.js:46,280` | the default leg with many failures beside a sweeps leg with findings | at most 50 warning annotations per job; whether GitHub caps annotations per step, job or run so that the sweeps findings are crowded out is not shown by reading | minor, not shown by reading |
| L3-4 | `e2e-sweeps.yml:67`; `web-e2e/README.adoc:110,112,168,193` | a reader | five new lines over 120 columns (123, 121, 148, 121, 121); two are URL lines that cannot wrap | minor |
| — | `e2e-sweeps.yml:35-39` | a merge that changes only `web-e2e/**` or the workflow | now starts the roughly 19-minute default job, as this PR's own merge did, and two artifacts per push at 30 days: a cost, not a defect | info |

**Layer 3 not shown by reading:** that `matrix` is available in the `jobs.<job_id>.continue-on-error` context (the plan read it in the documentation and says confirmed; actionlint was not run), the commit status and badge behaviour of L1-5, the timeout and annotation behaviour above, the wording of the ten new GitHub URLs.

**Layer 3 verdict:** findings — 4 minor, 3 not shown by reading; no blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` Conventions | documentation is AsciiDoc | conforms | both pages are `.adoc` |
| `AGENTS.md` Project | every statement about an external product cites its source | deviates (minor) | L3-1: "the latest status of `main`"; the `$GITHUB_EVENT_NAME` reliance at `:133` carries no citation either |
| `AGENTS.md` Project | a code comment that relies on external behavior cites the documentation | conforms (partly shown) | `e2e-sweeps.yml:65-70` cites three GitHub pages; the quoted semantics were not re-read here |
| `AGENTS.md` Conventions | never add a dependency | conforms | no action, pin or package added |
| `AGENTS.md` Releases | do not touch `.github/project.yml` | conforms | three files changed |
| spec Standing Constraints | the plan changes the workflow and two documentation files only; no source, test, other workflow, `sweep-report.js`, `playwright.config.js`; no required check, merge-queue or schedule trigger | conforms | `git diff --stat adc70ff 05b3bd1`; the `on:` block unchanged |
| spec Standing Constraints | the plan does not dispatch the workflow | not shown by reading | the squash shows no dispatch history |
| spec D2 Done-when | validator and link check report no new finding | not shown by reading | the plan ran them; not re-run |
| `AGENTS.md` Git Workflow step 6 (on `main` since `013b5e7`) and spec Standing Constraints | the plan merges only when `coderabbit` has reviewed THE MERGING HEAD | **conforms** | see Routing: CodeRabbit's walkthrough marker names `d9c0ca5`, and the pull request head `d9c0ca5` has the tree of the merge commit (`git diff 05b3bd1 origin/pr117` is empty) |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 the development page says the default target runs only by hand, and its CI row describes a sweeps-only push run | major (L1-1) | `doc/development/README.adoc:846-847`, `:146-164` |
| M-2 the findings skill describes a push as leaving `e2e-sweeps-sweeps` only | minor | `.claude/skills/e2e-sweep-findings/SKILL.md:18-19,26-27` |
| M-3 the Done-when wording "except for the matrix entry" is narrower than D1 | minor | `plans/PLAN-16-e2e-default-on-push.md` Done-when |
| M-4 no store accumulates the flake rate; the README does not say so | minor | `web-e2e/README.adoc:166-176` |
| M-5 "the latest status of `main`" has no source | minor | `web-e2e/README.adoc:174`, `e2e-sweeps.yml:9-11` |
| M-6 a manual dispatch of `main` also cancels a running default job | minor | `e2e-sweeps.yml:56-58` |
| M-7 five new lines over 120 columns | minor | `e2e-sweeps.yml:67`; `web-e2e/README.adoc:110,112,168,193` |
| M-8 the PR body's concurrency row says "a newer push replaces a run" and its quality-gate line names `790b4d0`, not the merged head (the message's Residue) | info | PR #117 body |

## Metrics and Anomalies

- Tokens: `unknown`. Duration: the run spanned the CodeRabbit quota refusal (2026-12-07 07:54Z) and ended with the merge at about 08:23Z (merge commit dated 08:23:04Z).
- **The first push run of `E2E Sweeps` on `05b3bd1` was NOT read.** The message says the push of the merge commit starts it and that the orchestrator reads it. The CI abstraction (`plan-marshall:tools-integration-ci:ci`) has no verb that lists the runs of a workflow or finds a run by commit, and `gh` is not used by the orchestrator, so the run id is not known here. Unread: whether the `e2e (default)` job ended, its `counts.flaky`, its duration, and whether the run, the latest status of `main` and the badge followed the sweeps job (L1-5). Giving the run id (or the run URL) lets a `checks logs --run-id` read answer all four.
- Anomalies: the first quality-gate hit the 330 s resolved bound in the web-app lint step and was re-submitted once with `--timeout 1800` (349 s, passed); both module-test runs waited five to six minutes behind another job in the daemon queue; no in-process fallback; `spec_differ: true` (the main checkout's copy of the spec differs from the ledger worktree copy the plan read; the copy not read was not looked at by the plan, and the ledger copy is the one this analysis used).
- Self-review: two rounds by one sub-agent; reported `budget-exhausted` only because the lane's `clear` is refused while findings 1 and 2 (the two out-of-boundary documents, M-1 and M-2) are open; the loop did not reach its round limit.
- Operator rule bend, as the plan reports it: the operator's free text "try again. if it fails again, sleep for 90 mins" was followed as a CodeRabbit re-trigger 23 minutes after the 07:54Z refusal, because the refusal's own notice said 23 minutes; the lane's quota policy says 90. The provider shows the sequence: `@coderabbitai review` at 07:54:06Z, "Action not completed", `@coderabbitai review` at 08:17:42Z, "Action performed". I did not re-read the session record for the operator's words.

## Routing and Merge Behavior

- Review: Sourcery commented on `d7d1f9b` (six inline comments, two review bodies, all replied; two are valid and outside the boundary, the others concern the `concurrency` block and the 90-minute timeout, which predate the plan). CodeRabbit reviewed `d7d1f9b` (07:22Z, one Minor, fixed in `d9c0ca5`) and then the merging head. The review numbers were re-read at the provider on 2026-12-07 (after the merge): `review-gate --pr-number 117 --required-reviewer coderabbit` reports `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `all_handled`; the landing says 0, 0, 0. No difference. (`ci pr comments`: 25 comments, 10 unresolved by its count, `complete: true`; its seven review threads are all replied, the gate counts 0 open.)
- **CodeRabbit DID review the merging head `d9c0ca5`**: the walkthrough comment's summary marker carries `coveredCommitId` `d9c0ca53f729eb6a3913f8ccbae9a8e004e112bc`, and the pull request head (`refs/pull/117/head`) is that commit; its tree equals the merge commit (`git diff 05b3bd1 origin/pr117` empty). The plan stopped after the 07:54Z refusal, asked for no waiver, retried when the refusal's notice said it could, and merged on a reviewed head. This is the one plan of the epic that satisfied `AGENTS.md` step 6 and its own spec as written: #111, #113, #115 (by waiver) and #116 did not.
- CI/merge: 15 checks green on the head (run 47772939503), merged through the merge queue (merge-group run 47779908854, still in progress when the plan's settle read ended; the pull request was `merged`).
- Sonar: the landing says `sonar_open_new_issues=n/a`; the project's Sonar read was not repeated here and the quality gate was unreadable earlier (token), so the state is `unknown`, not clean.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` 117, `landing` `landings/PLAN-16.md`, `plan_marshall_plan_id` `rb-16-e2e-default-on-push`
- [x] spec corpus: PLAN-16 claim 6 (H2, `counts.flaky` for the default target) persisted `corroborated` at `05b3bd1`; claim 5 (H1) stays `unverifiable` (not shown by reading)
- [x] epic.md narrative: Queue annotation, Decisions entry, the Watch 'Playwright in CI' (the flake reading exists; the first push run unread), the README contradiction PLAN-15 left retired, a new Open Defect for the development page, the Watch 'PLAN-15 and PLAN-18 merge findings' (the merging-head gap: one plan met it)
- [x] message `rb-16-e2e-default-on-push-001.md` archived
- [x] `queue-view.md` regenerated; resume anchor rewritten

## Follow-Ups

- **M-1 is a false statement on `main`** (the development page says the default target runs only by hand) and is reported to the operator at once; it is a documentation edit of one page, best together with the critique page's sentence, `README.adoc:425-426` of the development page and the PLAN-15 minors in one small documentation plan. Nothing is staged without the operator's word.
- M-2 (two phrases of the findings skill) belongs to the same plan; the skill is a project skill, so the operator decides whether it is touched.
- The first push run must be read: the `e2e (default)` job, `counts.flaky`, and whether the commit status of `main` and the badge stayed the sweeps job's. That is the data the merge-queue-or-nightly decision waits for, and L1-5 depends on it.
