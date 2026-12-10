envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:47:54Z

# Candidate lesson: declared read-only survey scope `.claude/skills/**/*.md` flagged as an unreconciled write-set

Source: Q-Gate finding 462c01 (phase 4-plan, component plan-marshall:manage-tasks:qgate-mechanical-checks,
severity warning, resolution accepted).

## Observation

Deliverable 8 ("Document the save key and the discard question") declared the scope `.claude/skills/**/*.md`, which
expands to 5 files; only 1 of them sat in the deliverable's write-set. The `declared_scope_reconciliation` check
raised the {declared scope wide, write-set narrow} pair. The scope was intended as a read-only agreement survey: the
write-set was the named files, and the outline stated that a disagreement found outside them is reported, not edited.

## Resolution in run

Accepted as a deliberate documented exclusion.

## Possible rule

Either the outline should state a read-only survey scope in a form the mechanical check recognises as read-only (so it
does not count it against the write-set), or the check should accept an explicit read-only marker. Sibling of finding
c9437c (same deliverable, `doc/**/*.adoc`); both arose from one authoring habit.
