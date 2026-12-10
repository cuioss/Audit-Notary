envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:25Z

# Candidate lesson: same RowEditor "changed" defect raised by a second review bot

Source: review-bot finding 4ddfa3 (PR #131, coderabbitai, inline at `web-app/src/lib/forms/RowEditor.svelte:157`,
resolution fixed in 7b9f7a8). Duplicate of sourcery-ai finding def945.

## Observation

CodeRabbit independently reported that a restored row still opens the discard question because `touched` stays
nonempty, and asked to compare the draft with its normalized opening snapshot while keeping `touched` for validation
history.

## Fix applied in run

Same fix as def945: snapshot comparison with `jsonEqual`; a restored row closes at once, an edited one still asks.
Covered by a new table test.

## Note for classification

Two bots converging on the same line is a strong signal the defect class (dirty state from interaction history
instead of value comparison) is worth one lesson; this message and the def945 message describe one lesson, not two.
