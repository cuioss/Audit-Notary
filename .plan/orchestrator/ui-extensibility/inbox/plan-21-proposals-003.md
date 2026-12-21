envelope_version=1
sender_type=plan
sender_id=plan-21-proposals
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T11:23:49Z

component=plan-marshall:manage-findings
category=anti-pattern
source_signal=script_failure_cluster
source_record=work log c3533b (x2), 2f35c4, 6ef3b9 - notation plan-marshall:manage-findings:manage-findings, failure_kind argparse_rejection

# Agents invent `query` and `--limit` on manage-findings

## Context

PLAN-21 logged four argparse rejections against `plan-marshall:manage-findings:manage-findings`:

- `qgate query` (twice, 3-outline, 20:22 and 22:18) - registered qgate verbs are add, clear, list, resolve, resolve-by-rule, resolve-evidenced.
- top-level `query` (6-finalize, 10:23) - registered verbs are add, assessment, bulk-resolve, field, get, ingest, list, promote, qgate, resolve, stamp-fix-commit, stamp-pr.
- `list --limit` (6-finalize, 10:26) - `list` declares no `--limit`.

## Observation

The `query` verb recurred in two phases and in two scopes (qgate and top level), which points to a workflow doc or an older contract that still names `query` rather than a one-off guess. Each rejection cost a retry but no wrong result.

## Proposed rule

Find and correct any workflow text that still names `manage-findings ... query`; agents use `list` (with `--resolution`/`--type` filters) and never pass `--limit` to `list`.
