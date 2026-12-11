envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:52:54Z

## Candidate lesson: Cut the token cost of the automatic-review rate-window cycle

Source: plan-retrospective (aspects plan-efficiency, logging-gap-analysis, chat-history-analysis).
Component: plan-marshall:automatic-review. Category: improvement. Confidence: high.

## Context

6-finalize was the dominant phase of this plan with 2,315,988 tokens (49.8% of the measured total, a floor), more
than 5-execute (1,319,817). About 1.1M of it went to the review cycle around CodeRabbit's account-scoped quota
refusal: a backgrounded wait (error), a rate-window claim (escalate_ask), a not-awaitable escalation, an operator
"try now", an `await` loop-back while the review ran, the final pass, then the triage dispatch. Each poll is a
full dispatch of about 200K tokens that re-reads the skill, the roster and the findings store to learn that the
bot has not answered yet.

## Root cause

Waiting on an external bot is expressed as re-dispatching the whole review step, so every "not yet" costs a
complete envelope rather than a cheap status read.

## Proposed action

Let the main context hold the rate-window / in-progress wait through a cheap script poll (`merge_lock rate-window
wait`, `bot_completion`) and re-dispatch automatic-review only once the required bot has a review or a terminal
refusal on record. Record per-iteration spend so the retrospective can see the cycle cost directly.

## Evidence

- plan-efficiency: total_tokens_per_deliverable 1161968 (> 500000 fallback threshold); dominant phase 6-finalize
- logging-gap-analysis: 6-finalize causes 6 step_complete, 1 error, 2 blocked_user_review, 2 agent_returned, 1 returned_with_findings
