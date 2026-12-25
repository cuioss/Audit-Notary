# PLAN-04: A combobox in the form kit; the person picker types ahead and lists teams first

epic: ui-extensibility
workstream: WS-04

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-04-combobox-person-picker.md` and is queued as one row file, `queue/PLAN-04.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "Selecting a user: I am not sure regarding your current implementation currently it is a fixed
list. I think it must be hierarchical list (teams first) to select. Or a nifty Combobox (to be preferred). Consider
this thoroughly and create a corresponding plan."

Today (`9a4ceb5`) every person field (`x-person` in a schema, and the further assessors of a new SAMM assessment) is
`web-app/src/lib/forms/PersonPicker.svelte`: a native `Select` over `GET /api/v1/directory/persons` (at most 100
entries, `truncated` when more matched), with a narrowing text field from 8 persons on or when truncated, the server
asked with `?q=` after 300 ms. The option text is "name, first team". The design skill decided this shape
(`.claude/skills/audit-notary-design/SKILL.md:60`: "The person picker is a `Select` with a field that narrows it, never
a `<datalist>`"); the owner's finding overrules it in favour of a combobox. No combobox exists in the kit.

After this plan the kit has a `Combobox` (single and multiple values, the WAI-ARIA combobox pattern, no dependency), and
the person picker is built on it: typing searches names and initials, the results are grouped by team, and with nothing
typed the list starts with the teams (the hierarchy of the team catalog), so a person is found either by name or by
going through the team.

## Deliverables

1. **`Combobox` in the kit** (`web-app/src/lib/components/`): an editable combobox with a listbox popup following the
   WAI-ARIA Authoring Practices' combobox pattern (the plan reads the pattern and cites it: roles, `aria-expanded`,
   `aria-controls`, `aria-activedescendant`, the keys — Down/Up, Enter to choose, Escape to close the popup and, on a
   second Escape, to clear; Home/End; Alt+Down to open). Options may be grouped (a group label, `role="group"`); an
   option may be a NARROWING option (it does not become the value; choosing it narrows the list, shown as a removable
   chip in the field; Backspace in an empty field removes it). A multiple-value mode holds the chosen values as
   removable chips (each chip a button with its own accessible name; PLAN-07 and PLAN-08 use this mode for tags). The
   result count is announced through the announcer (end states only, AUN-WEB-2 and the design skill), and a
   `ResolvedValue`-style mark shows a held value that is retired, former or unknown. Inside a dialog it follows the
   dialog contract (Escape closes the popup first, not the dialog). Its test lives in `components.test.ts` or beside
   it (the design skill's rule for a new component). No dependency.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, plan-marshall:ref-code-quality
   - Persona: implementer
2. **The person picker on `Combobox`.** `forms/PersonPicker.svelte` rebuilt: typing matches the name and the initials
   (case- and diacritics-insensitive); the results are grouped by team (the group label is the team's name with its
   parent path from the team catalog's `parent`, for example "Platform › Payments"); with nothing typed the popup lists
   the teams first, in hierarchy order, as narrowing options — choosing one lists its members (and the members of its
   sub-teams; the plan states which, and why); a person in several teams is listed once per team group (the plan
   decides whether once overall is clearer and records why). Each option shows the person's initials (`Avatar`) and
   the role in that team. Kept from today: the stored value is the pseudonym and is never shown (AUN-DP-5); unbound
   entries are marked "not yet bound"; former members are never offered and a held one shows "former"; an unknown
   pseudonym shows "unknown person"; a truncated list asks the server with `?q=` after the same pause. Every user of
   `PersonPicker` (every `x-person` field, the assessors of `views/samm/NewAssessmentSheet.svelte`) gets the new
   picker without a change of its own.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **The requests and the mock.** The team narrowing needs the members of a team from the server when the list is
   truncated: a `team` filter on `GET /api/v1/directory/persons` (a `PROVISIONAL` row of
   `doc/specification/rest-api.adoc`, added BEFORE the mock and the screen use it), and the person's `initials` in the
   person rows (`PROVISIONAL`, the library assigns them — libraries-iteration-2 PLAN-07 — until then the app derives
   them as `Avatar` does today). The mock (`web-mock`) answers both; its fixtures hold a team hierarchy of at least
   three levels and more than 100 persons in one scenario, so truncation and narrowing are exercised.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
4. **Tests.** Component tests of `Combobox` (the keys of the pattern, grouping, narrowing options, the multiple mode,
   the announcer, inside a dialog); the picker tests in `forms/pickers.test.ts` re-written for the new behaviour, the
   marks of today kept; an end-to-end check of picking a person by name and by team in a real browser, in the spec that
   already drives a person field; the a11y sweep covers the open popup (a `SHELL_VIEWS` row or the dialog table of
   `a11y-sweep.spec.js`, as the sweep's helpers require).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **Documentation and the design skill.** `.claude/skills/audit-notary-design/SKILL.md`: the decided line on the
   person picker replaced by the combobox (owner, 2026-12-08, this finding), the `Combobox` in the component
   vocabulary; `doc/concepts/visual-design.adoc` (the pickers); `doc/specification/web-app.adoc` AUN-WEB-4 (_The
   Pickers_: the person picker's behaviour); `web-app/README.adoc` (the kit table). An agreement read over `doc/`,
   `web-app/README.adoc` and `.claude/skills/` for any statement of the old shape.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Design skill first.** Load `/audit-notary-design` (with `svelte-core-bestpractices`, `modern-web-guidance` — its
  combobox, listbox and focus guidance — and `frontend-design` for the critique) before the first `.svelte` edit; the
  screenshot critique (1440/1024/390 px, light and dark, en and de, against the mock) runs for the picker open and
  closed, in a form and in a dialog.
- **Data protection:** the pseudonym is never shown (AUN-DP-5); a typed name is never written to a log line or put in
  an address the server logs beyond what `?q=` already does today (the plan reads how the server treats `q` and keeps
  it).
- Every visible text is a catalogue key in both `messages_en.properties` and `messages_de.properties`.
- Every statement about an external product cites the page it was read at (the WAI-ARIA Authoring Practices combobox
  pattern, MDN for the attributes); a claim the source does not carry is not made.
- No dependency (no combobox library); the owner's approval is required for any.
- At most 100 files per pull request; when the change exceeds it, stacked pull requests split by layer — the REST rows
  and the mock first, then the UI, the documentation and the skill separate (owner's rule of 2026-11-25). Builds
  through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; a pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The `Combobox` tests and the new picker tests fail at `9a4ceb5` (the behaviour is new) and pass at the head; the
  marks kept from today (unbound, former, unknown, pseudonym never shown) are tested and hold at the head.
- A person is picked by typing part of a name, by initials, and by choosing a team first, in the unit tests and in one
  end-to-end check.
- The REST rows exist (`PROVISIONAL`) before the mock and the picker use them; the mock's test covers them.
- `npm run lint`, `npm run check` and `npx vitest run --coverage` of `web-app` pass with the thresholds; the web-mock
  tests pass; the declared end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request
  says so.
- The design skill no longer states the select-plus-field shape; the documents of deliverable 5 agree.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `PersonPicker.svelte` narrows from `NARROW_FROM = 8` (line 42) and asks the server after
  `NARROW_DELAY_MS = 300` (line 44) when the list is `truncated` (line 58) — read at `9a4ceb5`.
- OBSERVED: `PersonSummary` is `{pseudonym, name, state, memberships}` (`web-app/src/lib/api/types.ts:829-834`); the
  person list carries at most 100 entries and `truncated` (`:836-839`); `GET /api/v1/directory/persons?q=<text>` is a row
  of `rest-api.adoc` (line 342).
- OBSERVED: the design skill decided the select-plus-field shape (`.claude/skills/audit-notary-design/SKILL.md:60`).
- OBSERVED: the mock's team catalog has a `parent` field (`web-mock/src/main/resources/scenarios/data/catalog-team-entries.json`,
  `catalog-schema-team.json`); the library's team entry has an optional `parent` for hierarchies
  (`git-document-repository` `doc/concepts/directory-and-catalogs.adoc` § Catalogs at `7a24435`).
- OBSERVED: `components/Avatar.svelte` derives the initials from the name (`initials` of `../format`, line 2) and is
  "Never a picture" (line 5) — read at `9a4ceb5`. The library's stored initials (libraries-iteration-2 PLAN-07) and a
  profile image are not used here.
- OBSERVED: the end-to-end specs that reach a person field are `samm-completion.spec.js`, `samm.spec.js`,
  `mobile.spec.js`, `csrf.spec.js` and `theme-readability.spec.js` (a search for the picker's texts at `9a4ceb5`); the
  plan picks the one that drives the assessors for the new check.
- Verify-first clause: the plan re-reads `PersonPicker.svelte`, its tests and its users at the base; the users that
  bypass `PersonPicker` (if any) are listed and moved onto it, or named in the pull request with the reason.

## Expected Surface

- HYPOTHESIS: `web-app/src/lib/components/Combobox.svelte` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-app/src/lib/components/components.test.ts`
- OBSERVED: `web-app/src/lib/forms/PersonPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/pickers.test.ts`
- OBSERVED: `web-app/src/lib/forms/services.ts`
- OBSERVED: `web-app/src/lib/forms/services.test.ts`
- OBSERVED: `web-app/src/lib/directory/directory.ts`
- OBSERVED: `web-app/src/lib/directory/directory.test.ts`
- OBSERVED: `web-app/src/lib/api/types.ts` [append]
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/api/client.test.ts`
- OBSERVED: `web-app/src/lib/components/Avatar.svelte`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/DirectoryAndCatalogsTest.java`
- OBSERVED: `web-e2e/tests/samm-completion.spec.js` [append]
- HYPOTHESIS: `web-e2e/tests/samm.spec.js`, `web-e2e/tests/mobile.spec.js`, `web-e2e/tests/csrf.spec.js`, `web-e2e/tests/theme-readability.spec.js` (verify-at-outline: only where a locator of the old select must change)
- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js` [append]
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-01 (`components.test.ts`, the design skill, `visual-design.adoc`, `web-app/README.adoc`,
  `web-app.adoc`) and PLAN-02/PLAN-03 (`rest-api.adoc`, `web-app.adoc`); the gate decides, the operator answers an
  overlap of two files or more.
- Adjacent to: `views/directory/MembershipsEditor.svelte` (team and role are `Select`s over catalogs) — NOT changed here;
  PLAN-05 decides the catalog pickers. libraries-iteration-2 PLAN-07 (initials) and the person-search requirement sent
  on 2026-12-08 — cited, not waited for.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-04-combobox-person-picker.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
