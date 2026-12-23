envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:33:26Z

## Candidate lesson: absolute statements and UI help text were left contradicting the rule the plan decided

Source: PR #179 review (coderabbit), plan-17-administration-views. Signal: automatic review, remediated in run.

### What happened

Two fixed review findings flagged a sentence that the plan's own change had made untrue:

- 91978b - doc/use-cases/09-categories.adoc said the definition files change only in the editor, while the same page lets the category view edit the display descriptor in category.yaml. Fixed by naming the descriptor as the one exception.
- 0485c2 (outside-diff item of the review body) - the content-language help text in messages_en.properties and messages_de.properties still said a language needs an existing model variant, while the decided rule (fixed list en, de; SAMM falls back to the official original) no longer requires one. Fixed by TASK-14 in both message files.

### Candidate rule

When a plan narrows or extends a rule, check the sentences that state the rule absolutely ("only", "always", "requires") and the user-facing help texts of the affected settings in both message files, not only the specification pages. A help text is outside the diff of a documentation change, so the review sees it only as an outside-diff item.

### Where it applies

doc/use-cases/, doc/specification/, and web-app/src/main/resources/META-INF/audit-notary/messages/messages_{en,de}.properties.
