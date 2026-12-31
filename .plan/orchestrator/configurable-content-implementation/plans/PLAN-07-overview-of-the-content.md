# PLAN-07: The overview of the content elements at `/settings/content`

epic: configurable-content-implementation
workstream: WS-04

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The switches of the content elements and the rail are edited in the raw configuration form today. AUN-WEB-13 gives them a page: one row per module and
document category with its switch, and the groups and the order of the rail. It is the first of the administration views, so it also builds what all
of them share: the save with `base` and `baseStatus`, the head that is not applied, the overtaken save, the warnings and the owner.

## Deliverables

1. **The mock's answers.** `GET` and `PUT /api/v1/admin/configuration/content` as their rows state (`rest-api.adoc`, _The Administration Views of
   the Content Elements_), with the states: saved, a module switched on for the first time (its file, its place in `rail`, its placement entry), step-up, a
   validation error, no change, `409 OVERTAKEN` for each of the two rules, a head that is `REJECTED` and one that is `SKIPPED`, warnings, an owner and none.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The save the views share.** One module of the web app that holds `base` and `baseStatus`, sends them, and on `409 OVERTAKEN` reads the view again, says the status
   of the new head and offers the person's value on the new state. It says before the save that the head is not applied. The configuration page
   uses the parts that are the same. The question who may open the views has one answer for all of them: `canConfigure` and `canAdminister` read the right on the element `configuration`, in the form the application answers.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The overview.** A `DashboardPage` with one sheet as the wireframe `admin-content-overview.svg` draws it: the row of an element with display, kind, state in
   words, switch, owner and link; the rail's groups with their names in both languages and the order of the elements, by keyboard and by pointer;
   the warnings; the file, the history and _Save for everyone_ in the margin.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The boundary.** `/settings/configuration` holds neither the switches nor the rail nor the list of categories below its form (`CategoryOverview.svelte`); it links the overview.
   Its request still carries both sections, unchanged. `/settings/content` is an address of a fixed lens: it is listed in `canonical-addresses.json` before `settings.section`, and `return-cases.json` has a case for it (AUN-WEB-3, _The Rule of the Form_).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
5. **The tests and the pages.** Unit tests of the shared save for every state above; end-to-end tests of a switch, an order change, an overtaken save and a head that is not
   applied; the sweeps' rows of the page; AUN-WEB-13, UC-KND-5, UC-OPS-6, the concept and the READMEs state what is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester
6. **A text for every code.** Every code of the table in `rest-api.adoc`, _The Codes of a Violation_, has a text of its own in English and German in place of the general `form.error.invalid`; `FILE_NOT_FOUND` and `ID_MISMATCH` are worded for each of their uses. A test reads the
   table's codes and fails for one without a text.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer
