# PLAN-11: The placement record is accepted, and the incident requirements name the parts

epic: configurable-content-implementation
workstream: WS-06

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Two decisions of the owner of 2026-12-25 are not in the documents. ADR-0008 is accepted, with its section on the path-scoped signer corrected to what the library built for R6; and the
fields of an incident lie in the part of their stage, which AUN-IR-1 to AUN-IR-3 do not say. This plan writes both. It changes documents only.

## Deliverables

1. **ADR-0008 is accepted and follows R6 as built.** The status is _Accepted_, and the sentences that call the record a proposal or R6 unanswered go. _The Path-Scoped Human Signer and
   the Frozen Repository_ states GDR-STORE-26: an entry of the allowed signers carries `paths="..."`; the library judges the paths a commit changes against each of its parents, not the
   tree outside the path; a commit signed with a restricted key that changes a path outside holds the branch before it, and a commit above 16 MiB does the same while an entry is restricted;
   every other unverified commit is only listed and holds nothing. Reads serve the last commit before the held one, a save is refused, a draft may still be written. The branch is read on once a later
   commit has restored every file the offending commit changed outside its paths, **signed with a key without restriction**: a configuration administrator's own key cannot end the stop. The parts of
   _Implementation Order_ and the _Risks_ follow; the parts that depend on R7 stay as they are.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The risk the owner accepted.** _Risks_ names it: in a repository the configuration area shares with documents, an unsigned commit is only listed, and what it changed is read. An
   installation that does not accept it keeps the configuration area in a repository of its own.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
3. **The pages that repeat the rule.** AUN-CONF-4, AUN-CONF-5 and _The Frozen Repository_ of `configuration.adoc`, the row `REPOSITORY_FROZEN` of `rest-api.adoc`, ADR-0007 (_Two Writers_) and
   the sentence in `architecture-and-modules.adoc` say the same as the record, and none says that the library has no such function. The state "not built yet" of the application stays.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **The incident fields lie in the parts.** AUN-IR-1 to AUN-IR-3 name every field by the part of its stage (`/triage/aware-at`, `/response/resolved-at`, `/notifications/nis2-notification/sent-at`);
   `title` alone stays in `document.yaml`. The path table, the deadline table and the mandatory fields agree with the mock's schema. The note in the concept that the specification does not follow
   yet goes, and so does the provisional mark of this one point in both pages and in the register. The other provisional points keep theirs.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): a page states the state that holds,
  and the marks "not built yet" go with the part this plan builds.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- At most 100 files per pull request.
- The pull request implements nothing and carries the label `skip-bot-review`; the checks of the merge condition stay.
- A statement about the library cites its requirement by absolute address, read at the library's `main`, not from this spec.
- ADR-0009 is _Proposed_ as well. Its status is not part of the owner's word and is not changed.
- **Size:** about 10 files.

## Owner's Choices

1. ADR-0008 is accepted with the correction; a further requirement to the library was rejected (2026-12-25).
2. The fields lie in the parts; the fields at the root were rejected (2026-12-25).
3. Who holds the unrestricted key that ends a stop is not decided. The record says that an installation needs one and that it is a different key from the configuration administrator's; it
   names no role, and lists the choice under its open points.

## Done when

- ADR-0008 reads _Accepted_, and no page says that R6 is open, staged or unanswered: `grep -rn "R6" doc` returns only statements of what the library does or what the application has not built.
- No page still says that the test is on the tree outside the path, or that a configuration administrator ends the stop with their own key.
- Every field path of AUN-IR-1 to AUN-IR-3 exists in `web-mock/src/main/resources/scenarios/data/categories-incident-reports-schema.json`.
- The AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` pass for the changed pages.

## Claim Labels

- OBSERVED: R6 is the library's GDR-STORE-26 (`doc/requirements/git-store.adoc`), read at the library's `95fb718`; the repair needs a key "valid and without restriction at its time".
  - verdict: corroborated | checked_at: 8a6f1862 | by: configurable-content-implementation/analyze | rescoped: n/a | evidence: GDR-STORE-26 at the library's 1f8415a: repair by a key valid and without restriction at its time
- OBSERVED: ADR-0008 describes the test on the tree, the listed changes of an unsigned commit as reaching the documents only through a signed one, and a repair by a configuration administrator, read at `cd9ad125`.
- OBSERVED: `category-incident-reports.adoc` (specification) says "which of the two layouts holds is not decided here"; the concept has a note that the specification does not follow, read at `cd9ad125`.
- HYPOTHESIS: no further page repeats the rule of the frozen repository; confirm with `grep -rn "REPOSITORY_FROZEN\|_frozen_repository\|path-scoped" doc`.
  - verdict: contradicted | checked_at: 8a6f1862 | by: configurable-content-implementation/analyze | rescoped: yes | evidence: deployment, application-architecture and data-protection-and-repository-layout repeated the rule; corrected in #252

## Expected Surface

- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`
- OBSERVED: `doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/concepts/category-incident-reports.adoc`
- HYPOTHESIS: `doc/concepts/data-protection-and-repository-layout.adoc` (only if it repeats the rule)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-05 and every later plan in `rest-api.adoc`; PLAN-06 and PLAN-10 in `doc/adr/`. No file is shared with PLAN-03.
- Adjacent to: parts 2 to 6 of ADR-0008, which build what the record says.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-11-placement-record-and-incident-fields.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
