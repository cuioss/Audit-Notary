envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:31Z

component=plan-marshall:phase-3-outline
category=improvement
source=qgate 8eb654 (3-outline, resolution fixed)

# Outline cited open questions Q1/Q2 without an Open Questions section

The solution outline referred to "open question Q1" (deliverable 1, risk R3) and "question Q2" (risk R4), but had no Open Questions section, and deliverable 2 already acted as if Q1 were answered. The Q-Gate caught it; the fix added an Open Questions section recording Q1 (Button row: added) and Q2 (one pull request) with the operator's answers.

## Rule

When an outline names an open question anywhere (deliverable, risk, criterion), it must state the question and its answer (operator decision or default) in an Open Questions section before validation, so phase-4-plan never inherits an undecided capability.
