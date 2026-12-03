envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=landing
created=2026-12-01T17:41:36Z

## What landed

quality-improvements-plan-08-e2e-duration shipped as #78 (merged by the merge queue as 5c35a99).

```landing-facts
schema=landing-facts/1
plan_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
pr=#78
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=44803348
total_wall_seconds=75390.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2210
executor_version=0.1.2210
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:skipped,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=n/a
```

## Residue

- Merged past a review gap under an operator ruling. PR #78 carried the `skip-bot-review` label by operator instruction, so the required reviewer CodeRabbit never reviewed the merged HEAD (b8066b7); the optional reviewer Sourcery refused the diff (2281 changed lines, over its 150000-character cap). The operator chose "Merge anyway (record reason)" at the pre-merge barrier; the grant is recorded HEAD-bound as `barrier-ask-override`. Pull-request CI (13 checks green) was the verification.
- The local pre-push gate ran without the web-app unit tests (`-Dskip.npm.test=true`) by operator decision, because they time out at 15 s under machine load; the pull-request CI ran them.
- The under-10-minute target was not reached: the measured CI floor is about 18 minutes at 2 shards on a 4-CPU runner (documented in `doc/development/README.adoc`); the test count is unchanged (2,239 across the default and sweeps targets).
- 33 of the 49 changed files were outside the outline: 24 formatting rewrites by the `-Ppre-commit` gate (commit 7e6cb6a) and 9 from tasks 12-16 that the operator added (post-merge sweeps workflow, `/e2e-sweep-findings` skill, release check, AGENTS.md, CLAUDE.md, README badge).
- The first run of `.github/workflows/e2e-sweeps.yml` happens only after this merge (GitHub starts it from `main`); its result is not yet known.
- Finalize simplify re-fired once after the loop-back; its one proposed edit (`target ? target : null` to `target || null` in `web-e2e/scripts/sweep-report.js`) was left out to keep the CI-verified HEAD unchanged.
