envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:36:02Z

component=plan-marshall:manage-status
category=bug
source=script-failure cluster (manage-logging signal-scan): notation plan-marshall:manage-status:manage-status, marker class script_failure

# Script failure cluster: plan-marshall:manage-status:manage-status

The signal scan for plan-12-kit-api-sweep lists plan-marshall:manage-status:manage-status among 4 distinct failing notations (6 script_failure markers in total across the 4).

## Classification needed

The per-call error text was not extracted in this step. The pickup should read the [ERROR] ... script_failure lines for this notation in the plan work log, for example a mark-step-done refused with error: conflict (a done over a stored skipped without --force) or a phase-transition handshake refusal.
