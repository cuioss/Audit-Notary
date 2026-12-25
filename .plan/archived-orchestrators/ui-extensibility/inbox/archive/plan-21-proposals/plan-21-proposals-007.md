envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:23:57Z

component=plan-marshall:build-server-client
category=improvement
source_signal=dispatcher observation (not visible as a failure line in the plan work log)
source_record=orchestrator context hint for PLAN-21 finalize

# Learned build timeout too short under machine load

## Context

Reported by the dispatching orchestrator: during PLAN-21 finalize the build server's learned timeout for the build (435 s) was too short while the machine was under load from other projects; re-running with an explicit `--timeout 1200` completed. The plan work log shows only successful job results (07:12 to 07:24, 10:31 to 10:58), so the timed-out attempt is not recorded there.

## Observation

A timeout learned from quiet-machine durations does not hold when other projects share the machine. The project memory already notes that local timings are inflated by load.

## Proposed rule

The learned timeout carries a load margin (or a floor tied to the canonical's `bash_timeout_seconds`), and a timeout of a routed build is logged in the plan work log with the learned value so the cause is visible after the run.
