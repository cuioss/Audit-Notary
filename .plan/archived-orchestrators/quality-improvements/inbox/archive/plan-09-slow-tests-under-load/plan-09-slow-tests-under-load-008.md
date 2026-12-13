envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:03:41Z

# Candidate lesson: raw tr counts also count hidden rows (lens.test.ts, sheet.test.ts)

- Source signal: review-bot finding d2a299 (coderabbit, PR #79, inline), resolution fixed by TASK-9 (commit 68c1a2aa)
- Component: audit-notary web-app tests
- Files: web-app/src/lib/views/threats/lens.test.ts:159, threats/sheet.test.ts:194

## Defect

A role-based row count was replaced by a raw count of tr elements for speed. If one threat row became hidden, the DOM would still contain ten tr elements and the assertion would pass, while the role-based count would return nine and fail. The mitigation count had the same gap.

## Fix

TASK-9 counts only rows that are not hidden, in both files.

## Possible rule

Same class as findings 4ef9b5 and 6e0151 (three findings from one review, one root cause): when a plan's goal is making tests cheaper, add an explicit "no weaker assertion" check to the task - every replaced role query keeps visibility and accessible-name filtering. The review bot caught all three; the plan's own verification did not.
