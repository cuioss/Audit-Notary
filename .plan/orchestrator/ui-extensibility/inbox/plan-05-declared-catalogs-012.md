envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:50Z

## Candidate lesson: script-failure cluster plan-marshall:manage-architecture:architecture

- Source: script-failure cluster from manage-logging signal-scan (marker class "[ERROR] ... script_failure")
- Run totals: 10 script_failure lines across 5 distinct notations

### What is known

A manage-architecture call (architecture verb) exited non-zero at least once. The specific verb and error were
not extracted by this leaf (work log of 2223 entries, no filtered read). Candidate causes to check in the work
log: an invented verb or flag (argparse rejection, exit 2) versus a lookup that legitimately found nothing.

### For classification

An argparse rejection points at the calling workflow text; a genuine lookup miss is not lesson-bearing.
