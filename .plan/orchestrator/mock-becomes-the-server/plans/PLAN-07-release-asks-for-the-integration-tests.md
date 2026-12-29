# PLAN-07: A release asks for the native integration tests

epic: mock-becomes-the-server
workstream: WS-01

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Step 0 of the release runbook reads both end-to-end results, which come from the application on the JVM. The integration tests are the ones that start the native image with Keycloak. Their check is not required, and the runbook does not name them, so a release can go to Maven Central with a native image whose tests failed, and it cannot be withdrawn. This plan makes their result a condition of every release. It also closes three gaps in the step of `/land-spec` that reads the same result.

## Deliverables

1. **The release runbook asks for the native integration tests.** Step 0 of `.claude/skills/release/SKILL.md` gets a second part with a guarded block of its own, beside the one for the end-to-end results.
   - It takes the newest run of `integration-tests.yml` for a push to `main` whose job `integration-tests / test` was not skipped, waits for a run still under way, and reads that job, never the conclusion of the run or of `integration-tests / conclusion`.
   - The release goes on only when the job says `success`, its commit is the release commit or an ancestor of it, and every file changed between the two is a document: `*.adoc`, `*.md` or a file under `.plan/`. Any other file stops it.
   - An older `success` never covers a newer run that failed, was cancelled or has no result.
   - The cases are named, each with what to do: `failure` stops the release until a fix is merged and its run passed; a cancelled or broken run is repeated with `gh run rerun` and read again; a missing run stops the release and is put to the owner. A run started by hand on a commit that changed documents only is no way out, because it skips the tests as well.
   - The heading of the step, its closing rule, the report of the release and _Critical rules_ name the integration tests with the two end-to-end targets.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter
2. **The pages that state the condition of a release say the same.** `AGENTS.md` (_Build_), `doc/development/releasing.adoc`, `doc/development/README.adoc` (the rows of `integration-tests.yml` and `e2e-sweeps.yml`, the paragraph on the sweeps, and lever (a)) and `doc/specification/testing.adoc`. The statement on how the reusable workflow treats a change of documents cites its source in `testing.adoc` and in `doc/development/README.adoc`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **`/land-spec` handles every answer of the integration tests.**
   - `.claude/skills/land-spec/references/ci-after-merge.md`, _Native integration tests_: a job cancelled at its time limit is told from a run that is missing, and the landing asks whether the change caused it.
   - The same section has the case of a failure outside the tests (a download, a container, the job `integration-tests / config`), for which there is no test to name: the landing names the job, the step and the error.
   - `.claude/skills/land-spec/SKILL.md`, _Tooling_, lists the run of `integration-tests.yml` among the runs that are read with `gh run`.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- Documents and skills only: no source, test, POM, workflow or `.github/project.yml` is changed, no dependency is added, and nothing is released or dispatched.
- No condition of a release and no rule of `/land-spec` is removed or weakened. The integration tests do not become a required check.
- No file under `web-app`, `web-e2e`, `web-mock`, `audit-notary` or `test-server` and not `e2e-sweeps.yml`: a change there starts the long end-to-end run.
- The shell blocks follow _Workflow_ of the runbook: one guarded block is one call, `STOP` and `ERROR` end in `exit 1`, and a failed read is never a pass.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_).
- Builds as `/land-spec` states, _Builds_, with its exception for documents only; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- **Size:** seven files.

## Owner's Choices

1. A release asks for the native integration tests, at the release commit or at an earlier one with only documents changed since (2026-12-29).

## Out of Scope

- The head comment of `e2e-sweeps.yml`, which says "that touches the web code": correcting it starts the long end-to-end run. The next plan that changes the workflow takes it.
- `/e2e-sweep-findings`: it handles the end-to-end results only.
- The release itself and its version.

## Done when

- The new block, run as written against `main`, prints the run, its commit and the conclusion of the job, and ends with status 0 or with a `STOP` that is right for the state of `main`. The landing message shows the output.
- The block is run with fixed commits, without a change of the skill, and the landing message shows each result: release commit `bdd8230e`, whose own run 52536545801 skipped the tests, passes on run 52526569146 of `951e752f`; and `951e752f..6fc56634`, which changes code, stops when it is given the run of `951e752f`.
- A job that says `failure` ends the block with a status other than 0: shown with run 52417970636.
- `git grep -n -i 'integration' -- .claude/skills/release/SKILL.md doc/development/releasing.adoc` finds the condition in both files, and _Critical rules_ of the runbook names it.
- Every place that says when a release is made names the integration tests: `git grep -n -i -E 'release is made only|releases only when' -- '*.md' '*.adoc' ':!.plan'` is read hit by hit.
- The validation of the AsciiDoc pages reports no finding that `main` does not have.
- The landing message names the result of `integration-tests / test` at the merge commit, which is `skipped` for this change.

## Claim Labels

- OBSERVED: Step 0 of the runbook, `releasing.adoc` and _Critical rules_ name the two end-to-end targets and not the integration tests — read at `6fc56634`.
- OBSERVED: `integration-tests.yml` runs on `merge_group`, on every push to `main`, without a filter on paths, and by hand — read at `3b485fcc`.
- OBSERVED: the job `test` is skipped when `check-changes` finds documents only or when `config` did not succeed; a failed `check-changes` lets the tests run — `reusable-maven-integration-tests.yml` of `cuioss/cuioss-organization` at `7a0807a5` (v0.54.1), the `if` of the job `test`.
- OBSERVED: of the twelve runs on `main` up to `6fc56634`, six skipped the tests and six passed; each skipped one is green — read with `gh run view` on 2026-12-29.
- OBSERVED: the step of `/land-spec` that reads the integration tests is in `references/ci-after-merge.md`; it treats `cancelled` as a missing result, asks for "the test, its error" in every failure, and _Tooling_ of `SKILL.md` does not name the run — read at `e6bfc53c`.
- HYPOTHESIS: the files the reusable workflow counts as documents include `*.adoc`, `*.md` and `.plan/`. Verify in `build_paths_filter_spec.py` of `cuioss/cuioss-organization` at the pinned commit. Where its list is wider, the runbook keeps the three: a stop too many costs a run, a pass too many a release.
- HYPOTHESIS: a run started by hand compares with the last commit only, and so skips the tests after a change of documents. Verify in the documentation of `dorny/paths-filter` v4.0.3; no run by hand exists yet.
- HYPOTHESIS: `gh run rerun` repeats a push run with its commit and its event, so that the tests run again (https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs). Verify in the documentation.

## Expected Surface

- OBSERVED: `.claude/skills/release/SKILL.md`
- OBSERVED: `.claude/skills/land-spec/SKILL.md`
- OBSERVED: `.claude/skills/land-spec/references/ci-after-merge.md`
- OBSERVED: `AGENTS.md`
- OBSERVED: `doc/development/releasing.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/specification/testing.adoc`

## Dependencies and Sequencing

- Depends on: none
- Needed before: the first release.
- Overlaps with: PLAN-03, in `doc/specification/testing.adoc`.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-07-release-asks-for-the-integration-tests.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
