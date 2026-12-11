envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:03:57Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), phase 5-execute. Q-Gate finding a2be20 (lint-issue,
severity error), fixed by TASK-24.

## What happened

`web-app/src/lib/views/configuration/configuration.test.ts:453` built the categories array for the CategoryOverview test
from objects with and without the optional `off` and exclude-kinds members. svelte-check (step npm-typecheck of the
whole-tree quality gate `verify -Ppre-commit`) reported it as not assignable to `JsonObject`, because an inferred
`off?: undefined` is not a `JsonValue`. The task-level verification after task 22 did not catch it; only the whole-tree
quality gate did. The fix typed the test value as `JsonObject` explicitly and left the assertions unchanged.

## Candidate lesson

In web-app tests, give fixture values that mix optional members an explicit `JsonObject` (or the view's input type)
annotation instead of relying on inference; inferred optional members become `undefined`, which the JSON types reject.
Run the npm typecheck (svelte-check) as part of the task-level verification for web-app test changes, not only in the
whole-tree gate.

## Signal

signal_qgate_pending_count (1 of the 4 counted findings).
