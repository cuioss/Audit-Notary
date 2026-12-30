# PLAN-22: The pages say who ends a stop, and what a frozen repository refuses

epic: configurable-content-implementation
workstream: WS-06

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Part 4 of ADR-0008, the path-scoped signer and the frozen repository, will be built from the text of the ADR and of `configuration.adoc`. That text leaves open who holds the key that ends a stop, which the owner has decided, and it has seven small
errors that the analysis of PLAN-11 found. This plan writes the decision down and corrects the seven. It changes documents only.

## Deliverables

1. **Who ends a stop.** ADR-0008 states the owner's decision in _The Path-Scoped Human Signer and the Frozen Repository_, in the paragraph on the end of the stop: the operator of the server holds the key without a path restriction, keeps it offline and away from the server, signs the commit that restores the files,
   and pushes it with the technical user's credential. The rights to push to `main` stay as AUN-AUTH-5 states them. The consequence that one role can then sign and push anywhere in the repository is named. The first point of _Open Points_ goes; the second stays as it is.
   `configuration.adoc`, _The Frozen Repository_, states the rule in place of "who holds it is open" and links to the ADR's section, and _Operating Duties_ of `doc/concepts/deployment.adoc` names the duty where it asks for the further key.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The seven corrections.**
   - Reads of a frozen repository serve the last commit before the held one on its branches; a version tag on the offending commit is not held and is still read (ADR-0008, `configuration.adoc`).
   - A root commit changes every file, beside the rule on the changed paths of a commit (ADR-0008, `configuration.adoc`).
   - Every page that lists what a frozen repository refuses lists the same: a save, a transition, a release and the request of a release (`configuration.adoc` in AUN-CONF-4 and in _The Frozen Repository_, ADR-0008, ADR-0007; `rest-api.adoc` has the full list).
   - The sentence that a repository without a configuration area "knows no human signer" goes: the allowed signers hold for every repository, so a commit signed with a restricted key that changes a path outside its paths freezes that one too (ADR-0008).
   - The alternative _The configuration in a repository of its own_ says that the path-scoped signer limits what a restricted key signs, not every human write, as the accepted risk on unsigned commits states (ADR-0008).
   - The decided point on the stages of an incident no longer stands in the list headed _Decided provisionally_; the numbers that other places cite stay right (`rest-api.adoc`).
   - Back-dating a commit undoes a restriction that narrows a used key by validity periods; the sentence says so, as the library does (`doc/concepts/deployment.adoc`).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- Documents only: no code, no test and no schema changes. No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): the decision is stated as the rule, without a date or the options that were rejected before it.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- A statement about the library cites its concept or requirement by absolute address (`AGENTS.md`).
- What is not built stays marked as not built.
- Out of scope: that the library also holds a branch for a tree above its bound, and stops a branch it cannot check (GDR-STORE-26). A deviation the run finds beyond this spec is reported, not corrected.
- The pull request carries `skip-bot-review`, because it changes no code; the checks still pass before the merge.

## Owner's Choices

1. The operator of the server holds the key that ends a stop and pushes the repair with the technical user's credential (2026-12-30).
2. The seven corrections and the decision go into one plan (2026-12-30).

## Done when

- No page says that it is open or undecided who holds the key that ends a stop, and ADR-0008, `configuration.adoc` and `doc/concepts/deployment.adoc` name the same holder and the same way to push.
- _Open Points_ of ADR-0008 keeps the point on the move of the catalogs.
- Each of the seven corrections is in every place its item names, and no page claims the opposite.
- AUN-AUTH-5 is unchanged.
- The AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` find nothing in the changed files.

## Claim Labels

- OBSERVED: ADR-0008 leaves the holder open at `:344-346` and in the first of _Open Points_ (`:555-562`), and `configuration.adoc:915` says "who holds it is open", read at `8792249e`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- OBSERVED: ADR-0008 says of the reads "the last commit before the held one" (`:328`), names a merge and a rename but no root commit (`:309-310`), and says "knows no human signer" (`:348`) and "limits human writes" (`:596`), read at `8792249e`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- OBSERVED: `configuration.adoc:793-797` names saves only, and `:902` saves and releases; ADR-0007 names saves only (`:343-345`); `rest-api.adoc:81` names a save, a transition, a release and the request of a release, read at `8792249e`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- OBSERVED: the decided point stands in the list _Decided provisionally_ for the incident reports at `rest-api.adoc:8540`, read at `8792249e`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- OBSERVED: `doc/concepts/deployment.adoc:123-125` says without the qualifier that back-dating undoes a restriction added to a used key, and `:128` asks for the further key without naming its holder, read at `8792249e`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- OBSERVED: the library covers branches only, counts every file of a root commit as changed, and lets a repair reach `main` only through a push with the technical user's credential (GDR-STORE-26; `identity-and-signing.adoc`, _Paths of a Signing Key_), read at `d44ae83c`.
  - verdict: corroborated | checked_at: 8792249e87d73f04c45dbc3ba8d77b4c6c835fd9 | by: configurable-content-implementation/handle-open | rescoped: n/a | evidence: read at the named lines when the plan was staged
- HYPOTHESIS: the line numbers move with PLAN-21, which changes the same files. Find each passage by its words, and verify that PLAN-21 left it standing.

## Expected Surface

- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`
- OBSERVED: `doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/concepts/deployment.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-21
- Overlaps with: PLAN-03 of the epic `mock-becomes-the-server` in ADR-0008, `configuration.adoc` and `rest-api.adoc`. The one that lands second merges `main` first.
- Adjacent to: part 4 of ADR-0008, which is not planned yet and is built from this text.

## Hand-Off Command

The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/configurable-content-implementation/plans/PLAN-22-wording-of-the-frozen-repository.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
