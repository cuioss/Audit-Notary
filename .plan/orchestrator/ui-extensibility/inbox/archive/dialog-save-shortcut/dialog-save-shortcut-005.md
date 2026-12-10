envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:18Z

# Candidate lesson: "changed" tracked as "ever touched" asked to discard a row that was put back

Source: review-bot finding def945 (PR #131, sourcery-ai, inline at `web-app/src/lib/forms/RowEditor.svelte:158`,
resolution fixed in 7b9f7a8). The same defect was raised independently by coderabbitai as finding 4ddfa3.

## Observation

`RowEditor.changed()` returned true whenever any field was in `touched`. A person who edited a field and restored its
opening value was still asked to discard changes, although the draft matched the opening row.

## Fix applied in run

`changed()` compares the draft with a snapshot of the row taken when the editor opened (`jsonEqual`); `touched` stays
as the validation history only.

## Possible rule

A "has unsaved changes" state compares the current draft with a snapshot of the opening value; it is never derived
from an interaction history such as `touched` or "dirty" flags. The other editors of this PR (evidence, threat,
countermeasure) already compared against opening values, so the row editor was the odd one out.
