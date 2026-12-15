envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=landing
created=2026-12-15T08:01:30Z

## What landed

plan-03-content-structure-concept shipped as #164 (merged, squash through the merge queue as 0b9abf43). Documents only: the configurable-content concept, ADR-0009 and the specification, REST-row and use-case updates (25 files under doc/).

```landing-facts
schema=landing-facts/1
plan_id=plan-03-content-structure-concept
epic=ui-extensibility
pr=#164
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=20099645
total_wall_seconds=39367.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=unknown
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=n/a
```

## Residue

- **CodeRabbit never reviewed the merged head.** Its only formal review covers 09fbafa0; on f6a9730 and on the rebased head ff6aee4 its check was neutral (hourly review quota). AGENTS.md says a plan hands the pull request over only when coderabbit reviewed the merged head and an earlier reviewed head is no exemption. The operator decided "merge / finalize" with that known; the plan-marshall done-rule for coderabbit (review_complete_after_handling) counted the earlier review, so the predicate passed.
- **The rebase is not in the step record.** The run rebased onto main (PR #166 had landed, one upstream commit, operator-authorized) and then merged through the queue, because the immediate-merge route was refused (base branch has a required merge queue). record-merge refuses the rebase facts on a queue record, so branch-cleanup shows "rebase deferred to queue" although a rebase ran.
- **Sonar was not gated.** There is no sonar-roundtrip step in the manifest and the CI sonar-build check was skipped on the PR; the success criterion "Sonar open-finding count 0 at the head" was therefore not measured by this run.
- **Owner checks owed:** the ADR-0009 owner quotes against the epic decisions (a), (b) and (h); the scope of the removal-refusal rule (extended to module parts and module-catalog entries) and the "Corrected" note in the accepted ADR-0007; the rail request deferred until firstLoginRequired is false.
- review-and-Sonar review counts are `unknown`: no phase-6 step records them as facts (a known producer gap).
