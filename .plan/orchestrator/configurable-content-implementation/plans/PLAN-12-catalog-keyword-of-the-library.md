# PLAN-12: The schemas use the library's keyword for a restricted link field

epic: configurable-content-implementation
workstream: WS-07

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

A schema of the mock restricts a link field to named catalogs with `x-catalog`, a keyword of our own. The library has built the check with `gdr-catalogs`, a list of catalog names, and
checks nothing for ours. This plan changes the schemas, the form kit and the pages to the library's keyword, and reads the provisional rows for tags, catalogs and persons against the library's requirements,
which have landed since the rows were written.

## Deliverables

1. **The schemas.** Every link field of the mock's schemas carries `"gdr-catalogs": ["<catalog>", …]` in place of `x-catalog`, a list also for one catalog. A tag field (`"format": "gdr-tag"`) keeps
   `x-catalog`: the library refuses `gdr-catalogs` beside any format but `gdr-link`, and has no keyword that ties a tag field to one catalog.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core
   - Persona: implementer
2. **The form kit.** `schema.ts` reads `gdr-catalogs` for a link field and `x-catalog` for a tag field only; a link field that carries `x-catalog`, or a `gdr-catalogs` the library would refuse
   (no list, an empty one, a name twice), is a field without a usable catalog, as such a field is today. The pickers behave as before.
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **The tests.** The unit tests of the form kit and the tests of the mock use the new keyword. One test of the mock walks every served schema and fails for a link field with `x-catalog`, for a
   `gdr-catalogs` outside the library's form, and for a keyword with the prefix `gdr-` the library does not define.
   - Skills: pm-dev-java:java-core, pm-dev-java:java-null-safety, pm-dev-java:junit-core, pm-dev-frontend:jest-testing
   - Persona: module-tester
4. **The rows, read against the library.** Each row and body of `rest-api.adoc` that waits for the libraries' PLAN-19 or PLAN-20 is compared with GDR-DIR-11 to GDR-DIR-15 and GDR-FORMS-10 to GDR-FORMS-12. The wait goes, the
   requirement is cited, and a difference is corrected in the row and the mock. A row stays `PROVISIONAL` until the application answers it.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
5. **The two open points of the tags.** (a) `saveTags` of the library replaces the whole list and takes no version, so a second tab overwrites the first: the row of `PUT /api/v1/directory/me` says that the last
   save wins, as the row of a catalog entry does. (b) The library names a refused tag by its position, `tags[<index>]`: the register states how the application turns it into the pointers `/tags/<n>` and
   `/persons/<r>/tags/<n>` and which code each of the library's refusals becomes, a second tag of a catalog of the cardinality `one` as `MAX_ITEMS`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- Builds as `/land-spec` states, _Builds_; the review bots stay on; the merge condition is the one of `AGENTS.md`, step 6.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc` before the mock or a screen uses it; a row stays `PROVISIONAL`
  until the application answers it.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. A failed read is `unknown`, never `0`, and blocks the merge.
- The look and the interaction do not change; a picture that changes is a defect.
- The values keep their form (`team:payments`); PLAN-19 moves them to the library's path form. A test this plan adds judges the keyword, not the value.
- A statement about the library cites its requirement by absolute address, read at the library's `main`, not from this spec.
- **Size:** about 65 files. Above 100: the keyword first, then the rows.

## Owner's Choices

1. The keyword follows the library (2026-12-25). Tag fields keep `x-catalog`, because the library offers nothing for them; asking the library for a keyword is not part of this plan.
2. For the own entry the last save wins. A version precondition would need a change of the library.

## Done when

- `git grep -n "x-catalog" -- . ':!.plan'` finds tag fields and the statements about them only.
- The walk over the served schemas fails at `cd9ad125` and passes at the head.
- No row of `rest-api.adoc` waits for the libraries' PLAN-19 or PLAN-20.
- The end-to-end tests of the pickers pass without a change to their expectations.
- The default end-to-end target passes, and both targets of `e2e-sweeps.yml` are `passed` at the merge commit.
- Every open Sonar finding of the pull request is fixed: the read at the head answers `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `x-catalog` is in 56 files outside `.plan`, 31 of them data of the mock, where it stands beside `gdr-link` 54 times and beside `gdr-tag` 6 times, read at `cd9ad125`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: 56 files, 31 data of the mock, 54 beside gdr-link and 6 beside gdr-tag
- OBSERVED: the library refuses a schema whose `gdr-catalogs` is no non-empty array of unique names or stands beside another format than `gdr-link` (`git-forms/doc/design.adoc`, GDR-FORMS-12), read at the library's `95fb718`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: library 3bba92e, git-forms/doc/design.adoc:260-261 and :2523, SchemaChecks.java:88
- OBSERVED: the library's refusals of a tag are listed with their positions in `git-directory/doc/design.adoc`, GDR-DIR-12, read at the library's `95fb718`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: library 3bba92e, git-directory/doc/design.adoc, GDR-DIR-12, :1116-1123
- OBSERVED: `GitPersonDirectory.saveTags(Caller, Attestation, String, List)` takes no version, read at the library's `95fb718`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: library 3bba92e, GitPersonDirectory.java:2617-2618, no version
- OBSERVED: no file of `audit-notary` or `integration-tests` holds `x-catalog`, read at `cd9ad125`.
  - verdict: corroborated | checked_at: f780bfa9c9ba50bc2b01ee301763e1d889474c04 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: git grep x-catalog over both finds nothing

## Expected Surface

- OBSERVED: `web-mock/src/main/resources/scenarios/`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/forms/`
- OBSERVED: `web-app/src/lib/views/documents/pieces.test.ts`
- OBSERVED: `web-app/src/lib/views/documents/release.test.ts`
- OBSERVED: `doc/concepts/choices-and-catalogs.adoc`
- OBSERVED: `doc/concepts/service-catalog.adoc`
- OBSERVED: `doc/concepts/staged-documents.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/references/lenses.md`

## Dependencies and Sequencing

- Depends on: PLAN-11
- Overlaps with: every plan that changes the mock's data or `rest-api.adoc` (PLAN-03, PLAN-05 to PLAN-10, PLAN-13); it runs beside none of them except PLAN-03, whose finished pull request #247 shares three files and no line of the keyword (owner, 2026-12-25).
- Adjacent to: PLAN-19, which follows and changes the values of the same fields; the check of the references on the server, which comes with the documents.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-12-catalog-keyword-of-the-library.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
