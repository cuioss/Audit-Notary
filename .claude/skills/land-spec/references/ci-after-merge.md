# Reading the CI runs of a merge commit

For `/land-spec` (`../SKILL.md`, _After the merge_ 2 and 3). Gates named below are those of that file.

## End-to-end suite and sweeps

When a merged pull request of the plan changed a file under `web-app`, `web-e2e`, `web-mock`, `audit-notary` or
`test-server`, or `.github/workflows/e2e-sweeps.yml`, read what CI measured on `main`: these are the paths the
workflow starts for, because the suite runs against the application and the test server. The workflow
`.github/workflows/e2e-sweeps.yml` runs the sweep target and the default end-to-end target
at the merge commit, each in its own job, and no pull-request check runs either:
- Find the run the merge started: `gh run list --repo cuioss/Audit-Notary --workflow e2e-sweeps.yml --branch main
  --event push --commit <merge commit> --json databaseId,status,conclusion,headSha,event` (the full commit id; a
  short one answers `[]`), and wait for it with
  `gh run watch <id> --repo cuioss/Audit-Notary`. `--event push` leaves out a manual run at the same commit, which
  may hold one target only; when such a run cancelled the run of the merge, the landing says so and names the
  manual run as what it is. An empty answer right after the merge means that the run does not exist yet: ask again
  after a minute, and after five minutes without a run say so in the landing as a result that is missing, never as
  a clean one. A later merge that changes one of these paths as well, or a manual run on `main`, cancels a run that
  is still under way (the `concurrency` group of the workflow). The result of this merge is missing then, and the
  landing says so. Read the run of the later commit, when it ran both targets, and name it as what it is: the
  result of that commit, which holds this merge and the later changes. Two `passed` there say that the later state
  passed, not that this merge did; a failure there is one whose cause is to find as below.
- Read both results, never the colour of the run, which a failed default target leaves green:
  `gh run download <id> --repo cuioss/Audit-Notary --name e2e-sweeps-sweeps --dir .plan/temp/sweep-<id>/sweeps`, the
  same for `e2e-sweeps-default`, then `status` and `counts` of the `sweep-result.json` in each
  (`.claude/skills/e2e-sweep-findings/SKILL.md` has the fields).
- `infrastructure_error` says that no report of Playwright was there to read, not why. A failed unit test of a module
  that is built before `web-e2e` is one cause: Maven stops there, and the browser tests never start. So read the log of
  Maven, `maven-<target>.log` beside `sweep-result.json` in the artifact, before you call it a broken run: a failed test
  is a failure like any other, whose cause is to find as below. `gh run view --log-failed` does not show it, because the
  step that runs Maven continues on error.
- Name both results in the Findings of the landing: the run id, its commit, and for each target the `status` and
  the counts, `counts.flaky` included.
- A failure the change caused is fixed in a further pull request, through every gate, before the landing is sent;
  then read the run at that merge commit as well. A failure with another cause, a broken run
  (_A Broken Run_ in `.claude/skills/e2e-sweep-findings/SKILL.md`) included, is named in the landing with its evidence: the test, its
  error, and what shows that the change did not cause it. No test, row or assertion is removed or weakened for it.

## Native integration tests

For every merged pull request of the plan, read the native integration tests at its merge commit. The workflow
`.github/workflows/integration-tests.yml` runs them in the merge queue and on `main`, and its check is not required:
a pull request whose tests failed in the queue is merged all the same.
- Find the run the merge started: `gh run list --repo cuioss/Audit-Notary --workflow integration-tests.yml --branch
  main --event push --commit <merge commit> --json databaseId,status,conclusion,headSha,event` (the full commit id; a
  short one answers `[]`), and wait for it with `gh run watch <id> --repo cuioss/Audit-Notary`. An empty answer
  right after the merge means that the run does not exist yet: ask again after a minute, and after five minutes
  without a run say so in the landing as a result that is missing, never as a clean one.
- Read the job `integration-tests / test`, never the conclusion of the run or of the job
  `integration-tests / conclusion`: `gh run view <id> --repo cuioss/Audit-Notary --json jobs --jq '.jobs[] |
  select(.name == "integration-tests / test") | .conclusion'`. `success` is a pass. `skipped` means that the tests
  did not run. For a change of documents only, the run and `integration-tests / conclusion` are green all the same;
  the landing reports the tests as not run, never as passed. The job is skipped as well when the job
  `integration-tests / config` did not succeed (the `if` of the job `test` in
  `reusable-maven-integration-tests.yml` of `cuioss/cuioss-organization`, read at v0.54.1): read the conclusion of
  that job in the same way, and when it is not `success`, name it in the landing and handle it as a failure.
  `failure` is handled as below.
- `cancelled` is no result that is missing: the run exists and the job did not end. Read why, in the
  times of the job and of its steps: `gh run view <id> --repo cuioss/Audit-Notary --json jobs --jq
  '.jobs[] | select(.name == "integration-tests / test") | {startedAt, completedAt, steps: [.steps[] | {name,
  conclusion, startedAt, completedAt}]}'`. A job that ran for the 45 minutes of `timeout-minutes` in
  `.github/workflows/integration-tests.yml` was cancelled at its time limit, where GitHub cancels a job
  ([GitHub Docs: workflow syntax, `jobs.<job_id>.timeout-minutes`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)).
  A job without steps was cancelled before the tests started: the landing reports the tests as not run. A job that
  ended earlier was cancelled for another reason, which the landing names as far as the run shows it. For the time limit, the landing names the step that was running and asks whether the change caused it: a test
  that hangs or a build that became slower is a failure the change caused and is handled as below; a download or a
  container that stalled is a failure outside the tests (next point). In both cases the landing reports the tests as
  not completed, never as passed and never as a run that is missing.
- A failure outside the tests has no test to name: a download, a container that did not start, a step before Maven
  ran the `*IT` classes, or the job `integration-tests / config`. The landing names the job, the step and the error:
  the step from the list above, read with the name of the job that failed (`integration-tests / config` in place of
  `integration-tests / test`), the error from `gh run view <id> --repo cuioss/Audit-Notary --log-failed`. For a
  cancelled job, no step of which need have failed, read the whole log of the job instead: its id with `gh run view
  <id> --repo cuioss/Audit-Notary --json jobs --jq '.jobs[] | select(.name == "integration-tests / test") |
  .databaseId'`, then `gh run view --repo cuioss/Audit-Notary --job <job id> --log`. Ask whether
  the change caused it, as for the time limit: a container that does not become healthy with the change, or a
  configuration the change broke, is a failure the change caused and is fixed as below. Only a failure the change did
  not cause is handled as a failure with another cause, with what shows that.
- Any other answer, an empty one or a run without the job among them, is a result that is missing, and the landing
  says so.
- Name the result in the Findings of the landing: the run id, its commit and the conclusion of the job.
- A failure the change caused is fixed in a further pull request, through every gate, before the landing is sent;
  then read the run at that merge commit as well. A failure with another cause is named in the landing with its
  evidence: the test and its error, or for a failure outside the tests the job, the step and the error, and what shows
  that the change did not cause it. No test or assertion is removed or weakened for it.
