envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:40:53Z

# Candidate lesson: outline cannot name test files whose assertions pin changed wording (Q-Gate 5-execute, 2d10e6)

Source: Q-Gate finding 2d10e6, phase 5-execute, rule scope_creep_warning (plan-marshall:phase-5-execute:scope_creep_check),
severity warning, resolution taken_into_account.

## Observation

The scope-creep check reported 14 files outside the 55 declared affected files. All 14 are existing `*.test.ts` files:
the six `formatString` helpers (operator decision 2026-11-29) plus forms/table, stepup/StepUpDialog,
views/configuration/configuration, views/directory/persons, views/incidents/release, views/samm/release,
views/samm/sheets and views/threats/release. Their assertions pinned wording or formats that D1 to D6 deliberately
changed. No production file was outside the declared set.

The resolution notes the cause: the outline could not name these files because `.svelte` and test content is outside
the architecture content search.

## Resolution in run

Taken into account after verification with `git diff --name-only main...HEAD`; 70 files in total, under the 100-file
PR limit.

## Candidate rule

When a deliverable changes user-visible wording or formats, the outline should derive the test files that assert the
old text (search for the old message keys or literal strings in tests) and declare them, or the inventory gap for
`.svelte` and test content should be closed so the outline can find them.
