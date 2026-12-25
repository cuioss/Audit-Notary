envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:32Z

## Context

Source: script-failure cluster for notation plan-marshall:manage-findings:manage-findings (marker class script_failure, a per-call non-zero exit).

Counted once among the plan's 3 failing notations. This dispatch did not read the individual [ERROR] lines; they are in the plan's work log and script-execution log under [ERROR] ... script_failure for this notation. The run filed and resolved many findings (77 plan findings, 6 Q-Gate findings, 2 review-bot findings, fix-commit and PR stamping), so the failing call may be any of resolve, bulk-resolve, stamp-fix-commit or stamp-pr.

## Candidate lesson

To be classified by the orchestrator after reading the failing call: check whether it is an argparse rejection (wrong flag such as --status for --resolution, or a qgate verb missing --phase) or a store-resolution failure (findings read from the worktree versus the main checkout; the store resolved cwd_relative into the worktree in this run).
