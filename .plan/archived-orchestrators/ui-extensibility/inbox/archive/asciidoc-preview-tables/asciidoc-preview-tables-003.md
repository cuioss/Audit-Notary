envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:19Z

# Candidate lesson: column count above the int range made the preview fail (second bot, same defect)

- Source: review-bot finding 30eb51 (coderabbitai), PR #134, resolved `fixed` in-run (TASK-10)
- Signal: automated review (remediated in-run)
- Location: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java:203`

## What happened

`[cols=99999999999]` passed the type and byte-limit guards in `MockEngine.java:431-442`, then the conversion threw
`NumberFormatException`, so the handler could not return the documented preview. Before the change the same request
returned rendered text.

## Candidate rule

Same rule as sourcery finding b75d8a (inbox message asciidoc-preview-tables-001): bound numeric parsing and multiplier
accumulation, and use a defined fallback instead of letting the render fail. Two independent bots raising it is a
signal that the outer request guards (type, byte limit) were taken as covering inner parsing, which they do not.
