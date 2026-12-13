envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:17Z

# Candidate lesson: configuration.test.ts rights test times out under verify -Pcoverage at high load

- Source signal: Q-Gate finding 812132, phase 5-execute, type test-failure, severity error, resolution accepted
- Component: audit-notary web-app tests (web-app/src/lib/views/configuration/configuration.test.ts:205)

## Observation

The end-of-phase verify:coverage run failed: the configuration.test.ts rights test timed out at 15000 ms (19.2 s, load average 40.23 after the run, caused by other projects on the machine). A second look found no further cost to remove: the test's time is two row-editor dialogs and the save of the whole form, which its subject needs.

## Outcome in this run

Accepted as the one known residual under load. CI at head was green (build 25, build 27, sonar-build); the figures are stated in the documents.

## Possible rule

A local timeout under load average around 40 is not evidence of a defect when CI is green; judge timing on CI (neutral ground) and record the residual with its load figure rather than raising the 15000 ms limit or adding a retry.
