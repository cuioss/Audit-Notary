# PLAN-19: A reference to a catalog entry has the form `catalogs/<catalog>/<id>`

epic: configurable-content-implementation
workstream: WS-07

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The library has built R7 and dropped the colon form of links and tags without a migration: a catalog entry is `catalogs/<catalog>/<id>`, also as a tag (GDR-STORE-28). The mock, the web app and the pages still write `team:payments`. No
installation exists, so nothing is migrated. This plan moves every reference to a catalog entry and every tag to the library's form, and the pages say what the library offers now.

## Deliverables

1. **One reader and one writer.** One module of the web app reads and writes a reference; the six places that cut a text at its first colon (`catalogs.ts`, `tags.ts`, `directory.ts`, `lookup.svelte.ts`, `validate.ts`, `ServiceNeeds.svelte`) use it.
   The checks `isGdrLink` and `isGdrTag` accept what `TypedLink.parse` of the library accepts, proven by a table of cases taken from its `TypedLinkTest`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
2. **The mock.** Every reference to a catalog entry and every tag in the fixtures, the schemas' examples, the computed answers, the events and the tag filter (`tagAll`, `tagAny`, `tagNone`) has the new form. One test walks every served answer and
   fails for a value of the old form in a field with `gdr-link` to a catalog, a field with `gdr-tag` or a member the register calls a reference.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
3. **The tests.** The unit tests and the end-to-end tests use the new form; a pick, a filter by tag, a retired entry and an address with a tag in its query are covered.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: module-tester
4. **The pages.** Every page that names `<catalog>:<id>` or a reference in that form states the new one: the register, `category-samm.adoc`, `category-incident-reports.adoc`, `configuration.adoc`, `data-protection.adoc`, `directory.adoc`, `choices-and-catalogs.adoc`,
   `configurable-content.adoc`, `data-protection-and-repository-layout.adoc`. ADR-0008 and these pages say of R7 that the library has built it (GDR-STORE-28, GDR-STORE-30, GDR-STORE-31, its ADR-0018) and what of it Audit Notary has not built;
   _Implementation Order_ no longer waits for the library.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request. When the count passes it, the cut is the one _Size_ names, one part merged after the other.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- A link to a document (`isms-register:risk/R-042`) keeps its form here and moves with PLAN-06; the check of a link accepts it until then. A person stays a pseudonym; the mark of a person field is PLAN-20's.
- The look and the interaction do not change; a picture that changes is a defect.
- A statement about the library cites its requirement by absolute address, read at the library's `main`, not from this spec.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** about 300 files, 218 of them data of the mock; no single catalog can be the cut, because `team` and `role` alone are in more than 100 files each. The cut is by area, each part green: (1) the reader, which takes both forms and compares them as one, with the
  directory and the catalogs; (2) the ISMS; (3) the incident reports; (4) SAMM, the threat models and the document categories, the walk over every answer and the end of the old form for a catalog entry. The run counts the files of each part first and cuts further where one passes 100.

## Owner's Choices

1. The library's form is taken as it is (ADR-0008, _One Form for Links and Addresses_); the old form is not accepted once the last part has landed, and nothing is migrated.

## Done when

- `team:payments` and `company:gip` are refused as a link and as a tag by the form kit; `catalogs/team/payments` and `catalogs/company/gip` are accepted.
- The walk over the served answers fails at the commit before the first part and passes after the last one.
- No page of `doc/` names the form `<catalog>:<id>`, and none says that R7 is not answered.
- The end-to-end tests of the pickers and of the tag filter pass with the form as their only change.
- The default end-to-end target passes after each part, and both targets of `e2e-sweeps.yml` are `passed` at the last merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: 279 files of `web-mock`, `web-app` and `web-e2e` hold a reference in the form `<catalog>:<id>` to one of 18 catalogs, counted with one pattern over the names of the catalogs at `f780bfa9`; the count is an estimate, a computed reference is not in it.
  - verdict: corroborated | checked_at: 9cebf7fd5153917ee0dbec2d604acb72772ebc2f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 297 files at 12da3afd and at 9cebf7fd with a pattern over role, team, service and topic only; an estimate as the claim says, about 300 files hold
- OBSERVED: `role` is in 129, `team` in 111, `service` in 99 and `topic` in 93 of them, read at `f780bfa9`.
  - verdict: corroborated | checked_at: 9cebf7fd5153917ee0dbec2d604acb72772ebc2f | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: role 151, team 111, service 125, topic 96 with one pattern, the same at 12da3afd; the role count of the claim is from a narrower pattern, the cut holds
- OBSERVED: no file of `audit-notary` or `integration-tests` holds such a reference, read at `f780bfa9`.
  - verdict: contradicted | checked_at: 3e5820ea121767eea09d325e9b3bc0ff4e74725f | by: configurable-content-implementation/analyze | rescoped: yes | evidence: at 13aaea55 ContentRulesTest.java:67 held owner team:security and DescriptorReader.java:37 required (team or role):id; the run moved both to the path form in #287
- OBSERVED: the form, the alphabet of its segments and the refusal of the colon form are in the library's `doc/requirements/git-store.adoc`, GDR-STORE-28, and its ADR-0018, read at the library's `3bba92e`.
  - verdict: corroborated | checked_at: 3e5820ea121767eea09d325e9b3bc0ff4e74725f | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: the library's git-store.adoc GDR-STORE-28 and its ADR-0018, read in its checkout by the landing analysis
- HYPOTHESIS: a reader that takes both forms lets the parts land one after the other, because the fixtures of one area are compared with entries of the catalogs by the reader and not as texts; confirm at the pickers and at the tag filter before part 1.
  - verdict: contradicted | checked_at: 3e5820ea121767eea09d325e9b3bc0ff4e74725f | by: configurable-content-implementation/analyze | rescoped: yes | evidence: references are compared as texts in the pickers and the tag filter; the run bridged the parts with a reading of either form at load, removed in #293

## Expected Surface

- OBSERVED: `web-mock/src/main/`
- OBSERVED: `web-mock/src/test/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`
- OBSERVED: `doc/concepts/`
- OBSERVED: `doc/specification/`

## Dependencies and Sequencing

- Depends on: PLAN-05, PLAN-12
- Overlaps with: every plan of the web app and the mock; nothing runs beside it except a plan of the server.
- Adjacent to: PLAN-06, which moves the links to documents together with the ids they name.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-19-catalog-references-in-the-path-form.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
