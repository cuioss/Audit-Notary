envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:41Z

# Candidate lesson: documented column limit was not applied to the inferred column count

- Source: review-bot finding a3adc9 (coderabbitai), PR #134, resolved `fixed` in-run (TASK-14 mock, TASK-16 web app twin, cases TASK-15)
- Signal: automated review (remediated in-run)
- Location: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java:213` and `web-app/src/lib/test/scenarioFetch.ts:195`

## What happened

`MAX_COLUMNS` was enforced on an explicit `cols` value only. Without `cols`, the count inferred from the first line
returned early and skipped the clamp: 1,001 `|x` cells produced one 1,001-cell row, while `cols=1001` produced rows of
1,000 and 1. The limit was documented as enforced, but one path to the value had no such mechanism, in both renderers.
This landed in the fix round for the earlier bound findings (001/003), so a second review round was needed.

## Candidate rule

When a fix introduces a bound, apply it at the single point where the value is final (after every source of the value:
explicit attribute, inferred default), not at one source of it, and test each source against the bound. When a change
claims a limit is enforced, verify the mechanism exists on every path.
