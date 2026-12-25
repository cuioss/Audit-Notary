# PLAN-22: No change history in the documents — every document states the current design, and the rule is written down and checkable (the final plan of the epic)

epic: ui-extensibility
workstream: WS-11

> Staged plan spec — one shippable unit of work, ready for `/land-spec` hand-off (`.claude/skills/land-spec/SKILL.md`).
> Lives at `plans/PLAN-22-no-change-history.md` and is queued as one row file, `queue/PLAN-22.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> There is no outline phase and no owner gate in the run: every owner's choice is settled under "Owner's Choices".

## Objective

The owner's rule (2026-12-15, at `handle-open`): the documents of this repository carry no history and no mention of a
change, because git keeps the history. An ADR is a living document, updated as it fits; a concept, a specification, a use
case and a README state the current design and nothing about how it came to be. Where an aspect corresponds, it is changed
with the page: a page is never corrected alone. The repository is pre-1.0, so no page is kept as it was for a reader of an
earlier version.

This plan is the final plan of the epic: it runs after every other plan of the epic has landed, because it sweeps the
pages those plans write, and a sweep before them would be undone by them. It is documents only. It removes what the
epic's own work left in the pages (dated attributions of an owner decision, the letters of the epic's decisions, the ids of
its plans, "corrected", "amended", "no longer", "since", "first version"), restates the sentence as the current rule, and
checks the corresponding pages. The owner's choices (which page keeps a dated record, whether a check runs in CI)
are settled below.

## Deliverables

1. **The ADRs state the current rule only.** Every record in `doc/adr/` (ADR-0001 to the last) says what is decided and why
   it holds today: the "Corrected" paragraph, the sentence about amending another record, the letters and dates of the
   owner's decisions, the ids of the epic's plans and every "was", "no longer" and "first version" are removed or restated
   as the rule; the status line keeps the status word alone (Owner's Choices, 2). Each rule an ADR restates is checked against the pages that state it. The items (7) and
   (8) of PLAN-17's deliverable 7 have already done this for ADR-0007, ADR-0009 and the concept page of
   `configurable-content.adoc`; this deliverable verifies them and covers the rest.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The concepts state the current design only.** The pages of `doc/concepts/` carry no dated attribution of a decision
   (`the owner's decision of 2026-12-09`), no decision letter, no plan id and no sentence about how a rule changed
   (`since`, `no longer`, `corrected`, `replaces`, `formerly`); each sentence is restated as the rule that holds. The pages
   with the most are `configurable-content.adoc`, `choices-and-catalogs.adoc` and `authentication-and-identity.adoc`. The
   section _Tag and Version_ of `choices-and-catalogs.adoc` (`:454-467` at `36e274fa`) still says "Where the interface says
   "tag" for a Git version today" and "The texts change with the implementation of the tags": PLAN-08 has made that change,
   so the section states the rule alone and lists no text to change. `visual-design.adoc:681-682` (at `9b8f34a0`) says that an object
   whose read failed is named by its id in every lens; in the ISMS, risk and incident lenses an object the person may not read
   keeps the loading text in its crumb and is said by the notice of the refusal (`IsmsView.svelte:268-269`,
   `RisksView.svelte:312-313`, `IncidentsView.svelte:340-341`), so the sentence states this exception.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
3. **The specifications state the current requirements only.** The same for the pages of `doc/specification/`, with
   `rest-api.adoc` (the ids of plans and the rows marked as changed), `category-samm.adoc`, `web-app.adoc`, `testing.adoc`
   and `configuration.adoc` first. A row marked `PROVISIONAL` keeps its marker: it states what is not yet agreed, not a
   history. A requirement identifier (`AUN-…`) is never renumbered by this plan. Known instances in the pages PLAN-16
   wrote: `rest-api.adoc` "Each entry of `assessments` gains `maximum`" and "Each point gains `maximum` and `tailoring`",
   and `category-samm.adoc` (specification) AUN-SAMM-5's closing ", unchanged" (read at `8a5e014e`; the idiom "gains" is
   used throughout `rest-api.adoc`, so the sweep takes every one of them). Two statements are corrected with it, at
   `36e274fa`: (a) AUN-WEB-12 (`web-app.adoc:889-904`, its third bullet) asks the search for a tag filter of three lists, while the command palette
   takes one tag, sent as `tagAll`, as the row _Search by tag_ of the same page says; the requirement and
   `doc/use-cases/02-documents.adoc` (its passage on the search) say what the search offers. (b) The measures of AUN-DP-5
   against logging a query string (`data-protection.adoc:250-264`) name Quarkus's own error handler too: for an unhandled
   exception it logs the address of the request with the query (`QuarkusErrorHandler.java:174-178` in the sources of
   `quarkus-vertx-http` 3.40.1; the class of 4.0.2 holds the same message; the run reads the version this repository
   resolves and cites that one). The page says that
   the application answers an unhandled exception itself and logs the path only, and that this is not built yet.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **The use cases, the development pages and the READMEs state the current state only.** The same for
   `doc/use-cases/`, `doc/development/`, `doc/README.adoc`, the module `README.adoc` files and the root `README.md`: the
   statement of what is built and what is open stays, the account of when and by whom a change was made goes. One page
   contradicts itself and is corrected with it: `screenshot-critique.adoc:186-231` (at `36e274fa`) says that the record
   holds no capture of the profile's tags and of the persons table, while its section _The Tags of Persons and Documents,
   Captured_ (`:404`) records both. The two rows name that section, the sentence above the table counts the parts that are
   still not seen (the open list of a catalog picker, a held retired entry, the open person picker), and no capture that
   was not taken is claimed.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
