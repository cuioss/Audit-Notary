<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2026-12-28 (night): PLAN-01 (the test server, #289) and PLAN-04 (the placement map, #286) are landed, analyzed and archived. PLAN-02 is emitted on 2026-12-28 and not confirmed as started; its row is staged. PLAN-03 waits for PLAN-02.
NEXT ACTION: when the operator says PLAN-02 runs, set its row to running: /land-spec .plan/orchestrator/mock-becomes-the-server/plans/PLAN-02-placement-and-rights-on-the-server.md. Analyze it when it has landed, then emit PLAN-03. PLAN-02 runs beside PLAN-06 of configurable-content-implementation (its worktree exists since 2026-12-28 22:54) by the decision of the operator, over ten shared paths: the pull request that lands second resolves the conflicts.
OWNER, OPEN: (1) the path lists of the release guard, releasing.adoc, /land-spec, /e2e-sweep-findings and web-e2e/README.adoc miss audit-notary and test-server (landings/PLAN-01.md, L2-1 and L2-2), major before a release; (2) seven minor defects in the test server (L3-1 to L3-7); (3) four in the placement validation (landings/PLAN-04.md, L3-1 to L3-4); (4) whether a document type switched off by exclude-kinds is refused as a key of placement.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
TO APPROVE LATER: git-directory (step 4), git-forms (step 5), a renderer for AsciiDoc (step 6).
A SECOND orchestrator session may write in the shared ledger worktree: commit only your own paths.
**Phase**: orchestrating
**Archived**: 2 rows in queue/archive/, 2 files in plans/archive/ and 0 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-02 (WS-01)
2. PLAN-03 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-02 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/security/RightsMapper.java; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/SessionResource.java; audit-notary/src/test/; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/specification/authentication.adoc; doc/specification/configuration.adoc; doc/specification/data-protection.adoc; doc/specification/directory.adoc; doc/specification/rest-api.adoc; integration-tests/scripts/seed-remotes.sh; integration-tests/src/; test-server/README.adoc; test-server/config/; test-server/src/ | runbook |
| 2 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/UseCases.adoc; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/development/README.adoc; doc/specification/configuration.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; test-server/README.adoc; test-server/config/; test-server/src/; web-app/src/lib/test/; web-e2e/playwright.config.js; web-e2e/pom.xml; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
