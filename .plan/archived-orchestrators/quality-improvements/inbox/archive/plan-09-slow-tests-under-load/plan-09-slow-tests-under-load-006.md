envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:25Z

# Candidate lesson: cheaper heading query dropped the accessible-name check (configuration.test.ts)

- Source signal: review-bot finding 4ef9b5 (coderabbit, PR #79, inline), resolution fixed by TASK-9 (commit 68c1a2aa)
- Component: audit-notary web-app tests
- File: web-app/src/lib/views/configuration/configuration.test.ts:130

## Defect

To make the test cheaper, a whole-form named role query (getByRole heading, name "Web app") was replaced by a narrowed candidate query plus a text-content check. Text content does not check the accessible name: a heading such as h2 aria-label="Wrong" with text "Web app" would now pass. This broke the plan's own no-weaker-assertions requirement.

## Fix

Keep the narrowed candidates but assert their accessible names on them, without returning to whole-form role queries.

## Possible rule

When replacing a Testing Library role query with a cheaper scoped or DOM query for speed, keep every property the role query asserted: accessible name and visibility (role queries exclude hidden elements). Check each replacement against that list before committing.
