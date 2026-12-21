envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:47:51Z

## Candidate lesson: Q-Gate finding ec0a04 (4-plan)

**Context:** One success criterion of deliverable 2 said every scenario that answers `GET /api/v1/catalogs` from `catalogs-declared.json` also answers the four new catalogs. `degraded.json` (lines 98-101) answers that route. TASK-2 still had it as a read step, and the deliverable's mutation list did not include it. The architecture inventory does not index scenario JSON, so the criterion could not be checked automatically.

**What happened:** The plan Q-Gate read the file directly and flagged the gap. TASK-2 steps for `read-only.json` and `degraded.json` were changed from read to write-replace, with the measured regions in the description. A re-run of the Q-Gate gave 0 findings. Resolved as taken_into_account.

**For future plans:** When a criterion covers files outside the inventory (scenario JSON, `.svelte`, properties), the planner must read the files and decide read or write per file. A task description that says a file "moves to the mutation list" must match the step intent.
