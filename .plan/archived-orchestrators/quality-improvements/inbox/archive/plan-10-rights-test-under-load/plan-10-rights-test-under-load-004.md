envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:23Z

Source: script-failure cluster (signal 3), notation `plan-marshall:manage-solution-outline:manage-solution-outline`

Observation: `manage-logging signal-scan` attributes at least one `[ERROR] ... script_failure` marker in this plan's work log to `plan-marshall:manage-solution-outline:manage-solution-outline` (4 script_failure markers across 3 distinct notations in total). The exact verb and arguments are in the plan's script-execution log; this leaf did not isolate them.

Context: phase-3-outline ran four times in this plan (initial outline, operator answers applied with a criteria re-freeze, Q-Gate validation, then the d41941 profile fix), so the outline was written, validated and rewritten repeatedly; a validate or write call rejected on one of those passes is the likely source.

For the orchestrator: classify against the existing corpus; record nothing if it matches a known signature.
