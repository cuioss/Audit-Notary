envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T22:23:59Z

# Candidate lesson: build-verdict reader cannot read the documented quality-gate command `verify -Ppre-commit`

**Source signal:** pre-push-quality-gate step (finalize), plan-13-screenshot-critique.
**Component (suggested):** plan-marshall:manage-status (freshness cross-check of build-ledger rows).

## Defect

`mark-step-done` for `pre-push-quality-gate` refused the build verdict after a successful `verify -Ppre-commit`
run: the freshness cross-check treated the `-Ppre-commit` row as unreadable because its row-scope parser only knows
the scope flags `-pl`, `--projects` and `--workspace` and has no reading for a `-P` profile flag. The refusal was
cleared only by a later plain canonical `verify` (whole-tree) row.

The consumer project's own CLAUDE.md names `verify -Ppre-commit` (canonical `quality-gate`) as THE quality-gate
command, so the documented gate command and the verdict reader disagree: following the documentation produces a row
the gate cannot use, and every such plan pays for an extra whole-tree build.

## Evidence

- Work log 2026-12-06T21:38:16Z (hash 85bc24): "build-verdict tie refused 'verify -Ppre-commit' rows as unreadable
  (unknown -P flag), cleared by a whole-tree canonical verify row."
- Work log 21:29:43Z to 21:38:05Z: four build-server jobs inside the one pre-push-quality-gate step; the step was
  re-fired at 21:52:34Z and again ran four builds.
- Orchestrator pointer (not re-verified in this step): `parse_row_scope` in `_freshness_crosscheck.py`.

## Corrective action

Teach the row-scope reader that a profile flag (`-P...`) carries no module scope, so a `-P` row with no `-pl` is read
as a whole-tree row (or at least as a readable one), instead of as unreadable. Add a test with the row
`verify -Ppre-commit`.
