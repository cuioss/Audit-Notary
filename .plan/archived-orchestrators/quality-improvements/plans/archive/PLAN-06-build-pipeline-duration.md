# PLAN-06: Build and test duration — the local Maven build, the Vitest runner, the slow tests and the CI critical path

epic: quality-improvements
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-06-build-pipeline-duration.md` and is queued as one row file, `queue/PLAN-06.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Make the builds fast, locally and on CI, and keep them measurably fast. The baseline the orchestrator read on
2026-11-29 (main at `ca91c8a`):

| Where | What | Duration |
|---|---|---|
| Local, `clean verify` (healthy run, `.plan/temp/verify.log`) | whole reactor | 2:50 min — Web App 1:33, Web Mock 0:48, Application 0:18, Web E2E 0:09 |
| Local, Web App | Vitest, 129–132 files | ~60 s (tests ~60 %, jsdom environment ~18 %, transform ~12 %); 18 s on 2026-11-26 with fewer files |
| Local, trend | `clean verify` | 1:21–1:37 (2026-11-26) → 2:50–3:39 (2026-11-29) |
| CI, per PR (#50, #55, #60, #62) | `integration-tests / test` (native image + Keycloak compose) | 8.6–9.8 min — the critical path |
| CI, per PR | `build (25)`, `build (27)` | 3.1–5.0 min each |
| CI, per PR | `sonar-build` | 4.1–6.4 min |
| CI, per landing | the same workflows run again on `merge_group` | about the same again |

So a pull request waits about 9–10 min for its checks and its merge-queue run waits about as long again, and a local
full build has doubled in three days. This plan measures exactly, removes the duplicated and unneeded work, sets
targets, and then makes the slowest Vitest files fast without weakening what they assert.

The test files wait in real time: 374 `waitFor(` calls, a global `testTimeout` of 20 s (`web-app/vite.config.ts`),
real-time draft delays (1.2 s in the documents lens). The slow files are the reason the operator parked PLAN-01 and
PLAN-02 on 2026-11-30, so this plan carries them (deliverable 6, formerly the staged PLAN-07, merged into this plan on
the operator's decision of the same day) and runs BEFORE the view plans, not after them. It answers the owner's point
164 (`doc/concepts/web-app.adoc` § Decided with the completion: "a higher limit or smaller files for the two heavy
tests") with neither a higher limit nor a split for its own sake: the heavy files stop waiting in real time and the
limit comes down.

## Deliverables

1. **Baseline, targets and a way to re-measure.**
   - Measure, from this plan's own runs at its base commit: local `clean verify`, `verify` without `clean`, the
     quality gate (`verify -Ppre-commit`), the Web App unit loop (`npm run test:ci` alone), per module and per plugin
     execution (Maven's per-execution timing, e.g. `-Dorg.slf4j.simpleLogger.showDateTime` or a build-time extension
     already on the classpath — no new dependency); and on CI the per-job and per-step durations of the last five pull
     requests and their `merge_group` runs (read through `plan-marshall:tools-integration-ci:ci`).
   - Record the baseline and the targets in `doc/development/README.adoc` (a section *Build duration*), with the
     command that re-measures each number. Targets to aim for: the Web App unit loop under 30 s, a local `verify`
     without `clean` under 1:30 min, the pull-request critical path under 5 min. A target the plan cannot reach is
     stated with its measured floor and the reason.
   - Skills: plan-marshall:ref-code-quality, pm-documents:ref-asciidoc
   - Persona: implementer
2. **Local Maven reactor: no duplicated work.**
   - `web-app/pom.xml:48`–`:113` runs `npm ci` (initialize), `npm run build` (compile), `npm run test:ci` (test),
     `npm run lint` and `npm run check` (verify) on every build; the Node download (`install-node-and-npm`) and
     `npm ci` repeat even when `package-lock.json` did not change. Skip the reinstall when the lock file is unchanged
     (the frontend plugin's own options, or a marker compared in Maven — no new dependency), and measure what lint
     and `svelte-check` cost.
   - Add `.mvn/maven.config` with the settings that pay (for example `--no-transfer-progress`; `-T` only where the
     reactor's order allows it — Web App → Web Mock → Application → Web E2E is mostly linear, so measure before
     adopting).
   - Offer a documented fast inner loop (a profile or property, e.g. skipping lint and type check, never tests) for
     the plan-marshall `module-tests` canonical command; the quality gate and `verify` keep every check.
   - Skills: plan-marshall:ref-code-quality, pm-dev-java:manage-maven-profiles
   - Persona: implementer
3. **The Vitest runner.**
   - `web-app/vite.config.ts:116` (`test`): jsdom for every file, default pool and isolation, `testTimeout: 20_000`.
     Measure and adopt what pays without losing a test's independence: the pool and its worker count, `isolate`
     where the files allow it, the environment per file (a `.ts` logic test needs no jsdom — `// @vitest-environment
     node` or `environmentMatchGlobs`). The default `testTimeout` stays at 20 s here: deliverable 6 lowers it once it
     has removed the waits that need it.
   - `web-app/src/setupTests.ts` — shared setup that runs for all files: keep only what every file needs.
   - Do NOT edit any `*.test.ts` file in this deliverable: the slow files are deliverable 6's, so that the runner
     change and the test change are two commits that can be measured one by one.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
4. **The CI critical path: the integration-test lane.**
   - `.github/workflows/integration-tests.yml:19` runs `verify -Pintegration-tests -pl integration-tests -am`, so the
     lane builds every upstream module again with its unit tests, Vitest, lint and type check before the native
     image — work the `build` job already does in parallel. Skip the upstream tests and the web checks in this lane
     (properties the poms honour, e.g. `-Dsurefire.skip`/a property that skips the `npm-test`, `npm-lint` and
     `npm-typecheck` executions — never `-DskipTests` where it would skip the failsafe integration tests), and measure
     the native build's share.
   - Caches the lane can use without a change to the reusable workflow (Maven repository, the frontend plugin's Node,
     `node_modules`) — confirm what `cuioss/cuioss-organization` `reusable-maven-integration-tests.yml@v0.46.0` already
     caches before adding anything.
   - Skills: plan-marshall:ref-code-quality, pm-dev-java:manage-maven-profiles
   - Persona: implementer
5. **CI policy levers — the operator decides each one in the plan.**
   - Put each lever to the operator with its measured saving, and apply only what is chosen:
     (a) native integration tests on `pull_request` as today, or only on `merge_group` and `push` to `main` (the queue
     still guards `main`; a PR then gets its integration verdict in the queue);
     (b) the Java 27 build on every PR, or only on `merge_group` and `main` — `maven-build.java-versions` lives in
     `.github/project.yml`, which is changed ONLY with the owner's approval asked first (`CLAUDE.md`), and a PR
     touching it starts the Release workflow on merge, whose guard run is checked afterwards (`AGENTS.md` Releases);
     (c) cancelling superseded runs of the same PR (`concurrency` with `cancel-in-progress`) if the reusable workflows
     do not already;
     (d) changes that belong in `cuioss/cuioss-organization` (the reusable workflows): written up as an issue there for
     the owner, not changed from this repository.
   - Skills: plan-marshall:ref-code-quality
   - Persona: implementer
6. **The slow Vitest files, without the real-time waits.** Runs after deliverable 3, so that the list is the cost the
   runner settings did not already remove.
   - Measure per file and per test at the plan's base with deliverable 3's runner settings in place (`vitest run
     --reporter=json` or the verbose reporter's slow list) and take the files that make up the top 80 % of the test
     time; the 2026-11-29 runs named `views/configuration/configuration.test.ts` and `views/threats/editors.test.ts`
     first. The file list comes from that measurement, not from this spec.
   - Per file, remove waiting in real time: fake timers for debounce and draft delays (`vi.useFakeTimers` with
     `advanceTimersByTimeAsync`), `await tick()` / a resolved promise where a `waitFor` only waits for one render,
     fixtures read once per file instead of once per test, and no reliance on the 20 s timeout.
   - Every assertion stays; tests keep testing behaviour the person sees, and a speed-up never replaces a rendered
     check with an implementation detail. A test that cannot be made fast without losing what it checks stays as it is
     and is named in the PR body with its time.
   - Change test files only. Do not change the components, views or logic modules under test, which PLAN-01 and PLAN-02
     (parked, with their branches open) and PLAN-03 to PLAN-05 change; where a test cannot be made fast without a hook
     the code lacks, leave the test and name it in the PR body.
   - Lower `testTimeout` in `web-app/vite.config.ts` to the value the fixed suite needs (Vitest's default of 5 s if it
     holds), so a hanging test fails fast instead of costing 20 s each, and record the new suite time in the *Build
     duration* section of deliverable 1.
   - Where the PR settles owner point 164, update its entry in `doc/concepts/web-app.adoc` and
     `doc/specification/rest-api.adoc` § Decided with the completion.
   - If the slow files exceed the 100-file limit, ship this deliverable as stacked PRs by lens, after the PR of
     deliverables 1 to 5.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Done when:
- `doc/development/README.adoc` has the *Build duration* section with the baseline, the targets and the re-measure
  command of each number, and the PR body has a before/after table for every number of deliverable 1.
- A local `verify` without `clean` at the plan's head is faster than the baseline measured at its base, by the
  measured figures in the PR body; every check the quality gate ran before still runs in the quality gate.
- The integration-test lane at the PR's own CI run no longer runs the upstream unit tests, Vitest, lint or type check
  (shown by its log), and its failsafe tests still run.
- Each lever of deliverable 5 has the operator's recorded answer in the PR body, applied or not.
- The PR body of deliverable 6 has the per-file before/after table of every test file changed, and the suite's total
  `Duration` at base and head, each the median of three local runs.
- The suite passes three times in a row at the head with the lowered `testTimeout`.
- No assertion was removed: the PR body lists every test whose body changed, and each still checks what it checked.
- The quality gate passes (canonical commands of `CLAUDE.md`).
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).

## Standing Constraints

- No new dependency, Maven extension or npm package without the owner's approval (no build cache extension, no
  happy-dom instead of jsdom without asking).
- `.github/project.yml` only with the owner's approval asked first; a PR that changes it starts the Release workflow on
  merge — check that its guard skipped the release.
- Never change `release.current-version` or `release.next-version`.
- Do not change the pinned reusable workflows' versions or contents from here; what belongs upstream is an issue in
  `cuioss/cuioss-organization`.
- The canonical commands of `CLAUDE.md` keep their meaning; a new fast loop is an addition, and `CLAUDE.md` names it
  if the owner wants it there.
- No pull request changes more than 100 files (owner's rule).
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: the CI job durations above — read through `ci checks status --pr-number` for PRs #50, #55, #60 and #62
  on 2026-11-29 (`integration-tests / test` 517, 530, 589, 534 s)
- OBSERVED: the local module durations above — read at `.plan/temp/verify.log` § Reactor Summary (2026-11-29 06:33)
  and the Vitest `Duration` lines of the local build logs of 2026-11-26 to 2026-11-29
- OBSERVED: the integration lane builds upstream with `-am` — read at `.github/workflows/integration-tests.yml` §
  `maven-args-input`
- OBSERVED: the Web App's five frontend executions — read at `web-app/pom.xml` § `frontend-maven-plugin` executions
- OBSERVED: the Vitest block — read at `web-app/vite.config.ts` § `test:`
- OBSERVED: there is no `.mvn/maven.config` and no `.mvn/extensions.xml` — read at `.mvn/` (only `wrapper`)
- HYPOTHESIS: the 2:50–3:39 min local runs of 2026-11-29 include runs with Vitest timeouts (20 s each) in
  `views/configuration/configuration.test.ts` and `views/threats/editors.test.ts`; the healthy figure is the 2:50 run
  — confirm/refute by the plan's own baseline (verify-at-outline)
  - verdict: contradicted | checked_at: 6cb175e | by: quality-improvements/analyze | rescoped: no | evidence: doc/development/README.adoc:264 at 6cb175e: no green clean verify under 3:15 min at 14c8c01; slowest green run 3:40 min without a time-out
- HYPOTHESIS: the Web Mock module's 48 s is mostly not its tests (its surefire classes report seconds) — confirm/refute
  at a per-execution timing of `web-mock` (verify-at-outline)
  - verdict: contradicted | checked_at: 6cb175e | by: quality-improvements/analyze | rescoped: no | evidence: doc/development/README.adoc:267 at 6cb175e: Web Mock takes about 55 s of which Surefire 43-44 s for 1048 tests
- HYPOTHESIS: the reusable workflows already cache the Maven repository and cancel superseded runs — confirm/refute at
  `cuioss/cuioss-organization` `.github/workflows/reusable-maven-build.yml` and
  `reusable-maven-integration-tests.yml` at `a7e76c8` (verify-at-outline)
- OBSERVED: 374 `waitFor(` calls in the Web App's tests — read at `web-app/src` § `waitFor(` in `*.test.ts`
  (2026-11-29)
- OBSERVED: `testTimeout: 20_000` — read at `web-app/vite.config.ts` § `test:`
- OBSERVED: the Vitest `Duration` grew from 18 s (2026-11-26, `.plan/temp/verify-ui.log`) to about 60 s
  (2026-11-29, `.plan/temp/verify.log`)
- HYPOTHESIS: the two files that timed out on 2026-11-29 (`views/configuration/configuration.test.ts`,
  `views/threats/editors.test.ts`) are also the slowest when they pass — confirm/refute by deliverable 6's
  measurement at the plan's base (verify-at-outline)
- HYPOTHESIS: the documents lens's 1.2 s draft delay runs in real time in its tests — confirm/refute at
  `web-app/src/lib/views/documents/` tests § `setTimeout` / fake timers (verify-at-outline)
- Verify-first clause: before scoping, re-measure the baseline at the plan's base commit; a lever whose saving does not
  show in the measurement is dropped and named in the PR body. Deliverable 6's file list comes from its own
  measurement, not from this spec.

## Expected Surface

- OBSERVED: `pom.xml`
- OBSERVED: `web-app/pom.xml`
- OBSERVED: `web-mock/pom.xml`
- OBSERVED: `audit-notary/pom.xml`
- OBSERVED: `integration-tests/pom.xml`
- OBSERVED: `web-app/vite.config.ts`
- OBSERVED: `web-app/src/setupTests.ts`
- OBSERVED: `web-app/package.json`
- OBSERVED: `.github/workflows/maven.yml`
- OBSERVED: `.github/workflows/integration-tests.yml`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `web-app/src/lib/views/` (test files only — deliverable 6)
- OBSERVED: `web-app/src/lib/forms/` (test files only — deliverable 6)
- OBSERVED: `web-app/src/lib/components/` (test files only — deliverable 6)
- OBSERVED: `doc/concepts/web-app.adoc` (owner point 164)
- OBSERVED: `doc/specification/rest-api.adoc` (owner point 164)
- HYPOTHESIS: `.mvn/maven.config` — new file; confirm/refute by deliverable 2's measurement (verify-at-outline)
- HYPOTHESIS: `.github/project.yml` — only if the operator chooses lever (b) and the owner approves (verify-at-outline)

## Dependencies and Sequencing

- Depends on: none
- Absorbs: the staged PLAN-07 (unit test duration), which is its deliverable 6 and is superseded by this plan.
- Scope guard: six deliverables, kept as one plan by the operator's decision of 2026-11-30 (rationale: the slow files
  are what blocks the two parked plans, and the runner change in deliverable 3 decides which files are still slow).
  Deliverables 1 to 5 and deliverable 6 are separable: if the change set nears 100 files, deliverable 6 ships as stacked
  PRs by lens (the owner's PR rule), not as a second plan.
- Overlaps with: deliverables 1 to 5 touch none of PLAN-01 to PLAN-05 by declared surface. Deliverable 6 edits test files
  under `web-app/src/lib/views/`, `forms/` and `components/`, which the PARKED PLAN-01 (70 shared files) and PLAN-02 (23
  shared files) have changed on their branches, and which PLAN-03 to PLAN-05 will change; hence its rule to change test
  files only. PLAN-01 and PLAN-02 resume after this plan lands and rebase onto it; PLAN-03 to PLAN-05 start after it.
  The overlap was put in front of the operator on 2026-11-30 (70 and 23 files) and the operator chose to proceed.
- Overlaps with: PLAN-04 on `doc/specification/rest-api.adoc` (a different section) — sequenced by PLAN-04's later start.
- Running beside anything else makes the local measurements noisy: measure on a quiet machine or take the median of
  three runs.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-06-build-pipeline-duration.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
