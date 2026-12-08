# Landing Analysis: PLAN-21 — The start and stop scripts of PLAN-20 lose their six defects and two false statements

epic: quality-improvements
workstream: WS-01
pr: #123 (merge commit `7ff36084899ab9bd6de6dcc64c7a7b74e63e7eb4`, merged head `fb76eb8ec02755002540525bbd1f363863961177`)

> Landing record for one shipped plan. Written by the `analyze` verb on the operator's word 'analyze landed' (2026-12-08), from the
> inbox message `rb-21-dev-scripts-fixes-001` (amended once, `merge_state=merged`), corroborated against git, the provider
> (`ci`, `review-gate`), the Sonar MCP, the lane's progress file (`.plan/temp/rb-21-dev-scripts-fixes/progress.md` and
> `failing-runs.md`) and a run of both shell tests here. A message claim is a lead; each fact below says whether I read it.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| D1 three menu fixes | shipped-as-specified | `start-menu.sh:149-154` (an unterminated choice is taken, an empty line at end of input still returns 2), `:77-79` (the Java rule, letters spelled out), `:218-238` (`menu_stop_servers` over every `web-app-<port>.pid`); read at `7ff3608` |
| D2 (a) a true message for a process the user may not signal | shipped-as-specified, one reading chosen by the lane (see L1-1) | `dev-server.sh:99-127`, `web-app/stop.sh:56-62`, `web-app/start.sh:66-70`; a foreign PID is reported, never signalled, the record stays, `start.sh` starts nothing and exits 1 |
| D2 (b) sources for three comments | shipped-as-specified | `web-mock/start.sh:115-117` (GNU Bash manual, The Set Builtin), `start-menu.sh:44-46`, `dev-server.sh:18-37`; the URLs and the quoted sentences were not fetched by me or by the leaf (the leaf cannot fetch); the lane's progress file says it read them, except the `read` page of the manual (HTTP 429, so that comment cites `help read`) |
| D3 tests | shipped-as-specified, with two weaker points (L2-1) | both tests use `<repo>/.plan/temp` and no longer read `TMPDIR`; the new cases fail against `ffe1075` (below) |
| D4 documentation | shipped-as-specified | headings re-read: `web-mock/README.adoc` `=== Scenario Menu` `:26` now ends at `:81` (`=== PID and Log Files`, `=== Build and Readiness`, `=== Options`, `=== Without the Scripts`, next `==` at `:128`); `web-app/README.adoc` `=== Dev Server in the Background` `:311`, then `== Build and Test with Maven` `:386`; the three documents agree on the stop entry (`web-mock/README.adoc:65-68`, `web-app/README.adoc:376-377`, `doc/development/README.adoc:103-104`) |

Done-when, checked here:

- The new cases fail against `ffe1075`: the lane ran them first, `failing-runs.md` records 14 of 120 menu checks and 8 of 109 `dev-server.test.sh` checks failing against the unchanged scripts. I read that file; I did not re-run it against `ffe1075`.
- Both tests pass at the head: run by me at `7ff3608`, `start-menu.test.sh` 120 checks and `dev-server.test.sh` 113 checks, both green (the PID-1 case ran, it was not skipped on this machine: `kill -0 1` fails here).
- No script changes behaviour beyond the four named: read from the diff. `web-mock/start.sh` is two comments (`:115-117`, `:171`); `web-app/start.sh` and `stop.sh` gain only the foreign-PID branch; `dev-server.sh` only adds functions and comments; `start-menu.sh` carries the three menu fixes. The `-s` path the end-to-end suite uses is not touched by any hunk; not exercised here.
- The AsciiDoc validation and the link check: reported by the lane (same error and warning counts as `main` for the three files, 0 broken links); I did not re-run them.
- No Java, `pom.xml`, `package.json`, workflow or dependency path: the squash `7ff3608` changes exactly the ten named paths (+273/-52). The leaf reported 19 paths because it diffed `ffe1075` against `7ff3608`, which includes the ledger commit #122; that was the leaf's mistake, not a bundled ledger change.
- The merged tree is the PR head's tree: `git diff fb76eb8 7ff3608` over `web-app`, `web-mock` and `doc` is empty.

