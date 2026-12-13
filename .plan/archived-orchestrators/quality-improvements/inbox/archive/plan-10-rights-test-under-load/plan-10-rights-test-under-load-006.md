envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:40Z

Source: dispatcher observation during finalize (automatic-review and pre-merge review barrier)

Observation: after a CodeRabbit account-scope rate limit, the operator asked to close PR 85 and open PR 88 on the same head branch. Two pr-comment findings filed for the closed PR 85 (7a4fb5, d15a36) stayed in the plan's ledger. The automatic-review pass at PR 88 force-completed with `foreign_unanswered_findings=1` (7a4fb5): its rationale had never been transmitted because no fix commit was stamped, and the dispatcher had told that pass not to touch the PR 85 findings because it held them as already answered. The pre-merge barrier then blocked on the foreign finding until it was re-resolved; only after that did the barrier report "foreign findings 7a4fb5, d15a36 answered" and the merge proceed.

Candidate rule: when a plan recreates its PR, settle (answer and resolve, or explicitly retire) every pr-comment finding filed against the old PR before the first review pass on the new PR, instead of assuming them answered; a finding whose response was never transmitted counts as unanswered at the barrier. Components: plan-marshall:automatic-review, plan-marshall:phase-6-finalize (pre-merge barrier), plan-marshall:manage-findings.

Secondary point for the orchestrator: closing and reopening the PR did not reset an account-scoped bot quota (recorded in the decision log as expected), so the recreate cost a full CI round and created the foreign-finding state above for no quota gain.
