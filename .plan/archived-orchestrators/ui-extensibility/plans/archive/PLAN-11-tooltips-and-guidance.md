# PLAN-11: A tooltip in the kit, and tooltips where the app hides information — the maturity seal first

epic: ui-extensibility
workstream: WS-07

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-11-tooltips-and-guidance.md` and is queued as one row file, `queue/PLAN-11.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "In general we need a lot more tooltip / mouseover for user guidance:
`/samm/shop/2026-q4`: the maturity seal has no tooltips whatsoever. The information is there (table version), so you
have to use it."

Today (`9a4ceb5`) the kit has no tooltip component; a few places use the native `title` attribute (the collapsed rail,
`shell/NavRail.svelte:33`; the top bar's user, `shell/TopBar.svelte:78` — since PLAN-13 (#137, `31b463b`) the user is one link to the own entry and its native `title` is removed, so the name of the account link, hidden below 1024 px, has no hover text and is a place for the survey of deliverable 3). The maturity seal
(`components/MaturitySeal.svelte`) draws one lobe per practice as a link whose accessible name is
"abbreviation, label" (`:236`, `:249`); the stream scores, the target and the score of each practice are shown only in
the table view of the same sheet (`views/samm/AssessmentSheet.svelte:291-344`, the `samm.maturity.table` switch). A
pointer user sees two letters and a filled lobe; nothing tells them what the lobe means.

After this plan the kit has one accessible tooltip, the seal shows for each practice the figures of the table row on
hover and on focus, and the views are swept for other places where information is hidden behind an abbreviation, an
icon or a figure — with a sensible, not exhaustive, set of tooltips added.

## Deliverables

1. **`Tooltip` in the kit** (`web-app/src/lib/components/`). Shown on pointer hover and on keyboard focus of its
   trigger, dismissible with Escape without moving the focus, hoverable (the pointer may move onto it), persistent until
   the pointer or the focus leaves — WCAG 2.1 success criterion 1.4.13 _Content on Hover or Focus_ (the plan cites the
   understanding document it read). Its text is the trigger's description (`aria-describedby`), never its only name; on
   touch a tooltip never carries the only way to a piece of information (the information is reachable otherwise —
   the seal's table view, for example). Placement stays in the viewport at 390 px; it respects reduced motion; it lives
   in the kit's tokens. No dependency (no positioning library). Its tests in the kit's test file.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, plan-marshall:ref-code-quality
   - Persona: implementer
2. **The maturity seal explains itself.** Each lobe shows, in a tooltip, what the table row of that practice shows:
   the practice's name, its business function, the score of each stream (A, B) and of the practice, the target and its
   date where one is set, and the change since the earlier assessment where the sheet compares; the hub shows what its
   figure is (the overall score, the scale). The text is built from the same data the table uses (one function shared
   by both, so they cannot disagree) and is the lobe's description, beside its existing accessible name (WCAG 2.5.3,
   label in name, holds). The legend's swatches name their business function the same way.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The sweep and a sensible set.** The plan walks every lens in the scenario mock (both languages) and lists the
   places where information is hidden: abbreviations (practice codes, STRIDE letters), icon-only buttons and marks,
   status labels and chips whose meaning is not self-evident, figures without their unit or basis (score meters, chart
   points of `SeriesChart`, the Due lens's counts), truncated texts. For each it records keep, tooltip, or a visible
   text instead (a visible text wins where it fits — the design skill's copy rules). It adds tooltips for the rows marked
   so, prioritised by how often the place is used; the native `title` attributes are replaced by the kit's tooltip. The
   table of the sweep is in the pull request; the rows not done are named with the reason.
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
4. **Tests.** Kit tests for the tooltip (hover, focus, Escape, hoverable, description wiring, viewport placement);
   the seal's tooltip text against the table row for every practice of one assessment fixture (the shared function);
   one end-to-end check on `/samm/shop/2026-q4` that hovering and focusing a lobe shows its scores; the a11y sweep rows
   for an open tooltip.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **Documentation and the design skill.** `.claude/skills/audit-notary-design/SKILL.md` (the tooltip in the component
   vocabulary and the rule when a tooltip, when visible text), `doc/concepts/visual-design.adoc` (the tooltip; the seal's
   tooltips), `doc/specification/web-app.adoc` (the guidance requirement: hidden information has a tooltip or a visible
   text), `web-app/README.adoc` (the kit table).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Design skill first** (`/audit-notary-design` with `svelte-core-bestpractices`, `modern-web-guidance` — its tooltip
  and popover guidance — and `frontend-design`) before the first `.svelte` edit; the screenshot critique runs for the
  seal with a tooltip open, at 1440/1024/390 px, light and dark, en and de.
- Every tooltip text is a catalogue key in both `messages_en.properties` and `messages_de.properties`, or data in the
  user's language; German written, not translated.
- Every statement about an external standard cites the page it was read at (WCAG 2.1 SC 1.4.13 and 2.5.3, WAI-ARIA
  `tooltip` role and `aria-describedby`).
- "Do not overdo it" (the owner on the shortcuts, applied here too): a tooltip only where it adds information the
  trigger does not show.
- No dependency. At most 100 files per pull request; if the sweep's additions exceed it, a second pull request carries
  them after the kit and the seal. Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; a pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The kit's tooltip tests and the seal's tests fail at `9a4ceb5` (no tooltip exists) and pass at the head; the
  end-to-end check passes at the head.
- On `/samm/shop/2026-q4` every lobe of the seal shows its practice's scores on hover and on focus, matching the table
  view (shared function, tested).
- The sweep table is in the pull request; no native `title` attribute remains where the kit's tooltip now serves.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) pass; the declared end-to-end subset passes;
  the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: no file under `web-app/src/lib` names a tooltip; `title` attributes are used in `NavRail.svelte:33` and
  `TopBar.svelte:78` (read at `9a4ceb5`). Re-grounded 2026-12-11: the `TopBar.svelte` use is gone since PLAN-13 (`31b463b`,
  `title` removed from the account link); the rail's use stands.
  - verdict: contradicted | checked_at: 31b463b | by: ui-extensibility/analyze | rescoped: yes | evidence: TopBar.svelte at 31b463b:82-96 draws the user as a Link with aria-label and no title attribute; the NavRail.svelte:33 use is not touched. The spec text was corrected in the same act.
- OBSERVED: `MaturitySeal.svelte` gives each lobe the accessible name `` `${practice.shortName}, ${practice.label}` ``
  (`:236`, `:249`) and has no description; `AssessmentSheet.svelte` switches between the seal and a table
  (`:45`, `:266-270`) and draws the table at `:291-344`.
- HYPOTHESIS: `SeriesChart.svelte` points and `ScoreMeter.svelte` carry no explanation of their figure — confirm in the
  sweep (verify-at-outline).
- Verify-first clause: the plan re-reads the seal, the sheet and the kit at its base; a tooltip added meanwhile is
  reused, not duplicated.

## Expected Surface

- HYPOTHESIS: `web-app/src/lib/components/Tooltip.svelte` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-app/src/lib/components/components.test.ts`
- OBSERVED: `web-app/src/lib/components/MaturitySeal.svelte`
- OBSERVED: `web-app/src/lib/components/charts.test.ts`
- OBSERVED: `web-app/src/lib/views/samm/AssessmentSheet.svelte`
- OBSERVED: `web-app/src/lib/samm/scores.ts`
- OBSERVED: `web-app/src/lib/views/samm/sheets.test.ts`
- OBSERVED: `web-app/src/lib/shell/NavRail.svelte`
- OBSERVED: `web-app/src/lib/shell/TopBar.svelte`
- HYPOTHESIS: `web-app/src/lib/components/SeriesChart.svelte`, `web-app/src/lib/components/ScoreMeter.svelte`, `web-app/src/lib/views/` (verify-at-outline: the places the sweep marks)
- OBSERVED: `web-app/src/styles/tokens.css` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-e2e/tests/samm.spec.js` [append]
- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js` [append]
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `web-app/README.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-04 (`components.test.ts`, the design skill, `visual-design.adoc`, `web-app/README.adoc`),
  PLAN-13 (`TopBar.svelte`), PLAN-01 (docs) — the gate pairs by surface; the operator answers an overlap of two files
  or more.
- Adjacent to: PLAN-03 (the rail's tooltips from configured content use this component).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-11-tooltips-and-guidance.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
