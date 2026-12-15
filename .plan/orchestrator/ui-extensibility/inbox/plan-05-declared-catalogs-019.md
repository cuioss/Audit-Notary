envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:06:54Z

component=plan-marshall:phase-6-finalize
category=bug
confidence=high
source=plan-retrospective (chat-history-analysis)

# Emit the {skill}/SKILL.md workflow notation when dispatching finalize steps

## Context

The finalize dispatcher passed `workflow: plan-marshall:automatic-review` (no path part). `resolve-workflow` rejected it with `workflow_not_found`, and the leaf fell back to `plan-marshall:automatic-review/SKILL.md` on its own initiative. The retrospective dispatch for this same plan used the same bare form (`workflow: plan-marshall:plan-retrospective`).

## Root cause

The dispatcher builds the workflow field from the step's skill notation, while the execution-context contract requires a bundle-prefixed path (`{bundle}:{skill}/SKILL.md` or a `workflow/` or `standards/` file).

## Proposed action

Have the finalize dispatcher emit `{bundle}:{skill}/SKILL.md` for skill-backed steps, or make `resolve-workflow` accept a bare `{bundle}:{skill}` as the SKILL.md body. Leaves should not have to repair the notation.

## Evidence

- aspect: chat_history_analysis: automatic-review hand-back "workflow: plan-marshall:automatic-review has no path part, so resolve-workflow rejected it with workflow_not_found"
- this retrospective dispatch: "workflow: plan-marshall:plan-retrospective"
