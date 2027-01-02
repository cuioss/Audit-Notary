envelope_version=1
sender_type=plan
sender_id=rb-07-release-asks-for-the-integration-tests
epic=mock-becomes-the-server
kind=landing
created=2026-12-29T20:50:42Z

```landing-facts
schema=landing-facts/1
plan_id=rb-07-release-asks-for-the-integration-tests
epic=mock-becomes-the-server
pr=#318
merge_state=merged
cleanup_owed=false
deliverables_total=3
deliverables_done=3
total_tokens=unknown
harness=claude
model=claude-fable-5-2
effort=not-named
plugin_version=0.1.2351
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=1
review_body_findings_handled=1
sonar_open_new_issues=skipped, documentation only
```

# PLAN-07: A release asks for the native integration tests

## Deliverables

One pull request: #318, merged as `c266a312`. Seven files, documents and skills only.

1. Done. `.claude/skills/release/SKILL.md`, Step 0, has a second part, _The native integration tests_, with one guarded
   block. The heading of the step, its closing rule, the report (Step 11), _Critical rules_ and the description of the
   skill name the integration tests with the two end-to-end targets. Step 4 and the guard of Path B name Step 0 where
   `main` moved.
2. Done. `AGENTS.md` (_Build_), `doc/development/releasing.adoc`, `doc/development/README.adoc` (both rows, the
   paragraph on the sweeps, lever (a)) and `doc/specification/testing.adoc` state the same condition; `testing.adoc`
   and `README.adoc` cite the source for how the reusable workflow treats a change of documents.
3. Done. `references/ci-after-merge.md`: `cancelled` is a case of its own (time limit, cancelled before the tests
   started, cancelled otherwise), a failure outside the tests names the job, the step and the error and asks whether
   the change caused it. `land-spec/SKILL.md`, _Tooling_, lists the run of `integration-tests.yml`.

### Done when, with the output

The block was run as written, extracted from the skill, under bash and zsh.

- Against `main` at `6dc4cee5`, before the merge, status 0:
  ```
  release sha: 6dc4cee5fc078062c443000efa1f3cc342ccc971
  run 52592860352 of 6dc4cee5fc078062c443000efa1f3cc342ccc971 skipped the tests: an earlier run is read
  run 52590597214 of d134a108cc940dafbc2c2a632093dd49e154bb64 skipped the tests: an earlier run is read
  run 52580725229 of e6bfc53c8ecfef563ad9d4febf01f18705adcd40 skipped the tests: an earlier run is read
  run 52574077253 of 2d0fefab76eb382fe6b29d4567153edae688f7ed skipped the tests: an earlier run is read
  run: 52568658202  commit: 1af61934bf7f4738b8b4927abcabd38c495dda28  integration-tests / test: success
  OK: the native integration tests passed in run 52568658202 of 1af61934bf7f4738b8b4927abcabd38c495dda28, and only documents changed after it
  ```
- Against `main` at the merge commit `c266a312`, from the landed skill, status 0:
  ```
  release sha: c266a31263a452960cca8e3a177631007f5889e7
  run 52610792451 of c266a31263a452960cca8e3a177631007f5889e7 skipped the tests: an earlier run is read
  run: 52605578737  commit: e7ba1d757a545c01b659dc9f286571f7791420f0  integration-tests / test: success
  OK: the native integration tests passed in run 52605578737 of e7ba1d757a545c01b659dc9f286571f7791420f0, and only documents changed after it
  ```
- `RELEASE_SHA=bdd8230e`, status 0:
  ```
  release sha: bdd8230ed4f7ee97f3db093d9b31337dbb6d48e8
  run 52536545801 of bdd8230ed4f7ee97f3db093d9b31337dbb6d48e8 skipped the tests: an earlier run is read
  run 52530354983 of 3b485fccf301b027c5e0e17ce4f4b7c2f630a802 skipped the tests: an earlier run is read
  run: 52526569146  commit: 951e752fe98c7eaaaffe74fd3b4f86aa750ddcd3  integration-tests / test: success
  OK: the native integration tests passed in run 52526569146 of 951e752fe98c7eaaaffe74fd3b4f86aa750ddcd3, and only documents changed after it
  ```
- `RELEASE_SHA=6fc56634; IT_RUN_ID=52526569146`, status 1:
  ```
  release sha: 6fc566345bbc526f7099aa68bbf8da12452d8215
  run: 52526569146  commit: 951e752fe98c7eaaaffe74fd3b4f86aa750ddcd3  integration-tests / test: success
  STOP: a file that is no document changed after the run:
  web-app/src/lib/isms/lists.test.ts
  (… the further files under web-app, web-e2e and web-mock)
  ```
- A job that says `failure`, `RELEASE_SHA=273c71f6; IT_RUN_ID=52417970636`, status 1; the same last line and status 1
  with `IT_RUN_ID=52417970636` alone against `main`:
  ```
  release sha: 273c71f6402bda5ce12997b79b2426de35df4230
  run: 52417970636  commit: 273c71f6402bda5ce12997b79b2426de35df4230  integration-tests / test: failure
  STOP: the native integration tests failed in run 52417970636 of 273c71f6402bda5ce12997b79b2426de35df4230
  ```
