envelope_version=1
sender_type=plan
sender_id=samm-tailoring-leftovers
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T16:02:43Z

component=plan-marshall:phase-6-finalize
category=bug

# Finalize dispatches the automatic-review step with a bare skill notation that resolve-workflow rejects

## Context

Plan samm-tailoring-leftovers, phase 6-finalize, step plan-marshall:automatic-review. Work log: the first firing (15:08:58Z) was dispatched with `workflow=plan-marshall:automatic-review`. The second firing (15:40:11Z) used `workflow=plan-marshall:automatic-review/SKILL.md`.

## What went wrong

The dispatcher reports that the bare notation `plan-marshall:automatic-review` returned `workflow_not_found` from the execution-context workflow resolution, and `plan-marshall:automatic-review/SKILL.md` worked. `extension_api resolve-workflow` accepts only the `{bundle}:{skill}/SKILL.md`, `/workflow/{file}.md` and `/standards/{file}.md` forms. The finalize step id for a skill-implemented step (`plan-marshall:automatic-review`) is a skill notation, not a workflow notation, and the finalize dispatch passed it through unchanged.

## Proposed rule

When phase-6-finalize turns a `{bundle}:{skill}` step id into a dispatch `workflow` field, add `/SKILL.md` to it (or have `resolve-workflow` accept the bare skill notation as `{skill}/SKILL.md`). Do not leave it to the operator or the dispatcher to retry with a corrected notation.
