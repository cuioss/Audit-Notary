envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:16Z

# Candidate lesson: review bot caught several correctness defects in PR 81, fixed in-run (automatic-review)

Source: automatic-review signal. 15 pr-comment findings by coderabbitai on PR 81 were remediated in-run (resolution
fixed), across three review rounds. Fix tasks TASK-14 to TASK-20 plus a direct edit.

## Defects the bot caught that the plan's own tests missed

- `configuration/period.ts:84` (TASK-14): with `style: 'long'`, `Intl.DurationFormat` omits zero-valued units, so
  `P0D` rendered as an empty string and `ReadValue.svelte` (`period ?? text`) showed a blank. Fix: `*Display: 'always'`
  for each supplied unit, zero-period test on both formatter paths.
- `configuration/period.ts:89` (TASK-19): `Intl.DurationFormat` throws `RangeError` for years, months or weeks at or
  above 2^32; the schema accepts any digit count, and the throw inside `$derived` could break rendering. Fix: fall
  back to the unit-format path, with a test.
- `forms/DateTimeField.svelte` lines 50, 52, 56, 69 (TASK-15, TASK-20, direct edit): the skipped-time (DST gap) error
  state took four review rounds to get right: it outlived a value the parent replaced; it returned on an A-B-A
  sequence; it stayed for incomplete input because the reset sat behind the `badInput` guard; and a refused entry
  stayed visible when the replacement value read the same in the zone.
- `i18n/index.ts:236` (TASK-16): a queued `storage` event could restore an obsolete language; the request counter
  rejected old responses but not old notifications. Fix: read the current stored locale when the listener runs.
- `views/threats/RecipeWizardSheet.svelte:195` (TASK-17): the draft stamp had no reactive clock dependency, so it kept
  its time-only text after midnight. Fix: pass the shared minute clock to the stamp, `saveLabel` and sheet callers.
- `threats/wizard.test.ts:98` nitpick (TASK-18): both `open()` and `relocalise()` received the same recipe, so the
  test could not detect a broken language switch.

## Candidate rules

- For UI state that is derived from a parent-supplied value plus a local rejection marker, write the test matrix up
  front: replace value, replace with an equal-looking value, A-B-A, incomplete input. The DST-gap field needed four
  rounds because each fix covered one transition.
- "Check a guard's predicate against the scenario the guard exists for" (cited by the bot from the path
  instructions) was the root of two findings; it is worth making part of the implementation checklist.
- Tests for a transformation (relocalise, translate) must use inputs that differ before and after, or they pass
  when the transformation is a no-op.
- When adopting `Intl.DurationFormat`, cover zero values and the 2^32 range limit.
