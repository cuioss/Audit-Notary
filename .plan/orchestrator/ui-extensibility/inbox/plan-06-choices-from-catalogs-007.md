envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:04Z

## Candidate lesson: Q-Gate finding 45caa7 (5-execute, scope-creep warning, accepted)

**Context:** A later scope-creep check found 15 files outside the declared scope: the 7 files already accepted in finding 54ab21, plus seven `categories-*-states.json` fixtures and their scenario routes.

**What happened:** The new files came from fix task TASK-19. Triage created that task because the states route (`GET /api/v1/categories/{category}/states`) was missing in the mock. The files were checked against commits e8ece9b5, fb54fd31 and c4a357a6, and the finding was accepted.

**For future plans:** The outline assumed the PLAN-02 states route already served every category in the mock. It did not, and the gap appeared only at verification. When a plan relies on a route an earlier plan specified, check during outline that the mock fixtures behind it exist for every category the plan touches.
