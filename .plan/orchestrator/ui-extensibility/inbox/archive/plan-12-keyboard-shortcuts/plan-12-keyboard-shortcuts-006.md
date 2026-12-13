envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:08Z

## Context

Source: Q-Gate finding 7d7825, phase 5-execute, scope_creep_check (rule scope_creep_warning, severity warning, resolution accepted).

12 files outside the declared scope (threshold 5). Orchestrator review: every listed file was changed only by this plan's own commits (9ec2df8, db10162, 8911ed8, 3f5722d, fe65edc). The 9 view files are the acts the plan binds (create on list columns, save on sheets, TASK-8 survey); test-impl-mapping.adoc is the operator-approved row (finding ec2bde); incidents.spec.js is the TASK-15 fix for finding 01d512. The PR stayed under 100 files.

## Candidate lesson

A cross-cutting UI feature (one shortcut registry, bound by many views) reaches files the outline did not enumerate because the outline listed the registry and the kit components, not every consumer. For such features the outline should enumerate the consumer views (the TASK-8 survey found them) so the scope-creep check does not need an orchestrator review to accept them.
