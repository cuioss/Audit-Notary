envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:40:26Z

# Candidate lesson: outline under-covered callers of a signature change (Q-Gate 3-outline, 69037d)

Source: Q-Gate finding 69037d, phase 3-outline, validator scope_criterion_validator, resolution fixed.

## Observation

Deliverable 1 made the `locale` parameter of `formatString(template, params, locale)` required. Its success
criterion was "sizeParts and formatString have no caller without a locale". A content search for `formatString(`
returned 9 files, but the deliverable's affected files covered only 3 of them (i18n/format.ts, i18n/index.ts,
i18n/format.test.ts). Six test files define a local `t` helper as `formatString(en[key] ?? key, params)` without a
locale and were missing from the footprint:

- web-app/src/lib/categories/diff.test.ts
- web-app/src/lib/categories/problems.test.ts
- web-app/src/lib/configuration/diff.test.ts
- web-app/src/lib/configuration/expired.test.ts
- web-app/src/lib/configuration/model.test.ts
- web-app/src/lib/documents/words.test.ts

## Resolution in run

Fixed in commit 1dd6d6a (D1): all six helpers pass the locale; the content search finds the same 9 files, none
without a locale; the typecheck passes with the parameter required.

## Candidate rule

When a deliverable makes a parameter required (a breaking signature change), the outline must enumerate every caller
from a content search, including test helpers, into the deliverable's affected files. Do not rely on task prose to
cover callers the footprint omits.
