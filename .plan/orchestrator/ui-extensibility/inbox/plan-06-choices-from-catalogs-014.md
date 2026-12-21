envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:54Z

## Candidate lesson: script failure plan-marshall:build-npm:npm

**Context:** The web-app checks ran through `build-npm` on the build server. The failure scan lists `build-npm:npm` as a notation with a `script_failure` line during 5-execute.

**What happened:** This step did not find the failure line itself in the work log (see the separate manage-build-server message about the repeated wait-log lines). Related facts from the decision log: the web-app build was red on purpose from TASK-8 to TASK-11, because TASK-8 removed seven constants from `types.ts` before the views stopped importing them. The planner warned about this "known verification window" in 4-plan, and it was not covered by the planned-failure exception. TASK-8 was closed without its compile check. The record also says npm has "no narrow unit", so web-app checks were run on the whole module.

**For future plans:** The orchestrator should read the failure line to tell a real defect from a failure inside the planned red window. Where possible, order tasks so that a removal of exported constants lands in the same task (or atomic batch) as the updates to its importers, so the build is never red by plan.