Surface: 10 declared, 10 touched.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, resolved through `manage-config effort resolve-target --role orchestrator.analyze`), dispatched alone for this landing because reading merged code is the depth the dispatch rule exists for. The orchestrator re-read every point recorded below at its `file:line` (a list at the end of the section) and ran the two behaviours the leaf could not (`bash` `read` at end of input, `ps -p` and `kill -0` on PID 1 and on an unused PID). By reading, no build, no write; what only a run on another platform could show is `not shown by reading`.

- **Dispatch:** one read-only leaf per landing — reason: the spec, the ten-file diff and the shell logic had to be read together, and nothing of another landing was in its context.
- **Verdict:** layer 1 findings — 1 (a design fork in my own spec, L1-1) and 2 infos; layer 2 findings — 3 (two minors, one info); layer 3 findings — 2 minors and 2 infos, one point not shown by reading. No blocker, no major.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| c0 | `read` at end of input without a newline ended the menu at `ffe1075` | checked | confirms | `start-menu.sh` at `ffe1075` (`if ! IFS= read -r choice; then echo; return 2`), loader `:67` handles it with `|| [ -n "$line" ]` |
| c1 | the loader accepted `[A-Za-z0-9_-]`, Java is `[a-z0-9][a-z0-9-]*` | checked | confirms | `ScenarioRegistry.java:44`, `:99-101`; base case pattern `*[!A-Za-z0-9_-]*` |
| c2 | the stop entry read one PID file | checked | confirms | base `menu_stop_servers` |
| c3 | `kill -0` failure read as stale, record removed | checked | confirms | base `stop.sh:54`, `start.sh:66` |
| c4, c5, c6 | the three comments had no source; the tests used `${TMPDIR:-…}`; the README subsections swallowed paragraphs | checked | confirms | base files |
| L1-1 | D2(a) premise: deleting the record of a live process of another user was the defect | checked | refutes | `dev-server.sh:19-27` (`dev_server_is_foreign`), `web-app/start.sh:66-70` against `:71-79`, `web-mock/start.sh:66`, `web-mock/stop.sh:40-43` (see below) |
| L1-2 | D1(2) says the refusal keeps "the existing error text" | checked | none | `start-menu.sh:78`: the old parenthesis said `(letters, digits, - and _)`, false under the new rule, so the lane changed it to `(lower-case letters, digits and -, not starting with -)`; correct, a departure from the letter of the spec; the tests assert the prefix `is not a scenario name` only |
| H7 | `read` returns non-zero at the end of an unterminated line with the variable set; `set -e` is ignored in a function called left of `||` | first half run by me, second half cited | none | I ran `printf abc \| { IFS= read -r y; … }`: status 1, `y=abc`; and `IFS= read -r x </dev/null`: `x` empty. The `set -e` half rests on the manual quote in the lane's progress file; I did not fetch it |
| H8 | `ps -p <pid>` tells a live process of another user from none, on macOS and Linux | macOS run by me, Linux not read | none | here: `ps -p 1 -o pid=` prints `1`, `ps -p 99998 -o pid=` prints nothing with status 1, `kill -0 1` fails `operation not permitted` |

**L1-1 (minor, a decision of the operator).** The PLAN-20 landing called "a foreign PID reported as stale (EPERM)" a defect (its L3-5), and PLAN-21 D2(a) took it as specified. Reading the result: a record written by this user's `start.sh` can name a live process of another user almost only through PID reuse, for example after a reboot (the `target/` PID files survive it, and low PIDs belong to system daemons). In that case the old reading was right: the record IS stale, the old code removed it and started, and nobody had to do anything. The new code keeps the record forever: `start.sh` ends with status 1 and "Remove the file by hand … or choose another port", every menu stop entry ends with status 1, and the same user's recycled PID that is not Vite is still healed at `start.sh:77` ("stale and removed"), so the two cases are now asymmetric. `web-mock/start.sh:66` and `web-mock/stop.sh:40-43` still heal both. The opposite reading is also real: a `sudo`-started dev server is a live process another user owns and this user may not stop, and there "reported, never signalled, record kept" is the helpful answer. I took the first reading as a defect in my own analysis and staged it as the spec; the choice between the two is the operator's. Message wording of the old code ("stale PID") was not wrong in the reuse case, only in the `sudo` case.

