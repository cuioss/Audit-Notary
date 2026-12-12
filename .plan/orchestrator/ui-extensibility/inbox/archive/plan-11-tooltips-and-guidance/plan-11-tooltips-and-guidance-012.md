envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:09:53Z

## Candidate lesson: overflow-block used without a Baseline-widely-available fallback

- Source: review-bot finding 172535 (coderabbit, PR #143, inline, second review round), resolution `fixed` by TASK-15 (commit e1d00bd)
- File: web-app/src/lib/components/Tooltip.svelte:346
- Signal: signal_automated_review_count (remediated in run)

### Observation

The height-limit fix for 1b5573 used `overflow-block`, which is not Baseline widely available (the reviewer cited MDN: Safari
support from version 26). The project's design skill (.claude/skills/audit-notary-design/SKILL.md) allows only Baseline
widely available features until a browser-support target is declared.

### Correction applied in-run

`overflow-y: auto` is declared before it as the fallback, and the style test requires it.

### Possible rule

Every new CSS property introduced in web-app/src is checked against the Baseline-widely-available rule of the design skill
before commit, also when it lands as a review fix.
