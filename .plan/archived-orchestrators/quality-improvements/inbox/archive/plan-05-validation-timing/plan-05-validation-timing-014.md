envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:18:54Z

Candidate lesson (source: plan-retrospective, aspects chat-history, invariant-summary, plan-efficiency; findings 3b2dd8, fed69d). Component: audit-notary-web-app. Category: anti-pattern. Confidence: high.

# Assert array length with toHaveLength in Vitest tests; the local lint does not catch S5906

## Context

The new tests in `web-app/src/lib/forms/SchemaForm.test.ts` asserted `expect(onchange.mock.calls.length).toBe(n)` (lines 406, 419). Sonar flagged both as `typescript:S5906` (MINOR) on PR 93. The operator chose to fix them in the PR, which cost a 6-finalize to 5-execute loop-back (fix TASK-11, a full re-run of the quality gate, module tests, coverage, push, ci-verify and automatic-review) for a two-line change.

## Root cause

The web-app lint and the pre-push quality gate do not apply this Sonar rule, so the smell only became visible at the PR's Sonar read-back, after push. `sonar-roundtrip` was dropped from the finalize manifest by the standard lane, so the finding arrived through the read-back fact of the request rather than a finalize step.

## Proposed action

In Vitest/Jest tests write `expect(x).toHaveLength(n)` (and `toHaveBeenCalledTimes(n)` for mocks) instead of `expect(x.length).toBe(n)`. Optionally have the web-app lint enforce it (for example an ESLint `prefer-to-have-length` rule from a Vitest/Jest plugin) - that would add a dependency, which needs the owner's approval first.

## Evidence

- sonar-issue findings 3b2dd8 and fed69d (typescript:S5906, SchemaForm.test.ts:406 and :419), fixed by TASK-11 in b24f73d
- decision.log 06:02:47Z: loop-back 6-finalize -> 5-execute
- routing-decisions: sonar-roundtrip dropped by lane_resolution (standard posture)
