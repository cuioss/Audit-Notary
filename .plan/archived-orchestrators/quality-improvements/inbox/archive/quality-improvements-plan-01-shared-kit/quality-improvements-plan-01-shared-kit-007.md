envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T14:00:05Z

id=pending
component=plan-marshall:phase-6-finalize
category=bug
created=2026-12-03
bundle=plan-marshall

# Dispatch plan-retrospective with a resolvable workflow notation only

## Context

The finalize dispatch of the `plan-marshall:plan-retrospective` step failed twice on its envelope. The first dispatch carried both `workflow` and `instructions`; the execution-context leaf refused it at Step 1 with `contract_violation` (`missing_field: workflow|instructions`), so the step had to be re-dispatched. The re-dispatch passed `workflow: plan-marshall:plan-retrospective`, a bare skill notation that `extension_api resolve-workflow` rejects (`workflow_not_found`: "a workflow notation must be {bundle}:{skill}/{relative path}.md"); the leaf only proceeded by resolving `plan-marshall:plan-retrospective/SKILL.md` itself.

## Root cause

The finalize dispatcher builds the retrospective prompt from the step name rather than from a canonical `{bundle}:{skill}/SKILL.md` notation, and it adds inline instructions on top of the workflow field.

## Proposed action

For a skill-backed finalize step, emit exactly one of `workflow` / `instructions`, and emit `workflow` as `{bundle}:{skill}/SKILL.md`; add a check that resolves the notation with `resolve-workflow` before dispatch.

## Evidence

- aspect: chat_history_analysis - first retrospective leaf returned error contract_violation, workflow|instructions
- this run: `resolve-workflow --notation plan-marshall:plan-retrospective` -> workflow_not_found; `/SKILL.md` form resolves
