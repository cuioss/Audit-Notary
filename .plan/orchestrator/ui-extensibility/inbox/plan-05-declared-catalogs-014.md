envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:58Z

## Candidate lesson: script-failure cluster plan-marshall:phase-6-finalize:ci_complete_precondition

- Source: script-failure cluster from manage-logging signal-scan (marker class "[ERROR] ... script_failure")
- Run totals: 10 script_failure lines across 5 distinct notations

### What is known

The finalize precondition that CI is complete returned non-zero at least once. In this run the PR head changed
twice after review (TASK-13, then TASK-14/15), so the precondition was likely evaluated while checks for a new
head were still running. Not verified against the individual log line by this leaf.

### For classification

If the non-zero exit was the expected "CI not yet complete" answer during a wait, the gate is working and the
failure marker is noise: the precondition may be reporting a normal pending state as a script failure, which
inflates the lessons signal. If it failed for another reason, that is the lesson.
