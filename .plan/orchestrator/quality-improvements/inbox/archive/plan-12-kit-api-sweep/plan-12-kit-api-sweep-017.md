envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:59Z

component=plan-marshall:manage-architecture
category=bug
source=script-failure cluster (manage-logging signal-scan): notation plan-marshall:manage-architecture:architecture, marker class script_failure

# Script failure cluster: plan-marshall:manage-architecture:architecture

The signal scan for plan-12-kit-api-sweep lists plan-marshall:manage-architecture:architecture among 4 distinct failing notations (6 script_failure markers in total across the 4).

## Classification needed

The per-call error text was not extracted in this step. The pickup should read the [ERROR] ... script_failure lines for this notation in the plan work log to decide whether it was an argparse rejection (invented verb or flag), or a real failure. Related context from this plan: the content inventory does not walk .svelte files (see the Q-Gate candidate 9cfc20), so queries over web-app markup may have been attempted with unsupported patterns.
