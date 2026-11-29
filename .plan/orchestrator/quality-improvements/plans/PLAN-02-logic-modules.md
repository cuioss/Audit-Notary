# PLAN-02: Logic modules — locale formatting, save stamps, cross-tab state, deadlines, API errors and state idiom

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-02-logic-modules.md` and is queued as one row file, `queue/PLAN-02.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Fix the findings of the web-app UI audit of 2026-11-29 (taken at `81b5694`; `web-app/` unchanged up to `b540cbe`)
that live in the logic modules of `web-app/src/lib`: numbers, durations and lists in the locale, save stamps that say
the day, theme and language that follow across tabs and quick switches, legal deadlines that never overstate the time
left, a date-time field that refuses a time that does not exist, an API client that maps a failed body read, and state
classes that do not deep-proxy whole answers. Where a helper changes, its call sites change in the same act (named
below). The full audit rows are in `.plan/orchestrator/quality-improvements/sources/ui-audit-2026-11-29.md`.

## Deliverables

1. **Numbers, durations and lists in the locale; one sign-in verb pair.**
   - UA-074 `directory/directory.ts:87` — `toFixed` writes `1.5 KiB` in German, and counts are never grouped
     (`i18n/format.ts:122`): `Intl.NumberFormat` of the current locale for sizes and counts.
   - UA-076 `configuration/period.ts:76` — "1 year 6 months" without a list conjunction: `Intl.DurationFormat` where
     available (Baseline newly available 2025-03-04), otherwise `Intl.ListFormat`.
   - UA-067 `forms/PersonPicker.svelte:90` — separators and sentence glue built in code (also
     `views/documents/CategoryListColumn.svelte:54`, `views/documents/ReleaseFlow.svelte:275`,
     `forms/ReadValue.svelte:65`); German lists read "A, B, C". A `formatList` helper in `i18n/format.ts` on
     `Intl.ListFormat`, and catalogue keys with placeholders for the glue; change all four call sites.
   - UA-070 `messages_en.properties:37` — English mixes "Sign out" with "Log in" (German is consistent): one verb pair
     in English.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **Save stamps that say the day.**
   - UA-065 `documents/saveLabel.ts:25` — a draft from last Tuesday reads "Saved for you at 14:05" (also
     `views/documents/DocumentSheet.svelte:407`, `views/threats/ThreatModelSheet.svelte:505`,
     `views/incidents/IncidentSheet.svelte:522`, `views/threats/RecipeWizardSheet.svelte:195`): a `formatStamp` that
     gives the time for today and the date and time otherwise; use it at all five places.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
3. **Theme and language across tabs and quick switches.**
   - UA-075 `theme.ts:124` — a theme or language chosen in one tab leaves the other tabs unchanged until reload: a
     `storage` listener with cleanup for the theme key (`theme.ts`) and the language key (`i18n/index.ts`).
   - UA-077 `i18n/index.ts:184` — two quick language switches: the last answer wins, not the last choice; a request
     counter in `setLocale`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
4. **Deadlines and date-time entry.**
   - UA-078 `incidents/model.ts:231` — `Math.round` overstates the time left on a legal deadline: 1 h 30 reads "Due in
     2 hours", 60 h "Due in 3 days". Floor while the deadline is ahead (keep the overdue side as it is unless a test
     shows the same fault).
   - UA-079 `forms/dateTime.ts:37` — a local time in the DST gap returns `null` and `forms/DateTimeField.svelte:54`
     silently stores nothing; the zone is never stated. A field error for a non-existent time, and the zone in the
     hint (no Temporal: limited availability).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
5. **API body errors and state idiom in the logic modules.**
   - UA-083 `api/client.ts:1366` — the body read is outside the `try`: a stalled or dropped body yields a raw
     `DOMException` shown as unexpected instead of `TIMEOUT` / `NETWORK`. Read the body inside the same `try`.
   - UA-121 `configuration/editor.svelte.ts:38` — whole API answers are deep-proxied and `dirty` is recomputed with
     `JSON.stringify` on every read (also `categories/editor.svelte.ts:25`, `threats/wizard.svelte.ts:67`):
     `$state.raw` for answers, a `$derived` dirty.
   - UA-115 (logic part) `reports/chart.ts:112`, `reports/reports.ts:155` — `[...x].sort` / `.reverse` copies:
     `toSorted` / `toReversed` (Baseline widely available), after checking the TypeScript `lib` setting allows them.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Declined from the same source, not part of this plan: UA-085 (a caller `AbortSignal` in `api/client.ts:1344`;
correctness already holds through generation counters — epic decision of 2026-11-29).

