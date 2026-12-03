envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T17:03:55Z

# Stop re-arming blind waits on an unchanged account-scoped quota notice

component=plan-marshall:automatic-review
category=improvement
confidence=high
source=plan-retrospective (chat_history_analysis, plan_efficiency, llm_to_script_opportunities)

## Context

On PR 85 CodeRabbit (the required reviewer) refused with an account-scoped quota notice. The rate-window recovery armed four waits (28 min, then three 5400 s windows; attempts 1 to 4 of 10) over about five hours. From the second window on, the refusal that armed each wait was the same 10:41:33Z "Review rate limited" notice with no stated reset time, and nothing was posted to CodeRabbit between windows. Each elapsed window escalated `rate_window_not_awaitable` / `account_scoped_quota`, and "Wait another 5400s" re-armed a fresh window. One leaf flagged the loop; the operator then asked to recreate the PR. 6-finalize ended with 57% of all plan tokens.

## Root cause

"Wait another" releases the claim and the next pass treats it as a first pass, so the selector does not compare the arming notice with the one that armed the previous elapsed window. An unchanged account-scoped notice with no ETA gives a wait no way to succeed unless a trigger is posted after the quota resets.

## Proposed action

When the refusal notice that would arm a window is the same notice (same comment id or written_at) that armed the previous elapsed window, and it states no reset time, do not arm a blind window: either post the bot's trigger once after the window and wait for its reply, or escalate with the fact "the same notice has stood for N windows" so the operator's options say that waiting alone cannot produce a review.

## Evidence

- aspect: chat_history_analysis - four rate_window_await / not_awaitable returns on PR 85 citing the 10:41:33Z notice; leaf a8b92 "Possible loop"
- aspect: plan_efficiency - 6-finalize 2,903,843 tokens, max_phase_token_share 0.57
- status.json halts: automatic-review escalate_ask rate_window_not_awaitable, answered "Wait another 5400s"

Dedup note: inbox message 006 covers the foreign findings after the PR recreate and notes the quota did not reset; it does not cover the wait loop itself.
