# PLAN-08: Tags on documents — the tag field of the form kit, chips in the lists, filters and search

epic: ui-extensibility
workstream: WS-05

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-08-tags-on-documents.md` and is queued as one row file, `queue/PLAN-08.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "Tags are to be maintained / maintainable by the UI as well and added / removed / filtered on
the components." The libraries add tags on documents (`libraries-iteration-2` PLAN-20 of
`cuioss/git-document-repository`: a schema field of format `gdr-tag` holds tag references, checked on every save; one
library index entry per document with its tags; `find(DocumentQuery)` with `TagCriteria`). PLAN-02's concept states how
the application uses them (read it first, as merged).

After this plan a schema field of format `gdr-tag` renders as a tag field (PLAN-04's `Combobox`, multiple mode, single
for a `one` catalog), the document lists of the generic documents lens and of the content lenses show tags as chips and
filter by them, the search finds documents by tag, and the word "tag" in the UI means these tags only (a Git version is
called a version).

## Deliverables

1. **The requests and the mock.** The rows PLAN-02 wrote: tags in the document list rows of the generic documents lens
   and of the lens lists (threat models, incidents, ISMS documents and risks), the tag filter of those lists and of
   `GET /api/v1/search`, the refusals of a save (an unknown tag, a catalog that does not apply to documents, a second
   tag of a `one` catalog, a newly assigned retired tag — a field error naming the field path). The mock gets a tag
   catalog that applies to documents, a `gdr-tag` field in the document category's schema and in one module's category
   (the plan picks it and says why), fixture documents with tags, and the filtered answers.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
2. **The tag field in the form kit.** A rule in `forms/schema.ts` (the ordered rules of AUN-WEB-4) maps a field of
   format `gdr-tag` (a string or an array of strings) to a tag field built on `Combobox`: the tag catalogs that apply
   to documents, their descriptors, retired tags held but not offered, the cardinality kept; `forms/validate.ts` and the
   field errors show the four refusals at the field. AUN-WEB-4's component table gets the row.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **Chips, filters and search.** The document lists (`views/documents/DocumentListColumn.svelte` and the lens lists the
   plan finds — `views/isms/DocumentsColumn.svelte`, `views/isms/RiskListColumn.svelte`, the threat-model and incident
   lists) show a document's tags as chips with the descriptor and filter by tags (all of / any of / none of, as PLAN-02
   presents them) in their filter disclosure; the filter is announced like the existing ones; the command palette's
   document search takes a tag (as PLAN-02 specifies the query).
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
4. **The vocabulary.** Every UI text that says "tag" for a Git version is reworded to "version" (at `9a4ceb5`:
   `sheet.tag`, `release.record.since`, `release.check.freeze`, `release.done.*`, `documents.release.*`,
   `reports.risk.asof*` in `messages_en.properties`, and their German counterparts), and the design skill's description
   of `Chip` ("tags, pseudonyms, blob ids") says "versions"; texts only — query names and stored values are unchanged
   unless PLAN-02's concept says otherwise.
   - Skills: pm-documents:ref-documentation
   - Persona: implementer
5. **Tests and documentation.** Component tests of the tag field (the four refusals, retired held, cardinality one),
   list and filter tests, a search test; `web-e2e` checks for tagging a document and filtering a list; the sweep rows
   for the changed views; `doc/specification/web-app.adoc` (AUN-WEB-4 row; the tag filter requirement PLAN-02 added, now
   served by the mock), `doc/use-cases/02-documents.adoc`, `doc/concepts/visual-design.adoc` (lists and filters),
   `web-app/README.adoc`; the agreement read for the vocabulary over `doc/` and `.claude/skills/`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: module-tester

## Standing Constraints

- **PLAN-02's concept is the authority**; the library's decisions (libraries-iteration-2 PLAN-18 D1 to D9, PLAN-20)
  are applied, not re-asked.
- **Design skill first** (`/audit-notary-design` with its lenses) before any `.svelte` edit; the screenshot critique
  runs for the tag field, a list with chips and an open filter, at the three widths, both themes and both languages.
