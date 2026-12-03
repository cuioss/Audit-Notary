envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:33Z

# Candidate lesson: h1 read by text only, a hidden heading would pass (release.test.ts)

- Source signal: review-bot finding 6e0151 (coderabbit, PR #79, inline), resolution fixed by TASK-9 (commit 68c1a2aa)
- Component: audit-notary web-app tests
- Files: web-app/src/lib/views/samm/release.test.ts:62, also configuration.test.ts:115 and threats/lens.test.ts:148

## Defect

A role query for the h1 was replaced by a text assertion to save time. The role query excluded hidden headings; the text assertion does not, so a hidden h1 would pass. The same weakening appeared in two more files in the same change.

## Fix

TASK-9 added the visibility and accessible-name check on the selected heading in all three files.

## Possible rule

Same class as finding 4ef9b5: a speed-motivated query replacement must preserve visibility and accessible-name semantics of the role query it replaces. The defect repeated across three files, so the check should be applied as a sweep over every replacement in the change, not per file.