- `git grep -n -i 'integration' -- .claude/skills/release/SKILL.md doc/development/releasing.adoc` finds the condition
  in both files; _Critical rules_ names it.
- `git grep -n -i -E 'release is made only|releases only when' -- '*.md' '*.adoc' ':!.plan'`: eight hits, read one by
  one, `AGENTS.md` (2), `doc/development/README.adoc` (4), `doc/specification/testing.adoc` (2). Each names the
  integration tests.
- AsciiDoc validation with `--baseline-ref origin/main`: no new finding in the three pages. The validator still
  reports, as on `main`: `README.adoc` 2 errors and 11 warnings, `testing.adoc` 2 errors and 4 warnings;
  `releasing.adoc` 2 errors and 4 warnings (5 warnings before). The link check reports 0 broken links in each.
- `integration-tests / test` at the merge commit `c266a312`, run 52610792451: `skipped`. The tests did not run for
  this change of documents; `integration-tests / config` says `success`, and the run and
  `integration-tests / conclusion` are green.

## Hypotheses

- The files the reusable workflow counts as documents: confirmed, and the list is wider.
  `.github/actions/build-paths-filter-spec/build_paths_filter_spec.py:39-54` of `cuioss/cuioss-organization` at
  `63bb8701` (v0.54.1) holds `**/*.adoc`, `**/*.md`, `doc/**`, `.plan/**`, `.claude/**`, `.agents/**`, `.opencode/**`,
  `opencode.json`, `.vscode/**`, `.gitignore`, `.github/project.yml`, `.github/dependabot.yml`, `LICENSE`, `NOTICE`.
  The runbook keeps the three patterns, as the spec says.
- A run by hand compares with the last commit only: confirmed in the README of `dorny/paths-filter` v4.0.3,
  _Supported workflows_ ("any other event when `base` is the same as the branch that triggered the workflow: changes
  are detected from the last commit"); `reusable-maven-integration-tests.yml:179-183` at `7a0807a5` gives the filter
  no `base`. No run by hand exists, so this is read, not run.
- `gh run rerun`: the GitHub documentation says that a re-run uses the same `GITHUB_SHA` and `GITHUB_REF` of the
  original event. It does not name the event in so many words; the runbook cites what the page says. Read, not run:
  the plan may dispatch nothing.

## Findings

- Because the workflow's list is wider than the three patterns, a merge that changes only such a file (an image under
  `doc/`, `.claude/settings.json`, `.gitignore`, `.github/project.yml`) skips the tests and then stops a release until
  the push run of a later merge tests the tree. The runbook names the case and puts the merge to the owner.
- On Path A the merge of the version-bump PR is the release, so no run tests the merge commit before it publishes.
  Step 0 covers the commit the PR is merged onto; the PR adds the two version lines of `.github/project.yml` only.
  The end-to-end part of Step 0 has the same limit. The runbook, `releasing.adoc` and `testing.adoc` now say so.
  CodeRabbit raised it as major and did not mark it addressed.
- GitHub cancels a job at its `timeout-minutes` (GitHub Docs, workflow syntax, `jobs.<job_id>.timeout-minutes`); the
  runbook and `ci-after-merge.md` cite it.
- Checks: all green at `5f329c73`; `build / sonar-build` skipped by CI, every changed file `.md` or `.adoc`, so the
  exception of gate 5 holds. Sourcery did not review (monthly allowance used up).
- No end-to-end read is owed: the merge changed no path `e2e-sweeps.yml` starts for.
- Executor and lane both 0.1.2351.

## Decisions taken without asking

- One block with two optional variables, `RELEASE_SHA` and `IT_RUN_ID`, set on a line of their own before it. A run
  that is given must still be the newest that ran the tests: otherwise an older `success` could cover a newer result.
- A run under way ends the block with `STOP` and the `gh run watch` command, since a wait of up to 45 minutes does not
  fit one call.
- Tests skipped while `integration-tests / config` did not succeed count as a broken run, not as a change of documents.
- The Path A limit is stated, not closed: closing it needs a change of the release workflow, which the constraints
  forbid.
- The review bots stayed on, as the spec says, although the change is documents only.
- Commits no reviewer saw: `55c878eb` (fixes of the seven inline findings), `9ac9e629` (the finding of the review
  body) and the merge of `main` `5f329c73` (#313). CodeRabbit reviewed `72caf423` and answered in two threads after
  `55c878eb`. A fresh reviewing agent read the change before the pull request; no agent read the two fix commits as a
  whole.
- No attribution trailer on the commits (instruction of the session).

## Questions asked

None.

## Residue

- For the owner: a gate of the native integration tests on the commit Path A publishes needs a change of the release
  workflow or of the path itself.
- `.github/workflows/e2e-sweeps.yml:8-9` still says that a release is made only when both results say `passed`; the
  spec forbids the file. The next plan that changes the workflow takes it with the sentence its Out of Scope names.
- The block reads the last 40 push runs. More than 40 merges of documents in a row end in `STOP: no result`.
- `main` moved once (#313) between the last push and the queue: one more quality-gate build at the merged head.
