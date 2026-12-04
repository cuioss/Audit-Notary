envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:27Z

Candidate lesson (source: script-failure cluster `plan-marshall:manage-tasks:manage-tasks`, 1 argparse rejection).

2026-12-03T23:47:48Z: `manage-tasks list --status pending,in_progress` was rejected. `--status` takes one value from {pending, in_progress, done, blocked, infeasible, all}; a comma-separated list is not accepted.

Rule: use `--status all` (or one call per status, or `--ready`) instead of a comma-joined status list.
