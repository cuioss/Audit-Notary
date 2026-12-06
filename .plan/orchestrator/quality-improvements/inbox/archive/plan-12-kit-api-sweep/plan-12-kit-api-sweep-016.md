envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:58Z

component=plan-marshall:build-maven
category=bug
source=script-failure cluster (manage-logging signal-scan): notation plan-marshall:build-maven:maven, marker class script_failure

# Script failure cluster: plan-marshall:build-maven:maven

The signal scan for plan-12-kit-api-sweep lists plan-marshall:build-maven:maven among 4 distinct failing notations (6 script_failure markers in total across the 4; no [FAILED] or no-progress markers). Two verification_handback rows (orchestrator-tier build hand-backs) were excluded as not lesson-bearing.

## Classification needed

The per-call error text was not extracted in this step (the work log is about 2260 entries and the leaf has no content search over it). The pickup should read the [ERROR] ... script_failure lines for this notation in the plan work log to tell a real build failure (code under change) from a wrapper or invocation failure.