5. **The rule is written down and checkable.** The rule is one sentence in the conventions of `AGENTS.md` and one
   section of `doc/development/README.adoc` (what is history, what is not, the list of the pages that keep a dated fact and
   why), and the search that finds a violation is one recipe in that section (the patterns: a date in prose, a plan id, a
   decision letter, `since`, `no longer`, `corrected`, `amended`, `formerly`, `first version`) whose result is exactly the
   listed exceptions. The recipe is documentation: no CI job is added (Owner's Choices, 3).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Documents only.** No dependency is added. No change to `.github/project.yml` or to `release.current-version`. The
  conventions edit of `AGENTS.md` is one added sentence, and rule 6 of `AGENTS.md` is not touched by this plan.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`); functional pages say what the
  application does, the technology goes to `doc/concepts/application-architecture.adoc`.
- **What is not history.** A citation of an external source with the date it was read at stays (`AGENTS.md`: every statement
  about an external product, standard or law cites the source it was checked against), and so does a date that is data
  (a sample value, a release date a page is about). A statement that a thing is not built yet stays: it is the state, not a
  history. The pages that keep a dated or historical fact are the four of Owner's Choices, 1.
- Every sentence removed is restated as the rule that holds, or dropped when the page already states it; no requirement,
  rule or fact is lost with the history. A page that corresponds to a changed one is changed in the same commit.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`; none of its retired words appears.
- One pull request (the plan changes about 70 files; the limit is 100). When the count passes the limit, the cut is by
  deliverable, one part after the other. Builds as `/land-spec` states, _Builds_.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. CI skips the Sonar job for a pull request that changes `.adoc` and `.md` files alone; `/land-spec`, gate 5, says that
  the count is then not owed and what the landing states (on `main` since #230). The file list of
  that check is read in the worktree of this plan with `git -C <worktree> diff --no-renames --name-only origin/main...HEAD`; an empty list does
  not meet the condition. A failed
  read is `unknown`, never `0`, and blocks the merge.

## Owner's Choices

Settled by the owner on 2026-12-22; the run does not ask again.

1. **The exceptions.** Four places keep a dated or historical fact: the list of retired words in `doc/concepts/terms.adoc`, the
   earlier names in `doc/concepts/brand.adoc`, `doc/development/releasing.adoc`, and the record of captures in
   `doc/development/screenshot-critique.adoc`. A further one the run finds necessary is a question to the owner.
2. **The status line of an ADR** holds the status word alone, without a date and without the account of the decision. A condition
   that is still open (ADR-0002) is stated in the record as the current state.
3. **No CI check.** The search is a recipe in `doc/development/README.adoc`.

## Done when

- `git grep -n -i -E` over `doc`, `README.md` and the module READMEs with the patterns of deliverable 5 returns only the lines
  of the exceptions that `doc/development/README.adoc` lists, each with its reason.
- No page names a plan id of this epic (`PLAN-` followed by digits) or the letter of a decision of this epic, except where the
  id is the library's own or Token Sheriff's and the page cites it as that.
- `doc/adr/` holds no sentence that amends, corrects or supersedes another record, and every ADR's rule agrees with the pages
  that state it.
- `AGENTS.md` carries the rule in one sentence in its conventions, and `doc/development/README.adoc` holds the section and the
  recipe of deliverable 5.
- No requirement identifier was renumbered, and no rule, requirement or fact was lost: the pull request lists, per page, the
  rules that were restated.
- AUN-WEB-12, its row _Search by tag_ and `doc/use-cases/02-documents.adoc` say the same about the search by tag, and
  `data-protection.adoc` names the error handler of Quarkus among the sources of a logged query string, with its citation.
- `screenshot-critique.adoc` lists as not seen only what none of its sections records.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed pages.
- The pull request changes `.adoc` and `.md` files alone and CI skipped the Sonar job, which the landing names; when the job ran,
  the open-finding read at the head is `0`, and a failed read is `unknown`.

## Claim Labels

- OBSERVED: `doc/` holds 60 AsciiDoc files and the repository 7 module `README.adoc` files besides the root `README.md` —
  read at `cf0f4575`. Re-grounded 2026-12-21 at `b2c73c84` (cleanup): `doc/` holds 60 and the repository 5 module
  `README.adoc` files (`audit-notary`, `integration-tests`, `web-app`, `web-e2e`, `web-mock`). The same at `36e274fa` and at `9b8f34a0`.
  - verdict: contradicted | checked_at: 9b8f34a08b3074bac725e0bb5b80774b72861d46 | by: ui-extensibility/cleanup | rescoped: yes | evidence: At 9b8f34a0 doc/ holds 60 AsciiDoc files and 5 module README.adoc files, not 7; the counts are corrected in place and the five files are declared in the surface
- OBSERVED: `git grep -E 'PLAN-[0-9]+'` finds 64 lines in 15 of them (`rest-api.adoc` 16, `configurable-content.adoc` 13,
  ADR-0007 10, `authentication-and-identity.adoc` 5, ADR-0008 5, ADR-0004 4); a decision letter `(decision|decided) ([a-z])`
  36 lines in 8 (`configurable-content.adoc` 12, ADR-0008 12, `choices-and-catalogs.adoc` 4, ADR-0009 4) — read at `cf0f4575`.
  Some of the plan ids are the library's or Token Sheriff's and not this epic's: each is judged. Re-grounded 2026-12-21
  at `b2c73c84` (cleanup): the plan-id pattern finds 54 lines in 13 files (`rest-api.adoc` 17, ADR-0007 10,
  `configurable-content.adoc` 5, `authentication-and-identity.adoc` 5, ADR-0008 5, ADR-0004 4); the decision-letter
  count was not re-measured, the run counts it again before the first edit. At `07261135` (cleanup, after PLAN-07): 57 lines in 14 files.
  At `36e274fa` (cleanup, after PLAN-41): 63 lines in 14 files (`rest-api.adoc` 25, ADR-0007 10); the decision-letter
  pattern `(decision|decided) \([a-z]\)` finds 43 lines in 8 files (`configurable-content.adoc` 14, ADR-0008 12). Both the same at `9b8f34a0`.
  - verdict: contradicted | checked_at: 9b8f34a08b3074bac725e0bb5b80774b72861d46 | by: ui-extensibility/cleanup | rescoped: yes | evidence: At 9b8f34a0 git grep over *.adoc and *README.md finds 63 plan-id lines in 14 files and 43 decision-letter lines in 8 files, not 64 in 15 and 36 in 8; added in place
- OBSERVED: a date of the form `YYYY-MM-DD` appears on 471 lines in 38 files; most are not history (sample data, citations,
  the status line of an ADR), so the count is the population to judge, not the work — read at `cf0f4575`. Re-grounded
  2026-12-21 at `b2c73c84` (cleanup): 482 lines in 39 files of `*.adoc` and `README.md`. At `07261135` (cleanup, after PLAN-07): 488 lines in 39 files.
  At `36e274fa` (cleanup, after PLAN-41): 493 lines in 40 files; the same at `9b8f34a0`.
  - verdict: contradicted | checked_at: 9b8f34a08b3074bac725e0bb5b80774b72861d46 | by: ui-extensibility/cleanup | rescoped: yes | evidence: A YYYY-MM-DD date stands on 493 lines in 40 files at 9b8f34a0, not 471 in 38; the count is the population to judge, not the work
- HYPOTHESIS: the other plans of the epic add more of the same to the pages they write (PLAN-16, PLAN-19, PLAN-06, PLAN-07,
  PLAN-08, PLAN-17, PLAN-21); the sweep is therefore sequenced after all of them and counts again before its first edit.
  - verdict: corroborated | checked_at: 9b8f34a08b3074bac725e0bb5b80774b72861d46 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: Every other plan has landed; the plan-id lines rose from 57 at 07261135 to 63 at 9b8f34a0; the run counts again before its first edit

## Expected Surface

- OBSERVED: `AGENTS.md`
- OBSERVED: `README.md`
- OBSERVED: `doc/README.adoc`
- OBSERVED: `doc/adr/`
- OBSERVED: `doc/concepts/`
- OBSERVED: `doc/specification/`
- OBSERVED: `doc/use-cases/`
- OBSERVED: `doc/development/`
- OBSERVED: `audit-notary/README.adoc`
- OBSERVED: `integration-tests/README.adoc`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `web-mock/README.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-06, PLAN-07, PLAN-08, PLAN-16, PLAN-17, PLAN-19, PLAN-21, PLAN-23, PLAN-24, PLAN-40, PLAN-41, PLAN-42
- Overlaps with: every plan of the epic that writes a page (the whole of `doc/`) — sequenced after all of them, as the final plan, so the sweep covers what they write.
- Adjacent to: PLAN-17's deliverable 7 items (7) and (8) (the ADR rule and the two edits of `configurable-content.adoc`, which this plan verifies and does not redo) and rule 6 of `AGENTS.md` (changed by the operator's chore pull request #174, merged; this plan does not touch it).

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-22-no-change-history.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