**Layer 1 verdict:** findings — 1 (L1-1), plus 2 infos; premises c0 to c6 confirmed at `ffe1075`. H7 and H8 are not settled by me as a whole (second half of H7 not fetched, Linux half of H8 not read), so no verdict is persisted for them.

**Persistence.** Claims 0 to 6 already carry `corroborated` at `ffe1075` from `quality-improvements/analyze`; the leaf's confirmations are equal-strength duplicate settlements and persist nothing. H7 and H8 stay unstamped on purpose (a half-settled hypothesis is not stamped `corroborated`). No `corpus set-verdict` call was made; the spec moves to `plans/archive/` with the row.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1(1) unterminated choice | `start-menu.sh:149-154` | "a choice followed by the end of the input without a newline": `printf 2` gives status 2 at the base, 0 at the head; `nonsense` unterminated prints no `Invalid selection` at the base | none | checked |
| D1(2) name rule | `start-menu.sh:77-79` | `Workshop`, `first_login`, `-first` are accepted at the base, refused at the head; `a1-b2` and `9lives` accepted | none | checked |
| D1(3) stop entry | `start-menu.sh:218-238` | two PID files with different ports both stopped; a failing stop gives status 1 and every stop is still tried; `AUDIT_NOTARY_WEB_PORT=5199` still stops the 5173 record (an old assertion changed on purpose, named in the PR body) | none | checked |
| D2(a) foreign PID | `dev-server.sh:99-127`, `stop.sh:56-62`, `start.sh:66-70` | PID 1 case at `dev-server.test.sh:246-264`: the base answers `stale PID 1`, status 0, record removed, and `start.sh` removed the record and started; skipped with a NOTE where `kill -0 1` succeeds | none | checked |
| D2(b) comments | three files | none by nature | two NEW unsourced comments (L2-2) | checked, with L2-2 |
| D3 temp dirs | `dev-server.test.sh`, `start-menu.test.sh` (`mktemp -d` under `.plan/temp`) | n/a | none; the cleanup loop skips a PID file that holds `1` and `SPAWNED` never holds 1, so a recorded PID 1 never reaches the kill | checked |
| D4 documentation | six hunks in three `.adoc` files | n/a | none | checked |

