# PLAN-05: Declared catalogs — the catalog list from the server, the display descriptor, order, read-only catalogs

epic: ui-extensibility
workstream: WS-02

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-05-declared-catalogs.md` and is queued as one row file, `queue/PLAN-05.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

Implement the catalog half of PLAN-02's concept (read it first, as merged: `doc/concepts/choices-and-catalogs.adoc` or
wherever PLAN-02 put it, its requirements and its `PROVISIONAL` REST rows). Today (`9a4ceb5`) the web app knows exactly
five catalogs from a constant (`CATALOGS = ['team','role','service','system','external']`,
`web-app/src/lib/api/types.ts:155`), a catalog entry is `{id, name, retired}` in the pickers, and a catalog value is
shown by its name only. After this plan the catalogs come from the server with their descriptors, the Catalogs lens
lists and edits whatever is declared (read-only catalogs offer no edit), and every place that offers or shows a catalog
value uses the descriptor: the name in the user's language, the description as its tooltip, the icon, the colour, and
the declared order. Tag catalogs are catalogs like the others here; setting tags is WS-05.

## Deliverables

1. **The requests and the mock.** The rows PLAN-02 added (the catalog list with descriptors, read-only flag and `tag`
   block; the descriptor and order fields of the entries) are implemented in `web-mock` with fixtures: the five
   catalogs of today with descriptors, one read-only catalog, and one tag catalog (the owner's example: `company` with
   `gip`, `google`, `amazon`, applying to persons). A row that PLAN-02 left out but this plan needs is added to
   `doc/specification/rest-api.adoc` as `PROVISIONAL` BEFORE the mock uses it.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
2. **Catalogs from the server in the app.** `CATALOGS` and `isCatalog` give way to the declared list (`api/types.ts`,
   `api/client.ts`, `catalogs/catalogs.ts` with `isCatalog` and `refAddress`); the Catalogs lens
   (`views/catalogs/CatalogsView.svelte`, `CatalogListColumn.svelte`, `EntryListColumn.svelte`, `EntrySheet.svelte`)
   lists every declared catalog with its icon and description, keeps retire-never-delete, hides New, Edit and Retire on
   a read-only catalog (with the reason said, `Button disabledReason`), shows a tailorable module catalog read-only
   with "tailored in ‹module›'s configuration" and a link to the module's configuration view, or to the configuration
   page until PLAN-17's views exist (owner, 2026-12-09, decision (ac)), and edits an entry's descriptor fields where the
   catalog's schema allows them; a tag catalog shows its `applies-to` and `cardinality`.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **The descriptor wherever a catalog value is offered or shown.** `forms/CatalogPicker.svelte` offers the entries in
   their declared order with the name in the user's language, the icon and the description (as the option's hint or
   tooltip, per PLAN-02 and the design skill), and moves onto PLAN-04's `Combobox` where PLAN-02's concept says a
   catalog is large enough for it; `forms/ResolvedValue.svelte` (and every display of a catalog reference the plan finds
   — memberships, service owners, scope subjects) shows the same descriptor; the colour follows PLAN-02's mapping onto
   tokens (no raw colour in a stylesheet; `tokens.test.ts` covers any new token pair).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **Tests.** Unit and component tests for the list from the server (an unknown catalog in an address is not found),
   the read-only catalog, a tailorable module catalog shown read-only with its link, the declared order, the descriptor in the picker and in a resolved value, the language switch
   (en, de), a retired entry held and not offered; `web-e2e/tests/catalogs.spec.js` extended for a read-only and a tag
   catalog; the sweep rows for any new view state the design skill requires.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **Documentation.** `doc/concepts/visual-design.adoc` (the Catalogs lens), `web-app/README.adoc`, and the REST rows'
   status where this plan implements them in the mock; an agreement read for any page that still says five fixed
   catalogs.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
6. The register shows the data-classes of a service as references, as AUN-DIR-5 and the service catalog state them (residue of PLAN-02's landing, layer 3 major, re-read at f1013f4)

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup, after PLAN-18):** two things the pages now say that this plan must not lock in. The edit right of the catalogs still reads `right.repository === 'directory'` (`catalogs.ts:20,41`), which the pages call the right of the bootstrap and the mock; it becomes `administer-catalogs` on the element `catalogs` once ADR-0008 is built (`rest-api.adoc:6190-6196`, `directory.adoc:104-105`), so keep the check as it is and do not hard-code the repository name anew. The reference form `catalogs/<catalog>/<id>` is written in AUN-DP-2 (`data-protection.adoc:64-84`) and waits for library R7; the interim form stays `<catalog>:<id>`.
- **PLAN-02's concept is the authority.** Where this spec and the merged concept differ, the concept wins and the
  pull request names the difference.
