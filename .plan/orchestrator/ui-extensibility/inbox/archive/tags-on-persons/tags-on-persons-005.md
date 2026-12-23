envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:07Z

## Candidate lesson: `manage-execution-manifest assert-step-recorded` does not exist

Source signal: script failure cluster `plan-marshall:manage-execution-manifest:manage-execution-manifest` (plan tags-on-persons).

Record:
- 2026-12-21T19:09:29Z `[ERROR] script_failure ... exit_code=2 failure_kind=argparse_rejection detail=assert-step-recorded is not a registered verb` (registered: compose, lanes, read, reconcile, record-step, refire-report, step-params, validate, validate-loadable). Raised in 6-finalize right after the create-pr step completed.

What happened: the finalize dispatcher (or the create-pr return path) called a verb that is either named in a workflow doc but not implemented, or invented from the step-recording narrative.

Possible corrective direction: check whether any phase-6-finalize doc still names `assert-step-recorded`; if so, align the doc with the implemented `record-step` / `read`, or implement the assertion verb.