- **L2-1 (minor).** `dev-server.test.sh:266-277`, "a ps that cannot answer is not read as the absence of the process", runs against `PLAIN_PID`, a live process of this user (`:224`). With the failing `ps` stub (`exit 2`), `kill -0` succeeds, `dev_server_is_foreign` returns 1, and `stop.sh` goes on to the tree check, where the stubbed `ps` returns nothing: "not the web-app dev server", status 1, record kept, no "stale". The base prints the same, so the case passes against `ffe1075` and shows nothing of the new `status > 1` branch of `dev_server_pid_exists` (`dev-server.sh:108-112`). The input that would bite is a dead PID with the failing `ps`: the base removes the record, the head keeps it. That branch is untested. I traced this by reading (`dev-server.sh:99-127`, `:266-277`); I did not run the case against the base.
- **L2-2 (minor).** Two comments added by this plan state external behaviour without a source, the class D2(b) was written to remove: `start-menu.sh:74-76` ("the range a-z accepted an upper-case W in this shell", no shell version or locale, no manual section) and `dev-server.sh:104-106` ("status 1 with no output is no such process on macOS, where it was observed"; the Linux `ps(1)` exit status is not cited, and the logic relies on it there). Each says "observed", which is a measurement, not a source (`AGENTS.md`, Project: cite the documentation or drop the claim).
- **L2-3 (info).** Wording left behind: `start-menu.sh:22` ("the dev server of this checkout when one runs") and the menu help line `:125` ("when this checkout runs one") still speak of one dev server; `web-app/README.adoc:383` says "the start with a recorded foreign PID", which reads as the not-Vite case beside the new meaning of "foreign" (another user's process). Neither is false.
- **L2-4 (info).** The leaf's "19 paths" is wrong; see Deliverable Fidelity. Nothing unexplained.

**Layer 2 verdict:** findings — 3 (L2-1, L2-2 minors; L2-3 info).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `dev-server.sh:108-112`, `:19-27` | `ps` missing from `PATH` (a minimal container without procps) or `ps` ending with a status above 1, and a recorded PID that does not exist | `dev_server_pid_exists` answers "exists" on purpose, `kill -0` fails, so the record is called "a live process that this user may not signal"; it is never removed and `start.sh` refuses (status 1) until the file is removed by hand. The old code removed it. The message is wrong in that case | minor |
| L3-2 | `start-menu.sh:149-154` | a read ERROR (EIO on a hung-up terminal) after an invalid entry: `choice` still holds the earlier text | the stale non-empty `choice` is taken as typed: the menu answers "Invalid selection" and shows itself again without end where the base returned 2. NOT the end-of-input case: I ran `x=foo; IFS= read -r x </dev/null` and `x` is empty, so Ctrl-D after an invalid entry still returns 2 | minor, not shown by reading for the read-error case |
| L3-3 | `start-menu.sh:151-158` | spaces and then end of input | `choice` is not empty, the trimmed value is, so the default scenario is chosen, as Enter on spaces does | info |
| L3-4 | `web-mock/start.sh:66`, `:145`, `web-mock/stop.sh:40`, `:57` | a live process of another user in the mock's PID file | still read as stale and the record removed (`stop.sh:41-43`); named as not changed in the spec (decision (d)); now differs from `web-app` for the same condition | info |

`menu_stop_servers` read for defects and found none: the glob without a match yields the literal pattern and `[ ! -f ]` skips it (`:222-225`); `${file##*/web-app-}` is the longest-prefix match (`:226`); a name with a leading zero, a non-digit, more than five digits or above 65535 is skipped before any numeric compare (`:228-234`), so no octal reading or overflow; `|| result=1` keeps `set -e` out of the loop. A stale or empty record still prints `stop.sh`'s own line and is removed, so "prints nothing when none runs" means no record.

The `ps` logic traced path by path: no process (`is_foreign` 1, then the stale path as before); process and `kill -0` succeeds (the old tree and Vite path); process and `kill -0` fails and `ps` lists it again (foreign: stderr error, status 1, record kept, nothing signalled); the process ended between the two reads (stale as before); `ps` failing (L3-1). `set -e` cannot abort a function here: every call is inside `if` or `||`.

**Layer 3 not shown by reading:** L3-2 (whether Bash 3.2 or 5 leaves the variable untouched on a read error); the PID-1 stand-in where `ps` cannot see PID 1 (`hidepid`, some sandboxes), where `assert_alive_by_ps` would fail falsely; the Linux `ps` exit status; the fidelity of the quoted man-page and POSIX sentences; the end-to-end shard start through the changed scripts.

**Layer 3 verdict:** findings — 2 minors (L3-1, L3-2), 2 infos; no blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md`, Project | a comment about an external product cites its source or drops the claim | deviates | the three named comments are sourced; `start-menu.sh:74-76` and `dev-server.sh:104-106` are not (L2-2) |
| `AGENTS.md`, Conventions | shell files carry the license header by hand | conforms | no hunk of the ten paths touches lines 1-11; read |
| `AGENTS.md`, Temporary Files | use `.plan/temp/` | conforms | both tests `mktemp -d` under `<repo>/.plan/temp`, remove only that directory |
| `AGENTS.md` | no dependency; `curl`, `lsof`, `pgrep`, `ps`, `sed` beyond the shell | conforms | the new code uses `ps`, `kill` and builtins; the tests add `cat`, `tr`, `chmod` |
| `AGENTS.md`, Conventions | documentation is AsciiDoc and says what the application does | conforms | headings and statements only; cross-references (`doc/development/README.adoc:115-116`, `web-app/README.adoc:376`, `web-mock/README.adoc:106`) resolve; no `<<` or `xref:` into a changed heading |
| PLAN-21 Standing Constraints | flags, messages and exit codes the plan does not name stay | conforms by reading | `-h` of the three scripts unchanged (run here); not exercised end to end |
| `AGENTS.md`, Project | statements about external products cite what they were checked against | not shown by reading | the quoted man-page and POSIX sentences were not fetched |

**Points re-read by the orchestrator at their `file:line`:** `dev-server.sh:99-127`; `start-menu.sh:60-90`, `:135-165`, `:205-245`, `:20-24`, `:123-127`; `web-app/start.sh:55-90`; `web-mock/start.sh:60-70`, `:140-150`; `web-mock/stop.sh:35-60`; `dev-server.test.sh:240-300`; `web-app/README.adoc:355-385`; `doc/development/README.adoc:100-117`; `web-mock/README.adoc:60-84`; the README heading lists; the diffs of `web-mock/start.sh`, `web-app/start.sh` and `web-app/stop.sh`. Not re-read: the test bodies of `start-menu.test.sh` (the lane's `failing-runs.md` and the leaf's trace stand as unverified leads beside my run of the file), the comment text of `dev-server.sh:18-37`, `web-mock/README.adoc:26-80`.

## Minors kept here (no deliverable)

Under the `default` plan profile (Handling leftovers) minors and infos stay in the landing record; the Watch 'PLAN-21 residue' in `epic.md` carries them for the operator.

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 sticky refusal of a foreign PID (a decision, see above) | minor | `dev-server.sh:19-27`, `web-app/start.sh:66-70` |
| L2-1 the `ps`-failure case passes against the base | minor | `dev-server.test.sh:266-277` |
| L2-2 two new comments without a source | minor | `start-menu.sh:74-76`, `dev-server.sh:104-106` |
| L3-1 `ps` unavailable: a stale record is kept and called foreign | minor | `dev-server.sh:108-112` |
| L3-2 a stale `choice` on a read error | minor, not shown | `start-menu.sh:149-154` |
| L2-3 singular wording and the "foreign" clash | info | `start-menu.sh:22`, `:125`, `web-app/README.adoc:383` |
| L3-3 spaces then end of input pick the default | info | `start-menu.sh:151-158` |
| L3-4 the mock's scripts keep the stale reading | info | `web-mock/start.sh:66`, `:145`, `web-mock/stop.sh:40`, `:57` |

## Metrics and Anomalies

- Tokens: `unknown` (the runbook lane writes `unknown` when the harness measured none); `model` and `effort` `unknown` too.
- Builds: ten, all `daemon_longpoll`; `quality-gate` 303 s at the first head and 582 s at `5c0e0fe` (the first submit there hit the daemon's bound of 375 s and was re-submitted once with `--timeout 900`); `module-tests` 1167 tests green at `5c0e0fe` and `fb76eb8`.
- Anomalies: `landing-check` reads `complete: false` (`missing_keys` `total_tokens`, `model`, `effort`), the runbook lane's own contract (folded into the existing incomplete-landing defect). The guard log `.plan/temp/guard.log` does not exist, so it holds no refusal line (the log's absence, not a count). The PR body still names `5c0e0fe` as the tested head (written before the review fixes); the squash message carries it.

## Routing and Merge Behavior

- **Merging head, the one rule of the spec that was not met by a review.** CodeRabbit's walkthrough comment carries `coveredCommitId` = `5c0e0fe14e244ab9f6d68a4aaa091dec2f8a5219` (review 2026-12-08T08:03:38Z, one finding). The merged head is `fb76eb8ec02755002540525bbd1f363863961177`. CodeRabbit refused the re-review of `fb76eb8` for quota (08:22:36Z, "next included review in 31 minutes", re-read in the comment's last edit); the lane stopped as the spec required, asked the operator at 09:01Z with the question tool, and the operator selected "Merge now without a CodeRabbit review of fb76eb8" (the lane's report; I hold no provider record of the selection and the operator did not repeat it in this session). The unreviewed delta `5c0e0fe..fb76eb8` is five files, 53 insertions and 23 deletions (`dev-server.sh`, `dev-server.test.sh`, `start.sh`, `stop.sh`, `start-menu.test.sh`; read with `git diff --stat`), which is the `ps`-failure handling: L2-1 and L3-1 both sit in it. The gate's own answer stayed `merge_allowed: true` through the credit of the earlier head, as in the PLAN-15, PLAN-17 and PLAN-18 landings.
- **Review numbers re-read at 2026-12-08T09:50Z** through `runbook_lane review-gate --pr-number 123`: `unresolved_review_threads` 0 and `review_body_findings_total` 0, equal to the landing's; `ci pr comments`: 11 review threads, 23 inline comments, all resolved (its "unresolved: 8" counts issue comments and review bodies, which carry no thread state). No post-merge record explains a difference because there is none. `review_body_findings_handled` 0 equals the total and is not independently re-verified: the progress file's one `finding:` line covers the 11 inline threads (Sourcery 10, CodeRabbit 1), not review-body findings.
- **Reviewers:** CodeRabbit (required) reviewed `5c0e0fe`; Sourcery reviewed `5c0e0fe` (10 inline) and `fb76eb8` (08:08Z, nothing new).
- **CI/merge:** the lane read 15 checks green at the head and `module-tests` 1167; squash through the merge queue (`settle: merged`), base `main` at `f40fd89` did not move. `ci pr view` reads `merged`, `merge_commit_sha` `7ff3608`. The `merge_group` run `48025431589` was `in_progress` when the queue settled; the push runs of the default target and of the sweeps on `main` for `7ff3608` are UNREAD (`ci` cannot list runs on `main`; the operator's run id reads them). The `web-mock/start.sh` of this plan is comment-only, so those runs add little about this plan.
- **Sonar:** the lane reported `sonar_open_new_issues=n/a` ("not configured"). Measured at the pull request through the Sonar MCP (`cuioss_Audit-Notary`, PR 123): Quality Gate OK (new reliability, security and maintainability ratings 1, hotspots reviewed 100 %), no issue. Same anomaly as at #121 and #112: the producer reports `n/a` for a project that has Sonar.
- **Cleanup:** the worktree and the branch are removed, the main checkout is at `7ff3608` (`cleanup_owed=false`; `git rev-parse HEAD` read here: `7ff3608`).
- **Collisions:** none; no other live row.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-21 --status shipped`
- [x] row `pr` stamped — `--set-row PLAN-21 --field pr --value 123`
- [x] row `landing` stamped — `--set-row PLAN-21 --field landing --value landings/PLAN-21.md`
- [x] row `plan_marshall_plan_id` stamped — `rb-21-dev-scripts-fixes` (the sender's lane name)
- [x] `epic.md` reconciled: queue annotation (SHIPPED #123), decision entry, the merge-head Watch (sixth merge without a CodeRabbit review of the merged head), the incomplete-landing defect (recurrence), the Watch 'PLAN-20 residue' (items taken retired, the rest kept), the new Watch 'PLAN-21 residue'
- [x] the inbox message archived, then `archive-plan --plan-id PLAN-21`, `compact`, resume anchor, `regenerate-view`
- Not a ledger act of this run: the landing of these ledger paths onto `main` (`land`), which needs the operator's word.

## Follow-Ups

Routing applied: the `default` plan profile (`standards/plan-profiles/default.md`), Handling leftovers: minors and infos stay in the landing record; no layer-3 defect above minor; nothing is staged without the operator's word.

- **Decision for the operator (L1-1):** keep the sticky refusal for a process another user owns, or return `start.sh` and the menu stop entry to healing a record whose PID is not this user's (message "stale", record removed) and keep only the `sudo` case reported. Both are small; neither is staged.
- L2-1 (a test with a dead PID and the failing `ps`), L2-2 (drop or source two comments), L3-1 (`ps` unavailable) and L3-2 (`choice=""` before the read) are one tiny shell-and-test change if the operator wants them taken with L1-1; otherwise they stay here.
- Still open and not from this plan: the documentation plan (option (a)), the CI step for the shell tests, the phone-pass guard, the merge-head gap (a barrier lesson for plan-marshall, the lane, and `land-pr.sh`), the unread runs.
