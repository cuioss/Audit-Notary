envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:02Z

# Candidate lesson: scope creep grew to 19 files through review-fix tests, accepted at the pre-merge gate (Q-Gate 5-execute, 7c4d4a)

Source: Q-Gate finding 7c4d4a, phase 5-execute, rule scope_creep_warning (plan-marshall:phase-5-execute:scope_creep_check),
severity warning, resolution accepted.

## Observation

The third scope-creep check reported 19 files outside the declared scope (up from 6, then 14). The additional files
were Vitest tests for this plan's audit findings and for the CodeRabbit review fixes on PR 81 (TASK-14 to TASK-20).
The request asks for a test per finding. 43 of the 73 changed files are tests.

The same scope-creep finding was raised three times in one plan (08011b, 2d10e6, 7c4d4a), each time on a superset of
the previous residual set, and each time it needed a manual disposition.

## Resolution in run

Accepted by the operator at the pre-merge gate (branch-cleanup, 2026-12-03).

## Candidate rule

Review-fix tasks added in phase 6 (and the tests they add) should extend the declared footprint when they are created,
so the scope-creep check judges only genuinely undeclared files. A recurring scope-creep finding whose residual set is
a superset of an already-dispositioned one could carry the earlier disposition forward for the unchanged part.
