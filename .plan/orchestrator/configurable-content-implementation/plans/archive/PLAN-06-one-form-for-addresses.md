# PLAN-06: One form for every web address: `<element>/<type>/<id>`, read by one parser

epic: configurable-content-implementation
workstream: WS-03

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

The addresses built today differ by lens (`/samm/{scope}/{assessment}`, `/incidents/{year}/{incident}`, `/categories/{category}/{document}`). The
concept gives them one form (`configurable-content.adoc`, _Addresses_; ADR-0008, _One Form for Links and Addresses_). No installation exists, so
no bookmark breaks; each element that is built later would add another form. This plan moves every web address and its three readers: the web app, the
return check of the login and the mock. The links to documents move with it: the library has built the path form (GDR-STORE-28) and dropped the colon form, and this plan changes the ids those links name anyway.

## Deliverables

1. **The rule and the parser.** `canonical-addresses.json` holds the addresses of the fixed lenses, those outside the shell and the generic rule
   `/<element>/<type>/<id>` with its segment and query patterns. One generic parser knows no types; `checkReturn` in the web app,
   `ReturnAddresses` on the server and the mock accept exactly the same addresses, proven by one table of cases that the three test suites read.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css, pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The modules' addresses.** SAMM (`/samm/scope/<scope>/assessment/<ulid>`), threat models, incident reports (`/incident-reports/…`) and the ISMS
   (`/isms/risk/R-042`), each grammar in the module's entry of the registry, with the forms, releases and columns below it. The first segment of
   the incident reports becomes `incident-reports`.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The document categories' addresses.** `/<category>/<type>/<id>` in the place of `/categories/{category}/{document}`; the editor of the definitions stays
   under `/categories`. A category that is off and holds documents opens its document read-only; an element that is off, unknown or not
   readable gives one and the same answer.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **The mock's addresses.** Every `address` in the fixtures, the answers it computes, the Due items, the search results and the events carry the new form; a
   drift test refuses an address the parser does not accept.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
5. **The tests and the pages.** The end-to-end tests go through the new addresses; AUN-WEB-3, the address tables of `rest-api.adoc`, ADR-0008 (_Pages Left to
   Later Plans_: the row of the addresses keeps the reference forms only), `web-app.adoc` (both), the use cases and the READMEs name them.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: documenter
6. **The links to documents.** `isms-register:risk/R-042` becomes `isms/risk/R-042`, and `samm-assessments:assessment/<slug>#sm` becomes `samm/scope/<scope>/assessment/<ulid>/practice/sm`: the first segment is the content element, never a repository, and a thing
   inside a document is a further pair, not a fragment. Each part moves the links into its element, wherever they stand, with the web app's reading of them. After the last part the form kit refuses the colon form, the examples of the pages have the new one, and
   ADR-0008, _Implementation Order_, says what of part 3 is built.
   - Skills: pm-dev-frontend:javascript, pm-dev-java:java-core, pm-dev-java:junit-core, pm-documents:ref-documentation, pm-documents:ref-asciidoc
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
- `ReturnAddresses` belongs to the login: it keeps its task, the check of the form, and gets no other (ADR-0004).
- An address of the old form is not accepted and not redirected.
- The validation of the configuration reads `canonical-addresses.json` as well (`config/SharedNames.java`: the segment rule and the names outside the shell); it keeps working with the new content of the file.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- **Size:** above 100 files (139 mock files name an address of a lens). The cut is by element, each part with its mock, web app, tests and pages, and each part green: (1) the rule, the parser and the document categories; (2) SAMM; (3) the incident reports; (4) the threat models and the ISMS. Until the last part, the parser accepts the old form of the elements that are not moved.

## Owner's Choices

1. No redirect from an old address: no installation exists (concept, _Addresses_).
2. The id segment is the id the specification gives: for a SAMM scope and a SAMM assessment their ULIDs, for a risk its running number (ADR-0008, _One Form
   for Links and Addresses_; AUN-SAMM-1). A slug such as `2026-q4` is no id and leaves the address; the title names the assessment.

## Done when

- `canonical-addresses.json` names no type of a module, and the three readers pass the same table of cases.
- No fixture, test or page names an address of the old form, except the editor under `/categories`.
- No fixture, test or page names a link to a document in the colon form, and `isGdrLink` refuses one.
- Reloading every address of the end-to-end tests restores the same view (AUN-WEB-3).
- The return check refuses every address outside the form, the old forms among them.
- The default end-to-end target passes after each part, and both targets of `e2e-sweeps.yml` are `passed` at the last merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: 139 files of `web-mock/src` hold an `address` of a lens, read at `fe938f4f`.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 159 files of web-mock/src hold a member address with a path at b8dc4c32 with one pattern; more than the 139 of the claim, the size and the cut by element hold
- OBSERVED: the three readers are `web-app/src/lib/routes.ts`, `audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java` and the mock, over one `canonical-addresses.json`.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: routes.ts:8, ReturnAddresses.java:35 and the mock CanonicalAddresses.java:40 read the one canonical-addresses.json; config/SharedNames.java:39 reads it too
- OBSERVED: the end-to-end tests open an assessment by a slug (`/samm/payments/2026-q4/sm`, `navigation.spec.js:18` and `:343`), and AUN-WEB-3 and ADR-0008 `:369-381` give the ULIDs of the scope and the assessment.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: the line references were wrong and are corrected in the claim: navigation.spec.js:18 and :343, ADR-0008:369-381; the substance held
- HYPOTHESIS: the grammar of an incident's address below `/incident-reports`, with its year, follows from the specification of the incident reports — confirm there and at `rest-api.adoc`, _The Years_, before the first edit of part 3.
  - verdict: corroborated | checked_at: 86f40a9b959c8197774129eac05738468351d23f | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: category-incident-reports.adoc:13 puts the year of awareness into the addresses and rest-api.adoc:8676-8682 keeps it fixed; the exact pair follows from the general rule
- OBSERVED: 98 files of `web-mock`, `web-app` and `web-e2e` name a document as `<alias>:<kind>/<id>`, 67 of them data of the mock, counted with one pattern over the aliases at `f780bfa9`.
  - verdict: corroborated | checked_at: b8dc4c323d7a3d846ada8949f7a3f95684e1a25e | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 173 files with a wider pattern over the aliases at b8dc4c32, 152 of them in web-mock; the count depends on the pattern, the links are in every element as the claim says

## Expected Surface

- OBSERVED: `web-app/src/`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-mock/src/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-e2e/tests/`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `integration-tests/src/test/java/de/cuioss/notary/audit/integration/`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/security/ReturnAddresses.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/security/`
- OBSERVED: `audit-notary/src/main/java/de/cuioss/notary/audit/config/SharedNames.java`
- OBSERVED: `audit-notary/src/test/java/de/cuioss/notary/audit/config/`
- OBSERVED: `doc/adr/`
- OBSERVED: `doc/concepts/`
- OBSERVED: `doc/specification/`
- OBSERVED: `doc/use-cases/`

## Dependencies and Sequencing

- Depends on: PLAN-03, PLAN-05, PLAN-19
- Overlaps with: every plan of the web app and the mock; nothing runs beside it except a plan of the server.
- Adjacent to: the references to catalog entries, which PLAN-19 moves; the parsing of a link on the server, which comes with the documents.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-06-one-form-for-addresses.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
