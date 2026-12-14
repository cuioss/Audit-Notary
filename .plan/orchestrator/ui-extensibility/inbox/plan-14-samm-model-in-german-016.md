envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:40:15Z

component=plan-marshall:automatic-review
category=bug
source_signal=plan_retrospective
source_record=Sourcery quota notice filed as pr-comment finding 73f4af on PR 155 (plan-14-samm-model-in-german)

# Recognise Sourcery's monthly quota notice as a refusal

## Context

On PR 155, Sourcery posted "Sorry ..., Sourcery didn't review this pull request. You've used all 10,000 of your free open source reviewed lines for this month ... wait until 1 January 2027". The automatic-review producer did not classify it as a refusal (`refused_bots`, `unrecognised_refusal` and `refusal_pattern_drift` all empty) and filed it as pending pr-comment finding 73f4af, which triage then had to accept by hand.

## Root cause

The sourcery bot registry's `refusal_patterns` do not match the free-tier line-quota wording.

## Proposed action

Add a refusal pattern for the Sourcery free-tier quota notice to the sourcery registry standard (`automatic-review/standards/sourcery.md`), with cause `quota`, and a test fixture using the notice text.

## Evidence

- aspect: chat_history_analysis — automatic-review iteration 1 report names finding 73f4af as a quota notice the producer missed
- aspect: request_result_alignment / triage — 73f4af resolved as accepted, not actionable
