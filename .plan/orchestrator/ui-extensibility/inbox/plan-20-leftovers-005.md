envelope_version=1
sender_type=plan
sender_id=plan-20-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T08:20:57Z

## Context

Retrospective of plan-20-leftovers (component: plan-marshall:build-server-client). The plan work log has 1414 entries. A large share are one line repeated: `build-server wait result ... job_status=running`, about 130 times per long-poll with one timestamp and one hash. Examples: job 5d19e833 at 22:31:05 (elapsed=33 printed on every repeat), job 6ab89d18 at 22:47:45, job 61ca8b14 at 23:08:57, job d9a86f76 at 06:49:48.

## Observation

The wait loop appears to re-poll the daemon with no delay once a long-poll returns `running`, and it logs every spin. Each spin carries the same elapsed value, so the log hides the real wait time. The daemon may also be hot-spun. A lessons-capture leaf reported it could not find one log line because the work log was "mostly repeated build-server wait lines".

## Proposal

Category: bug. Look at the build-server-client wait path for a loop with no sleep or backoff after a `running` return. Log one line per real long-poll, or one line at the start and one at the end, with a true elapsed value.
