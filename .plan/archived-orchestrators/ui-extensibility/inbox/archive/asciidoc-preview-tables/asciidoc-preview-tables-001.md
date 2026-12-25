envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:04Z

# Candidate lesson: unbounded numeric parse of AsciiDoc `cols` throws out of the preview renderer

- Source: review-bot finding b75d8a (sourcery-ai), PR #134, resolved `fixed` in-run (TASK-10)
- Signal: automated review (remediated in-run)
- Location: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java:203` (also 207-208)

## What happened

The new table support parsed the `cols` column count and its multipliers with `Integer.parseInt` without bounds.
A value above the `int` range raised `NumberFormatException` out of `AsciiDocPreview.render`, so the mock answered
`500 MOCK_FAULT` instead of a preview. Before the change the same request rendered as text: a regression introduced by
the feature.

## Candidate rule

A renderer that parses numbers out of user-authored markup bounds the parse (length/range check or clamped
accumulation) and has a defined fallback, so no input can throw out of `render`. Cover the out-of-range value in a test.

Note: the same defect was raised independently by coderabbitai (finding 30eb51).
