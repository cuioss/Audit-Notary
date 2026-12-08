---
name: e2e-sweep-findings
description: Check and fix the findings of the latest run of the accessibility and theming sweeps on main (the workflow e2e-sweeps.yml, which runs them after every merge that touches the web code). Use when the sweeps found problems on main, before a release (the release runbook calls it and reads its verdict line), or when the user asks to check or fix the accessibility or theming findings. Covers finding the run, reading its sweep-result.json, classifying each failure, fixing the cause through /audit-notary-design, verifying locally and shipping through a pull request.
user-invocable: true
allowed-tools: Bash, Read, Edit, Write, Skill, AskUserQuestion
---

# E2E Sweep Findings Skill

The two sweeps over every view (`a11y-sweep.spec.js`, the accessibility sweep, and `theme-readability.spec.js`, the
readability of both themes; the Playwright project `sweeps`, `-Pe2e-sweeps`) run in CI after every merge on `main` that
touches `web-app`, `web-e2e` or `web-mock` (`.github/workflows/e2e-sweeps.yml`). The run gates nothing, but a finding turns
it red. This skill reads the latest run, fixes the cause of every finding and reports.

Follow the steps in order; do not improvise. Always pass `--repo cuioss/Audit-Notary` to `gh`. Temporary files go under
`.plan/temp/`.

**The contract it reads** (written by `.github/workflows/e2e-sweeps.yml` and `web-e2e/scripts/sweep-report.js`): every job
that gets as far as its checkout uploads the artifact `e2e-sweeps-<target>`, kept 30 days. A push leaves two: `e2e-sweeps-sweeps` and
`e2e-sweeps-default` (the default end-to-end target, which does not gate). This skill reads `e2e-sweeps-sweeps` only. The
root of each holds `sweep-result.json`, schema 1:

| Field | Meaning |
|---|---|
| `schema` | `1` |
| `status` | `passed`, `failed` or `infrastructure_error` |
| `commit`, `run_id` | the commit the run tested and the workflow run |
| `target`, `shards` | `sweeps` or `default` (the artifact `e2e-sweeps-default` carries `default`) and the number of shard reports |
| `wall_seconds` | the wall time of the tests, `null` when unknown |
| `counts` | `total`, `passed`, `failed`, `flaky` (passed on a retry), `skipped` |
| `failures[]` | `project`, `file` (relative to `web-e2e/tests`), `line`, `title`, `error` (the first 20 lines), `duration_ms`, `attachments` (screenshots and traces, relative to the artifact root) |

Read `status`, never the colour of the run: a red run can be a finding or a broken run, and only the result says which.

---

## Step 1 — Find the latest sweep run on main

```bash
gh run list --repo cuioss/Audit-Notary --workflow e2e-sweeps.yml --branch main --limit 5 \
  --json databaseId,status,conclusion,headSha,createdAt
git fetch origin main && git rev-parse origin/main
```

Take the newest run whose `status` is `completed`. Then:

- **The newest run is still running** (`queued` or `in_progress`): wait for it with
  `gh run watch <id> --repo cuioss/Audit-Notary`, then use it. Never fall back to an older run without saying so.
- **There is no run**: dispatch one, then wait for it:
  `gh workflow run e2e-sweeps.yml --repo cuioss/Audit-Notary --ref main -f target=sweeps`. This dispatch is the one
  write this step makes; every other `gh` call here only reads.
- **The run's `headSha` is older than `origin/main`**: list what it does not cover,
  `git log --oneline <headSha>..origin/main -- web-app web-e2e web-mock`. Empty: the run covers the web code of
  `main`. Not empty: name those commits and ask the user (`AskUserQuestion`) whether to dispatch a new run first.

## Step 2 — Fetch and read the result

```bash
gh run download <id> --repo cuioss/Audit-Notary --name e2e-sweeps-sweeps --dir .plan/temp/sweep-<id>
```

Read `.plan/temp/sweep-<id>/sweep-result.json` and branch on `status`:

