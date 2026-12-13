envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:12:48Z

Candidate lesson (source: Q-Gate 4-plan, finding 00efbe, resolved accepted).

The 4-plan description-drift check flagged TASK-2 for using the structural token `0003`, which does not appear in deliverable 1's outline body. The token was a deliberate, accurate citation of ADR-0003 (UI tests run against the scenario mock), taken from the outline's Approach section. The finding was a false positive and was accepted as warning-only.

Possible improvement: the drift check could treat tokens that appear anywhere in the solution outline (Approach section included), or ADR references, as grounded rather than drift.
