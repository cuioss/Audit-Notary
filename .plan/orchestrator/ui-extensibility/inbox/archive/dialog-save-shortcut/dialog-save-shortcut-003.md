envelope_version=1
sender_type=plan
sender_id=dialog-save-shortcut
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-09T21:48:02Z

# Candidate lesson: declared read-only survey scope `doc/**/*.adoc` flagged as an unreconciled write-set

Source: Q-Gate finding c9437c (phase 4-plan, component plan-marshall:manage-tasks:qgate-mechanical-checks,
severity warning, resolution accepted).

## Observation

Deliverable 8 ("Document the save key and the discard question") declared the scope `doc/**/*.adoc`, which expands
to 54 files; 52 of them appear in no declared list of the deliverable. The `declared_scope_reconciliation` check raised
the {declared scope wide, write-set narrow} pair. The scope was a read-only agreement survey for the documentation
deliverable; the write-set was the named files, and a disagreement found outside them was to be reported, not edited.

## Resolution in run

Accepted as a deliberate documented exclusion.

## Possible rule

Same as sibling finding 462c01 (`.claude/skills/**/*.md`): a documentation deliverable that surveys the doc tree for
agreement should declare that survey in a form the mechanical check treats as read-only, or the check needs a
read-only marker, so the accept step is not needed on every documentation plan.
