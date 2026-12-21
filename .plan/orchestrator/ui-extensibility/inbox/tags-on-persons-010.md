envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:16Z

## Candidate lesson: mock scenarios declare catalogs or expose editable views without serving the routes they need

Source signal: Q-Gate finding (5-execute) and review-bot findings on PR #195 (plan tags-on-persons), all fixed.

Records:
- 88d952 (Q-Gate, e2e, TASK-23): local.json serves GET /api/v1/catalogs with catalogs-declared.json, which declares the tag catalogs company and skill, but has no GET /api/v1/catalogs/company or /skill route, so the profile showed "Your tags cannot be read now".
- 35339d (CodeRabbit, directory-me-sam.json:17, TASK-25): the empty scenario declares company and skill but serves neither.
- a179e8 (CodeRabbit, degraded.json:100, TASK-25): degraded and release declare both catalogs without routes; every tag retry fails.
- 4fbcf5 (CodeRabbit Major, local.json:109, TASK-25): local and release now serve GET /api/v1/directory/me, making the profile editable, but have no PUT route; a save returns 404 MOCK_NO_ROUTE.
- 2f13d6 (CodeRabbit, empty.json:186, TASK-26): after the reads were added, empty exposes writable catalogs to an admin without the six write routes.

What happened: each scenario was fixed one at a time as the e2e run or the review found it, in three rounds (TASK-23, TASK-25, TASK-26). Each fix exposed the next missing route, because adding a read makes the next action reachable.

Possible corrective direction: a mock-module test that, for every scenario, checks that each catalog its declared list names has a read route, and that each view made editable has its write route; and when adding a declared catalog, add its routes to every scenario serving the declared list.
