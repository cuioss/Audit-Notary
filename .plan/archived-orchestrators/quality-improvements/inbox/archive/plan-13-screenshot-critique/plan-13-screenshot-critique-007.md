envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T22:24:19Z

# Candidate lesson: invented `query` verb on manage-findings (twice in one run)

**Source signal:** script-failure cluster `plan-marshall:manage-findings:manage-findings` (argparse_rejection).
**Component (suggested):** plan-marshall:manage-findings.

## Defect

Two callers in this run issued a `query` verb that manage-findings does not have, once at the top level and once
under the `qgate` noun. Both were argparse rejections (exit 2) that bypassed the script body.

## Evidence

- Work log 2026-12-06T20:27:38Z (c3533b), during the phase-3-outline dispatch: "`query` is not a registered verb for
  `plan-marshall:manage-findings:manage-findings qgate`: ['add', 'clear', 'list', 'resolve', 'resolve-by-rule',
  'resolve-evidenced']".
- Work log 21:49:34Z (ceaf40), after the automatic-review step: "`query` is not a registered verb for
  `plan-marshall:manage-findings:manage-findings`: ['add', 'assessment', 'field', 'get', 'ingest', 'list', 'promote',
  'qgate', 'resolve', 'stamp-fix-commit', 'stamp-pr']".

The orchestrator also reported a `manage-change-ledger query --worktree-sha` attempt; no record of it was found in the
plan's work, decision or script logs, so it is not part of this candidate.

## Corrective action

Read findings with `list` (top level, with `--type` / `--resolution` filters) and `qgate list`; never extrapolate a
`query` verb. A cheap structural guard: accept `query` as a documented read-verb alias of `list` on both surfaces, or
have the rejection message name `list` as the read verb so the next attempt is right.
