# PLAN-05: The checks on `main` cover the application and the test server

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The end-to-end suite runs against the application and the test server, and `.github/workflows/e2e-sweeps.yml` starts for a change of either. The release runbook, two more skills and two pages still look for changes of `web-app`, `web-e2e` and `web-mock` only, so a change of the server after the last run goes unseen before a release, which cannot be withdrawn. The native integration tests run in the merge queue and on `main` and gate nothing: #296 failed there and was merged. This plan brings the lists in line with the workflow and has `/land-spec` read the result of the integration tests after a merge.

## Deliverables

1. **The release guard.** Step 0 of `.claude/skills/release/SKILL.md` compares every path that starts the workflow: `web-app`, `web-e2e`, `web-mock`, `audit-notary`, `test-server` and `.github/workflows/e2e-sweeps.yml`. The command, its message ("web code changed"), the sentence below it that repeats the command, the case "A web change after the run" and the introduction of the step say the same. `doc/development/releasing.adoc` states the same condition.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The other two skills that read the results.** `.claude/skills/land-spec/SKILL.md`, _After the merge_ 2, reads both results when a merged pull request changed one of the paths of deliverable 1. `.claude/skills/e2e-sweep-findings/SKILL.md` names them in its introduction, in its description and in the `git log` of step 1, and its verdict speaks of what the run covers, not of the web code alone.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **`/land-spec` reads the native integration tests.** _After the merge_ gets a step of its own, for every merged pull request of the plan: find the run of `integration-tests.yml` on `main` at the merge commit (`--event push --commit`), wait for it, and read the job `integration-tests / test`. `success` is a pass. `skipped` means that the tests did not run, as for a change of documents, and is reported so, although the job `integration-tests / conclusion` is green then. `failure` is handled as a failure of the end-to-end target is: one the change caused is fixed in a further pull request before the landing is sent; one with another cause is named with its evidence. The landing names the run, its commit and the result. A run that is missing after five minutes is reported as missing, never as clean. The check stays not required, and `integration-tests.yml` is not changed.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **The pages that repeat it.** "Changes the web code" becomes what the workflow does, in `web-e2e/README.adoc` (_The sweeps in CI_ and the passage on the full run), `doc/specification/testing.adoc` (_Continuous Integration_), `doc/development/README.adoc` (three passages), `doc/concepts/web-app.adoc`, `.claude/skills/execute-plan/SKILL.md` and `.claude/skills/audit-notary-design/SKILL.md`. `testing.adoc` and `doc/development/README.adoc` also say that `/land-spec` reads the result of the native integration tests after a merge. `AGENTS.md` describes the trigger correctly already and stays as it is.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- Documents and skills only: no source, no workflow, no POM and no `.github/project.yml` is changed. No dependency is added.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- No rule of a skill is weakened. What the skills do with a result (`passed`, `failed`, `infrastructure_error`, `counts.flaky`) stays as it is.
- `/land-spec` changes its own runbook here. The run follows the version it loaded at its start, and reads the integration tests after its own merge as deliverable 3 describes.
- Builds as `/land-spec` states, _Builds_, with its exception for documents only; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- PLAN-06 of `configurable-content-implementation` may change the same pages meanwhile: `origin/main` is merged before the last gate, and each of its sentences is kept.
- **Sonar:** the change holds no source Sonar analyses. Where a finding is open nevertheless, it is fixed in a pushed commit; the run dismisses none. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** 10 files.

## Owner's Choices

1. The five places take the paths of the server as well, in a plan of their own before the first release (2026-12-29).
2. `/land-spec` reads the native integration tests after the merge; they do not become a required check (2026-12-29).

## Out of Scope

- The trigger itself: `e2e-sweeps.yml` names no root `pom.xml`, so a change of a version there alone starts no run. The landing message names it when the run sees a reason to change that.
- `doc/specification/rest-api.adoc`, whose one sentence on the sweep target PLAN-03 corrects, because PLAN-03 rewrites that page and a test reads it.
- Whether a release also asks for the native integration tests.

## Done when

- `git grep -nE 'web-app`?,? `?web-e2e`?,?( or| and)? `?web-mock' -- .claude doc web-e2e/README.adoc` finds no list that leaves out `audit-notary` and `test-server` where it says when the end-to-end suite runs or whose changes a run covers. The lists of modules that mean something else stay, and the landing names them.
- `git grep -nE '(changes|changed|touches) the web code' -- .claude doc web-e2e` finds `doc/specification/rest-api.adoc` only.
- The command of the release guard, run with `RUN_SHA=197c0082` and `RELEASE_SHA=177ffe22`, lists files of `audit-notary` and `test-server`; the landing message shows it.
- `/land-spec` tells a `skipped` job `integration-tests / test` from a passed one. Checked by hand against two runs: 52417970636 (`failure`) and 52490781015 (`skipped`, `conclusion` green).
- The link check and the validation of the changed AsciiDoc pages report nothing.
- The Sonar read at the head answers `0`, or says that the change was not analysed; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `e2e-sweeps.yml` starts for `web-app/**`, `web-e2e/**`, `web-mock/**`, `audit-notary/**`, `test-server/**` and itself — read at `.github/workflows/e2e-sweeps.yml` § `on.push.paths`, lines 36 to 42, at `255c21d9`.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: on.push.paths of e2e-sweeps.yml holds the six paths
- OBSERVED: the release guard compares `web-app web-e2e web-mock` — read at `.claude/skills/release/SKILL.md:90,105`, at `255c21d9`.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: the first parent compares the three paths; #307 changed the lines
- OBSERVED: `/land-spec` reads the results only for those three — read at `.claude/skills/land-spec/SKILL.md:554`, and `/e2e-sweep-findings` at `.claude/skills/e2e-sweep-findings/SKILL.md:10,61`, at `255c21d9`.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: the first parent names the three paths; #307 changed the lines
- OBSERVED: `integration-tests.yml` runs on `merge_group`, on push to `main` and by hand, and the only required check of `main` is `build / conclusion` — read at `.github/workflows/integration-tests.yml` and in the rules of the branch on 2026-12-29.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: integration-tests.yml: merge_group, push to main, workflow_dispatch; the rules of the branch read on 2026-12-29
- OBSERVED: #296 failed in the merge queue (run 52416744613) and on `main` (run 52417970636), in `ReturnAddressIT`, and was merged.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: run 52417970636: integration-tests / test is failure
- OBSERVED: for a change of documents the job `integration-tests / test` is `skipped` and `integration-tests / conclusion` is `success` — run 52490781015, at `2e89aad9`.
  - verdict: corroborated | checked_at: 227c1ce5 | by: mock-becomes-the-server/analyze | rescoped: n/a | evidence: run 52490781015: integration-tests / test is skipped, conclusion is success
- OBSERVED: no test reads the ten files; the documents tests read are listed by the command in gate 1 of `/land-spec`. The run executes it again before it uses the exception for documents only.

## Expected Surface

- OBSERVED: `.claude/skills/release/SKILL.md`
- OBSERVED: `.claude/skills/land-spec/SKILL.md`
- OBSERVED: `.claude/skills/e2e-sweep-findings/SKILL.md`
- OBSERVED: `.claude/skills/execute-plan/SKILL.md`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `doc/development/releasing.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `web-e2e/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-03, in `testing.adoc` and `doc/development/README.adoc`, in other passages; it lands before PLAN-03 starts.
- Adjacent to: PLAN-06 of `configurable-content-implementation`, which changes the web app and its tests.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-05-checks-on-main-cover-the-server.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
