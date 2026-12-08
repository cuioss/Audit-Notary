envelope_version=1
sender_type=plan
sender_id=rb-21-dev-scripts-fixes
epic=quality-improvements
kind=landing
created=2026-12-08T08:33:38Z
revision=1
amended=2026-12-08T09:10:13Z

```landing-facts
schema=landing-facts/1
plan_id=rb-21-dev-scripts-fixes
epic=quality-improvements
pr=#123
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=unknown
harness=claude
model=unknown
effort=unknown
plugin_version=0.1.2248
executor_version=0.1.2248
steps=setup:done,implement:done,build-gate:done,self-review:clear,pr:done,reviews:done,merge:done
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=n/a
step.sonar-roundtrip.open_issue_rules=n/a
```

guard: present (the guard log `.plan/temp/guard.log` does not exist, so the log holds no refusal line for this run; that is the log's absence, not a count of the run's own actions)

# PLAN-21 — merged on the operator's selection, without a CodeRabbit review of the merged head

**PR #123**, merge commit `7ff36084899ab9bd6de6dcc64c7a7b74e63e7eb4` (squash via the merge queue, `settle: merged`), merged head `fb76eb8ec02755002540525bbd1f363863961177`. This amends the first landing message (`merge_state=open`); everything in it about the deliverables stays true, except the sections below.

## The review gap, and who decided

The spec's rule (merge only when `coderabbit` reviewed THE HEAD THAT IS MERGED) was **not** met: CodeRabbit covered `5c0e0fe` (review 08:03:38Z, `coveredCommitId` = `5c0e0fe`); its re-review of the merged head `fb76eb8` was refused for quota at 08:22:36Z and was not repeated (next allowed 09:52:36Z). The operator was asked at 09:01Z with the question tool and **selected** "Merge now without a CodeRabbit review of fb76eb8"; the question named the gap and that the delta `5c0e0fe..fb76eb8` is new script logic (two shell scripts and a shell test, no prose-only change). The merge was enqueued only then.

State read immediately before the enqueue (after the selection): head `fb76eb8` (unchanged since the question), base `main` at `f40fd89` (not moved, no merge-in needed), CI 15 checks green on the head, `quality-gate` / `test-compile` / `module-tests` (1167) green on the head, `review-gate`: 0 unresolved threads, 0 body findings, `merge_allowed: true, all_handled`, mailbox: no mail (third read). Sonar: not configured. The CodeRabbit thread of its one finding was replied to with the fix and resolved by the lane; CodeRabbit never confirmed the fix on the new head.

## Operator questions

1. "PR #123 (head fb76eb8) is ready except for one review … How should I land it?" Options: "Retry CodeRabbit at 09:52Z (Recommended)" — "Merge now without a CodeRabbit review of fb76eb8" — "Stop, merge nothing". **Selected: "Merge now without a CodeRabbit review of fb76eb8".** Free text before it: "land it" (not taken as the selection; the question was asked).

No other question-tool call in the run.

## Cleanup

Worktree `.plan/local/worktrees/21-dev-scripts-fixes` removed with `git worktree remove` (clean status, no force); branch `chore/21-dev-scripts-fixes` deleted locally and on the remote with `prune-local-and-remote-ref`; the main checkout updated with `switch-and-pull` (`f40fd89` to `7ff3608`, 1 commit). `cleanup_owed=false`.

## Reviewers

- coderabbit (required): reviewed `5c0e0fe`; refused on `fb76eb8` (quota); merged on the operator's selection above.
- sourcery (optional): reviewed `5c0e0fe` and `fb76eb8`; nothing open at the merge.

## Residue

- The `merge_group` CI run `48025431589` was `in_progress` when the queue settled as merged; read it on `main` if a post-merge failure matters.
- The PR body still names `5c0e0fe` as the tested head (written before the review fixes); the squash message carries the PR title and body.
- Not done on purpose (spec, Standing Constraints (b)–(d)): the Vite-tree guard of `stop.sh`, the per-port start lock, a test that drives `web-mock/start.sh`, `web-mock/stop.sh`.
- The GNU Bash manual page of `read` was never read (HTTP 429); the comment cites `help read`. The `ps`-failure test case has order `none`.
- Rule check, build server and the other sections of the first landing message are unchanged: spec read from the ledger worktree, `executor-skew` `match`, 10 builds all `daemon_longpoll`, one of them re-submitted once after the daemon's bound, my own shell `grep`/`wc` calls reported there.
