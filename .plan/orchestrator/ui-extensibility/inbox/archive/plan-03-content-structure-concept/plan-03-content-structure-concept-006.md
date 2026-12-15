envelope_version=1
sender_type=plan
sender_id=plan-03-content-structure-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:55:56Z

# The coderabbit done-rule passes on an earlier review, but this project requires a review of the merged head

## Observation

AGENTS.md of Audit-Notary (Git Workflow, item 6) allows the plan to hand the pull request to the merge queue only when `coderabbit` has reviewed the head that is merged, read at the provider. It states that an earlier reviewed head is no exemption. The plan-marshall done-rule for coderabbit (`review_complete_after_handling`) counts an earlier review as participation, so the predicate passed while the project rule was not met. The operator had to decide to merge.

## Effect

The automated gate would have merged against a binding project rule. Only the operator's check caught it.

## Suggested direction

Allow a project to require that the review covers the merged head: a per-bot or per-project setting that makes the done-rule compare the bot's latest reviewed commit with the head being merged. When it does not match, the run should stop and report instead of passing.

## Source

plan-03-content-structure-concept, phase 6-finalize (automatic-review and merge gate, PR #164).
