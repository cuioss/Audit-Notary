envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:26Z

## Candidate lesson: hand lists and literal labels in tests were missed until the Q-Gate swept them

Source signal: Q-Gate findings, phases 3-outline and 4-plan (plan tags-on-persons), scope_criterion_validator under_coverage, all taken into account.

Records:
- bda899 (3-outline, error): deliverable 1 adds the catalog skill and claimed every hand list of the declared catalogs was in it; a content search found web-app/src/lib/catalogs/catalogs.test.ts:98-111 asserting the exact declared order of twelve catalogs, plus the same hand list in web-e2e/tests/catalogs.spec.js.
- ee9efe (4-plan): renaming the account link (Your profile to Your entry) left four tests asserting the old name: shell.test.ts, login.spec.js, access.spec.js, navigation.spec.js. Coverage note in the finding: .properties message catalogues are outside the architecture inventory, so message-key consumers could not be swept.

What happened: the outline author enumerated the hand lists and label consumers from memory; the validator found the rest with a content search. Both were fixed before execution, so the cost was a re-outline / re-plan round each.

Possible corrective direction: when a deliverable extends an enumerated list or renames user-visible text, run the content search for one literal of the list or the old text at outline time and declare every hit. Note the inventory gap for .properties files.
