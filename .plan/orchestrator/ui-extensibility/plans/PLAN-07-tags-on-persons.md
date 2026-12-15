# PLAN-07: Tags on persons — set, remove and filter in the directory, the profile and the person picker

epic: ui-extensibility
workstream: WS-05

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-07-tags-on-persons.md` and is queued as one row file, `queue/PLAN-07.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "There are a number of changes coming up, e.g. Tags. Tags are to be maintained / maintainable by
the UI as well and added / removed / filtered on the components." The libraries add tags on persons
(`cuioss/git-document-repository`, epic `libraries-iteration-2`: PLAN-18 concept, PLAN-19 the field `tags` of a person
entry and `PersonDirectory.find(PersonQuery)` with `TagCriteria` allOf / anyOf / noneOf; decided there: the user and
administrators set a person's tags like memberships, no right is derived from a tag, an erasure drops them, a tag on a
person is personal data). PLAN-02's concept states how the application uses them (read it first, as merged).

After this plan a user sets and removes their own tags in the profile, an administrator does so on prefilled persons,
the persons table shows tags as chips and filters by them, and the person picker narrows by a tag as it narrows by a
team — all against the mock, through `PROVISIONAL` rows, until the library lands.

## Deliverables

1. **The requests and the mock.** The rows PLAN-02 wrote for tags on persons: `tags` in the person rows of
   `GET /api/v1/directory/persons` and `GET /api/v1/directory/persons/{pseudonym}`, in `GET` and `PUT
   /api/v1/directory/me`, in `POST /api/v1/directory/persons` (prefilled entries), and the tag filter of the persons
   request; refusals as the library returns them (an unknown tag, a tag of a catalog that does not apply to persons, a
   second tag of a `one` catalog, a newly assigned retired tag — each a field error, never a 500). The mock answers
   them with the tag catalog PLAN-05 added (`company` with `gip`, `google`, `amazon`) and a second one of cardinality
   `one`; an erasure in the mock drops the tags. **Carried from PLAN-13's landing (operator, 2026-12-11):** the mock
   answers `GET /api/v1/directory/me` in every scenario that has a signed-in user — today none is served by `local`,
   `no-rights`, `release` and `degraded` (`login-trouble` has no profile to open) — so the profile page never ends in
   "Something went wrong" for want of a fixture.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
2. **Own tags and prefilled persons.** `views/directory/ProfileView.svelte` (and the first-login view if it edits the
   own entry) sets and removes the user's tags through PLAN-04's `Combobox` in its multiple mode (a `one` catalog in
   single mode), one field per tag catalog that applies to persons, with the catalog's descriptor; the leave guard
   covers a tag change. `views/directory/PersonsView.svelte` does the same for an administrator's prefilled persons.
   **Carried from PLAN-13's landing (L2-2, L3-2, L3-5):** the profile page (a) says again, to a screen reader, a read
   that fails again with the same message (the `Notice` announces in an effect over its title and body, which does not
   re-run for an unchanged title; fix in `ProfileView.svelte` or `components/Notice.svelte`, the plan decides), (b)
   has a stated branch and a test for an unbound entry (an entry an administrator prefilled and nobody has bound yet),
   which is the very kind of person this deliverable adds, and (c) is named once: the account link's label key
   `shell.user.profile` ("profile") and the page title `profile.title` ("entry") say one name, the plan picks it with
   the owner's German wording ("Ihr Profil" or "Ihr Eintrag") and applies it in both catalogues.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **Chips and filters.** (Carried from PLAN-04's landing, L3-4, operator 2026-12-11: `personName` in
   `forms/services.ts:180-182` returns `person.name ?? person.pseudonym`, so a row without a name would show the
   pseudonym, which AUN-DP-5 forbids; it falls back to a catalogue-key text instead, and `pickers.test.ts` covers it.)
   The persons table shows a person's tags as chips with the descriptor (icon, colour mapping,
   description as tooltip — PLAN-02, PLAN-05) and filters by tags (all of / any of / none of, as PLAN-02's concept
   presents them); the filter state is announced like the table's search today. `forms/PersonPicker.svelte` offers the
   tags as narrowing options beside the teams ("every person of `company:gip`").
   - Skills: pm-dev-frontend:javascript
   - Persona: implementer
