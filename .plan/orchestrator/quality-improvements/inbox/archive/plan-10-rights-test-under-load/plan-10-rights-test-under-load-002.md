envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:09Z

Source: script-failure cluster (signal 3), notation `plan-marshall:manage-architecture:architecture`

Observation: `manage-logging signal-scan` attributes at least one `[ERROR] ... script_failure` marker in this plan's work log to `plan-marshall:manage-architecture:architecture` (4 script_failure markers across 3 distinct notations in total; 0 `[FAILED]`, 0 no-progress reclassifications). The failing invocation's exact verb and arguments are in the plan's script-execution log; this leaf did not isolate them.

Context: phase-4-plan's Q-Gate noted that the inventory attributes files under web-app/ inconsistently (surveyed forms/ files resolved to the npm module or the maven module depending on the file), which is a plausible neighbourhood for an architecture-query failure in this run.

For the orchestrator: classify against the existing corpus (likely an argparse-rejection or wrong-verb recurrence); record nothing if it matches a known signature.
