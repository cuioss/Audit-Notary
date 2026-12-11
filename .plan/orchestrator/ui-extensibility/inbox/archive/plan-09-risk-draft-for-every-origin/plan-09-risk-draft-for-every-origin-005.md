envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T17:08:31Z

## Context

Plan plan-09-risk-draft-for-every-origin, phase 6-finalize. Script-failure cluster from `manage-logging signal-scan` (10 `script_failure` markers over 5 notations). Four of the five are argparse rejections, that is a caller wrote a call the script's parser does not accept.

## What happened

- `plan-marshall:manage-findings:manage-findings query ...` (12:10:41Z): `query` is not a verb; the verbs are add, assessment, bulk-resolve, field, get, ingest, list, promote, qgate, resolve, stamp-fix-commit, stamp-pr. An invented verb.
- `manage-findings qgate list` without `--phase` (5 times, 17:06:12-16Z, right before the lessons-capture dispatch): the Signal Gate step sums Q-Gate findings over five phases but the calls omitted the required `--phase`. The per-phase loop in phase-6-finalize Step 3 item 4b should name `--phase` in its call form.
- `plan-marshall:manage-change-ledger:manage-change-ledger ... --plan-id ...` (14:46:31Z): rejected as an unrecognized argument at the router level (usage shows verbs worktree-sha, append, remap, classify-outcome, query). The per-deliverable commit step passed `--plan-id` where this script does not accept it.
- `plan-marshall:phase-6-finalize:ci_verify run` (15:36:37Z): rejected for the missing required `--wait-outcome`; the call succeeded with `--wait-outcome completed`. The ci-verify step text should carry the flag in its documented call.
- `plan-marshall:plan-marshall:phase_handshake` also failed once in this run; the cause line is outside the log windows read here. The run had two loop-back re-entries with handshake drift auto-overrides (12:40Z and 14:59Z), which is the likely context.

## Lesson candidate

Each rejection costs a retry and a script_failure marker, and the pattern repeats across plans: the workflow docs that callers follow do not carry the exact call form (required `--phase` on `qgate list`, `--wait-outcome` on `ci_verify run`, no `--plan-id` on `manage-change-ledger`). Fix the call forms in the step docs that issue these calls (phase-6-finalize Step 3 Signal Gate, ci-verify step, phase-5 per-deliverable commit) so the documented invocation is the accepted one.
