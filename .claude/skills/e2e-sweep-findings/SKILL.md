---
name: e2e-sweep-findings
description: Check and fix what the latest run of the workflow e2e-sweeps.yml found on main - the accessibility and theming sweeps and the default end-to-end target, which it runs after every merge that changes web-app, web-e2e, web-mock, audit-notary, test-server or the workflow itself. Use when that run found problems on main, before a release (the release runbook calls it and reads its verdict line), or when the user asks to check or fix the accessibility, theming or end-to-end findings. Covers finding the run, reading the sweep-result.json of both targets, classifying each failure, fixing the cause (a look or an interaction through /audit-notary-design), verifying locally and shipping through a pull request.
user-invocable: true
allowed-tools: Bash, Read, Edit, Write, Skill, AskUserQuestion
---

# E2E Sweep Findings Skill

Two targets run in CI after every merge on `main` that changes `web-app`, `web-e2e`, `web-mock`, `audit-notary`,
`test-server` or the workflow itself (`.github/workflows/e2e-sweeps.yml`; the suite runs against the application and the
test server), each in its own job: the two sweeps over every view (`a11y-sweep.spec.js`, the
accessibility sweep, and `theme-readability.spec.js`, the readability of both themes; the Playwright project `sweeps`,
`-Pe2e-sweeps`) and the default end-to-end target (every other spec, `-Pe2e`). The run gates nothing. A finding of the
sweeps turns it red; a failure of the default target does not, so the colour of the run says nothing about that target.
This skill reads the result of both targets of the latest run, fixes the cause of every failure and reports.

Follow the steps in order; do not improvise. Always pass `--repo cuioss/Audit-Notary` to `gh`. Temporary files go under
`.plan/temp/`.

**The contract it reads** (written by `.github/workflows/e2e-sweeps.yml` and `web-e2e/scripts/sweep-report.js`): every job
whose checkout succeeds uploads the artifact `e2e-sweeps-<target>`, kept 30 days. A push leaves two: `e2e-sweeps-sweeps` and
`e2e-sweeps-default`. This skill reads both. The root of each holds `sweep-result.json`, schema 1:

| Field | Meaning |
|---|---|
| `schema` | `1` |
| `status` | `passed`, `failed` or `infrastructure_error` |
| `commit`, `run_id` | the commit the run tested and the workflow run |
| `target`, `shards` | `sweeps` or `default` (the artifact `e2e-sweeps-default` carries `default`) and the number of shard reports |
| `wall_seconds` | the wall time of the tests, `null` when unknown |
| `counts` | `total`, `passed`, `failed`, `flaky` (passed on a retry), `skipped` |
| `failures[]` | `project`, `file` (relative to `web-e2e/tests`), `line`, `title`, `error` (the first 20 lines), `duration_ms`, `attachments` (screenshots and traces, relative to the artifact root) |

Read `status`, never the colour of the run: a red run can be a finding or a broken run, a green run can hold a failed
default target, and only the two results say which. A test counted in `counts.flaky` failed and then passed on its retry:
it is no failure, `status` stays `passed`, and `failures[]` does not list it. Report the count of each target.

---

## Step 1 — Find the latest run on main

```bash
gh run list --repo cuioss/Audit-Notary --workflow e2e-sweeps.yml --branch main --limit 5 \
  --json databaseId,status,conclusion,headSha,createdAt
git fetch origin main && git rev-parse origin/main
```

Take the newest run whose `status` is `completed`. Then:

- **The newest run is still running** (`queued` or `in_progress`): wait for it with
  `gh run watch <id> --repo cuioss/Audit-Notary`, then use it. Never fall back to an older run without saying so.
- **There is no run**: dispatch one for both targets, then wait for it:
  `gh workflow run e2e-sweeps.yml --repo cuioss/Audit-Notary --ref main -f target=both`. This dispatch is the one
  write this step makes; every other `gh` call here only reads.
- **The run cannot give a verdict and no fix will change it**: a broken run (_A Broken Run_, below), a run with the
  artifact of one target only, or a run whose failures were all load artefacts (Step 5). What the run holds is read
  first: the failures of a target whose result is there are classified and handled from Step 3 on, so a replacement
  that passes does not pass over them. Then dispatch a new run for both targets with the command above, wait for it
  and read it from Step 2.
- **The run's `headSha` is older than `origin/main`**: list what it does not cover,
  `git log --oneline <headSha>..origin/main -- web-app web-e2e web-mock audit-notary test-server
  .github/workflows/e2e-sweeps.yml`. Empty: the run covers `main`, since none of the paths the workflow starts for
  changed after it. Not empty: name those commits and ask the user (`AskUserQuestion`) whether to dispatch a new run first.

### A Broken Run

A run is broken when, for either target, the `status` is `infrastructure_error`, the artifact or its `sweep-result.json`
is missing although the run was for that target, or `failures[]` holds an entry with no `project` (a shard without a
report, an error outside a test; the `status` then says `failed`). It is no finding, and no code is fixed for it. It is
handled in one way:

1. Report the failing step from `gh run view <id> --repo cuioss/Audit-Notary --log-failed`. Read
   the log of Maven as well, `maven-<target>.log` in the artifact: a failed unit test of a module built before `web-e2e`
   also leaves no Playwright report, and it is named as the cause.
2. Handle the failures the run does hold from Step 3 on.
3. Replace the run once: dispatch a new one for both targets (above), wait for it and read it from Step 2.
4. When the replacement is broken as well, stop: the verdict of Step 7 is `BLOCKED`, with the failing step as its reason.

## Step 2 — Fetch and read both results

