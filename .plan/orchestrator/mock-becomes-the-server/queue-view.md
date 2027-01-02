<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2027-01-01: steps 1 to 3 are done; PLAN-01 to PLAN-07 are landed, analyzed and archived (PLAN-03, the rail, as #332 and #335). Step 4 is cut in WS-02: PLAN-08 (the pseudonyms of the library) and PLAN-09 (the repositories open for writing) can run beside each other; both are emitted, PLAN-09 runs since 2027-01-01, PLAN-08 is not confirmed yet.
NEXT ACTION: when the operator says that PLAN-08 runs, set its row to running with plan_marshall_plan_id rb-08-pseudonyms-of-the-library; drain their landings with analyze. Then cut the catalogs, then the persons.
OPEN FOR THE OPERATOR: the path of the organisation catalogs (epic.md, Open Defects): the library refuses catalogs at a path. The catalogs and the persons wait for the answer; PLAN-08 and PLAN-09 do not.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
APPROVED by the owner 2026-12-29: git-directory and git-forms, with snakeyaml-engine and dev.harrel:json-schema (PLAN-09 brings them in). TO APPROVE LATER: a renderer for AsciiDoc (step 6).
BEFORE THE SECOND RELEASE: correct Step 0 of the release runbook for a dispatch that repairs a failed version-bump release (epic.md, Watches).
A SECOND orchestrator session may write in the shared ledger worktree: commit only your own paths. The claim index of corpus set-verdict starts at 0.
**Phase**: orchestrating
**Archived**: 7 rows in queue/archive/, 7 files in plans/archive/ and 1 charters in workstreams/archive/
**Running**:
- PLAN-09 (WS-02) — plan=rb-09-repositories-open-for-writing
**Queue** (staged, in order):
1. PLAN-08 (WS-02)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-08 | WS-02 | staged | doc/specification/rest-api.adoc; web-app/src/lib/; web-app/src/test/return-cases.json; web-e2e/tests/; web-mock/README.adoc; web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/; web-mock/src/test/ | runbook |
| 2 | PLAN-09 | WS-02 | running | audit-notary/README.adoc; audit-notary/pom.xml; audit-notary/src/; doc/concepts/deployment.adoc; doc/specification/architecture-and-modules.adoc; doc/specification/configuration.adoc; doc/specification/testing.adoc; integration-tests/README.adoc; integration-tests/scripts/; integration-tests/src/; pom.xml; test-server/README.adoc; test-server/config/; test-server/pom.xml; test-server/src/ | runbook |
