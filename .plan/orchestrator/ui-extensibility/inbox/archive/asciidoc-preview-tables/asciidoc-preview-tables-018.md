envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=landing
created=2026-12-10T13:31:16Z

## What landed

asciidoc-preview-tables shipped as #134 (merged via the merge queue as e5c4f145).

```landing-facts
schema=landing-facts/1
plan_id=asciidoc-preview-tables
epic=ui-extensibility
pr=#134
merge_state=merged
cleanup_owed=false
deliverables_total=7
deliverables_done=7
total_tokens=19360899
total_wall_seconds=102479.0
harness=claude
model=claude-opus-5-5
effort=low
plugin_version=0.1.2266
executor_version=0.1.2266
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done
unresolved_review_threads=0
review_body_findings_total=unknown
review_body_findings_handled=unknown
sonar_open_new_issues=unknown
```

## Residue

- CodeRabbit (required reviewer) hit its one-included-review-per-hour quota on the final head d1a1303c; an operator-authorized wait of 5400s ran, then `@coderabbitai review` produced a review of d1a1303c (check-run success, walkthrough at head, no actionable comments) and the merge proceeded on that evidence only.
- The phone table-cell width fix (th/td padding and min-inline-size in `RenderedHtml.svelte`) is NOT in this PR. The prepared patch is at `.plan/temp/table-cell-width-fix.patch` on the main checkout; it is a follow-up.
- The trailing-empty-`cols`-entry policy (drop trailing empties, the mock's own documented rule) was chosen in triage and not verified against Asciidoctor.
- `review_body_findings_*` and `sonar_open_new_issues` are not recorded by any lifecycle step, hence `unknown`.
