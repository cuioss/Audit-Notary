envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:33:05Z

# Candidate lesson: script-failure cluster on plan-marshall:manage-status:manage-status

Source: script-failure signal (signal_script_failure_clusters_count = 2). `manage-logging signal-scan` attributes the second cluster to notation `plan-marshall:manage-status:manage-status` via `[ERROR] ... script_failure` work-log markers (4 script_failure lines across the two notations; 0 `[FAILED]`, 0 no-progress reclassifications). Boundary causes recorded in the run: verification_handback 5 (not counted), voluntary_checkpoint 1, budget_yield 1, clean_exit_queue_empty 1.

The individual failing calls were not extracted here: the plan work log has 1,963 entries (about 320 KB) and this envelope has no content search over `.plan/`. Plausible but unverified source: `mark-step-done` refusals (`error: conflict` on a stored outcome without `--force`), given finalize-step-simplify fired three times and the plan resumed across checkpoints. To inspect: the plan work log lines carrying `[ERROR]` and `script_failure` with this notation.

Classification deferred to the orchestrator.
