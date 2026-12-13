envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:40:44Z

# Candidate lesson: scope-creep warning for files the Q-Gates had already flagged (Q-Gate 5-execute, 08011b)

Source: Q-Gate finding 08011b, phase 5-execute, rule scope_creep_warning (plan-marshall:phase-5-execute:scope_creep_check),
severity warning, resolution taken_into_account.

## Observation

The scope-creep check reported 6 files outside the declared scope (threshold 5): the six `formatString` test helpers
(categories/diff, categories/problems, configuration/diff, configuration/expired, configuration/model,
documents/words). These are exactly the files the outline and plan Q-Gates had flagged as missing from D1 (findings
69037d, 3d8371). The operator had chosen "start as planned"; TASK-2's description named them; they were committed with
D1 (0293829).

## Resolution in run

Taken into account: expected edits, not scope creep.

## Candidate rule

Two possible directions for the orchestrator to judge: (a) the plan should fold Q-Gate-identified files into the
declared footprint so the scope-creep check does not fire on them; or (b) the scope-creep check could treat files
named by a pending or resolved under-coverage finding of the same plan as declared.