4. **Tests.** Component and view tests for setting, removing and filtering tags, the four refusals shown at the field,
   the erasure (tags gone), the picker narrowing by a tag, and the carried residue of deliverables 1 to 3 (a test over the scenario list that fails
   when a scenario with a signed-in user answers no `GET /api/v1/directory/me`, derived from the scenarios and not a hand
   list; the failed-again read announced; the unbound entry; a nameless row never shows a pseudonym); `web-e2e` checks for the profile and the persons table; the
   sweep rows for the changed views.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
5. **Documentation.** `doc/specification/directory.adoc` (the requirement PLAN-02 added, its `PROVISIONAL` rows now
   served by the mock), `doc/use-cases/03-catalogs.adoc` (the use case "tag a person" moves to built in the mock),
   `doc/concepts/visual-design.adoc` (the tag chip), `web-app/README.adoc`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
6. The catalog picker offers the descriptor of each entry (a leftover of PLAN-05 deliverable 3, found at its landing analysis of 2026-12-15 and placed here under the standing rule for leftovers). PLAN-05's deliverable 3 asks that `forms/CatalogPicker.svelte` offers each entry with the name in the user's language, the icon and the description (as the option's hint or tooltip). Read at 4e04703: the picker's options are `{value, label, group}` only (`CatalogPicker.svelte:98-113`), so the icon, the colour and the description of an entry are shown for the held entry only (the `lead` snippet, `:139-148`), not on the options; the landing said `CatalogPicker` stays on `Select` and did not name the gap. The deliverable makes each offered option carry its icon, colour and description, or names in the plan's outline which component carries them where `Select` cannot (the choice between extending `Select`, a different listbox and the `Combobox` is asked of the owner at the outline, not answered here), and adds a test that fails when an option shows no description.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
7. Correct the statements about what the mock answers for the catalogs (leftovers of PLAN-05, found at its landing analysis of 2026-12-15 and placed here under the standing rule for leftovers). Read at 4e04703 against `web-mock/src/main/resources/scenarios/`: (1) `doc/specification/rest-api.adoc:285-286` says the mock answers the descriptor shape for every catalog, while the profiles `degraded`, `empty` and `first-login` answer the lists of `team` and `role` as plain `{id, name}` entries (`degraded.json:102-147`, `first-login.json:58-103`, `empty.json:96-141`); (2) `doc/specification/rest-api.adoc:6979-6983` keeps the heading 'The list is light, the entry is whole' while its body puts description, icon and colour on every list entry; (3) `doc/specification/testing.adoc:144-147` says `degraded` has no list of `company`, `data-class` or `notification-channel`, but `degraded` serves the lists of `team` and `role` only, so `service`, `system` and `external` are missing too. The deliverable states for each statement which profiles answer the descriptor shape and which answer plain entries, reads the profile files, and names the one source for each claim. Documents only; the profiles are not changed.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
8. The scope rule names the exception of a key that completes a sequence (a leftover of PLAN-20, found at its landing analysis of 2026-12-15 and placed here under the standing rule for leftovers). PLAN-20 changed `web-app/src/lib/components/shortcuts.ts` (596-612 at 2702a757): a key that completes a sequence is handled by the global scope although a sheet scope is mounted above it, and `completesSequence` stops the sheet listener from answering it too; the Javadoc of `shortcutScope` states the exception. Two pages still say without it that where scopes overlap the topmost handles the key: `doc/concepts/visual-design.adoc` 857-859 and `doc/specification/web-app.adoc` 819-820. The deliverable states the exception in both pages in the words of the code (which key, which scope handles it, what the sheet scope does not answer) and checks the sentence against the tests in `shortcuts.test.ts` 377-441.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup, after PLAN-18):** where the tags of a person live is already stated: `persons` holds the person entries with their memberships and the tags set on a person (`directory.adoc:23-28`, `data-protection.adoc:20-26`, `terms.adoc` _Persons_), so PLAN-02's requirement states the behaviour only. "An erasure drops them" holds for the current state and the mock; in a one-repository installation the earlier versions stay in the history (AUN-DP-1, `data-protection.adoc:20-45`), a point the erasure rule PLAN-02 carries (deliverable 5) settles.
- **PLAN-02's concept is the authority**; the library's decisions (libraries-iteration-2 PLAN-18 D1 to D9) are applied,
  not re-asked.
