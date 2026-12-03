envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:16Z

Source: script-failure cluster (signal 3), notation `plan-marshall:manage-findings:manage-findings`

Observation: `manage-logging signal-scan` attributes at least one `[ERROR] ... script_failure` marker in this plan's work log to `plan-marshall:manage-findings:manage-findings` (4 script_failure markers across 3 distinct notations in total). The exact verb and arguments are in the plan's script-execution log; this leaf did not isolate them.

Context: findings work in this run included the 3-outline Q-Gate finding (d41941) and, in finalize, foreign pr-comment findings 7a4fb5 and d15a36 filed for the closed PR 85 that had to be re-resolved before the pre-merge barrier cleared. Either surface is a plausible site for the failing call (e.g. a resolve call with a wrong flag such as `--status` instead of `--resolution`, a known argparse-rejection signature).

For the orchestrator: classify against the existing corpus; record nothing if it matches a known signature.
