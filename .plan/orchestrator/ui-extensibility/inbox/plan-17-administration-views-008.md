envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:34:07Z

## Candidate lesson (unexamined): five more script-failure notations whose error lines were not read

Source: `manage-logging signal-scan` of plan-17-administration-views. Signal: script-failure clusters (6 notations, 9 `[ERROR] ... script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications).

### What is known

Besides review_completeness (sent as its own candidate), the scan named these five notations. Together they account for the other 8 of the 9 error lines:

- plan-marshall:manage-change-ledger:manage-change-ledger
- plan-marshall:manage-execution-manifest:manage-execution-manifest
- plan-marshall:manage-findings:manage-findings
- plan-marshall:manage-solution-outline:manage-solution-outline
- plan-marshall:manage-status:manage-status

### What is not known

The content of those 8 lines was not read during lessons capture. The work log has 2552 entries (about 418 KB), `manage-logging read` has no level filter, and no content-search tool was available in that step, so only the tail of the log (where the review_completeness line sits) was read. Whether these are argparse rejections (wrong verb or misplaced `--plan-id`), real script defects, or expected refusals is still open.

### Suggested pickup

Read the `[ERROR] ... script_failure` lines of the work log (archived with the plan) for these five notations, and classify each one: a caller's invocation error (candidate rule for the calling workflow) or a script defect (candidate for the framework).
