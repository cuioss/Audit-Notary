---
name: release
description: Cut a release along one of exactly two paths — merging a .github/project.yml version bump, which IS the publishing act once the central cuioss-organization version-changed guard lets it through, or a deliberate workflow_dispatch from main, which fires unconditionally. Covers the results a release asks for first (both end-to-end targets and the native integration tests), the pre-cut safety assertions that must precede the merge, the post-cut "exactly one of each" verification, and the release-notes house format.
user-invocable: true
allowed-tools: Bash, Read, Edit, Write, AskUserQuestion
---

# Release Skill

Always pass `--repo cuioss/Audit-Notary` to `gh` (the repository's own slug).
Temporary files go under `.plan/temp/`.

---

## How the release is wired — READ THIS FIRST

`.github/workflows/release.yml` is the source of truth for the triggers; read its `on:` block and
the `release` job's `if:` there. Step 3(i) states the guarded shape it must still have. It has
exactly two triggers, so there are exactly two release paths (table below).

The `release` job also excludes `github.repository == 'cuioss/cui-java-module-template'`, so the
template itself never releases. Leave that literal unchanged.

| Path | When it publishes | Role |
|---|---|---|
| **A: merge of a version bump.** A PR into `main` touching `.github/project.yml`, closed with `merged == true`. | Only when the **central guard** (`release-guard` in the pinned `reusable-maven-release.yml`) finds that `release.current-version` changed between the merge commit and its first parent, **and** that no Git tag for it exists. | The ordinary cut. |
| **B: `workflow_dispatch` from `main`.** | Always. The job's `if:` confines it to `refs/heads/main`; nothing else refuses, not even a re-release. | Fallback: recover a failed run, cut a version whose declaration already landed, and the **first release** (`0.1.0`, declared by the template). |

### Changing `release.current-version` IS a release

A merged change of `current-version` publishes the reactor's deployable modules to **Maven Central**
at merge time (`skipPublishing` modules excluded; list them from the `central-staging/…` lines of
the `release / release` job log). It also creates the Git tag and the GitHub release.
Maven Central releases are **immutable**: a coordinate can be superseded, never withdrawn. Every safety
assertion below therefore runs **before** the merge.

### Why `current-version` never changes in an ordinary PR

The guard cannot tell an intended release from an incidental edit. It compares the merge commit with its
first parent, so a PR that changes `current-version` in passing (a bootstrap PR among 50 other files, for
example) is a version change without a Git tag: the guard logs `PROCEED` and the code goes to Central. The
template declares `0.1.0` / `0.1.0-SNAPSHOT`, so a derived repository never has to touch the value before
its first release, which is a Path B dispatch.

- **Never touch `release.current-version` in an ordinary PR.** It changes only in the dedicated
  `chore/release_<version>` PR of Step 1c. A PR that changes it anyway must be split before merge.
- `next-version` is harmless on its own. It drives the SNAPSHOT that `release:prepare` writes after
  a cut, and the guard never looks at it.
- The `paths:` filter is a prefilter. PRs that touch other `.github/project.yml` keys (`maven-build`,
  `sonar`, …) reach the workflow, and the guard correctly refuses them.
- **Never re-implement the guard locally.** A missing or broken central guard is a block to report
  against `cuioss-organization`.

---

## Workflow

> Run every guarded block as one Bash call (its own shell). The `STOP`/`ERROR` branches end in
> `exit 1`: that non-zero status is the guard. Shell variables don't survive between blocks, so each
> block `echo`es what a later block must re-declare.

### Step 0 — Check the sweeps, the default end-to-end target and the native integration tests (MANDATORY, before anything is changed, a Git tag is created or a run is dispatched)

The step has two parts, and the release needs both: the two end-to-end results, which come from the application on the
JVM, and the native integration tests, which start the native image with Keycloak.

#### The sweeps and the default end-to-end target

The accessibility and theming sweeps and the default end-to-end target run in `.github/workflows/e2e-sweeps.yml`, each
in its own job, after every merge on `main` that changes a path the workflow starts for: `web-app`, `web-e2e`,
`web-mock`, `audit-notary`, `test-server` or the workflow file itself. The suite runs against the application and the
test server, so a change of either after the run is as much a change the run did not test as one of the web app. Each
leaves `sweep-result.json` in an artifact of
its own, `e2e-sweeps-sweeps` and `e2e-sweeps-default`; the contract is written in
`.claude/skills/e2e-sweep-findings/SKILL.md`. Read both results, not the colour of the run: a failed default target
leaves the run green.

```bash
git fetch origin main || { echo "ERROR: fetch failed" >&2; exit 1; }
RELEASE_SHA=$(git rev-parse origin/main); echo "release sha: $RELEASE_SHA"
gh run list --repo cuioss/Audit-Notary --workflow e2e-sweeps.yml --branch main --limit 5 \
  --json databaseId,status,conclusion,headSha,createdAt
```

Take the newest run whose `status` is `completed` (wait for a newer one that is still running with
`gh run watch <id> --repo cuioss/Audit-Notary`), record its `databaseId` as `RUN_ID` and its `headSha` as `RUN_SHA`, then:

```bash
RUN_ID=<databaseId>; RUN_SHA=<headSha>; RELEASE_SHA=<echoed above>
git merge-base --is-ancestor "$RUN_SHA" "$RELEASE_SHA" \
  || { echo "STOP: the sweep run is not on the history of the release commit" >&2; exit 1; }
CHANGED=$(git diff --name-only "$RUN_SHA..$RELEASE_SHA" -- \
  web-app web-e2e web-mock audit-notary test-server .github/workflows/e2e-sweeps.yml)
test -z "$CHANGED" || { echo "STOP: a path the sweep run covers changed after it:" >&2; echo "$CHANGED" >&2; exit 1; }
NOT_PASSED=""
for TARGET in sweeps default; do
  gh run download "$RUN_ID" --repo cuioss/Audit-Notary --name "e2e-sweeps-$TARGET" --dir ".plan/temp/sweep-$RUN_ID/$TARGET" \
    || { echo "STOP: no artifact e2e-sweeps-$TARGET in run $RUN_ID" >&2; exit 1; }
  RESULT=$(python3 -I -c 'import json, sys; r = json.load(open(sys.argv[1])); print(r["status"], "flaky:", r["counts"]["flaky"])' \
    ".plan/temp/sweep-$RUN_ID/$TARGET/sweep-result.json") \
    || { echo "STOP: no readable sweep-result.json of the target $TARGET" >&2; exit 1; }
  echo "$TARGET $RESULT"
  case "$RESULT" in "passed "*) ;; *) NOT_PASSED="$NOT_PASSED $TARGET" ;; esac
done
test -z "$NOT_PASSED" || { echo "STOP: the status is not passed in:$NOT_PASSED" >&2; exit 1; }
```

The release may go on only when all three hold: the run exists, `git diff --name-only <run sha>..<release sha> -- web-app
web-e2e web-mock audit-notary test-server .github/workflows/e2e-sweeps.yml` is empty (the run's commit is the release
commit or an ancestor with no change of these paths after it), and the
`status` of both targets is `passed`. The block prints both results and then ends with an error when one of them is not
`passed`. A test that failed and passed on its retry is counted in `counts.flaky` and leaves
the `status` at `passed`: it does not stop the release; name the count of each target in the report. Otherwise:

- **No run, or a run with one of the two artifacts only** (a manual run for one target): dispatch one for both targets
  with `gh workflow run e2e-sweeps.yml --repo cuioss/Audit-Notary --ref main -f target=both`, wait for it and repeat
  this step. Never skip it.
- **A change of one of these paths after the run:** dispatch and wait as above, then repeat this step.
- **`failed` in either target:** STOP and call the project skill `/e2e-sweep-findings`, which checks and fixes the
  failures of both targets. Retry the release only after its verdict line is `sweeps: clean on <sha>`, from a run newer
  than the fixes, made after the fix pull request was merged. Where the skill found load artefacts only, there is no
  fix to merge: the verdict comes from the new run for both targets the skill dispatches, never from its local re-run.
  A verdict `sweeps: BLOCKED` for a broken run is the next case.
- **`infrastructure_error` in either target** (or no `sweep-result.json`), **or a verdict line
  `sweeps: BLOCKED` for a broken run** (a shard that wrote no report makes the `status` `failed`, with no finding to
  fix; the skill gives this verdict when the run it dispatched in its place is broken as well): it is neither a pass nor a finding. Report it and stop. The next attempt of the release needs no fix pull
  request: it dispatches a new run for both targets as above, waits for it and repeats this step with its results.

#### The native integration tests

`.github/workflows/integration-tests.yml` runs the native integration tests in the merge queue and on every push to
`main`. Its check is not required, so a merge whose tests failed is on `main` all the same. The run of a merge that
changed documents only skips the tests and is green (the job `check-changes` and the `if` of the job `test` in
`reusable-maven-integration-tests.yml` of `cuioss/cuioss-organization`, read at v0.54.1). So the result is the
conclusion of the job `integration-tests / test`, never that of the run or of the job `integration-tests / conclusion`,
and it comes from the newest run that ran the tests, not from the newest run.

```bash
git fetch origin main || { echo "ERROR: fetch failed" >&2; exit 1; }
RELEASE_SHA=$(git rev-parse --verify --quiet "${RELEASE_SHA:-origin/main}^{commit}") \
  || { echo "ERROR: the release commit could not be read" >&2; exit 1; }
GIVEN_RUN="${IT_RUN_ID:-}"; echo "release sha: $RELEASE_SHA"
job() {  # the conclusion of the job "integration-tests / $2" of the run $1; "none" when the run has no such job
  gh run view "$1" --repo cuioss/Audit-Notary --json jobs --jq "[.jobs[] | select(.name == \"integration-tests / $2\")
    | .conclusion] | if length == 1 and .[0] != \"\" then .[0] else \"none\" end" </dev/null
}
RUNS=$(gh run list --repo cuioss/Audit-Notary --workflow integration-tests.yml --branch main --event push --limit 40 \
  --json databaseId,headSha,status --jq '.[] | "\(.databaseId) \(.headSha) \(.status)"') \
  || { echo "ERROR: the runs could not be listed" >&2; exit 1; }
NEWEST=""
while read -r ID SHA STATUS; do  # newest first
  test -n "$ID" || continue
  git cat-file -e "$SHA^{commit}" 2>/dev/null \
    || { echo "run $ID of $SHA is passed over: after the fetch, its commit is not on main"; continue; }
  git merge-base --is-ancestor "$SHA" "$RELEASE_SHA"; case $? in
    0) ;; 1) continue ;;  # 1: the run of a commit after the release commit
    *) echo "ERROR: the history of run $ID could not be read" >&2; exit 1 ;; esac
  test "$STATUS" = completed || { echo "STOP: run $ID of $SHA is still under way: wait for it with" \
    "'gh run watch $ID --repo cuioss/Audit-Notary' and repeat this block" >&2; exit 1; }
  TEST=$(job "$ID" test) || { echo "ERROR: the jobs of run $ID could not be read" >&2; exit 1; }
  if test "$TEST" = skipped; then
    CONFIG=$(job "$ID" config) || { echo "ERROR: the jobs of run $ID could not be read" >&2; exit 1; }
    test "$CONFIG" = success || { echo "STOP: run $ID of $SHA is broken: it skipped the tests because" \
      "'integration-tests / config' says $CONFIG" >&2; exit 1; }
    echo "run $ID of $SHA skipped the tests: an earlier run is read"; continue
  fi
  NEWEST="$ID $SHA $TEST"; break
done <<EOF
$RUNS
EOF
test -n "$NEWEST" || { echo "STOP: none of the last 40 push runs on main ran the tests at or before the release" \
  "commit: no result" >&2; exit 1; }
read -r NEWEST_ID RUN_SHA TEST <<EOF
$NEWEST
EOF
RUN_ID="${GIVEN_RUN:-$NEWEST_ID}"
if test "$RUN_ID" != "$NEWEST_ID"; then
  RUN_SHA=$(gh run view "$RUN_ID" --repo cuioss/Audit-Notary --json headSha,event,headBranch,workflowName \
    --jq 'select(.event == "push" and .headBranch == "main" and .workflowName == "Integration Tests") | .headSha') \
    || { echo "ERROR: run $RUN_ID could not be read" >&2; exit 1; }
  test -n "$RUN_SHA" || { echo "STOP: run $RUN_ID is no run of integration-tests.yml for a push to main" >&2; exit 1; }
  TEST=$(job "$RUN_ID" test) || { echo "ERROR: the jobs of run $RUN_ID could not be read" >&2; exit 1; }
fi
echo "run: $RUN_ID  commit: $RUN_SHA  integration-tests / test: $TEST"
case "$TEST" in
  success) ;;
  failure) echo "STOP: the native integration tests failed in run $RUN_ID of $RUN_SHA" >&2; exit 1 ;;
  *) echo "STOP: run $RUN_ID of $RUN_SHA has no result of the tests ($TEST): cancelled or broken" >&2; exit 1 ;;
esac
git merge-base --is-ancestor "$RUN_SHA" "$RELEASE_SHA" \
  || { echo "STOP: the run is not on the history of the release commit" >&2; exit 1; }
CHANGED=$(git -c core.quotepath=off diff --no-renames --name-only "$RUN_SHA" "$RELEASE_SHA" --) \
  || { echo "ERROR: the changes after the run could not be read" >&2; exit 1; }
NOT_A_DOCUMENT=$(printf '%s\n' "$CHANGED" | grep -v -E '\.(adoc|md)$|^\.plan/'); case $? in
  0|1) ;; *) echo "ERROR: the changed files could not be sorted" >&2; exit 1 ;; esac
COVERED="only documents changed after it"
if test "$NOT_A_DOCUMENT" = .github/project.yml; then  # a version bump, and nothing else in that file, passes
  DIFF_TEXT=$(git diff --no-ext-diff --no-textconv --no-color -U0 "$RUN_SHA" "$RELEASE_SHA" -- "$NOT_A_DOCUMENT") \
    && NEW_FILE=$(git show "$RELEASE_SHA:$NOT_A_DOCUMENT" | tr -d '\0') \
    || { echo "ERROR: the change of $NOT_A_DOCUMENT could not be read" >&2; exit 1; }
  N='(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)'
  OTHER=$(printf '%s\n' "$DIFF_TEXT" | sed '1,/^+++ /d' \
    | grep -v -E "^@@ |^[-+]  (current-version: $N|next-version: $N-SNAPSHOT)\$")
  OLD=$(printf '%s\n' "$DIFF_TEXT" | sed -n 's/^-  current-version: //p')
  NEW=$(printf '%s\n' "$DIFF_TEXT" | sed -n 's/^+  current-version: //p')
  NEXT=$(printf '%s\n' "$NEW_FILE" | sed -n 's/^  next-version: \(.*\)-SNAPSHOT$/\1/p')
  if test -z "$OTHER" && test -n "$OLD" && test -n "$NEW" && test "$OLD" != "$NEW" \
    && test "$(printf '%s\n' "$OLD" "$NEW" | sort -V | tail -n 1)" = "$NEW" \
    && test -n "$NEXT" && test "$NEXT" != "$NEW" && test "$(printf '%s\n' "$NEW" "$NEXT" | sort -V | tail -n 1)" = "$NEXT" \
    && ! printf '%s\n' "$DIFF_TEXT" | grep -q -E '^(old|new) mode ' \
    && test "$(printf '%s\n' "$NEW_FILE" | grep -c -E '^ *(current|next)-version:')" = 2 \
    && test "$(printf '%s\n' "$NEW_FILE" | sed -n '/^release:/,/^[^ #]/p' | grep -c -E '^  (current|next)-version:')" = 2
  then
    RELEASING=$(gh run list --repo cuioss/Audit-Notary --workflow release.yml --limit 20 --json databaseId,status \
      --jq '[.[] | select(.status != "completed") | .databaseId] | first // empty') \
      || { echo "ERROR: the Release runs could not be listed" >&2; exit 1; }
    test -z "$RELEASING" || { echo "STOP: the Release run $RELEASING is still under way: wait for it with" \
      "'gh run watch $RELEASING --repo cuioss/Audit-Notary' and repeat this block" >&2; exit 1; }
    NOT_A_DOCUMENT=""; COVERED="only the version bump $OLD -> $NEW and documents changed after it"
  fi
fi
test -z "$NOT_A_DOCUMENT" || { echo "STOP: a file that is no document changed after the run:" >&2
  echo "$NOT_A_DOCUMENT" >&2; exit 1; }
test "$RUN_ID" = "$NEWEST_ID" || { echo "STOP: run $NEWEST_ID is the newest run that ran the tests, not the run" \
  "given: an older result never covers a newer one" >&2; exit 1; }
echo "OK: the native integration tests passed in run $RUN_ID of $RUN_SHA, and $COVERED"
```

Run as written, the block reads `origin/main`. Another release commit or one named run is given on a line of its own
before the block, in the same call and with the block unchanged: `RELEASE_SHA=<commit>; IT_RUN_ID=<databaseId>`. A run
that is given must still be the newest one that ran the tests at or before the release commit.

The release may go on only when all three hold: the job says `success`, the commit of its run is the release commit or
an ancestor of it, and every file changed between the two is a document: `*.adoc`, `*.md` or a file under `.plan/`. One
other change passes: a version bump, a change of `.github/project.yml` in the values of `release.current-version` and
`release.next-version` only, the first of them to a higher version and the second above it. It is the state of `main`
after a version-bump PR whose release run failed: the merge skips the native tests, and the dispatch that repairs the
release (Path B) is cut from a commit that differs from the tested one in these two lines. The block names the two
versions, and it stops while a Release run is under way, because nothing guards a dispatch against the release that run
may still publish. Any other change of that file, in
the same commit or another, stops the release. The
block takes the newest push run on `main` at or before the release commit whose job `integration-tests / test` was not
skipped, prints the run, its commit and the conclusion of the job, and ends with an error in every other case. An older
`success` never covers a newer run that failed, was cancelled or has no result: the block stops at the first run that
ran the tests or should have run them. Otherwise:

- **A run still under way:** wait for it with `gh run watch <id> --repo cuioss/Audit-Notary` and repeat the block.
- **`failure`:** STOP. The release waits until a fix is merged and the run of its merge commit says `success`; then
  repeat the block. No test or assertion is removed or weakened for it.
- **A cancelled or broken run** (`cancelled`, `none`, any other answer, or tests skipped because
  `integration-tests / config` did not succeed): it is neither a pass nor a failure of the tests. GitHub cancels a job
  that reaches its `timeout-minutes`, 45 in `.github/workflows/integration-tests.yml`
  ([GitHub Docs: workflow syntax, `jobs.<job_id>.timeout-minutes`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)).
  Repeat the run with `gh run rerun <id> --repo cuioss/Audit-Notary`, wait for it and repeat the block. A re-run uses
  the commit and the Git ref of the original event
  ([GitHub Docs: re-running workflows and
  jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)), so the tests run for the same push. A run that is broken a second time has a cause to find: STOP
  and report it.
- **No run:** STOP and put it to the owner. The release is not made.
- **A file that is no document changed after the run:** STOP. It arises without a failure: the reusable workflow
  counts more files as documents than this step does (`doc/**`, `.claude/**`, `.github/project.yml`, `.gitignore` and
  others; `BASE_IGNORED_PATTERNS` in `.github/actions/build-paths-filter-spec/build_paths_filter_spec.py` of
  `cuioss/cuioss-organization`, read at v0.54.1), so the run of a merge that changed only such files skips the tests.
  This step keeps the three patterns, with the version bump above as its one exception: a stop too many costs a
  run, a pass too many a release. The release waits for the push run of the next merge the workflow tests, which builds the tree with that file, and the block is then
  repeated. Put it to the owner: whether and when such a merge is made is the owner's decision.
- **A run started by hand is no way out.** The block reads push runs only. A run started with `workflow_dispatch` on a
  commit that changed documents only skips the tests as well: the workflow gives the filter no `base`, so the filter
  compares with the default branch, and for a run started by hand on that branch it detects the changes of the last
  commit only
  ([`dorny/paths-filter` v4.0.3](https://github.com/dorny/paths-filter/tree/v4.0.3), README, _Supported workflows_).

#### Closing rule

No flag, option or sentence lets a release skip this step or one of its parts. A release that cannot get a `passed`
result of both end-to-end targets and a `success` of the native integration tests is not released. If `origin/main`
moves before the cut, repeat both parts for the new commit: the `release sha` both parts printed is the `MAIN_SHA` of
Step 4.

The commit both parts cover is the commit of `main` the release is cut from. On Path B it is the commit that is
dispatched. On Path A it is the commit the version-bump PR is merged onto: the merge adds the two version lines of
`.github/project.yml` and nothing else (Step 1c), and it publishes when it lands, so no run can test the merge commit
before the release. A version-bump PR that changes anything else is not merged.

### Step 1 — Determine the version, choose the path, prepare (do NOT merge)

**1a — Derive versions.** `.github/project.yml` and Maven are the only sources; never Git tags or memory.

```bash
# Read as data, never eval: project.yml may come from an untrusted PR checkout.
read -r PREV_VERSION DECLARED_NEXT < <(python3 -c '
import pathlib, re, sys
text = pathlib.Path(".github/project.yml").read_text()
def field(key):
    m = re.search(r"^\s*" + key + r":\s*(\S+)\s*$", text, re.M)
    if not m or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(-SNAPSHOT)?", m.group(1)):
        sys.exit(key + " missing or not a version in .github/project.yml")
    return m.group(1)
print(field("current-version"), field("next-version"))
') || { echo "STOP: could not read the declared versions" >&2; exit 1; }
POM_VERSION=$(./mvnw -B -q help:evaluate -Dexpression=project.version -DforceStdout -N)
echo "declared: current=$PREV_VERSION next=$DECLARED_NEXT pom=$POM_VERSION"
```

- Resolve the reactor version through Maven; a grep would pick up the parent's `<version>` first.
- Never hand-edit `project.version` in the POMs: `release:prepare` owns it.
- The usual release version is `RELEASE_VERSION="${POM_VERSION%-SNAPSHOT}"`.
- `NEXT_VERSION` (next patch or next minor `-SNAPSHOT`) is a **decision**. Put both numbers to the user
  with `AskUserQuestion` before opening the PR; on Path A there is no later point to reconsider.
- Pre-1.0: no deprecation cycles, but a released coordinate still can't be taken back.

**1b — Choose the path.**
- `current-version` already declares the intended version → **Path B**. The guard would refuse a merge.
- Otherwise → **Path A**. Prepare the PR in 1c; the merge happens in Step 5.

**1c — Path A only: prepare the version-bump PR, don't merge it.**

```bash
git checkout -b "chore/release_${RELEASE_VERSION}"
# edit .github/project.yml: current-version -> ${RELEASE_VERSION}, next-version -> ${NEXT_VERSION}
git add .github/project.yml
git commit -m "chore(release): declare version ${RELEASE_VERSION}"
git push -u origin "chore/release_${RELEASE_VERSION}"
gh label create skip-bot-review --repo cuioss/Audit-Notary \
  --description "Skip automated bot review" --color ededed 2>/dev/null || true
gh pr create --repo cuioss/Audit-Notary --base main --label "skip-bot-review" \
  --title "chore(release): declare version ${RELEASE_VERSION}" \
  --body "Declare \`current-version\` \`${RELEASE_VERSION}\`, \`next-version\` \`${NEXT_VERSION}\`.

**MERGING THIS PR CUTS THE RELEASE** to Maven Central. Do NOT merge until Steps 2-4 of
\`.claude/skills/release/SKILL.md\` have passed."
```

- The PR changes **only** those two lines.
- Every backtick in the double-quoted body is escaped. An unescaped one starts a command substitution.
- `skip-bot-review` skips the bots only, not CI and not Steps 2–4.

### Step 2 — Clean tree and PR queue

```bash
gh pr list --repo cuioss/Audit-Notary --state open --json number,title,isDraft
git status --porcelain
git fetch origin main && git rev-parse HEAD origin/main
```

- **Open PRs:**
  - Path B: zero.
  - Path A: exactly one, the `chore/release_<version>` PR.
  - Any other open PR → list them and **ask the user** whether to wait.
- **Working tree:** must be clean.
- **HEAD:**
  - Path B: `HEAD == origin/main`.
  - Path A: `git merge-base --is-ancestor origin/main HEAD` must succeed (the branch is up to date).

### Step 3 — Re-assert the pre-cut safety evidence (MANDATORY, at cut time)

**(i) The trigger is still in its guarded form, read at a named SHA.**
Run `git fetch origin main && git rev-parse origin/main` and record the SHA. Then read
`.github/workflows/release.yml` **at that SHA**; for `pull_request` events GitHub uses the base-branch
definition. Confirm all of the following:
1. `on:` is exactly `workflow_dispatch` plus `pull_request` with `types: [closed]`,
   `branches: [main]` and `paths: ['.github/project.yml']`. No `push`, no `schedule`, nothing wider.
2. The `release` job's `if:` still ANDs all three operands: the template-repository exclusion (still
   naming `cuioss/cui-java-module-template`), the dispatch-to-main operand and the `merged == true`
   operand.
3. `uses:` still pins `reusable-maven-release.yml` to a full SHA with a release comment (`# vX.Y.Z`)
   that includes the central guard (the `release / guard` job of any recent run).

**(ii) `release.yml` is the only caller of `reusable-maven-release.yml`.**
Run `git ls-files .github/workflows/`, then `Read` every file. Use direct enumeration, not a content
search: the architecture inventory does not walk `.github/**`.

**(iii) The queue is quiesced, immediately before the cut.** Re-run the open-PR list from Step 2.
The release **force-pushes to `main` twice** (as the queue-bypass release bot), and a merge racing it
can discard commits.

**(iv) No Git tag for the release version exists.**

```bash
V=<RELEASE_VERSION>
git fetch --tags --force || { echo "ERROR: tag fetch failed" >&2; exit 1; }
git rev-parse --verify --quiet "refs/tags/$V"; case $? in
  0) echo "STOP: local tag $V exists" >&2; exit 1 ;; 1) echo "OK: no local tag $V" ;;
  *) echo "ERROR: check did not evaluate" >&2; exit 1 ;; esac
git ls-remote --exit-code --tags origin "refs/tags/$V"; case $? in
  0) echo "STOP: remote tag $V exists" >&2; exit 1 ;; 2) echo "OK: no remote tag $V" ;;
  *) echo "ERROR: check did not evaluate" >&2; exit 1 ;; esac
```

- Match the full ref and branch on the exit code. `grep -w 0.1.0` also matches `0.1.0-rc1`.
- On Path B this is the only thing between a re-dispatch and a force-moved Git tag.

**(v) Check whether the version already exists on Maven Central.**
Run `curl -s -o /dev/null -w '%{http_code}' https://repo1.maven.org/maven2/<groupId path>/<artifactId>/$V/`.
Fill in the repository's groupId path and artifactId. It must return `404`; `200` means the version
is already published, so stop.

### Step 4 — Gate on a green `main`, bound to a SHA

```bash
MAIN_SHA=$(git rev-parse origin/main); echo "$MAIN_SHA"
gh run list --repo cuioss/Audit-Notary --commit "$MAIN_SHA" \
  --json workflowName,event,status,conclusion,databaseId,url
```

- Every required workflow (at least `Maven Build`, including its `sonar-build` job) must be
  `completed`/`success` for `$MAIN_SHA`.
- `$MAIN_SHA` must be the `release sha` both parts of Step 0 printed. If it is not, `main` moved: repeat Step 0 for
  it first.
- An absent, queued or running run is **not a pass**.
- Path A additionally needs the release PR's own checks green (`gh pr checks <n>`) and a green
  `merge_group` run before the entry lands.

### Step 5 — Cut

Record the high-water mark first, in both paths:

```bash
PREV_RUN_ID=$(gh run list --repo cuioss/Audit-Notary --workflow "Release" --limit 1 \
  --json databaseId --jq 'first | .databaseId // 0'); echo "$PREV_RUN_ID"
```

**Path A.** Run `gh pr merge <n> --repo cuioss/Audit-Notary --squash`.
- **Never pass `--delete-branch`.** `main` is merge-queue gated, so the merge only enqueues, and the
  flag closes the PR unmerged.
- Poll the PR `state` or `origin/main` to see what happened.

**Path B.** Re-assert that `main` has not moved, then dispatch in the same block:

```bash
MAIN_SHA=<from Step 4>
git fetch origin main || { echo "ERROR: fetch failed" >&2; exit 1; }
test "$(git rev-parse origin/main)" = "$MAIN_SHA" \
  || { echo "STOP: origin/main moved - redo Step 0 and Steps 3(iii) and 4" >&2; exit 1; }
gh workflow run "Release" --repo cuioss/Audit-Notary --ref main
```

Dispatch with `--ref main`, never with a SHA: the release force-pushes its version commits to a branch.

**Capture exactly one new run** (Path B: add `--event workflow_dispatch --commit "$MAIN_SHA"`;
Path A: `--event pull_request`):

```bash
PREV_RUN_ID=<echoed above>
RUN_ID=$(gh run list --repo cuioss/Audit-Notary --workflow "Release" --event pull_request --limit 20 \
  --json databaseId --jq "[.[] | select(.databaseId > ${PREV_RUN_ID}) | .databaseId] | if length == 1 then .[0] else empty end")
test -n "$RUN_ID" || { echo "STOP: no unique new Release run" >&2; exit 1; }
echo "$RUN_ID"
```

**Read the run; don't infer the outcome from the merge.** The `release / guard` job logs its verdict
(`PROCEED — …` or the reason it skipped):

| The run shows | Decided by | Published? |
|---|---|---|
| no `Release` run | the `paths:`/`branches:` prefilter | nothing |
| `release` skipped | `merged == true` / the dispatch-to-main `if:` | nothing |
| guard skipped the release | central guard: version unchanged or already released | nothing |
| guard `PROCEED`, `release` running | the cut | yes, irrevocable once green |

If the guard refused although `current-version` differs between the merge commit and its first
parent and no Git tag exists, the **guard is broken**. Stop and report it. Don't paper over it with a dispatch.

### Step 6 — Quiescence

Nothing merges to `main` from the cut (on Path A: from **enqueue**) until the run completes. No
mechanism enforces this; it is the operator's obligation.

### Step 7 — Wait

Run `gh run watch "$RUN_ID" --repo cuioss/Audit-Notary` (check that `RUN_ID` is non-empty first).

The release is a single job: Maven release, then push of the version commits, push of the Git tag and
GitHub release. If it fails **after** `Maven release <v>` succeeded, the jars are on Central:
- Don't dispatch again; it would re-release.
- Establish which step failed.
- Complete the missing Git tag, push or GitHub release by hand, or cut a new patch version.

### Step 8 — Verify EXACTLY ONE of each

1. **One Git tag.** Run `git fetch --tags --force`, then check that
   `git ls-remote --refs --tags origin "refs/tags/$V" | wc -l` is `1` (the Git tag is bare, no prefix).
2. **One GitHub release:** `gh release view "$V" --repo cuioss/Audit-Notary`.
3. **Every deployed coordinate on Central** (list them in `COORDS` as `group/path/artifactId`). A `404` is propagation lag (the release uses `autoPublish=true`;
   around 40 minutes was measured in API-Sheriff). Any other status means the check did not evaluate.
   ```bash
   V=<RELEASE_VERSION>; COORDS="de/cuioss/notary/audit/<artifactId>"; present=0; n=0
   for a in $COORDS; do n=$((n+1))
     code=$(curl -sS -o /dev/null -w '%{http_code}' "https://repo1.maven.org/maven2/$a/$V/") || code=err
     case "$code" in 200) present=$((present+1)); echo "OK   $a";; 404) echo "LAG  $a";;
       *) echo "FAIL $a ($code)" >&2; exit 1;; esac
   done
   [ "$present" -eq "$n" ] || { echo "NOT YET: $present/$n - re-check later" >&2; exit 1; }
   ```
   The log line *"To finish publishing visit …"* is boilerplate. The operative line is
   *"Deployment will publish automatically"*.
4. **`main` state.** It carries the two `[maven-release-plugin]` commits, and the reactor version is
   `NEXT_VERSION`.

### Step 9 — Version-bearing content

Run `git grep -n "$PREV_VERSION"` and partition every hit:
- **Release-coupled claims** (README install snippets and similar) → update.
- **Historical records** (the incident note in the header of `release.yml`, for example) → never touch.

Read each hit; don't stream-edit the grep output. Report the count, including "checked, nothing to do".

### Step 10 — Reformat the release notes

```bash
gh release view "$V" --repo cuioss/Audit-Notary --json body --jq .body > .plan/temp/release-$V-orig.md
# build .plan/temp/release-$V.md, then:
gh release edit "$V" --repo cuioss/Audit-Notary --notes-file .plan/temp/release-$V.md
```

House format (the same as API-Sheriff). **The first release gets no changelog**: write a short
statement of what the project is, how to get it and where the docs are.
1. **Top-level groups, in order:**
   - `## Quarkus` (Quarkus projects only): open with *"This release targets **Quarkus X**
     (previously Y)."*, or state the unchanged version.
   - `## Features & Enhancements`: themed `###` sections, e.g. API & Code Quality,
     Security, Testing & Standards, Documentation, Build & CI.
   - `## Dependency Updates`: `### Java` and `### Infra`.
2. **Collapse by library.** Give one line per library spanning the full range and carrying all PR
   URLs. Recover versions from the PR body when Dependabot truncates a title.
3. **Drop the noise:** OpenRewrite bumps, plan-marshall/`marshal.json` churn and the version-declaration
   PR itself.
4. **Keep the lines as they are.** Each kept line stays in `* <title> by @author in <url>` form, and
   the trailing `**Full Changelog**` line stays.
5. **Cross-check the PRs.** Every original PR is kept, collapsed or deliberately dropped, and no new
   one appears.
6. **Check for duplicates.** Every count from
   `grep -oE '(bump|update) [^ ]+ (from|in)' .plan/temp/release-$V.md | sort | uniq -c` must be 1.

### Step 11 — Report

Report the following:
- the version, the path (A/B), and what the guard logged
- the results of Step 0: the run of `e2e-sweeps.yml` with the `status` and the flaky count of each target, and the run
  of `integration-tests.yml` with its commit and the conclusion of the job `integration-tests / test`
- the SHA from Step 3(i)
- the release URL
- the exactly-one results of Step 8, including Central status per coordinate
- the Step 9 counts
- how many PRs were collapsed or dropped in the notes

---

## Critical rules

- **`release.current-version` changes only in a dedicated release PR.** Merging any change to it is a
  Maven Central release.
- **No release without a clean result of both targets, the sweeps and the default end-to-end target, and a `success`
  of the native integration tests (Step 0).** Failures of the two targets are fixed first, through
  `/e2e-sweep-findings`; a failure of the integration tests is fixed and merged first, and the run of that merge is
  read.
- **Two paths only.** The merge path is guarded centrally and never re-implemented locally; the
  dispatch path runs from `main` only and refuses nothing.
- **All pre-cut assertions (Steps 2–4) run before the merge or dispatch.** Re-assert 3(i), (iii) and
  (iv) at cut time; never inherit them.
- **Nothing merges during the run.** The release force-pushes to `main`.
- **Never `--delete-branch`** on a queued merge.
- **Verify "exactly one of each", not "it worked".**
- A change that removes or weakens the release trigger merges **on its own**, before anything that
  would fire it: GitHub evaluates `pull_request` workflows from the base branch.
