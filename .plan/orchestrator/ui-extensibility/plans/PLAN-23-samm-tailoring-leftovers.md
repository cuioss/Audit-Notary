# PLAN-23: SAMM tailoring leftovers — the specification, the use case, the REST register and the configuration example agree with the tailoring they describe

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-23-samm-tailoring-leftovers.md` and is queued as one row file, `queue/PLAN-23.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

PLAN-16 (#171, merged as `8a5e014e`) wrote the SAMM tailoring into the concept, the specification, the use cases and the
REST register. Its three-layer read (landings/PLAN-16.md) found one major and four minors in those pages, all of them
places where a page does not agree with the page beside it. This plan corrects them, documents only, and changes no
requirement: the rule (decision (k)), the live tailoring and the recorded tailoring (decision (s)) stay as they are.

## Deliverables

1. **The SAMM specification and the use case agree with the rule.**
   - The configuration table of `doc/specification/category-samm.adoc` names the comparison of two released assessments
     as `<<AUN-SAMM-5>>, second point`; the second point of AUN-SAMM-5 is now the left-out rule and the comparison is the
     fourth. The row names the requirement point that states the comparison.
   - AUN-SAMM-5 (and the same sentence in `doc/concepts/category-samm.adoc`) says a left-out security practice counts
     "with a target of 0, in the business function and overall averages". AUN-SAMM-5 averages scores, not targets; the
     sentence says that the score of a left-out practice is 0.0 and its target is 0.
   - UC-SAMM-8 of `doc/use-cases/04-samm.adoc` says that open assessments "ask and count only the parts in use", which
     reads as if a left-out part does not count; the rule is that a left-out practice counts as not performed. The flow
     step says what the rule says, as the use case's outcome and variations already do.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The REST register and the configuration example show the tailoring the text describes.**
   - The example body of `GET /api/v1/reports/samm-trend` in `doc/specification/rest-api.adoc` carries `maximum` on each
     point, `tailoring` and `tailoringDiffers`, as the row and the bullet below it say; the single-scope trend and the
     compare body already do.
   - The SAMM example of `doc/concepts/configurable-content.adoc` shows the layout the SAMM concept describes: the
     complete list per pinned model version, with the off marker on a part that is left out, and every model version the
     table beside it names as pinned.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`, the persona
  `plan-marshall:persona-documenter`).
- **No requirement changes.** An `AUN-` identifier is neither renumbered nor reworded in meaning; a row marked
  `PROVISIONAL` keeps its marker. A change a page makes is made on the page that corresponds to it in the same commit.
- The pages state the current design only: no sentence about how a rule changed.
- At most 100 files in the pull request (the plan changes five). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION; the gate
  reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The comparison row of the configuration table in `doc/specification/category-samm.adoc` names the point of AUN-SAMM-5
  that states the comparison, and a search for `second point` finds no reference to a point that no longer says it.
- AUN-SAMM-5 and the concept give the score and the target of a left-out security practice separately; the flow step of
  UC-SAMM-8 no longer says that open assessments count "only the parts in use".
- The trend example of `doc/specification/rest-api.adoc` carries the three members; the SAMM example of
  `configurable-content.adoc` shows the version key and the off marker.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the configuration table row `Part comparison of two released assessments` names `<<AUN-SAMM-5>>, second point`
  (`doc/specification/category-samm.adoc:303-306`), and the second bullet of AUN-SAMM-5 is the left-out rule while the
  comparison is the fourth (`:100-111`) — read at `8a5e014e`.
- OBSERVED: the example body of `GET /api/v1/reports/samm-trend` (`doc/specification/rest-api.adoc:3037-3064`) carries
  none of `maximum`, `tailoring`, `tailoringDiffers`, while the bullet at `:3077-3079` names them — read at `8a5e014e`.
- OBSERVED: UC-SAMM-8's flow step `[S] tailoring.apply` reads "open assessments ask and count only the parts in use"
  (`doc/use-cases/04-samm.adoc:335-337`) — read at `8a5e014e`.
- HYPOTHESIS: the SAMM example of `doc/concepts/configurable-content.adoc` (`:401-431`) shows one flat `tailoring` list
  with no version key and no off marker, and pins one model version where the table at `:188` names two — confirm or
  refute at `doc/concepts/configurable-content.adoc` § `tailoring` example (verify-at-outline)

## Expected Surface

- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/use-cases/04-samm.adoc`
- OBSERVED: `doc/specification/rest-api.adoc` [append]
- OBSERVED: `doc/concepts/configurable-content.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-16
- Overlaps with: PLAN-17 (`doc/specification/category-samm.adoc`, `doc/specification/rest-api.adoc`,
  `doc/concepts/configurable-content.adoc`) and PLAN-21 (`doc/specification/category-samm.adoc`,
  `doc/specification/rest-api.adoc`); PLAN-06, PLAN-07 and PLAN-08 append to `rest-api.adoc`. It is emitted when the
  operator accepts those overlaps or after PLAN-17 has landed.
- Adjacent to: PLAN-22 (the no-change-history sweep), which runs after this plan and sweeps the pages it changes.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-23-samm-tailoring-leftovers.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
