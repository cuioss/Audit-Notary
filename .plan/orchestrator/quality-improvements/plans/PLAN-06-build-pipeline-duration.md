# PLAN-06: Build duration — the local Maven build, the Vitest runner and the CI critical path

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
full build has doubled in three days. This plan measures exactly, removes the duplicated and unneeded work, and sets
targets. It does NOT rewrite slow test files: that is PLAN-07, after the view plans have changed those tests.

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
     node` or `environmentMatchGlobs`), and a lower default `testTimeout` once PLAN-07 has removed the waits that
     need 20 s (record the follow-up, do not lower it here if tests still need it).
   - `web-app/src/setupTests.ts` — shared setup that runs for all files: keep only what every file needs.
   - Do NOT edit `*.test.ts` files under `src/lib/views/` or `src/lib/forms/`: PLAN-01 to PLAN-05 change them, and
     PLAN-07 owns the slow files after them.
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

Done when:
- `doc/development/README.adoc` has the *Build duration* section with the baseline, the targets and the re-measure
  command of each number, and the PR body has a before/after table for every number of deliverable 1.
- A local `verify` without `clean` at the plan's head is faster than the baseline measured at its base, by the
  measured figures in the PR body; every check the quality gate ran before still runs in the quality gate.
- The integration-test lane at the PR's own CI run no longer runs the upstream unit tests, Vitest, lint or type check
  (shown by its log), and its failsafe tests still run.
- Each lever of deliverable 5 has the operator's recorded answer in the PR body, applied or not.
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
- HYPOTHESIS: the Web Mock module's 48 s is mostly not its tests (its surefire classes report seconds) — confirm/refute
  at a per-execution timing of `web-mock` (verify-at-outline)
- HYPOTHESIS: the reusable workflows already cache the Maven repository and cancel superseded runs — confirm/refute at
  `cuioss/cuioss-organization` `.github/workflows/reusable-maven-build.yml` and
  `reusable-maven-integration-tests.yml` at `a7e76c8` (verify-at-outline)
- Verify-first clause: before scoping, re-measure the baseline at the plan's base commit; a lever whose saving does not
  show in the measurement is dropped and named in the PR body.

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
- HYPOTHESIS: `.mvn/maven.config` — new file; confirm/refute by deliverable 2's measurement (verify-at-outline)
- HYPOTHESIS: `.github/project.yml` — only if the operator chooses lever (b) and the owner approves (verify-at-outline)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none of PLAN-01 to PLAN-05 by declared surface (they change `web-app/src/lib/` and the message
  catalogues, not the poms, the Vitest config or the workflows). Running beside PLAN-01 and PLAN-02 makes the local
  measurements noisy: measure on a quiet machine or take the median of three runs.
- Adjacent to: the slow `*.test.ts` files — PLAN-07, which depends on this plan.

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
