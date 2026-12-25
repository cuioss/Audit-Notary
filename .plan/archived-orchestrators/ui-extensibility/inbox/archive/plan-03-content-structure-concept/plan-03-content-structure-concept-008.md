envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:59:53Z

# An outline that settles a rule does not check the accepted ADRs it marks read-only

Suggested component: `plan-marshall:phase-3-outline` · category: improvement

## Observation

Deliverable 5 of plan-03 set one rule for a switched-off category: a missing entry is refused by validation, never read as off. The outline listed ADR-0007 as a read-only reference and stated that accepted records keep their words. ADR-0007's _Removing_ clause said the opposite: a removed entry that can be marked off means off, and the next write lists it again. AUN-CONF-5 and the new concept page followed the ADR.

Neither Q-Gate (3-outline, 4-plan) nor the execute reversal check caught the conflict. The reversal check compared only the plan's own decisions, and ADR-0007 was not among them. Both review bots found it on PR #164 (findings 6c274a, 4e4f6d). The owner then had to decide at review time, and the plan amended the accepted ADR-0007 that the outline had declared untouchable. That took a second triage pass and a second review round.

## Effect

A design contradiction that the outline could have found with one read of the cited ADR reached the pull request. It cost an owner decision, an unplanned edit of an accepted record and an extra review cycle (the head the owner merged was never reviewed by the required bot).

## Suggested direction

When a deliverable states or changes a rule, the outline (or its Q-Gate) checks every ADR and specification row the outline cites as a read reference for a statement of the same rule. A conflict becomes an owner question at outline time, next to the other outline questions. A read-only reference that states the rule the plan changes is not read-only.

## Source

plan-03-content-structure-concept: deliverable 5, outline Affected files (ADR-0007 `(read)`), PR #164 review findings 6c274a and 4e4f6d, decision.log entry 0c33fa.