- **Design skill first** (`/audit-notary-design` with its lenses) before any `.svelte` edit; the screenshot critique
  runs for the Catalogs lens and the pickers.
- Every visible text is a catalogue key in both languages; data texts (an entry's name and description) come from the
  catalog per language and are never translated by the app.
- Every `/api/v1` request is a row of `rest-api.adoc` before the mock or the screen uses it.
- No dependency. At most 100 files per pull request; when exceeded, stacked pull requests by layer (REST rows and mock
  first, then UI, documentation and skill separate — owner's rule of 2026-11-25). Builds through the registered build
  server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; a pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- No constant lists the catalogs in the web app (a search for `CATALOGS` and literal catalog-id arrays finds none
  outside tests and fixtures); the Catalogs lens shows every catalog the mock declares.
- The tests of deliverable 4 pass at the head; the new behaviour's tests fail at the plan's base.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; AUN-DIR-5 (directory.adoc:152) and doc/concepts/service-catalog.adoc:45 state the data-classes of a service as a list of data-class:<id> references with no free text, while the register of rest-api.adoc shows the schema of the service as an array of free strings with maxLength 60 (:2054) and the example value ["personal", "payment"] (:2111), and the mock files hold the same free strings; after the plan the register's schema block, its example, catalog-schema-service.json and catalog-service-entries.json all carry data-class:<id> references, and a search of rest-api.adoc for the string "data-classes": ["personal" finds no match; the mock test that compares the register's schema block with the mock file stays green, and the register says which catalog the reference must belong to

## Claim Labels

- OBSERVED: `CATALOGS` (`api/types.ts:155`) is the only list of catalogs in the app; `CatalogPicker.svelte` reads
  `GET /api/v1/catalogs/{catalog}` through `services.catalog`, hides retired entries unless held, and groups by catalog
  — read at `9a4ceb5` by the decompose leaf.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: api/types.ts:160 CATALOGS (cited :155 drifted) is the only literal list; CatalogPicker.svelte:52,72,76 (leaf read at 2bcc778)
- OBSERVED: the entry list of `GET /api/v1/catalogs/{catalog}` stays `{id, name, retired}` for the pickers
  (`doc/specification/rest-api.adoc:6773`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: rest-api.adoc:6957 stays {id, name, retired} (cited :6773 drifted); table row :270-274 (leaf read at 2bcc778)
- OBSERVED: `isCatalog` is defined over `CATALOGS` in `catalogs/catalogs.ts:29-30` and used by `refAddress` (`:83`);
  `routes.ts` does not reference `CATALOGS` or `isCatalog` (a search at `9a4ceb5`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: catalogs.ts:29-30 isCatalog over CATALOGS, :83 refAddress; routes.ts has neither (leaf read at 2bcc778)
- Verify-first clause: the plan re-grounds this spec against PLAN-02's merged concept and REST rows before scoping; a
  deliverable the concept moved or dropped is re-scoped and named in the pull request.
  - verdict: unverifiable | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan about PLAN-02's concept, not a repository fact

## Expected Surface

- OBSERVED: `web-app/src/lib/api/types.ts`
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/api/client.test.ts`
- OBSERVED: `web-app/src/lib/catalogs/catalogs.ts`
- OBSERVED: `web-app/src/lib/catalogs/catalogs.test.ts`
- OBSERVED: `web-app/src/lib/views/catalogs/`
- OBSERVED: `web-app/src/lib/forms/CatalogPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/ResolvedValue.svelte`
- OBSERVED: `web-app/src/lib/forms/lookup.svelte.ts`
- OBSERVED: `web-app/src/lib/forms/services.ts`
- OBSERVED: `web-app/src/lib/forms/pickers.test.ts`
- HYPOTHESIS: `web-app/src/styles/tokens.css` (verify-at-outline: only if PLAN-02 maps colours onto new tokens)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/DirectoryAndCatalogsTest.java`
- OBSERVED: `web-e2e/tests/catalogs.spec.js`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/catalog-schema-service.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/catalog-service-entries.json`

## Dependencies and Sequencing

- Depends on: PLAN-02, PLAN-04
- Overlaps with: PLAN-06, PLAN-07, PLAN-08 (they depend on this plan); PLAN-04 (`forms/services.ts`, `pickers.test.ts`,
  `api/*`, the mock).
- Adjacent to: libraries-iteration-2 PLAN-19 (`Catalogs.find`, `Display` on `CatalogEntry`) and the requirements sent
  on 2026-12-08 (localised names, declared order) — the REST rows stay `PROVISIONAL` until those land.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-05-declared-catalogs.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
