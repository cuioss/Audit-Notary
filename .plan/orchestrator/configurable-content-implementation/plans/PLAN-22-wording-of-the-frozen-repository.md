# PLAN-22: The pages say who ends a stop, and what a frozen repository refuses

epic: configurable-content-implementation
workstream: WS-06

> Staged plan spec, one shippable unit of work, ready for `/land-spec` (`.claude/skills/land-spec/SKILL.md`). The orchestrator emits
> the command below; it never launches the plan. The spec is self-sufficient, and the run has no outline phase: "verify" in a
> HYPOTHESIS means before the run builds on it.

## Objective

Part 4 of ADR-0008, the path-scoped signer and the frozen repository, will be built from the text of the ADR and of `configuration.adoc`. That text leaves open who holds the key that ends a stop, which the owner has decided, and it has seven small
errors that the analysis of PLAN-11 found. It also misses two reasons for which the library stops a branch since then. This plan writes the decision down, corrects the seven and names the two. It changes documents only.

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
3. **The two further reasons for a stop.** ADR-0008 and _The Frozen Repository_ of `configuration.adoc` name them, as GDR-STORE-26 of the library states them, and part 4 of _Implementation Order_ covers them:
   - A commit whose tree is above the library's bound (GDR-CORE-9), or whose tree cannot be read, holds the branch, also when no key is restricted. The repository is frozen as for an offending commit, but the stop ends in another way: once the tree is within the bound again, and with the whole tree restored by a key without restriction
     when a restricted key signed that commit or the one after it. The sentences that every other unverified commit holds nothing, and that the page names files changed outside the path, are true beside it.
   - A branch the library cannot check takes no save, and with `main` in that state no release. It is a state of its own and not a held branch: when a fetch found the fault, the readers go on with the tip that was checked last, and when the opening found it, nothing is read from the branch. It ends with the fetch that can check the branch again, not with a repair commit. Which outcome the application answers with is not decided; the text says that part 4 settles it.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- Documents only: no code, no test and no schema changes. No dependency is added, and `.github/project.yml` is not touched.
- The documents carry no history (`doc/development/README.adoc`, _No History in the Documents_): the decision is stated as the rule, without a date or the options that were rejected before it.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`.
- A statement about the library cites its concept or requirement by absolute address (`AGENTS.md`).
- What is not built stays marked as not built.
- A deviation the run finds beyond this spec is reported, not corrected.
- The pull request carries `skip-bot-review`, because it changes no code; the checks still pass before the merge.

## Owner's Choices

1. The operator of the server holds the key that ends a stop and pushes the repair with the technical user's credential (2026-12-30).
2. The seven corrections and the decision go into one plan (2026-12-30).

Deliverable 3 is the orchestrator's decision (2026-12-31), not the owner's.

## Done when

- No page says that it is open or undecided who holds the key that ends a stop, and ADR-0008, `configuration.adoc` and `doc/concepts/deployment.adoc` name the same holder and the same way to push.
- _Open Points_ of ADR-0008 keeps the point on the move of the catalogs.
- Each of the seven corrections is in every place its item names, and no page claims the opposite.
- ADR-0008 and `configuration.adoc` name the tree above the bound and the branch that cannot be checked, each with a link to GDR-STORE-26, and neither page says that only a commit outside the paths or one above 16 MiB stops a repository.
- AUN-AUTH-5 is unchanged.
- The AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` find nothing in the changed files.

## Claim Labels

- OBSERVED: ADR-0008 leaves the holder open at `:344-346` and in the first of _Open Points_ (`:556-563`), and `configuration.adoc:923` says "who holds it is open", read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: ADR-0008 says of the reads "the last commit before the held one" (`:328`), names a merge and a rename but no root commit (`:309-310`), and says "knows no human signer" (`:348`) and "limits human writes" (`:597`), read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: `configuration.adoc:799-803` names saves only, and `:910` saves and releases; ADR-0007 names saves only (`:343-345`); `rest-api.adoc:81` names a save, a transition, a release and the request of a release, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: the decided point stands in the list _Decided provisionally_ for the incident reports at `rest-api.adoc:8550`, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: `doc/concepts/deployment.adoc:123-125` says without the qualifier that back-dating undoes a restriction added to a used key, and `:128` asks for the further key without naming its holder, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: the library covers branches only, counts every file of a root commit as changed, and lets a repair reach `main` only through a push with the technical user's credential (GDR-STORE-26; `identity-and-signing.adoc`, _Paths of a Signing Key_), read at `85bbeecb`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb
- OBSERVED: the library holds a branch before a commit whose tree is above the bound or cannot be read, with and without a restricted entry, and stops a branch it cannot check (`git-store.adoc:541-573`), read at `85bbeecb`; no page of `doc/` names either, read at `620bb440`.
  - verdict: corroborated | checked_at: 620bb440620ce65d31fe3effecbb6a78b8df11e9 | by: configurable-content-implementation/cleanup | rescoped: n/a | evidence: read again at 620bb440 and, for the library, 85bbeecb

## Expected Surface

- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc`
- OBSERVED: `doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/concepts/deployment.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-21
- Overlaps with: the next plan of the epic `mock-becomes-the-server`, not staged yet, as far as it changes `configuration.adoc` or `rest-api.adoc`. The one that lands second merges `main` first.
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
