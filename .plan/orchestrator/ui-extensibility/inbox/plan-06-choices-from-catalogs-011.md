envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:30Z

## Candidate lesson: script failure plan-marshall:manage-findings:manage-findings

**Context:** The run tried to query findings by a verb the script does not have.

**What happened:** The call failed at least three times with exit code 2 (argparse rejection):
- 2026-12-20T11:43:20Z and 13:10:30Z: `manage-findings qgate query`. The valid `qgate` verbs are add, clear, list, resolve, resolve-by-rule and resolve-evidenced.
- 2026-12-21T09:27:09Z: top-level `manage-findings query`. The valid top-level verbs are add, assessment, bulk-resolve, field, get, ingest, list, promote, qgate, resolve, stamp-fix-commit and stamp-pr.

`manage-findings` has no `query` verb at either level. The same mistake was repeated across phases.

**For future plans:** Read findings with `list` (with `--type`, `--resolution`, `--phase` as needed) or `get`. If agents keep reaching for `query`, either add `query` as an accepted read-verb alias or make the workflow text that leads to it name `list` explicitly.