- **Data protection:** a person's tags are personal data — never in a log line, a commit message or an address the
  server logs (AUN-DP-5 and the library's GDR-NFR-3); the filter is sent in the request body or a query the server does
  not log, as PLAN-02 specifies.
- **Design skill first** (`/audit-notary-design` with its lenses) before any `.svelte` edit; the screenshot critique
  runs for the profile, the persons table and the picker.
- Every visible text is a catalogue key in both languages; tag names and descriptions come from the catalog.
- Every `/api/v1` request is a row of `rest-api.adoc` before the mock or the screen uses it.
- No dependency. At most 100 files per pull request; when exceeded, stacked by layer (REST rows and mock first, then
  UI, documentation separate). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; a pull request goes to the merge
  queue only when its checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS MERGED, read at
  the provider; otherwise the plan stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- A user sets and removes own tags, an administrator tags a prefilled person, the persons table filters "every person
  of `company:gip`", and the picker narrows by that tag — in tests and in the end-to-end checks.
- The four refusals show at the field; an erasure in the mock leaves no tag.
- Every scenario with a signed-in user answers `GET /api/v1/directory/me`, and the scenario-list test fails at the
  plan's base for `local`; the profile shows an unbound entry, announces a failed-again read, and no row without a name
  shows a pseudonym.
- `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the web-mock tests pass; the declared
  end-to-end subset passes; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; The screenshot critique of `/audit-notary-design` covers the catalog picker with its options (name, icon, colour, description) and a retired entry that is already chosen, with the capture recorded in `doc/development/screenshot-critique.adoc`; Every option the catalog picker offers shows the entry's name in the user's language with its icon, colour and description as the descriptor gives them, and a held retired entry keeps its mark; a unit test fails when an offered option omits the description or the icon; the screenshot critique of the picker is recorded in the plan's landing; no raw colour in a stylesheet; No page says that the mock answers the descriptor shape for every catalog in every profile; each statement about a profile's catalog lists names the profile files it was checked against; the heading and the body of the register's decision on the list and the entry agree; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages; Neither doc/concepts/visual-design.adoc nor doc/specification/web-app.adoc says that the topmost scope handles every key without the exception of a key that completes a sequence; each sentence about the exception names the scope that handles it and agrees with a test of shortcuts.test.ts; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages.

## Claim Labels

- OBSERVED: the own entry is `{pseudonym, name, memberships, confirmedAt, …}` and a change is `{name, memberships}`
  (`web-app/src/lib/api/types.ts:121-127`, `:279-282`); no person type carries tags (read at `9a4ceb5`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: OwnEntry types.ts:121-129 and OwnEntryChange :335-338 carry no tags; no person type has tags (:890-910, :397, :483); cites drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: libraries-iteration-2 PLAN-19 adds `tags` to the person entry, the attested writes accept them, an erasure
  drops them, and `find(PersonQuery)` filters by `TagCriteria` (`git-document-repository`
  `.plan/orchestrator/libraries-iteration-2/plans/PLAN-19-person-search-and-labels.md` at `7a24435`); not landed on
  2026-12-08.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: Concerns a plan in the git-document-repository ledger, not readable here [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- HYPOTHESIS: the first-login view (`views/access/WelcomeView.svelte` or similar) edits the own entry through
  `MembershipsEditor` — confirm at `web-app/src/lib/views/access/` (verify-at-outline).
  Re-grounded 2026-12-11 at `551779d` (cleanup): refuted. `views/access/` holds only the login, no-rights, signed-out
  and login-problem views; the first-login view is `web-app/src/lib/views/WelcomeView.svelte` (test `welcome.test.ts`),
  which uses `Select`, `TextField` and `ChoiceGroup` and does not import `MembershipsEditor`. `MembershipsEditor` is used
  by `views/directory/ProfileView.svelte:293` and `PersonsView.svelte:524` only. The outline decides whether the
  first-login view gets a tag field at all.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: views/access/ holds no first-login view; WelcomeView.svelte imports no MembershipsEditor; MembershipsEditor only at ProfileView.svelte:27,293 and PersonsView.svelte:39,524 [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- Verify-first clause: the plan re-grounds against PLAN-02's merged concept and rows, PLAN-04's `Combobox` and PLAN-05's
  catalogs before scoping, and reads the state of libraries-iteration-2 PLAN-19 (landed or not) and records it.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan; premises merged (Combobox.svelte, types.ts:172); the library PLAN-19 is not readable here [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]

## Expected Surface

- OBSERVED: `web-app/src/lib/api/types.ts` [append]
- OBSERVED: `web-app/src/lib/api/client.ts`
- OBSERVED: `web-app/src/lib/directory/directory.ts`
- OBSERVED: `web-app/src/lib/directory/directory.test.ts`
- OBSERVED: `web-app/src/lib/views/directory/ProfileView.svelte`
- OBSERVED: `web-app/src/lib/views/directory/PersonsView.svelte`
- OBSERVED: `web-app/src/lib/views/directory/MembershipsEditor.svelte`
- OBSERVED: `web-app/src/lib/views/directory/profile.test.ts`
- OBSERVED: `web-app/src/lib/views/directory/persons.test.ts`
- OBSERVED: `web-app/src/lib/forms/PersonPicker.svelte`
- OBSERVED: `web-app/src/lib/forms/pickers.test.ts`
- HYPOTHESIS: `web-app/src/lib/views/WelcomeView.svelte` and `web-app/src/lib/views/welcome.test.ts` (verify-at-outline: the first-login view, only if the outline gives it a tag field; corrected 2026-12-11 from `views/access/`)
- OBSERVED: `web-mock/src/main/resources/scenarios/local.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/no-rights.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/release.json`
- OBSERVED: `web-mock/src/main/resources/scenarios/degraded.json`
- OBSERVED: `web-app/src/lib/forms/services.ts`
- HYPOTHESIS: `web-app/src/lib/components/Notice.svelte` (verify-at-outline: only if the failed-again announcement is fixed there and not in `ProfileView.svelte`)
- HYPOTHESIS: `web-mock/src/test/java/de/cuioss/notary/audit/mock/` (verify-at-outline: where the test over the scenario list lives)
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/DirectoryAndCatalogsTest.java`
- HYPOTHESIS: `web-e2e/tests/` (verify-at-outline: the directory and profile specs)
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/use-cases/03-catalogs.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-app/src/lib/forms/CatalogPicker.svelte`
- OBSERVED: `doc/specification/testing.adoc` [append]
- OBSERVED: `doc/specification/web-app.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-04, PLAN-05
- Overlaps with: PLAN-08 (`api/types.ts`, `client.ts`, messages, the mock, `visual-design.adoc`); PLAN-04
  (`PersonPicker.svelte`, `pickers.test.ts`).
- Adjacent to: libraries-iteration-2 PLAN-19 (the library side; rows stay `PROVISIONAL` until it lands).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-07-tags-on-persons.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
