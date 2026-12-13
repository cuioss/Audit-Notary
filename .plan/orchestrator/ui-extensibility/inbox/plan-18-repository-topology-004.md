envelope_version=1
sender_type=plan
sender_id=plan-18-repository-topology
epic=ui-extensibility
kind=landing
created=2026-12-13T18:50:19Z

## What landed

plan-18-repository-topology shipped as #149 (merged, squash by the merge queue as c0cf02f). Documents only: ADR-0008 and ten amended pages.

```landing-facts
schema=landing-facts/1
plan_id=plan-18-repository-topology
epic=ui-extensibility
pr=#149
merge_state=merged
cleanup_owed=false
deliverables_total=4
deliverables_done=4
total_tokens=22736897
total_wall_seconds=109254.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,record-metrics:done,emit-landing:done,archive-plan:pending
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=n/a
step.branch-cleanup.merge_mechanism=merge_queue
step.branch-cleanup.head_binding_waived=finalize-step-simplify
```

## Residue

- The first pull request, #146, was closed after four CodeRabbit rounds on the operator's instruction and replaced by #149 on the same branch; the `create-pr` step record still names #146. #149 had ten further CodeRabbit rounds.
- Merged on the operator's chat ruling of 2026-12-13 ("no need for another coderabbit review. land and finalize"): CodeRabbit had not reviewed the merged head d8b8a83. Its last review covered 1669858 and its follow-up on that head is answered in d8b8a83. The `automatic-review` step was force-done under that ruling, and the re-fire of `finalize-step-simplify` was waived at d8b8a83 (documents only since its run at 87a87f7).
- `archive-plan` had not run when this landing was written, so it reads `pending`.
- `sonar-roundtrip` is not in this plan's manifest, hence `sonar_open_new_issues=n/a`. The review-body finding counts were not recorded by any step, hence `unknown`.
- The finalize token accumulator is a floor: two earlier subagent usages were entered as estimates, and the triage rounds 1 to 6 of PR #149 were not accumulated.
- Open points left for later plans, written into ADR-0008 (Open Points): the move of the catalogs and its carry-over (the record of deleted repositories and the catalog files, who copies, the lock against a catalog save, an alias held only at the destination). The web-mock and web-app test data (`pilot-notes` expired-repository example, `expired.ts`, `types.ts`) still follow the old model, because this plan changed no code.
- `marshal.json` is flagged stale: run `/marshall-steward`.
