envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:40:35Z

# Candidate lesson: the plan phase carried the outline's under-coverage forward unfixed (Q-Gate 4-plan, 3d8371)

Source: Q-Gate finding 3d8371, phase 4-plan, validator scope_criterion_validator, resolution fixed.

## Observation

The same D1 under-coverage that the 3-outline Q-Gate reported (finding 69037d) was reported again at 4-plan. The
six `formatString` test helpers were named only in the prose of TASK-2, not in deliverable 1's affected files and
not in any task step target, so the declared footprint (derived from the outline) still omitted them. The run
continued with `plan_without_asking=true` and the finding pending, and the operator chose "start as planned".

The validator used `architecture search --content --literal formatString` (481 files scanned, none unreadable).

## Resolution in run

Fixed by TASK-2 in commit 1dd6d6a (D1); unit suite (3017 passed) and typecheck green on the rebased branch.

## Candidate rule

A pending outline Q-Gate under-coverage finding should be resolved by a write-replace of the deliverable's affected
files before phase 4-plan derives tasks, not deferred to task prose. Otherwise the same finding recurs at 4-plan and
then surfaces a third time as scope creep in 5-execute (findings 08011b, 2d10e6).
