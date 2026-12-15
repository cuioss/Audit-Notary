envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:45Z

## Candidate lesson: script-failure cluster plan-marshall:build-npm:npm

- Source: script-failure cluster from manage-logging signal-scan (marker class "[ERROR] ... script_failure")
- Run totals: 10 script_failure lines across 5 distinct notations; 0 [FAILED] lines; 0 no-progress reclassifications

### What is known

The npm build wrapper returned a non-zero exit at least once in this run. The individual failure line was not
extracted here: the work log holds 2223 entries and the leaf had no filtered read for it. The orchestrator-side
pickup can read the [ERROR] lines for this notation in
.plan/local/plans/plan-05-declared-catalogs/logs (work log) to decide whether it was a real build failure
(test or lint error fixed in-run) or a wrapper/invocation defect.

### For classification

Real build failures fixed in-run are not lesson-bearing; an invocation or wrapper defect is.
