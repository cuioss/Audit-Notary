envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:48:16Z

## Candidate lesson: resolve-test-scope invoked on build-npm, which has no such verb

Source: script-failure cluster, notation plan-marshall:build-npm:npm (work log, 2026-12-10T20:49:53Z,
during TASK-5 in 5-execute).
Component: plan-marshall:build-npm (caller: plan-marshall:execute-task).

`[ERROR] script_failure notation=plan-marshall:build-npm:npm exit_code=2 failure_kind=argparse_rejection
detail=resolve-test-scope is not a registered verb for plan-marshall:build-npm:npm: [check-warnings,
coverage-report, discover, parse, run, run-config-key]`

`resolve-test-scope` exists on plan-marshall:build-maven:maven (it was called there in finalize). The task
carried it over to the npm module by analogy. Likely a cross-plan, plan-marshall-side candidate: either the
execute-task workflow should only call `resolve-test-scope` for build systems that declare it, or build-npm
should offer it. Not specific to this epic.
