envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:36:00Z

component=plan-marshall:manage-findings
category=bug
source=script-failure cluster (manage-logging signal-scan): notation plan-marshall:manage-findings:manage-findings, marker class script_failure

# Script failure cluster: plan-marshall:manage-findings:manage-findings

The signal scan for plan-12-kit-api-sweep lists plan-marshall:manage-findings:manage-findings among 4 distinct failing notations (6 script_failure markers in total across the 4).

## Classification needed

The per-call error text was not extracted in this step. The pickup should read the [ERROR] ... script_failure lines for this notation in the plan work log; likely shapes are a missing --phase on a qgate verb or --resolution versus --status (known argparse-rejection signatures), which would make this a recurrence of an existing lesson rather than a new one.