- **`passed`**: nothing to fix. Report the run id, the commit and the counts, and stop.
- **`failed`**: continue with Step 3.
- **`infrastructure_error`**: the run itself broke (checkout, Java, the library install, no Playwright report). It is
  not a finding: do not fix code. Report the failing step from `gh run view <id> --repo cuioss/Audit-Notary --log-failed`
  and stop.

A missing artifact or a missing `sweep-result.json` is treated as `infrastructure_error`.

## Step 3 — Classify every failure

Read each entry of `failures[]` (and its screenshot under `attachments`):

| Class | How to tell |
|---|---|
| Accessibility finding | `file` is `a11y-sweep.spec.js`; the error names an axe rule id and its nodes, or the keyboard, reduced-motion, phone or dialog pass that failed |
| Theming finding | `file` is `theme-readability.spec.js`; contrast or readability of a view in a theme or a language |
| Probable load artefact | a time-out of 5 s or more with no assertion detail, or the same test passed in the neighbouring run. CI runners are slower than a workstation, so it is re-run first (Step 5) and called a finding only if it fails again |

An entry with no `project` (a shard without a report, an error outside a test) is a broken run, handled as
`infrastructure_error`.

## Step 4 — Fix the cause

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (CLAUDE.md): load
  it and follow its rules, its checklist and its screenshot critique for every finding. Read
  `doc/concepts/visual-design.adoc` before changing a token or a component.
- Fix the **cause** in the component or the token. Never weaken, skip or exclude a sweep test or a case of its
  generated matrix; no sweep test is removed or weakened.
- Group the findings by cause: one token often fixes many rows. Say so in the report.
- Work on a branch with the prefix `fix/` (AGENTS.md, Git Workflow).

## Step 5 — Verify

- Re-run the affected sweep tests locally, on own ports, so that the run never reuses a server it did not start
  (`web-e2e/README.adoc`, Running). One spec or one test, from `web-e2e` after `npm ci`, with base ports that no other run
  uses:

  ```bash
  AUDIT_NOTARY_WEB_PORT=<web port> AUDIT_NOTARY_MOCK_PORT=<mock port> \
    npx playwright test --project=sweeps tests/a11y-sweep.spec.js -g "<test title>"
  ```

- Re-run the probable load artefacts of Step 3 the same way; one that passes is reported as a load artefact, not fixed.
- When the fixes were broad, run the sharded sweep target once:
  `./mvnw verify -Pe2e-sweeps -pl web-e2e -am -Daudit-notary.e2e.webPort=<port> -Daudit-notary.e2e.mockPort=<port>`.
- Local timings on a shared machine are not trusted: record the load of the machine with any timing you report.
- GitHub dispatches only workflows that exist on the default branch, so a fix branch cannot run the workflow before the
  merge. The final proof is the next run on `main` after the fix is merged.

## Step 6 — Ship and report

Ship through the pull-request flow of AGENTS.md: the `fix/` branch, a pull request, the checks, the review. Never push to
`main`; do not merge unless the user says so.

Report:

- the run id and the commit examined;
- the findings by class (Step 3);
- what was fixed, grouped by cause, and the pull request;
- what was a load artefact;
- what remains, and why.

## Step 7 — Verdict line for the release

When the release runbook calls this skill, end with exactly one of these lines; the release reads it:

- `sweeps: clean on <sha>` — the latest run on `main` is `passed` and covers the web code of `<sha>`;
- `sweeps: findings fixed in PR #<n>, re-check after merge` — the fixes wait for their merge and a new run;
- `sweeps: BLOCKED - <reason>` — an `infrastructure_error`, a run that cannot be had, or a finding that is not fixed.

---

## Limits

- It never edits a sweep spec or its generated matrix to make it pass.
- It never edits `.github/project.yml`.
- It never dispatches a release.
- It dispatches no workflow other than `e2e-sweeps.yml`, and that one only in Step 1.
