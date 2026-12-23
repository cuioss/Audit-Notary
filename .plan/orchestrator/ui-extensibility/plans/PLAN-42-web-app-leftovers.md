# PLAN-42: The leftovers of the web app, and the skills read what CI already measures (the last code plan of the epic)

epic: ui-extensibility
workstream: WS-05

> Staged plan spec — one shippable unit of work, ready for `/land-spec` hand-off (`.claude/skills/land-spec/SKILL.md`).
> Lives at `plans/PLAN-42-web-app-leftovers.md` and is queued as one row file, `queue/PLAN-42.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> There is no outline phase and no owner gate in the run: every owner's choice is settled under "Owner's Choices".

## Objective

PLAN-41 closed the web app of the epic and named what it left. The operator's word (2026-12-23, at `handle-open`): one small
plan takes it before PLAN-22. Two of the points hinder a person who works at a narrow width or with a screen reader; the
others are small gaps in the tags and in a few texts. The same plan changes three project skills, because the last run showed
two gaps in them: nobody reads the end-to-end tests that fail on `main`, and a documentation-only pull request cannot pass the
Sonar gate of `/land-spec` without a question to the operator.

Line references are read at `82b73a8d`. Every change to the look or the interaction goes through `/audit-notary-design` with
its screenshot critique.

## Deliverables

1. **A threat model fits a width of 320 px.** The sheet of a threat model scrolls the page sideways at 320 px (15 px in
   English, 22 to 24 px in German, also read-only and at a released version, `/threat-models/payment-api/checkout-flow`), and
   its release view by 9 px in German in a Linux browser. After this deliverable the page does not scroll sideways at 320 px
   in either language, in edit mode, read-only, at a version and in the release view. A wide table may scroll inside its own
   container, as the other tables of the kit do. A test in `mobile.spec.js` covers these cases beside the ones at 320 px that
   exist, and it is run in the Linux browser as `web-e2e/README.adoc` describes, because the widths of the fonts differ.
   - Skills: audit-notary-design, svelte-core-bestpractices, modern-web-guidance
   - Persona: implementer
2. **The Catalogs lens announces the entry, not its loading state.** An entry chosen in the lens is announced as "Entry
   Loading… opened": the chain takes the loading text as the title while the entry is read (`CatalogsView.svelte:392-398`),
   and the page announces a new level at once (`TriagePage.svelte:92-110`). After this deliverable the announcement is made
   once, when the entry is read, with its name; after a failed read it names the id. The crumb may still show the loading
   text. A unit test reads the live region for a slow read, a fast one and a failed one, and checks that nothing is
   announced twice. The run checks whether another lens passes a loading title to the same page and treats it alike.
   - Skills: audit-notary-design, svelte-core-bestpractices
   - Persona: implementer
3. **The tags have no gaps.** Four points: (a) `ConflictPanel.svelte:38-43` shows a tag as its plain reference; both sides of
   a conflict show the tags as `TagChips.svelte` does, a retired one marked. (b) A list whose tag catalogs cannot be read says
   nothing: `readTagCatalogs` (`catalogs/tagCatalogs.svelte.ts:23-30`) answers an empty list. The five columns that use it
   (`DocumentListColumn`, `YearColumn`, `DocumentsColumn`, `RiskListColumn`, `ServiceColumn`) keep their rows and show one
   quiet notice with "Try again" where the tag filter stands; the retry reads again, and a repeated failure is announced
   again. (c) The command palette misses a repeat read: opened, closed and opened again while the first read runs, it does not
   read again when that read fails (`CommandPalette.svelte:106-115`); an open palette reads again after such a failure, once
   per opening. (d) `tagBlockOf` and `appliesTo` (`catalogs/tags.ts:233,257`) are called by tests only: both and
   their tests go.
   - Skills: audit-notary-design, svelte-core-bestpractices
   - Persona: implementer
4. **Three texts say what the field does.** (a) The help of the issue lists in the generated forms says "separated by
   commas", although the form takes one entry per item: `category.isms.audit-report.field.findings.issues.help`,
   `category.isms.management-review.field.decisions.issues.help` and `category.isms.risk.field.issues.help`, in both message
   files. `threats.issues.hint` stays: `CountermeasureEditor.svelte:527-533` is one text field and takes commas. (b) The add
   acts of one sheet of a threat model use one form: "Add a threat" and "Add a countermeasure" stand beside "Add trust zone",
   "Add component" and "Add data flow"; the three get the article. (c) The severity of an audit finding has two German
   words, "Hauptabweichung" and "Nebenabweichung" from the server (`module-isms.json:32-33`) and "Schwerwiegend" and
   "Geringfügig" in the app's fallback (`messages_de.properties:1839-1840`); the fallback takes the served words.
   - Skills: audit-notary-design
   - Persona: implementer
5. **Three skills read what CI measures.** (a) `/land-spec`, _After the merge_: when the merged pull request changed
   `web-app`, `web-e2e` or `web-mock`, the run waits for the run of `e2e-sweeps.yml` at its merge commit, reads
   `sweep-result.json` of both artifacts, `e2e-sweeps-sweeps` and `e2e-sweeps-default`, and names both results in the landing.
   A failure its change caused is fixed in a further pull request before the landing is sent; another failure is named with
   its evidence. (b) `/e2e-sweep-findings` reads both artifacts and reports and fixes the failures of both; its verdict line
   says clean only when both passed. (c) `/release`, Step 0, stops when the result of either target is not `passed`, with the
   same rules for a missing run, a later web change and an `infrastructure_error`; a test that passed on its retry counts as
   flaky and does not stop the release. Where a step dispatches the workflow, it does so for both targets. (d) `/land-spec`,
   gate 5, takes one exception: when CI itself skipped `build / sonar-build` and every changed file of the pull request ends
   in `.adoc` or `.md`, the Sonar count is not owed, the merge may go on, and the landing says
   `sonar_open_new_issues=skipped, documentation only`. A failed or undecidable read stays `unknown` and blocks the merge, and
   every other gate and the required review stay as they are. (e) The pages that state the present rule follow:
   `doc/specification/testing.adoc:70-82`, `web-e2e/README.adoc` (_The sweeps in CI_), `doc/development/README.adoc` and the
   sentence on the sweeps in `AGENTS.md`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- No dependency is added. No change to `.github/project.yml`, to `release.current-version` or to `release.next-version`.
  `.github/workflows/e2e-sweeps.yml` is not changed: the default job keeps `continue-on-error`.
- The run writes no release and dispatches no Release workflow; it edits the text of the release skill only.
- A sweep row, a pass or an assertion is never removed or weakened to make it green.
- The documents state the current rule and carry no history (PLAN-22 follows this plan).
- One pull request (well below 100 files). Builds and gates as `/land-spec` states; the default end-to-end target and the
  sweep target both run before the merge, because deliverables 1 to 3 change views that the sweeps visit.
- **Sonar:** this pull request changes sources, so its count is owed: `0` at the head, and `unknown` blocks.

## Owner's Choices

Settled; the run does not ask again.

1. **The scope** (operator, 2026-12-23): the residue of PLAN-41 is one small plan before PLAN-22, with nothing moved to the
   successor epic except the points under "Not in This Plan".
2. **The default end-to-end job** (operator, 2026-12-23): the skills read it and a release stops on a failure. The run on `main`
   does not turn red, and no pull-request check is added.
3. **Sonar at a documentation-only pull request** (operator, 2026-12-23): the exception of deliverable 5 (d), with both
   conditions, and no wider.
4. **Details set by this spec:** one announcement per entry; chips in the conflict view; one notice per list; the article in
   the add acts of the threat model; the served German severity words.

## Not in This Plan

- The state words of the SAMM lens: `GET /api/v1/categories/{category}/states` serves the document categories, and the
  workflow of SAMM is fixed in the application (`category-samm.adoc:279`), so the app's own words are the right ones.
- The English data-processing text of the own entry in a German interface: `informationText` is one string without a language
  (`rest-api.adoc:256`), so a second language is a change of that contract.
- The save validation of a missing category entry and the activation commit in the mock's history: the successor epic.

## Done when

- At 320 px `document.scrollingElement.scrollWidth` equals its `clientWidth` for the sheet of a threat model (edit, read-only,
  `?at=v1`) and its release view, in English and German, in the Linux browser; the test in `mobile.spec.js` asserts it.
- A unit test asserts that the live region holds the entry's name after a slow and after a fast read, the id after a failed
  one, and the loading text in none of them.
- A test of `ConflictPanel` shows the name of a tag on both sides; a test per column shows the notice, the retry and the rows
  that stay; a test of the palette shows the second read after a read that failed while it was closed and opened again.
- `git grep -n -E 'tagBlockOf|export function appliesTo' -- web-app/src` returns nothing.
- The three help texts name no comma in either language, and the add acts of a threat model all carry the article.
- The German severity words of an audit finding agree between `module-isms.json` and `messages_de.properties`.
- `.claude/skills/land-spec/SKILL.md`, `.claude/skills/e2e-sweep-findings/SKILL.md` and `.claude/skills/release/SKILL.md`
  name the artifact `e2e-sweeps-default` as deliverable 5 states, and `testing.adoc` no longer says that neither reads it.
- `/land-spec` holds the exception with both of its conditions and the text of the landing key.
- The run of `e2e-sweeps.yml` at the merge commit is read by this run itself: both results are `passed`, or a failure is
  named with its cause.
- The Sonar open-finding read at the head is `0`; a failed read is `unknown` and is not `0`.

## Claim Labels

- OBSERVED: `CatalogsView.svelte:392-398` sets the loading text as the title of an entry that is not read, and
  `TriagePage.svelte:106` announces the level when no heading takes the focus — read at `82b73a8d`.
- OBSERVED: `tagBlockOf` has no caller outside `tags.ts` and `tags.test.ts`, and `appliesTo` none outside `tags.test.ts` — read at
  `82b73a8d`.
- OBSERVED: `readTagCatalogs` answers an empty list after a failed read, and five list columns use it — read at `82b73a8d`.
- OBSERVED: `/e2e-sweep-findings` and Step 0 of `/release` read `e2e-sweeps-sweeps` only, and `testing.adoc:82` says so; `/land-spec`
  names neither artifact — read at `82b73a8d`.
- OBSERVED: the widths of deliverable 1 are PLAN-41's measurements (landing message, Residue); they were not measured again
  for this spec, and the run measures them before its first edit.
- HYPOTHESIS: no other lens passes a loading title to `TriagePage`; the run checks it.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/threats/`
- OBSERVED: `web-app/src/lib/views/catalogs/`
- OBSERVED: `web-app/src/lib/views/documents/`
- OBSERVED: `web-app/src/lib/views/incidents/`
- OBSERVED: `web-app/src/lib/views/isms/`
- OBSERVED: `web-app/src/lib/templates/`
- OBSERVED: `web-app/src/lib/shell/`
- OBSERVED: `web-app/src/lib/catalogs/`
- OBSERVED: `web-app/src/lib/components/`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/`
- OBSERVED: `web-mock/src/main/resources/scenarios/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `.claude/skills/land-spec/SKILL.md`
- OBSERVED: `.claude/skills/e2e-sweep-findings/SKILL.md`
- OBSERVED: `.claude/skills/release/SKILL.md`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `AGENTS.md`

## Dependencies and Sequencing

- Depends on: PLAN-41
- Overlaps with: PLAN-22 (the documents of deliverable 5) — PLAN-22 runs after this plan.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-42-web-app-leftovers.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
