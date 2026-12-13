envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:51Z

# Candidate lesson: build-maven script failures were load-driven test timeouts

- Source signal: script-failure cluster, notation plan-marshall:build-maven:maven (marker class script_failure)
- Component: plan-marshall:build-maven:maven (as invoked by phase-5-execute)

## Observation

The Maven-routed builds failed during 5-execute on test timeouts while the machine was heavily loaded by other projects (load averages 30-54):
- Sharded -Pe2e run 1 (job 75347a5f): 12 of 2,963 Vitest tests timed out at 15000 ms in 7 files; no Playwright test ran. This run widened the plan scope beyond the CI-only "Narrow" decision.
- Web-app run B (job 1f42b8c5): one residual timeout (configuration.test.ts rights test).
- End-of-phase verify:coverage (job b87ce193) failed on the same rights test.
CI at head was green on every build job. No code defect in the build script.

## Side observation

While waiting on a long Maven job, the work log recorded the same "build-server wait result ... job_status=running" line dozens of times per long-poll at the same timestamp (for example about 60 identical lines for job edd5dbef at 05:52:50). This bloats the work log (1796 entries, 291 KB for this plan) and makes log scans expensive.

## Possible rule

Classify a build failure whose only errors are test timeouts under a recorded high load average as an environment failure, not a script failure; confirm on CI before scoping work from it.
