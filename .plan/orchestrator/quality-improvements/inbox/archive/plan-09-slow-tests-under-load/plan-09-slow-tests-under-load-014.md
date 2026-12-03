envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=landing
created=2026-12-02T07:09:37Z

## What landed

plan-09-slow-tests-under-load shipped as #79 (merged through the merge queue as 9b57a17), narrowed from the spec after measurement.

```landing-facts
schema=landing-facts/1
plan_id=plan-09-slow-tests-under-load
epic=quality-improvements
pr=#79
merge_state=merged
cleanup_owed=false
deliverables_total=6
deliverables_done=6
total_tokens=21540675
total_wall_seconds=46633.0
harness=claude
model=claude-sonnet-5-5
effort=medium
plugin_version=0.1.2210
executor_version=0.1.2210
steps=finalize-step-sync-baseline:done,finalize-step-simplify:done,pre-push-quality-gate:done,push:done,create-pr:done,ci-verify:done,automatic-review:done,branch-cleanup:done,lessons-capture:done,plan-marshall:plan-retrospective:done,record-metrics:done,emit-landing:done
unresolved_review_threads=0
review_body_findings_total=2
review_body_findings_handled=2
sonar_open_new_issues=n/a
```

## Residue

- The spec was narrowed twice on measured evidence, both times with the operator's choice: first to the two costliest tests (CI baseline showed no test above 4 s), then widened to the 12 tests that timed out in a loaded local run (7 files). Deliverables 2 to 5 therefore changed fewer files than the outline declared; two files outside the declared list were touched (`directory/directory.test.ts`, `threats/lens.test.ts`).
- Not met, and stated in `doc/development/README.adoc`, `web-app/README.adoc` and `web-e2e/README.adoc`: no figure from an idle machine; the slowest test took 8.6 s against the 7.5 s line; five consecutive clean full-suite runs on a loaded machine; only two of the five sharded end-to-end runs were made, neither finished cleanly at a machine load of about 40.
- One residual: the rights test in `configuration.test.ts` can still time out at a load of about 40 (CI green; Q-Gate finding 812132 accepted).
- Two real Playwright races were found and fixed (`samm.spec.js`, `incidents.spec.js`); `documents.spec.js` passed five of five alone.
- CodeRabbit's three review comments (queries that lost accessible-name and visibility checks) were fixed in TASK-9 (68c1a2a) and answered on the PR; Sourcery refused on a quota and is optional.
- The pre-push gate reused the whole-tree quality-gate and module-tests runs on the same commit instead of re-running every arm; its record says the per-bundle sweep was not run.
- A run's `quarkus-alignment` CI job once failed on a Maven Central HTTP 429 and passed on re-run.
- Cost accounting: a resumed agent's dispatch-boundary rows are running totals, so the 5-execute token figure may be overstated (see candidate lesson 012).
