envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:36:59Z

## Candidate lesson: script failures and gate friction seen in this plan

**Source signal**: `signal_script_failure_clusters_count` = 7 notations (`build-maven:maven`, `manage-architecture:architecture`, `manage-findings:manage-findings`, `manage-metrics:manage-metrics`, `manage-solution-outline:manage-solution-outline`, `manage-status:manage-status`, `phase-5-execute`); 12 `script_failure` lines and 1 no-progress reclassification.

**Items worth a look**:
- `result_bearing_wait_backgrounded` was triggered by a `review_bot_buffer_seconds` of 180; lowering it to 100 fixed it. The default is too high for a single foreground call.
- `execute_commits_unrecorded`: a deliverable commit (806f79f) had no change-ledger row after a history change; it needed `manage-change-ledger remap` plus an explicit append.
- The `pre-commit-verify-freshness` check returned `stale/worktree_mutated` after a fix commit and needed the gates re-run before the push. Its `scope_cross_check` was `undetermined` (`required_coverage_unknown`) on both pushes because six documentation paths of the footprint resolve to no module.
- The `ci-verify` executor reported `decision_log_error: "no output (exit_code=0): no stderr"` twice, although CI was green.
- The loop-back budget of the unified-triage wait region (ceiling 3) was spent twice over and needed two operator grants (granted 2, 5 of 5 spent) for CodeRabbit follow-up rounds.
