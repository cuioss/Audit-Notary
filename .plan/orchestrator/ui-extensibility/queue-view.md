<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug ui-extensibility`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug ui-extensibility`, and `git add` the result. -->

# Queue view: UI extensibility: dialog keys, configurable content, catalog-backed choices, tags, person combobox

## START HERE

**Resume anchor**: RESTART POINT 2026-12-23, after the landing of PLAN-41 (#214, #216, #222, #223, #224; main at 36e274fa) was analysed (landings/PLAN-41.md).
STATE: the only live row is PLAN-22, staged, the last plan of the epic; every dependency is shipped. No plan is in flight. The sweeps on main are green in two runs in a row (51235705236, 51256521784).
IN PROGRESS on the operator's word "analyze, land, cleanup, condense, handle-open and land": analyze, the first land (#225), cleanup and condense are done; handle-open waits for the operator's answers, one item per turn; then the last land.
OPERATOR DECISIONS (open, in this order): (1) the residue of PLAN-41 in the web app: a small plan before PLAN-22, or left; (2) nobody reads the default end-to-end job on main: a rule in the skills; (3) PLAN-22 has no Sonar count: may the run merge with unknown; (4) the 76 held candidate lessons: route them to lessons-routing; (5) the plan tags-on-documents is still open.
NEXT ACTION: record the answers, land the ledger, then emit PLAN-22 (after a residue plan, when the operator wants one). At its landing read the CodeRabbit review BODIES by hand, because review-gate does not count them.
EMIT FORM: /land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-22-no-change-history.md effort=high, in a session on Fable. PLAN-22 is documentation only: CI skips Sonar, the count is unknown and the run will stop and ask before the merge, as PLAN-40 did.
A SECOND orchestrator session writes investigations/ in the shared ledger worktree: check git status there and commit only your own paths.
ONLY ON THE OPERATOR'S WORD: init and decompose of the successor epic configurable-content-implementation (configuration-format implementation with the content-language refusal, administration views, incident contract follow-ups, the validation of a missing categories entry, the test that no query string is logged, with the handler that logs the path of a failed request); routing the 76 held candidate lessons in the inbox to lessons-routing.
HANDED OVER, none acted on: the operator's capture session with /audit-notary-design (the open catalog picker, a held retired entry, the open person picker, the tag field in a document form, the Catalogs lens); the library (R1 to R7, the points of PLAN-07 on PUT /me and tags); the owner's reading of the German SAMM texts.
**Phase**: orchestrating
**Archived**: 25 rows in queue/archive/, 25 files in plans/archive/ and 10 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-22 (WS-11)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-22 | WS-11 | staged | AGENTS.md; README.md; audit-notary/README.adoc; doc/README.adoc; doc/adr/; doc/concepts/; doc/development/; doc/specification/; doc/use-cases/; integration-tests/README.adoc; web-app/README.adoc; web-e2e/README.adoc; web-mock/README.adoc | runbook |
