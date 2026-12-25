envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:04Z

## Context

Source: Q-Gate finding 7a80a5, phase 5-execute, scope_creep_check (rule scope_creep_warning, severity warning, resolution taken_into_account).

11 files outside the declared scope (threshold 5): doc/developer/test-impl-mapping.adoc and 9 view files (list columns, SammOverview, ScopeSheet) plus others. The finding was superseded by 7d7825, which counted the same set plus incidents.spec.js after the TASK-15 commit.

## Candidate lesson

The scope-creep check fires again after every fix commit with a new residual set, producing superseded duplicate findings. Either the check should carry the earlier accepted set forward, or the plan should declare the acts a cross-cutting feature binds (here every list column and sheet that gets a shortcut) in the outline's affected files.
