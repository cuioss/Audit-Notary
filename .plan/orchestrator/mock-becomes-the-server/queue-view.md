<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2026-12-29: PLAN-01 (the test server, #289), PLAN-02 (the rights per content element, #297) and PLAN-04 (the placement map, #286) are landed, analyzed and archived. Nothing of this epic runs. PLAN-03 is the only staged plan; it passes every check but the overlap.
NEXT ACTION: emit PLAN-03 with next once PLAN-06 of configurable-content-implementation has landed its last part (threat models and ISMS). Held back by the operator on 2026-12-29: 21 shared paths, and PLAN-06 changes the mock. Before the emit, check the claims of PLAN-03 again and its line references. When PLAN-03 has landed, check by hand the rows it changed in answers.txt, stage the small plan for the seven minor defects of the test server (landings/PLAN-01.md, L3-1 to L3-7) and the four of the placement validation (landings/PLAN-04.md, L3-1 to L3-4; owner, 2026-12-29), then cut step 4 into specs.
OWNER, OPEN (handle-open of 2026-12-29, one per turn, in this order): (1) the approval of git-directory and git-forms, below.
WAITS FOR THE OPERATOR'S WORD: a small plan for the path lists of the release guard, releasing.adoc, /land-spec, /e2e-sweep-findings and web-e2e/README.adoc (landings/PLAN-01.md, L2-1 and L2-2), major before a release; the same plan has /land-spec read the result of integration-tests.yml at its merge commit (owner, 2026-12-29); decided, not staged.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
TO APPROVE LATER: git-directory (step 4), git-forms (step 5), a renderer for AsciiDoc (step 6).
A SECOND orchestrator session may write in the shared ledger worktree: commit only your own paths.
**Phase**: orchestrating
**Archived**: 3 rows in queue/archive/, 3 files in plans/archive/ and 0 charters in workstreams/archive/
**Queue** (staged, in order):
1. PLAN-03 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/UseCases.adoc; doc/adr/0001-Authentication_is_delegated_to_Token_Sheriff_with_a_server-side_session_for_the_web_app.adoc; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/adr/0006-The_configuration_lives_in_a_configuration_repository_written_by_the_application.adoc; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/application-architecture.adoc; doc/concepts/authentication-and-identity.adoc; doc/concepts/category-isms.adoc; doc/concepts/mcp-server.adoc; doc/development/README.adoc; doc/specification/configuration.adoc; doc/specification/mcp-server.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; test-server/README.adoc; test-server/config/; test-server/src/; web-app/src/lib/test/; web-e2e/playwright.config.js; web-e2e/pom.xml; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
