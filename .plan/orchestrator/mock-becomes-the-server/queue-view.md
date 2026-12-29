<!-- GENERATED FILE — never hand-edit. Rendered from this epic's ledger (status.json, resume_anchor.md, queue/*.json) by `orchestrator regenerate-view --slug mock-becomes-the-server`. On a merge conflict in this file, do not merge it by hand: merge the source files, run `orchestrator regenerate-view --slug mock-becomes-the-server`, and `git add` the result. -->

# Queue view: The mock becomes the server

## START HERE

**Resume anchor**: RESTART POINT 2026-12-29: PLAN-01 (the test server, #289), PLAN-02 (the rights per content element, #297), PLAN-04 (the placement map, #286) and PLAN-05 (the checks on main cover the server, #307) are landed, analyzed and archived. PLAN-06 of this epic (the eleven minor defects of the test server and of the placement validation) is running since 2026-12-29, confirmed by the operator, on the owner's word before PLAN-03; PLAN-03 is staged and depends on it.
NEXT ACTION: analyze the landing of PLAN-06. Then emit PLAN-03 with next, once PLAN-06 of this epic and the last part of PLAN-06 of configurable-content-implementation (the ISMS, parts 4b and 4c) have landed. PLAN-03 was held back by the operator on 2026-12-29: 21 shared paths, and that plan changes the mock. Its claims were checked at 951e752f; check them again before the emit. When PLAN-03 has landed, cut step 4 into specs.
STAGED BESIDE IT: PLAN-07 (a release asks for the native integration tests, the owner's answer to item 19), documents and skills only, depends on nothing, needed before the first release; emitted 2026-12-29; record it as running when the operator says so.
OPEN FOR THE OPERATOR: nothing.
EMIT FORM: /land-spec <spec path>, without a model and without an effort, lane runbook; the ledger is landed on main before a plan starts, its pull request carries skip-bot-review.
APPROVED by the owner 2026-12-29: git-directory and git-forms, with snakeyaml-engine and dev.harrel:json-schema, to enter the build in step 4. TO APPROVE LATER: a renderer for AsciiDoc (step 6).
A SECOND orchestrator session may write in the shared ledger worktree: commit only your own paths.
**Phase**: orchestrating
**Archived**: 4 rows in queue/archive/, 4 files in plans/archive/ and 0 charters in workstreams/archive/
**Running**:
- PLAN-06 (WS-01)
**Queue** (staged, in order):
1. PLAN-03 (WS-01)
2. PLAN-07 (WS-01)

## Ordered Queue

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| 1 | PLAN-03 | WS-01 | staged | audit-notary/src/main/java/de/cuioss/notary/audit/config/; audit-notary/src/main/java/de/cuioss/notary/audit/service/; audit-notary/src/main/java/de/cuioss/notary/audit/web/; audit-notary/src/test/; doc/UseCases.adoc; doc/adr/0001-Authentication_is_delegated_to_Token_Sheriff_with_a_server-side_session_for_the_web_app.adoc; doc/adr/0003-UI_tests_run_against_a_scenario_mock_server.adoc; doc/adr/0006-The_configuration_lives_in_a_configuration_repository_written_by_the_application.adoc; doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc; doc/concepts/application-architecture.adoc; doc/concepts/authentication-and-identity.adoc; doc/concepts/category-isms.adoc; doc/concepts/mcp-server.adoc; doc/development/README.adoc; doc/specification/configuration.adoc; doc/specification/mcp-server.adoc; doc/specification/rest-api.adoc; doc/specification/testing.adoc; integration-tests/src/test/; test-server/README.adoc; test-server/config/; test-server/src/; web-app/src/lib/test/; web-e2e/playwright.config.js; web-e2e/pom.xml; web-e2e/tests/helpers/rail.js; web-e2e/tests/rail.spec.js; web-mock/README.adoc; web-mock/src/ | runbook |
| 2 | PLAN-06 | WS-01 | running | audit-notary/src/main/java/de/cuioss/notary/audit/config/ConfigurationLoader.java; audit-notary/src/main/java/de/cuioss/notary/audit/config/PlacementReader.java; audit-notary/src/main/java/de/cuioss/notary/audit/service/LibraryRepositoryRules.java; audit-notary/src/test/java/de/cuioss/notary/audit/config/PlacementRulesTest.java; audit-notary/src/test/java/de/cuioss/notary/audit/service/LibraryRepositoryRulesTest.java; audit-notary/src/test/java/de/cuioss/notary/audit/web/NoTestServerTest.java; test-server/README.adoc; test-server/src/test/java/de/cuioss/notary/audit/testserver/AdditionsTest.java; test-server/src/test/java/de/cuioss/notary/audit/testserver/AnswersTest.java; test-server/src/test/java/de/cuioss/notary/audit/testserver/TestServerTest.java; test-server/start.sh | runbook |
| 3 | PLAN-07 | WS-01 | staged | .claude/skills/land-spec/SKILL.md; .claude/skills/release/SKILL.md; AGENTS.md; doc/development/README.adoc; doc/development/releasing.adoc; doc/specification/testing.adoc | runbook |
