envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=landing
created=2026-12-21T21:57:51Z

## What landed

tags-on-persons shipped as #195 (merged by the platform merge queue as 3b86141a).

```landing-facts
schema=landing-facts/1
plan_id=tags-on-persons
epic=ui-extensibility
pr=#195
merge_state=merged
cleanup_owed=false
deliverables_total=8
deliverables_done=8
total_tokens=43277432
total_wall_seconds=42167.0
harness=claude
model=claude-opus-5-5
effort=low
plugin_version=0.1.2304
executor_version=0.1.2304
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,sonar-roundtrip:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done,archive-plan:pending
unresolved_review_threads=0
review_body_findings_total=0
review_body_findings_handled=0
sonar_open_new_issues=0
```

## Residue

- The model stamp is the start-time, self-reported value. The finalize phase of this run was driven from a session switched to Sonnet 5.5; `refresh-runtime-stamp` could not measure it (`model_unknown`), so the stamp was not refreshed.
- CodeRabbit reviewed head 9ede222a only; its hourly quota was spent for the later heads (d5ab074c to 6c9d335c), so the merged head 6c9d335c has no bot review. AGENTS.md accepts a review of an earlier head.
- Owed by the PR body, not done in this run: screenshot critiques (profile, persons table, person picker, catalog picker) through `/audit-notary-design`; the accessibility and theming sweeps were not run locally; the PLAN-18 vs PLAN-19 inconsistency; the untouched `shortcuts.ts` header comment; three accepted e2e flakes in the login helpers.
- Accepted without a code change in review 3c8c61 (the operator may re-open): a full tag list on every own-entry save (no version precondition in the rest-api row; a precondition is a library-contract change for PLAN-18), a tag-only edit of the prefill form while the create is in flight, and deriving `directory-persons-large.json` tags from the person reads (a consistency test exists).
- Accepted: `/mock/acts` as a test seam (bbc59c; "loopback-only" was not verified) and the fixed-id create convention of catalog-admin (7c8773).
- Not run: the end-to-end specs for the new mock write routes. The whole-tree verify (1519 tests) and the web-mock bundle gate were green at the merged head; the web-app and web-e2e bundle gates were not re-run in the third pass because the delta touched web-mock only.
- The PR body's Test Plan claims the verify passed and does not mention the fix commits (tasks 24 to 26).
- Token and dispatch figures are partly unmeasured (21 of 34 dispatch records show 0); the total is a floor.
