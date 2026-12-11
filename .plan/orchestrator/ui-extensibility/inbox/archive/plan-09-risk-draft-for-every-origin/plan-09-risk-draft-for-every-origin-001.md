envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T17:08:23Z

## Context

Plan plan-09-risk-draft-for-every-origin (PR 139, replaced by PR 141). Component area: plan-marshall:automatic-review (participation / re-review) and the merge gate in phase-6-finalize. Project rule: AGENTS.md Git Workflow step 6 says the plan hands the PR to the merge queue only when the required reviewer `coderabbit` has reviewed the head that is merged; an earlier reviewed head is no exemption.

## What happened

- After fix tasks TASK-13/14 were pushed (head 0a56b7d), automatic-review reported "participation complete (2 reviewed, coderabbit's earlier review credited)" while the CodeRabbit check on that head was "Review rate limited". The pre-merge review barrier would have passed on a review of an older head.
- The guarded `github_re_review re-review` refused with `review_on_record_done` after the push, because an earlier head had been reviewed. So the one tool that could request a review of the new head declined to do so.
- The operator closed PR 139 and opened PR 141 on the same branch to force a fresh review. CodeRabbit reviewed 0a56b7d, its findings led to TASK-15 and head 32da711, and CodeRabbit was again rate limited on 32da711.
- At branch-cleanup the barrier logged "clean - required-bot participation complete" for 32da711 although no coderabbit review of 32da711 was on record. The merge went ahead only because the operator waived the rule ("land and finalize").

## Lesson candidate

Participation credit and the re-review guard are keyed on "has the bot ever reviewed this PR", while the project rule is keyed on "has the bot reviewed the head being merged". Two corrections:

1. The pre-merge review barrier should, when the project requires a reviewed merged head, compare the bot's last reviewed commit with the head to merge and block (or prompt) on a mismatch instead of reporting participation complete.
2. `re-review` should not refuse with `review_on_record_done` when the recorded review is for an older head; a new head after a push is exactly when a re-review is owed (subject to the rate-limit window).

Until fixed, a plan must read the bot's reviewed commit at the provider itself and stop before merge on a mismatch, as this run did at 13:15Z and 15:44Z.
