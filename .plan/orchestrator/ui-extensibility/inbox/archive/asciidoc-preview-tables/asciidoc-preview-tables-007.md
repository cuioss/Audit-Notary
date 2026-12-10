envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:50Z

# Candidate lesson: script-failure cluster on plan-marshall:automatic-review:review_completeness

- Source: `manage-logging signal-scan --plan-id asciidoc-preview-tables` (Signal 3), marker class `[ERROR] ... script_failure`
- Notation: `plan-marshall:automatic-review:review_completeness`
- Run-wide signal-scan totals: 5 notations, 6 `script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications (7 verification hand-backs excluded as prescribed)

## What is known

The finalize dispatcher characterised the Signal 3 failures of this run as mostly argparse / flag-shape rejections
(invented verb or flag, or `--plan-id` in the wrong position). The per-line text was not extracted here: the plan work
log is 2,580 entries (about 430 KB), manage-logging `read` has no level or marker filter, and the leaf had no content
search tool, so the exact rejected argv is in the plan work log under the `script_failure` lines for this notation.

## Candidate rule (to be confirmed by the orchestrator against the log)

Quote the subcommand and flag set for `review_completeness` from its canonical-invocation block or `--help` before
calling it; if the rejection recurs across plans, the calling workflow doc likely prescribes a non-canonical form and is
the fix site (see `pm-plugin-development:recipe-fix-argparse-rejection`).