Done when:
- Each finding above has a Vitest test that fails without its change (German and English for the locale cases; a DST
  gap date in a zone that has one; a stalled body for UA-083; two overlapping `setLocale` calls for UA-077).
- The quality gate passes (canonical commands of `CLAUDE.md`).
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).

## Standing Constraints

- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); the wording changes here are such changes.
- No new dependency (npm or Maven) without the owner's approval; no polyfill for `Intl.DurationFormat`.
- Every new or changed text is a catalogue key in both `messages_en.properties` and `messages_de.properties`.
- The app declares no browser-support target: a feature with limited Baseline availability is progressive enhancement
  with a fallback.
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

- OBSERVED: every file:line cited in the Deliverables was read at `b540cbe` and shows the code the audit describes —
  read at `web-app/src/lib/incidents/model.ts` § `Math.round(minutes / 60)`
- OBSERVED: theme and catalogue both persist in `localStorage` — read at `web-app/src/lib/theme.ts` § `localStorage`
  and `web-app/src/lib/i18n/index.ts` § `localStorage`
- HYPOTHESIS: the chosen language is persisted under a key a `storage` listener can watch — confirm/refute at
  `web-app/src/lib/i18n/index.ts` § `setLocale` (verify-at-outline)
- HYPOTHESIS: the call sites of UA-065 compute their own time label rather than calling `saveLabel` — confirm/refute at
  `web-app/src/lib/views/documents/DocumentSheet.svelte` § line 407 (verify-at-outline)
- HYPOTHESIS: the TypeScript `lib` setting allows `toSorted` — confirm/refute at `web-app/tsconfig.json` §
  `compilerOptions` (verify-at-outline)
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit; a finding whose code moved
  or no longer shows the defect is dropped and named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/directory/directory.ts`
- OBSERVED: `web-app/src/lib/i18n/format.ts`
- OBSERVED: `web-app/src/lib/i18n/index.ts`
- OBSERVED: `web-app/src/lib/configuration/period.ts`
- OBSERVED: `web-app/src/lib/configuration/editor.svelte.ts`
- OBSERVED: `web-app/src/lib/categories/editor.svelte.ts`
- OBSERVED: `web-app/src/lib/threats/wizard.svelte.ts`
- OBSERVED: `web-app/src/lib/theme.ts`
- OBSERVED: `web-app/src/lib/incidents/model.ts`
- OBSERVED: `web-app/src/lib/forms/dateTime.ts`
- OBSERVED: `web-app/src/lib/forms/DateTimeField.svelte`
- OBSERVED: `web-app/src/lib/forms/PersonPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/ReadValue.svelte`
- OBSERVED: `web-app/src/lib/documents/saveLabel.ts`
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/reports/chart.ts`
- OBSERVED: `web-app/src/lib/reports/reports.ts`
- OBSERVED: `web-app/src/lib/views/documents/CategoryListColumn.svelte`
- OBSERVED: `web-app/src/lib/views/documents/ReleaseFlow.svelte`
- OBSERVED: `web-app/src/lib/views/documents/DocumentSheet.svelte`
- OBSERVED: `web-app/src/lib/views/threats/ThreatModelSheet.svelte`
- OBSERVED: `web-app/src/lib/views/threats/RecipeWizardSheet.svelte`
- OBSERVED: `web-app/src/lib/views/incidents/IncidentSheet.svelte`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-01 (`forms/PersonPicker.svelte`, `forms/ReadValue.svelte`, both message catalogues); PLAN-03 and
  PLAN-04 at the call sites named above — both depend on this plan, so they never run beside it.
- Adjacent to: `views/directory/` and the views that show sizes and counts — they call the formatting helpers and need
  no change of their own.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-02-logic-modules.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
