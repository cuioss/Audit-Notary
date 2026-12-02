envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:59Z

# Candidate lesson: build-npm module-test runs failed intermittently under load

- Source signal: script-failure cluster, notation plan-marshall:build-npm:npm (marker class script_failure)
- Component: plan-marshall:build-npm:npm (as invoked by phase-5-execute, TASK-7 acceptance runs)

## Observation

Around 00:02-00:05 on 2026-12-02 the npm-routed builds alternated between failure and success on the same tree: jobs 6e04527b and 586cba8a failed, while jobs 485f6df6, 4bbf4fb1, 782ef42e and 2d2c5da6 passed minutes later. This plan's subject was tests that time out under load, and the load came from other projects on the machine. The run did not record a per-job failure reason in the work log, so it is not certain from the log alone that every failure was a timeout.

## Possible rule

When an npm module-test run fails and an immediate re-run on the same tree passes, record the failing test names and the load average with the failure before re-running, so the failure can be classified (load timeout vs. real defect) afterwards.