7. Unsaved input is not lost when a module is switched off. When a module or a document category is switched off while a page of it is open and holds input that is not saved, the app asks before it takes the page away (owner, 2026-12-27); a page without such input goes at once, as today. Staying keeps the input readable, so that it can be copied; the question uses the guard the pages have for leaving.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every change to the look or the interaction goes through `/audit-notary-design`: its rules, its accessibility checklist and its
  screenshot critique, recorded in `doc/development/screenshot-critique.adoc`. Every text exists in English and German.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Rights are per content element** (AUN-AUTH-2, #297): an entry of `rights` names a content element, `configuration` or `catalogs`, never a repository. Nothing this plan builds reads `right.repository`.
- An element's row links to the address of its content in the one form, `/<element>`; the definition of a category stays at `/categories/<category>/edit`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 85 files. Above 100: the mock with its rows first, then the web app.

## Owner's Choices

1. The rules of the save are those of `rest-api.adoc`, _The Head of `main`_; the run changes none of them.
2. The rail group id `registers` is reserved (2026-12-27): the save refuses it with `RESERVED_ID`, and the form does not offer it. The validation of the server has the rule since #332 (`ContentReader.java`), and the register names the refusal at `/rail/groups/<n>/id`; what is left here is the save of the mock and the form.
3. The app asks before unsaved input is lost (2026-12-27). It is a seventh deliverable and the plan stays whole: three files and a unit test, and this plan builds the first page on which an administrator switches a module off.

## Done when

- The page saves a switch, a name of a group and an order in one commit of the mock, and the rail follows without a reload.
- Each rule of _The Head of `main`_ that concerns the overview has a test: a head the view did not show, a changed `status` of `base`, a changed file.
- The configuration page offers no switch and no rail, and a save of it leaves both as they were.
- No code of the register's table is shown with the general text.
- The order can be changed with the keyboard alone, and each step is announced.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.
- With unsaved input on a page of a module that is switched off, the app asks; staying keeps the input, leaving goes to the start page; without input the page goes at once. A unit test covers the three cases.

## Claim Labels

- OBSERVED: no file of `web-app/src`, `web-mock/src` or `web-e2e/tests` names `baseStatus` or `settings/content`, read at `fe938f4f`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: no file of web-app/src, web-mock/src or web-e2e/tests names baseStatus or settings/content
- OBSERVED: `OVERTAKEN` is handled in `configuration/editor.svelte.ts` and `categories/activation.ts` today.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: configuration/editor.svelte.ts:236 and categories/activation.ts:64 handle it
- HYPOTHESIS: the editor of the configuration page can share its overtaken handling with the views — confirm at `web-app/src/lib/configuration/editor.svelte.ts`.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: a design question: save and reread sit inside the editor (editor.svelte.ts:158 ff.), only carryOver (model.ts:117) is apart; the run settles it
- OBSERVED: 14 codes the server reports have no text in the web app: `UNKNOWN_PROPERTY`, `SYNTAX`, `CATEGORY_MISSING`, `UNKNOWN_MODULE`, `ID_PATTERN`, `RESERVED_ID`, `UNKNOWN_PART`, `PART_MISSING`, `PART_REQUIRED`, `ENTRY_MISSING`, `DUPLICATE_ENTRY`, `DUPLICATE_GROUP`,
  `ICON_UNKNOWN`, `FUNCTION_EMPTY` (landing of PLAN-04, read at `fd41d6e1`); PLAN-18 adds `DUPLICATE_REMOTE` and `REMOTE_ORIGIN`, and the placement map (#286) `PATH_OVERLAP`, `NO_ROLLOVER` and `ROLLOVER_DAY`; the register names `TEXT_NOT_TRANSLATED` and `UNUSED_MESSAGE` besides: 21 in all at `1af61934`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: the codes of ViolationCode.java and of the register compared with the form.error keys of both message files: the same 21 have none
- OBSERVED: `canConfigure` (`configuration/model.ts`) and `canAdminister` (`categories/model.ts`) read `right.repository`, while the application answers `{element, actions}` (`SessionResource.RightBody`), read at `1af61934`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: configuration/model.ts:31 and categories/model.ts:24 compare right.repository; SessionResource.java:82 is RightBody(element, actions)
- HYPOTHESIS: the session of the application says who is a configuration administrator. At `1af61934` it does not: the right comes from `audit-notary.configuration.administrators`, `Action` has no such member, and the row of `GET /api/v1/session` names it for the scripted answers only, while _The Empty Installation_ still shows it per repository. Settle the member in the register before the edit of deliverable 2.
  - verdict: unverifiable | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: the session still does not say it: rest-api.adoc:6146-6150 keeps administer-configuration to the scripted answers; the run settles the member in the register

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/configuration/`
- OBSERVED: `web-app/src/lib/views/configuration/`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/lib/forms/`
- OBSERVED: `web-app/src/lib/routes.ts`
- OBSERVED: `web-app/src/main/resources/`
- HYPOTHESIS: `web-app/src/lib/views/content/` (new or to be confirmed before the edit)
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/use-cases/10-operations.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `web-app/src/lib/views/AppRouter.svelte`
- OBSERVED: `web-app/src/lib/documents/LeaveGuard.svelte`
- OBSERVED: `web-app/src/lib/categories/model.ts`
- OBSERVED: `web-app/src/test/return-cases.json`

## Dependencies and Sequencing

- Depends on: PLAN-05, PLAN-06
- Overlaps with: PLAN-08 and PLAN-09, which build on its save.
- Waits for: step 12 of the epic `mock-becomes-the-server`, which serves these requests in the application; deliverable 1 is read again against it
- Adjacent to: the views of the single elements: PLAN-08 and PLAN-09; the rows of `rights` in the configuration editor, which become `{group, element, actions}` when the application serves the editor (`configuration.adoc`).

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-07-overview-of-the-content.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
