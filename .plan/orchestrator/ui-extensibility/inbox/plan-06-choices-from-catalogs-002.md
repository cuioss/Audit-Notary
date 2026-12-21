envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:47:31Z

## Candidate lesson: Q-Gate finding 6d8863 (3-outline, warning)

**Context:** Deliverable 4 needed the new route `GET /api/v1/labels/{element}` in the mock scenarios, but listed no scenario file. Deliverable 2 added the new catalog routes to only two of the thirteen scenario files under `web-mock/src/main/resources/scenarios/`. Each scenario carries its own routes map.

**What happened:** The outline Q-Gate flagged it. The outline then named the 8 scenarios that get the labels route and the 5 that deliberately go without it (with reasons). Deliverable 2 surveyed the other scenario files and added the catalog routes to every one that answers `GET /api/v1/catalogs`. Resolved as taken_into_account.

**For future plans:** A new mock route is per scenario, not global. When a plan adds a route, list every scenario file in the outline and state for each one whether it gets the route or why not. Whole-scenario tests (RiskOriginsTest, views/scenarios.test.ts) read every scenario.
