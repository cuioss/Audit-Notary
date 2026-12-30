# PLAN-09: The configuration view of a document category

epic: configurable-content-implementation
workstream: WS-04

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

A document category has a display descriptor and switches, and two kinds of administrators: the category administrator may change the display, and
only a configuration administrator the switches. AUN-WEB-13 gives it a view in the frame of PLAN-08. With it the names of a category and of its
document types have one source, the descriptor, and no longer the message files.

## Deliverables

1. **The mock's answers.** The read and the save of the view for a document category, with `readOnly` for a caller who holds `administer-categories` alone, the refusal
   `403 FORBIDDEN` with `reason` `HEAD_NOT_APPLIED` and `head`, and the refusal of a change to a `readOnly` member.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The view.** The display descriptor, the switch of the category and one per document type, the link to the editor of the definition; the switches are read-only for a category
   administrator and say who sets them. The settings page lists the document categories for such a user. While the head is not applied, the view says
   before the save that a configuration administrator has to recover it.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **One source of a name.** A category and its document types are named by `display` in `category.yaml` and `kinds.yaml`: the web app reads the descriptor, a definition that
   carries `category.<c>.name` or `category.<c>.<kind>.name` is refused with the place of the descriptor, and the editor of the definitions moves
   both keys into `display` when it opens such a definition.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
4. **The tests and the pages.** Unit and end-to-end tests for both kinds of administrators, for a head that is not applied and for the moved names; the sweeps' rows; UC-KND, AUN-WEB-13, the concept
   and the READMEs state what is built. The items of _Implementation Order_ in `configurable-content.adoc` that are built are gone.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing, pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: module-tester
5. **A document type another one needs.** `category.yaml` declares under `requires`, per document type, the document types it needs, as UC-KND-1 and the register describe it; the server and the mock read it from this one place. A document type that is left out while an enabled one
   needs it is refused with `KIND_REQUIRED` and both ids, by `--validate-config` as by the save; an id under `requires` the category does not have is `UNKNOWN_KIND`. `configuration.adoc` no longer names `requires` as unchecked.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc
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
- **Rights are per content element** (AUN-AUTH-2, #297): an entry of `rights` names a content element, `configuration` or `catalogs`, never a repository. `administer-categories` is granted on `configuration` only and permits changes under `categories/`; the view reads it there.
- A document stands at `/<category>/<type>/<id>`, so the id of a document type is a segment of an address: the view shows it and does not change it, and a renamed `display` moves no address. The definition stays at `/categories/<category>/edit`.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 80 files. Above 100: deliverable 3 as a part of its own.

## Owner's Choices

1. The limits of `administer-categories` are those of AUN-CONF-5; the view grants no right.

## Done when

- A category administrator changes the display and saves; a change of a switch by the same user is refused by the mock and not offered by the view.
- A category administrator is refused with `HEAD_NOT_APPLIED` while the head is not applied, and the view says it before the save.
- No message file of a category holds one of the two name keys, and the validation refuses a definition that does.
- `--validate-config` refuses a left-out document type that an enabled one needs, with `KIND_REQUIRED` naming both; the same configuration is accepted at `f780bfa9`.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `HEAD_NOT_APPLIED` is known to the mock (`category-admin.json`) and to no file of `web-app/src`, read at `fe938f4f`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: category-admin.json:1006 has it, no file of web-app/src does
- OBSERVED: the concept says that the web app reads the two names as message keys today (_The Display Descriptor_).
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: configurable-content.adoc:745-748 says so, and documents/categories.ts:82-94 reads the message keys
- OBSERVED: the root `pom.xml:74-81` has no Maven module `categories`: the delivered definitions are not built, and the names live in the mock and the web app only.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: pom.xml:74-81 lists six modules, categories is not among them; the line reference was corrected
- OBSERVED: `CategoryDefinitionReader` knows the key `requires` and reads nothing of it; `09-categories.adoc:520-522` places it per document type in the application's file, not in `kinds.yaml`, read at `f780bfa9`.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 09-categories.adoc:520-522 and CategoryDefinitionReader.java:28 are as stated
- OBSERVED: the `category.yaml` the mock serves says `requires: {}` (`admin-category-samm.json:30`), while the same answer gives the document type `assessment` the requirement `scope` in a member of its own (`:17-19`), read at `b8dc4c32`: the requirement is not derived from the served file yet. Deliverable 5 puts it there; settle the place in the register before the edit.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: admin-category-samm.json:30 serves an empty map, the member requires stands apart at :17

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- HYPOTHESIS: `web-app/src/lib/views/content/` (new or to be confirmed before the edit)
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/`
- OBSERVED: `web-app/src/lib/views/categories/`
- OBSERVED: `web-app/src/lib/categories/`
- OBSERVED: `web-app/src/lib/documents/categories.ts`
- OBSERVED: `web-app/src/lib/stores/rail.ts`
- OBSERVED: `web-app/src/lib/configuration/model.ts`
- OBSERVED: `web-app/src/lib/views/documents/`
- OBSERVED: `web-app/src/lib/api/`
- OBSERVED: `web-app/src/main/resources/`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-08
- Waits for: step 12 of the epic `mock-becomes-the-server`, which serves these requests in the application; deliverable 1 is read again against it
- Overlaps with: nothing that is staged beside it.
- Adjacent to: the editor of the definitions, which changes only for the two name keys.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-09-view-of-a-document-category.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