- Every visible text is a catalogue key in both languages; tag names and descriptions come from the catalog.
- Every `/api/v1` request is a row of `rest-api.adoc` before the mock or the screen uses it.
- No dependency. **Size:** likely more than 100 files — stacked pull requests by layer: REST rows and mock first, then
  the form kit and the lists, then the documentation and the skill (owner's rule of 2026-11-25). Builds through the
  registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; each pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- A document is tagged and untagged in a form, a list filters "every document tagged `company:gip`", and the palette
  finds it by the tag — in tests and in the end-to-end checks.
- The four refusals show at the field; a retired tag stays on a document and is not offered.
- No UI text calls a Git version a tag (a search of both message catalogues finds none).
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the English catalogue says "tag" for a Git version in `sheet.tag`, `release.record.since`,
  `release.check.freeze`, `release.done.intro`, `release.done.body`, `documents.release.intro`,
  `documents.release.done.intro`, `documents.release.check.tag`, `reports.risk.lede`, `reports.risk.asof*`
  (`messages_en.properties` lines 123 to 1097 at `9a4ceb5`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: All message keys exist in messages_en.properties (sheet.tag:167 to reports.risk.asof*:1146-1155); the cited range drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `DocumentListColumn.svelte` filters by state (`WORKFLOW_STATES`) and title in a `Disclosure` (read by the
  decompose leaf at `9a4ceb5`); no list shows tags.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: DocumentListColumn.svelte:43 STATES = WORKFLOW_STATES, Disclosure :143, filters :150,53,64,155; no tags in the document views [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: libraries-iteration-2 PLAN-20 adds the `gdr-tag` format, one library index entry with tags and
  `find(DocumentQuery)` (`git-document-repository` `.plan/orchestrator/libraries-iteration-2/plans/PLAN-20-document-search-and-labels.md`
  at `7a24435`); not landed on 2026-12-08.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: Concerns a plan in the git-document-repository ledger; gdr-tag occurs in no code or mock [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- HYPOTHESIS: the threat-model and incident lists are `views/threats/ServiceColumn.svelte` / `ThreatModelsView.svelte`
  and `views/incidents/YearColumn.svelte` — confirm at outline (verify-at-outline).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: views/threats/ServiceColumn.svelte, ThreatModelsView.svelte and views/incidents/YearColumn.svelte exist [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- Verify-first clause: the plan re-grounds against PLAN-02's concept, PLAN-04's `Combobox`, PLAN-05's catalogs and
  PLAN-06's references before scoping, and records the state of libraries-iteration-2 PLAN-20.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan; PLAN-06 is not merged (WORKFLOW_STATES and THREAT_TREATMENTS still exist at types.ts:490,1256) [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]

## Expected Surface

- OBSERVED: `web-app/src/lib/forms/schema.ts`
- OBSERVED: `web-app/src/lib/forms/schema.test.ts`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/forms/validate.ts`
- HYPOTHESIS: `web-app/src/lib/forms/TagField.svelte` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-app/src/lib/views/documents/DocumentListColumn.svelte`
- OBSERVED: `web-app/src/lib/views/documents/lens.test.ts`
- OBSERVED: `web-app/src/lib/views/isms/DocumentsColumn.svelte`
- OBSERVED: `web-app/src/lib/views/isms/RiskListColumn.svelte`
- HYPOTHESIS: `web-app/src/lib/views/threats/ServiceColumn.svelte`, `web-app/src/lib/views/incidents/YearColumn.svelte` (verify-at-outline)
- OBSERVED: `web-app/src/lib/shell/CommandPalette.svelte`
- OBSERVED: `web-app/src/lib/shell/search.test.ts`
- OBSERVED: `web-app/src/lib/api/types.ts` [append]
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/`
- HYPOTHESIS: `web-e2e/tests/` (verify-at-outline: the documents and lens list specs)
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/use-cases/02-documents.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: PLAN-04, PLAN-05, PLAN-06
- Overlaps with: PLAN-06 (`DocumentListColumn.svelte`, `RiskListColumn.svelte`, the mock's schemas, messages) and
  PLAN-07 (`api/*`, messages, the mock, `visual-design.adoc`).
- Adjacent to: libraries-iteration-2 PLAN-20 (the library side; rows stay `PROVISIONAL` until it lands); the
  configurable content of WS-03 (its lists will carry the chips through the generic view).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-08-tags-on-documents.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