```bash
gh run download <id> --repo cuioss/Audit-Notary --name e2e-sweeps-sweeps --dir .plan/temp/sweep-<id>/sweeps
gh run download <id> --repo cuioss/Audit-Notary --name e2e-sweeps-default --dir .plan/temp/sweep-<id>/default
```

Read `sweep-result.json` in each of the two directories and take the `status` of each target:

- **Both `passed`**: nothing to fix. Report the run id, the commit and the counts of both targets, `counts.flaky`
  included, and stop. When the release runbook called this skill, the report ends with the verdict line of Step 7,
  also for a run that replaced another one.
- **`failed` in one or both**: continue with Step 3 for the failures of every target that failed.
- **`infrastructure_error` in one or both**: the job of that target broke (checkout, Java, the library install, no
  Playwright report). Go on as under _A Broken Run_ (Step 1).

A missing artifact or a missing `sweep-result.json` is a broken run too. A run that was dispatched for one target only
has one artifact and is not broken: dispatch a run for both (Step 1) before a verdict is given.

## Step 3 — Classify every failure

Read each entry of `failures[]` of both results (and its screenshot under `attachments`):

| Class | How to tell |
|---|---|
| Accessibility finding | `file` is `a11y-sweep.spec.js`; the error names an axe rule id and its nodes, or the keyboard, reduced-motion, phone or dialog pass that failed |
| Theming finding | `file` is `theme-readability.spec.js`; contrast or readability of a view in a theme or a language |
| Functional failure | an entry of the default target (any other spec): an assertion about what a view does failed. The cause is in the web app, in the mock or in the spec |
| Probable load artefact | a time-out of 5 s or more with no assertion detail, or the same test passed in the neighbouring run. CI runners are slower than a workstation, so it is re-run first (Step 5) and called a finding only if it fails again |

An entry with no `project` is no failure to classify: the run is broken (_A Broken Run_, Step 1).

## Step 4 — Fix the cause

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (CLAUDE.md): load
  it and follow its rules, its checklist and its screenshot critique for every finding. Read
  `doc/concepts/visual-design.adoc` before changing a token or a component.
- Fix the **cause** in the component or the token. Never weaken, skip or exclude a sweep test or a case of its
  generated matrix; no sweep test is removed or weakened.
- A functional failure is fixed where its cause is: the view, the mock's data, or the spec when the spec asserts what
  the application no longer does by decision. An assertion is never removed or weakened to make a test pass; a spec
  that is wrong is corrected to the behaviour the specification states (`doc/specification/`), and the report names it.
- Group the findings by cause: one token often fixes many rows. Say so in the report.
- Work on a branch with the prefix `fix/` (AGENTS.md, Git Workflow).

## Step 5 — Verify

- Re-run the affected tests locally, on own ports, so that the run never reuses a server it did not start
  (`web-e2e/README.adoc`, Running). One spec or one test, from `web-e2e` after `npm ci`, with base ports that no other run
  uses; `--project` is the `project` of the entry in `failures[]`:

  ```bash
  AUDIT_NOTARY_WEB_PORT=<web port> AUDIT_NOTARY_MOCK_PORT=<mock port> \
    npx playwright test --project=sweeps tests/a11y-sweep.spec.js -g "<test title>"
  ```

- Re-run the probable load artefacts of Step 3 the same way; one that passes is reported as a load artefact, not fixed.
  The local pass is no result of the run: the `status` of its target stays `failed`. When every failure of the run was
  a load artefact, a new run for both targets (Step 1) gives the verdict, and `sweeps: clean` is said only of that run.
- When the fixes were broad, run the sharded target they belong to once:

  ```bash
  # the sweep target
  ./mvnw verify -Pe2e-sweeps -pl web-e2e -am -Daudit-notary.e2e.webPort=<port> -Daudit-notary.e2e.mockPort=<port>
  # the default target
  ./mvnw verify -Pe2e -pl web-e2e -am -Daudit-notary.e2e.webPort=<port> -Daudit-notary.e2e.mockPort=<port>
  ```
- Local timings on a shared machine are not trusted: record the load of the machine with any timing you report.
- GitHub dispatches only workflows that exist on the default branch, so a fix branch cannot run the workflow before the
  merge. The final proof is the next run on `main` after the fix is merged.

## Step 6 — Ship and report

Ship through the pull-request flow of AGENTS.md: the `fix/` branch, a pull request, the checks, the review. Never push to
`main`; do not merge unless the user says so.

Report:

- the run id and the commit examined;
- the `status` and the counts of each target, `counts.flaky` included;
- the findings by class (Step 3), each with its target;
- what was fixed, grouped by cause, and the pull request;
- what was a load artefact;
- what remains, and why.

## Step 7 — Verdict line for the release

When the release runbook calls this skill, end with exactly one of these lines; the release reads it:

- `sweeps: clean on <sha>` — both results of the latest run on `main`, `e2e-sweeps-sweeps` and `e2e-sweeps-default`,
  are `passed`, and the run covers `<sha>`: none of the paths the workflow starts for changed between the run's commit
  and `<sha>`. One target that passed is not enough for this line;
- `sweeps: findings fixed in PR #<n>, re-check after merge` — the fixes wait for their merge and a new run;
- `sweeps: BLOCKED - <reason>` — a broken run whose replacement is broken as well (_A Broken Run_, Step 1), a run for
  both targets that cannot be had, or a failure of either target that is not fixed.

---

## Limits

- It never edits a sweep spec or its generated matrix to make it pass, and it removes or weakens no assertion of any
  spec.
- It never edits `.github/project.yml`.
- It never dispatches a release.
- It dispatches no workflow other than `e2e-sweeps.yml`, and that one only in Step 1.
