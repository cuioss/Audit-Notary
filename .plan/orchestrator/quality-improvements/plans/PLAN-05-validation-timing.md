# PLAN-05: Validation timing — a field's browser error shows after the person leaves it, then follows every input

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-05-validation-timing.md` and is queued as one row file, `queue/PLAN-05.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Settle design question 11 of the web-app UI audit of 2026-11-29 as the operator decided it (option 2, 2026-11-29): the
forms kit checks a field's value as the person types, so a format error shows from the first keystroke (half a
date-time already reads as "not a valid date"). After this plan a field's BROWSER error first shows when the person
leaves the field (blur); from then on the field is checked on every input, so the error goes as soon as the value is
right. The server's verdict (`422 VALIDATION`) behaves exactly as today. The audit row and the question are in
`.plan/orchestrator/quality-improvements/sources/ui-audit-2026-11-29.md` § Design questions, item 11; the decision is in
the epic's `## Decisions`.

## Deliverables

1. **Blur, then live, in the forms kit and its specification.**
   - `forms/SchemaForm.svelte:110` — `browser = $derived(validate(schema, value))` shows every browser error at once:
     keep a per-field set of LEFT places (filled by a `focusout` of the field) and show a browser error only at a place
     in that set; every place joins the set when the person attempts a transition, so `showMissing` and a refused
     transition still show everything.
   - `forms/RowEditor.svelte:79` — the row dialog uses `validateWith(...)` the same way: the same left-place rule
     inside the dialog, and "Apply changes" counts as leaving every field of the row.
   - `forms/SchemaForm.svelte:104` and `forms/RowEditor.svelte:51` — the existing `touched` list clears SERVER
     errors and keeps that meaning; the new set is separate.
   - The state the form reports with every change (`SchemaForm.svelte:22`, `errors`) reports the errors it SHOWS, as
     today; a caller that blocks on errors sees no change in what blocks, because browser errors never block a draft or
     a save.
   - `doc/specification/web-app.adoc` § Validation (`:291`) — state the timing: a browser error shows once the field was
     left, then follows every input; the server's verdict is unchanged. The design skill § 3 *Forms* gains the same
     sentence.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **The row dialog's first field is a control that can take focus** (a defect PLAN-01 left in the same file; folded in
   from its landing, 2026-12-03).
   - `forms/RowEditor.svelte:131` — `firstField` returns the first `input`, `select`, `textarea`, `button` or
     `[tabindex]` of the row's fields even when it is disabled or hidden, so the dialog's initial focus (UA-024, through
     `focusAfter`) can silently stay on the close button. Skip a control that is `disabled`, `hidden`, inert or inside
     an inert or hidden ancestor, and return `undefined` only when none is left.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Done when:
- A Vitest test beside `RowEditor` (`forms/table.test.ts`) shows that a row whose first control is disabled opens with
  the focus on the first control that can take it.
- A Vitest test in `forms/SchemaForm.test.ts` fails without the change: typing an invalid date-time into a field shows
  no error until the field loses focus; after that, correcting the value clears the error on the next input.
- A Vitest test shows that a refused transition shows every browser error, left or not.
- A Vitest test in `forms/table.test.ts` (or beside RowEditor) shows the same rule inside the row dialog.
- The quality gate passes (canonical commands of `CLAUDE.md`).
- The figures PLAN-10 left are read back after this change (the form kit is the cost it could not remove: opening and saving the
  configuration form, 46 % of the rights test): in a full web-app run the rights test of `views/configuration/configuration.test.ts`
  stays under 5 s and no test of the app takes more than 7.5 s; the pull request states both figures with the load average they ran
  under, and says so when the machine was not loaded beyond about 20.
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).
- The Sonar read is a number taken at the head, not a green job: when the composed manifest drops the Sonar step, the
  plan reads it with `sonar_rest search --project cuioss_Audit-Notary --pr {N}` before the merge (PLAN-02 merged with
  one open CRITICAL because the step was dropped).
- The red run of each Vitest test above is observed once against the base commit's sources (a named mechanism, never a
  bare `git stash`), or the pull request body says it was argued and not run (PLAN-02 merged with it argued only).

## Standing Constraints

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); the timing of an error is such a change.
- No new dependency (npm or Maven) without the owner's approval; no validator library (the Validation section forbids
  one).
- Every new or changed text is a catalogue key in both `messages_en.properties` and `messages_de.properties` (this plan
  expects none).
- No pull request changes more than 100 files (owner's rule).
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: `forms/SchemaForm.svelte:110` derives the browser errors from every change — read at
  `web-app/src/lib/forms/SchemaForm.svelte` § `let browser = $derived(validate(schema, value))`
- OBSERVED: `touched` only governs server errors — read at `web-app/src/lib/forms/SchemaForm.svelte` § `touched`
  (`:104`, `:168`) and `web-app/src/lib/forms/RowEditor.svelte` § `touched` (`:51`, `:109`)
- OBSERVED: the specification states the current timing — read at `doc/specification/web-app.adoc` § Validation
  ("the error of a field goes when the field changes, and the browser checks it again then")
- HYPOTHESIS: a `focusout` on the field wrapper in `forms/SchemaField.svelte` is enough to know which place was left,
  without a new prop on the components — confirm/refute at `web-app/src/lib/forms/SchemaField.svelte` § the field
  wrapper (verify-at-outline)
- HYPOTHESIS: PLAN-01 changed SchemaForm (UA-117) and SchemaField before this plan starts — confirm/refute at the
  plan's base commit (verify-at-outline)
- OBSERVED: `firstField` filters nothing — read at `web-app/src/lib/forms/RowEditor.svelte` § `firstField` (`:131-136`,
  re-read at `2a8f132`)
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit; a claim whose code moved is
  re-located, and one that no longer holds is named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/forms/SchemaForm.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/RowEditor.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.test.ts`
- OBSERVED: `web-app/src/lib/forms/table.test.ts`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: PLAN-01 (it changes `SchemaForm.svelte`, `SchemaField.svelte` and the design skill)
- Overlaps with: PLAN-01 (sequenced by the dependency). None with PLAN-02, PLAN-03 or PLAN-04: they use the forms kit
  but do not change these files, so PLAN-05 can run beside either view plan.
- Adjacent to: every view that embeds `SchemaForm` — they see the new timing and need no change of their own.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-05-validation-timing.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
