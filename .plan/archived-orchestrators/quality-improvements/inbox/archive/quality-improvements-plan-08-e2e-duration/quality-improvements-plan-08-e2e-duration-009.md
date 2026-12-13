envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:32:51Z

# Candidate lesson: script-failure cluster on plan-marshall:manage-findings:manage-findings

Source: script-failure signal (signal_script_failure_clusters_count = 2). `manage-logging signal-scan` attributes the cluster to notation `plan-marshall:manage-findings:manage-findings` via `[ERROR] ... script_failure` work-log markers (4 script_failure lines across the two notations; 0 `[FAILED]`, 0 no-progress reclassifications).

The individual failing calls were not extracted here: the plan work log has 1,963 entries (about 320 KB) and this envelope has no content search over `.plan/`, so the exact arguments and error codes were not read. To inspect: the plan work log of quality-improvements-plan-08-e2e-duration, lines carrying `[ERROR]` and `script_failure` with this notation.

Candidate question for the orchestrator: whether these are argparse rejections (invented verbs or flags, `--plan-id` position) or genuine script errors, and whether they recur across other quality-improvements plans.

Classification deferred to the orchestrator.
