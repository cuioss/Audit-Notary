envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:23Z

## Context

Source: script-failure cluster for notation plan-marshall:manage-build-server:manage_build_server (marker class script_failure, a per-call non-zero exit recorded by phase error handling).

The plan's signal scan counted this notation once among 3 failing notations (by_class: failed 0, script_failure 3, no_progress_reclassification 0). This dispatch did not read the individual [ERROR] lines (the work log is 1747 entries); the details are in the plan's work log and script-execution log under [ERROR] ... script_failure for this notation.

## Candidate lesson

To be classified by the orchestrator after reading the failing call: a build-server call failing in a project registered with marshalld (builds must go through the build server) is worth checking for a recurring cause across plans of this epic (daemon not reachable, wrong verb or flag, or a job-result poll timing out).
