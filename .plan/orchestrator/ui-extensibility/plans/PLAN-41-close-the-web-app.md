# PLAN-41: Close the web app — the labels, the view defects and the hygiene the epic left in code and tests (a final plan of the epic)

epic: ui-extensibility
workstream: WS-05

> Staged plan spec — one shippable unit of work, ready for `/land-spec` hand-off (`.claude/skills/land-spec/SKILL.md`).
> Lives at `plans/PLAN-41-close-the-web-app.md` and is queued as one row file, `queue/PLAN-41.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> There is no outline phase and no owner gate in the run: every owner's choice is settled under "Owner's Choices".

## Objective

The epic is near its close. Its landings left a short list of defects in the web app, the mock, the end-to-end tests and the
scripts that no plan was left to take: the served labels that do not reach the generated forms and the state words of the
list rows, five view defects found by the screenshot critiques, and a few comments that state unsourced behavior. The operator's
word (2026-12-21, at `handle-open`): collect every open aspect and move it into one or two final plans that prepare the
closing. This plan is the code and tests half; its sibling PLAN-40 is the documents half. Both run before PLAN-22, the last
plan of the epic.

Every change to the look or the interaction of the web app goes through `/audit-notary-design` with its screenshot critique.
The owner's choices inside the deliverables are settled below.

## Deliverables

1. **The served labels reach the generated forms and the row state words.** The server serves the words for the values of a
   category (the labels of kept enums and the state words of each document type, PLAN-06); two readers still print the raw
   id or a catalogue key. `forms/SchemaField.svelte:126` labels a kept enum by `optionOf(...)` from message keys with
   `forms/texts.ts:60-68` falling back to the raw member, and `DocumentListColumn.svelte:194` prints
   `$t('workflow.'+entry.state)`. After this deliverable the generated form shows the served label of a kept enum in the
   user's language (the raw member only when the server serves none), the row of a document list shows the served state
   word, and the read views and conflict lines that print the same values do likewise; a test fails when a served label is
   not shown and when a state the catalogue has no key for appears as a key.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, plan-marshall:ref-code-quality
   - Persona: implementer
2. **Five view defects the critiques found.** (a) The header "Reference" of a five-column report preview, and a short
   capital word such as `MISSED`, break inside the word at 320 and 390 px: the cell floor of
   `forms/RenderedHtml.svelte:131-135` (`min-inline-size: calc(7ch + var(--space-2))`, in `ch`, and capitals are wider) keeps a
   nine-character header and a short capital word whole. (b) The focus ring of the first list column is clipped:
   `templates/TriagePage.svelte:209-215` gives the list column room at its end only, and the first list column has none at its
   start. (c) Each schema table has its own add label and row names (`DataTable.svelte` offers `addLabel` and `rowName`,
   `forms/TableField.svelte` passes neither), in the wording "an add act per table that names the thing it adds" (Owner's Choices, 2),
   and the end-to-end lines that look the button up by name follow. (d) The note
   "Not formatted" repeats once per section of the report preview: it is said once per preview. (e) The zone sentence
   (`form.date.zone`) is appended to the hint of every non-`date` field (`forms/DateTimeField.svelte:72`): it is said once per
   form (Owner's Choices, 3). Each fix has a unit test and a capture at 320 and 390 px and in the dark theme, recorded in
   `doc/development/screenshot-critique.adoc`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-dev-frontend:jest-testing
   - Persona: implementer
3. **A few comments are sourced and one helper is used.** The three comments in shell scripts that state external behavior
   as "observed" (`web-mock/scripts/start-menu.sh:74-76`, `web-app/scripts/dev-server.sh:30-33` and `:104-107`) cite the
   documentation they were checked against or drop the claim (AGENTS.md); the header comment of
   `web-app/src/lib/components/shortcuts.ts:11` says that a key which completes a sequence is handled by the global scope
   although a sheet scope is above it; `forms/CatalogPicker.svelte` builds the descriptor of an entry with the one
   `tagDescriptor` of `directory/directory.ts`, not with a copy of it.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
4. **One tag piece for persons and documents: one filter shape, one set of helpers, the descriptor on every chip, one set of refusal keys, no duplicate tag.** After PLAN-08 lands, the two sets of tag code it and PLAN-07 built are reconciled. Today the api types declare an interface TagFilter and directory/directory.ts a type TagFilter of three string arrays; catalogs/tags.ts holds helpers (tagCatalogsFor, appliesTo, heldTag, offeredTags, filterTagOptions) beside directory.ts personTagCatalogs, describeHeld and optionsOf; there are two TagFilter components (components/TagFilter.svelte for documents, views/directory/TagFilter.svelte for persons); a document tag chip carries no icon or colour while a person's does; the refusal texts exist twice (form.tag.error.* and form.error.tag-*); the mock filter is a class for documents and inline code for persons. The deliverable makes each one thing, moves the shared piece out of views/directory/ into a neutral place with neutral message keys, and adds a guard and a test in both callers (TagsEditor and TagField) so that a duplicate tag value does not reach the Combobox, which keys its chips by value. The German word for a tag is "Tag" (das Tag, die Tags), and the texts of PLAN-07 for persons ("Kennzeichnung") follow it (Owner's Choices, 1).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-dev-java:java-core, plan-marshall:ref-code-quality
   - Persona: implementer
5. **The app and the mock follow the rule that a missing category entry is refused.** The specification refuses a configuration without an entry for a module or document category (`configuration.adoc:266-268`, `:510-511`). The lede `configuration.categories.lede` and the help `category.configuration.audit-notary.field.categories.help` say in both languages that a category that is not listed is off; the component comment of `CategoryOverview.svelte:14` and `:28` and the test `configuration.test.ts:439` say the same; and the applied value of the mock (`admin-configuration.json`) lists five of the seven ids of its own enum, without `meeting-minutes` and `supplier-assessment`. The four texts say that a category is switched off by its mark, the applied value has an entry for every id of the enum, the two missing ones in the state the scenarios serve for them, and the overview and its test no longer rest on an unlisted category being off. The validation itself is not built here.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-dev-java:junit-core
   - Persona: implementer
6. **The accessibility and theming sweeps are clean.** This is the last deliverable, done after all the others. The project skill `/e2e-sweep-findings` reads the findings of the latest sweep run on `main` that covers its web code (its Steps 1 to 5 only: the branch, the pull request and the merge are those of `/land-spec`, not its Step 6), and each is fixed at its cause, not by an exclusion or a longer timeout; a fix that changes the look or the interaction goes through `/audit-notary-design`. The files a fix touches follow from the findings of that day and are listed in the pull request. The sweeps run on `main` only after a merge, so the branch shows a clean run of the sweep target, and the run on `main` is read after the merge (After the Merge).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer

## Standing Constraints

- **No dependency is added.** No change to `.github/project.yml` or to `release.current-version`. At most 100 files in a
  pull request; when the estimate passes it, the cut is after deliverable 5: deliverables 1 to 5 first, then deliverable 6 on
  a new branch from `origin/main`, one after the other and never stacked. Builds as `/land-spec` states, _Builds_; the npm
  commands run as written.
- **Design skill first** (`/audit-notary-design` with its lenses) before any `.svelte` or stylesheet edit; the screenshot
  critique runs for each changed view and is recorded in `doc/development/screenshot-critique.adoc`. No raw colour in a
  stylesheet; every visible text is a catalogue key in both languages.
- Every `/api/v1` request is a row of `rest-api.adoc` before a screen or the mock uses it; this plan adds none. A page sentence
  that a code change needs is left to PLAN-40.
- A person's tags are personal data: never in a log line, a commit message or an address the server logs.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Owner's Choices

Settled by the owner on 2026-12-22; the run does not ask again.

1. **The German word.** "Tag" (das Tag, die Tags) for persons as well as documents: every text that says "Kennzeichnung" for a
   tag of a person (the persons table, the filter, the profile, the refusals) says "Tag", and one set of keys serves both.
2. **The add label.** Each schema table has its own text that names the thing it adds ("Add recipient", "Empfänger
   hinzufügen", as "Add threat" does today). A table without its own text shows the pattern with its title ("Add row:
   Recipients", "Zeile hinzufügen: Empfänger").
3. **The zone sentence.** One line above the first field of a form that has at least one date-and-time field; each such field
   refers to it for a screen reader (`aria-describedby`), and no field repeats it.

## Done when

- A generated form shows the served label of a kept enum in the user's language and the document list shows the served state word; a unit test fails when either shows the raw id or a catalogue key.
- The header "Reference" of a five-column report preview and the word `MISSED` stay whole at 320 and 390 px, and a capture of each is recorded.
- The focus ring of the first list column is not clipped, and a test covers the ring of a row.
- Each schema table of the shipped categories has its own add label in both languages, a table without one shows the pattern with its title, a unit test covers both, and no end-to-end line looks up a button named "Add row".
- The note "Not formatted" appears once per report preview and the zone sentence once per form, above its first field, and each date-and-time field refers to it.
- Each of the three shell-script comments cites a source or is gone, and `shortcuts.ts` names the exception of a key that completes a sequence in its header comment.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the end-to-end target (`verify -Pe2e -pl web-e2e -am`) passes.
- The Sonar open-finding read at the head is `0`; a failed read is `unknown` and is not `0`.
- The web app declares one TagFilter shape and one set of tag-catalog helpers, a document tag chip shows the icon and colour of its entry as a person tag chip does, one set of refusal message keys serves persons and documents in both languages, no German message calls a tag "Kennzeichnung", the mock filters persons and documents with one TagFilter class, a duplicate tag value is dropped before it reaches the Combobox in both callers and a unit test of each fails without the guard, and the screenshot critique of a persons table and a document list with tag chips is recorded.
- No message in either language, no comment and no test of the configuration view says that a category that is not listed is off, and a web-mock test fails when the applied value of `admin-configuration.json` lacks an entry for an id of its `categories` enum.
- The sweep target (`verify -Pe2e-sweeps -pl web-e2e -am`) reports no finding at the head of the branch, and every finding of the latest sweep run on `main` is named in the pull request with its fix.

## After the Merge

Read the run of `e2e-sweeps.yml` on `main` that covers the merge commit (wait for it when it is queued or running) and put its
id, commit and `status` into the landing. A finding in it is named under Residue and is not fixed in this plan.

## Claim Labels

- OBSERVED: `forms/SchemaField.svelte:126` labels a kept enum by `optionOf(...)` and `forms/texts.ts:60-68` falls back to the
  raw member; `DocumentListColumn.svelte:194` prints `$t('workflow.'+entry.state)` (read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- OBSERVED: `DataTable.svelte` offers the props `addLabel` and `rowName` and `forms/TableField.svelte` passes neither
  (read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- OBSERVED: `templates/TriagePage.svelte:209-215` gives the list column `padding-inline-end` only; the second list column has
  `padding-inline-start` (read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- HYPOTHESIS: the row state words of `DocumentListColumn.svelte` are served for every document type of a category, as the
  state filter of the same component already reads them (`servedStates`; verify-at-outline).
  - verdict: unverifiable | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: Still an instruction to verify at the outline or by a render; the declared documents, web-app, web-mock and web-e2e files are unchanged between 07261135 and e3abcc8e
- HYPOTHESIS: the note "Not formatted" repeats once per section of the report preview, and the header "Reference" and the word
  `MISSED` break at 320 and 390 px (the findings F1 and F2 of the PLAN-24 critique, read from the body of #178 by an analysis leaf; verify-at-outline by a render).
  - verdict: unverifiable | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: Still an instruction to verify at the outline or by a render; the declared documents, web-app, web-mock and web-e2e files are unchanged between 07261135 and e3abcc8e

## Expected Surface

- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/texts.ts`
- OBSERVED: `web-app/src/lib/forms/RenderedHtml.svelte`
- OBSERVED: `web-app/src/lib/forms/TableField.svelte`
- OBSERVED: `web-app/src/lib/forms/DateTimeField.svelte`
- OBSERVED: `web-app/src/lib/forms/CatalogPicker.svelte`
- OBSERVED: `web-app/src/lib/templates/TriagePage.svelte`
- OBSERVED: `web-app/src/lib/components/shortcuts.ts`
- OBSERVED: `web-app/src/lib/views/documents/DocumentListColumn.svelte`
- OBSERVED: `web-app/scripts/dev-server.sh`
- OBSERVED: `web-mock/scripts/start-menu.sh`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- HYPOTHESIS: `web-app/src/lib/documents/display.ts` and the message files of `web-app/src/main/resources/META-INF/audit-notary/messages/` (verify-at-outline)
- OBSERVED: `web-app/src/lib/api/types.ts` [append]
- OBSERVED: `web-app/src/lib/api/client.ts` [append]
- OBSERVED: `web-app/src/lib/directory/directory.ts` [append]
- OBSERVED: `web-app/src/lib/catalogs/tags.ts` [append]
- OBSERVED: `web-app/src/lib/components/TagFilter.svelte` [append]
- OBSERVED: `web-app/src/lib/components/Combobox.svelte` [append]
- OBSERVED: `web-app/src/lib/forms/TagField.svelte` [append]
- OBSERVED: `web-app/src/lib/views/directory/TagsEditor.svelte` [append]
- OBSERVED: `web-app/src/lib/views/directory/TagFilter.svelte` [append]
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/TagFilter.java` [append]
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/MockEngine.java` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- OBSERVED: `web-app/src/lib/views/configuration/CategoryOverview.svelte`
- OBSERVED: `web-app/src/lib/views/configuration/configuration.test.ts`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/admin-configuration.json`

## Dependencies and Sequencing

- Depends on: PLAN-06, PLAN-07, PLAN-08
- Overlaps with: PLAN-08 (running; `SchemaField.svelte`, `DocumentListColumn.svelte`, the message files, `web-e2e/tests`) — sequenced after it lands. INV-01's proposals F1 and F2 (not staged) move the state helpers and the stage panels and change no served label, so deliverable 1 keeps its scope; they start from the state this plan leaves.
- Adjacent to: PLAN-40 (the documents half) and PLAN-22 (the last plan of the epic).

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-41-close-the-web-app.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
