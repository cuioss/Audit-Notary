envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=landing
created=2026-12-05T22:00:05Z

## What landed

plan-11-residue-collector shipped as #101 (merged through the merge queue as b8ab9f1a53f37a87c4b91fcc2c6baa4a20518553, 82 files, 10 deliverables, 25 tasks).

```landing-facts
schema=landing-facts/1
plan_id=plan-11-residue-collector
epic=quality-improvements
pr=#101
merge_state=merged
cleanup_owed=false
deliverables_total=10
deliverables_done=10
total_tokens=27344167
total_wall_seconds=44745.0
harness=claude
model=claude-sonnet-5-5
effort=unknown
plugin_version=0.1.2241
executor_version=0.1.2241
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=unknown
```

## Residue

Gaps in the facts above (recorded as `unknown`, not as values):

- `effort`: the plan stamp carries no effort value. `model` is self-reported, and the runtime-stamp refresh declined (`model_unknown`).
- `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`: no finalize step records them. From the findings store at merge: 0 pr-comment findings pending, 14 handled over three review rounds; one review-body finding (47b242) stayed `deferred_until_commit` because a review body has no thread to resolve.
- `sonar_open_new_issues`: the Sonar read after the merge was undecidable (`head_revision_unavailable`; analysed revision 9a381bd).
- `steps` lists the steps recorded before this one; `emit-landing` and `archive-plan` follow it.
- `total_tokens` is the whole-run figure of 27.3M, including cache reads. The retrospective's 4.4M is the dispatched-work figure for five of six phases, which is why they differ.

Deviations and open points the epic should track:

- Review rounds: the PR drew three CodeRabbit follow-up rounds, one per push, which spent the whole loop-back ceiling (3 of 3). Sourcery refused the PR as structurally too large (150000-character cap against 2630 changed lines). The squash commit carries the CodeRabbit release-notes block (repository default `PR_BODY`, as in #93, #94 and #98); the repository setting is the owner's to change.
- Not fully met: UA-120. Nine `bind:this` references stay in `KNOWN_STATE_REFS`.
- Tests argued rather than seen red: TASK-2, TASK-4, the DateTimeField and reports tests, and the e2e assertions. For the TypeScript-assertion fix in the UA-120 guard only the first planted case was seen red. The picker-reset tests are regression guards only.
- Not run locally: the full e2e suite (CI runs it) and WebKit or Firefox, because the Playwright config has no such projects.
- `TrendLine` text moved from 15px to 14px. The UA-012 test imports an internal SvelteKit function. UA-069 keeps the notice's link.
- Declined or moved out: PLAN-05 (h) declined. PLAN-03 (a), (h) and PLAN-04 (a), (i), (j), (k) moved to the kit-API sweep follow-up plan; no step filed the follow-up message for it yet. The red `/categories` and `/catalogs` sweep keyboard test goes through `/e2e-sweep-findings`. The ISMS DocumentSheet stale draw was not collected.
- Freshness gate: `scope_cross_check` was `undetermined` (`required_coverage_unknown`) throughout.
- Finalize bookkeeping: the first simplify dispatch ended without a terminal record (retried once). The metrics sample count for 5-execute is one too high after a placeholder usage entry was corrected by a delta call.
- Inbox: `plan-11-residue-collector-001` (finding) lists the tasks that were not implemented; `-002` to `-009` (lessons-capture) and `-010` to `-017` (retrospective) are candidate lessons.
