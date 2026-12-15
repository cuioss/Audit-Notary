# PLAN-21: Proposals — the design proposals that no other staged plan carries (the standing collection plan for proposals; the configuration files as contracts first)

epic: ui-extensibility
workstream: WS-10

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-21-proposals.md` and is queued as one row file, `queue/PLAN-21.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

This is the standing collection plan for proposals (operator word, 2026-12-14, at `handle-open`): a proposal is an
improvement to a concept, a specification or a use case that is not a defect, that an ingestion message, a landing
analysis, an issue gather or the operator's own reading raised, and that fits the surface of no other staged plan or would
push that plan past its size. Decision (ak) covers defects, not proposals, so a proposal never goes to PLAN-20. While this
plan is staged, a proposal is appended as one more deliverable (up to 8); once the plan is launched it keeps its size, and
the next proposal waits for a successor of it. Each deliverable names its proposal and its source, and a choice inside it
is asked of the owner at this plan's outline, never answered in the spec.

It starts with the proposals of the ingestion message `data-contracts-ingestion-2026-12-14-001` (a read of this repository
at `f1013f4` against the framework of a heise Developer article on data contracts, cited by that message and not read
here): the configuration files of Audit Notary follow a principle, not yet one contract. The plan writes it down. It is
documents only, and the concept pages it extends are those of PLAN-03 and PLAN-17. The tenth proposal of the message
(C10, name the limit of each presence check) belongs to PLAN-14's deliverable 3 and goes to its mailbox on the operator's
word; it is not carried here.

## Deliverables

1. **One contract for every kind of configuration file, and the split of schema and policy (C1, C2).** One section of
   `doc/specification/configuration.adoc` states what every configuration file follows, as a table with one row per kind
   (`audit-notary.yaml`; the files of a category or module — `category.yaml`, `kinds.yaml`, schema, workflow, template,
   recipes, messages; the catalog declarations; `texts/`; the module files `modules/<id>.yaml` and the SAMM model variants `modules/samm/models/<version>/`) and per kind: where its schema lives and its version
   field, its unknown-key policy, its validation points (draft, save, apply, start, offline), the error shape (file, pointer,
   code, never a value), the right that owns it and the monitoring signal. The same section names the split: the schema says
   what may appear, a named policy check with its own code says what must appear (the schema of `audit-notary.yaml` requires
   no key but `application-version`, while a scalar setting missing from a configuration the application wrote is a
   separate rule; PLAN-16's "every business function and security practice listed" is a policy check, not a schema rule).
   Whether the section is a page section or an ADR is asked at the outline.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **A named owner per category and module, and the layout of the configuration area (C8, C9).** An optional `owner` (a
   team or a role, as a catalog reference) in `category.yaml` and in the module files, shown in the administration views: a
   right says who may change a file, an owner says who answers for it and agrees changes with its users (today there are
   only the rights `administer-configuration`, `administer-categories` and `administer-catalogs`, and the commit trailers
   name a pseudonym). The layout of the configuration area is extended for the per-module files, the catalog declarations
   and the SAMM language variants, the path scope of the second writer follows the new layout, and the page settles where
   the pinned SAMM model versions live, since ADR-0007 calls them structure. Re-grounded 2026-12-15 at `6f8cc87` (the claims 0, 2 and 8): PLAN-03 (#164) already put `modules/` and the SAMM variants into the layout (`configuration.adoc:88-93`), made the path scope four entries (`:808-809`) and settled where the pinned versions live (`modules/samm/models/<version>/`, `:318`, `category-samm.adoc:23,147`); what is left of this deliverable is the catalog declarations, the optional `owner`, and the words of the layout page for all of it.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
3. **A severity per rule, a time-boxed exception, and drift monitors (C3, C6, C7).** Every configuration and category rule
   gets a severity decided in advance, `error` blocks and `warning` is shown in the administration views (candidates for
   `warning`: an unknown icon, a German text equal to the English one outside a named list, a business function left
   empty); the category codes already carry `severity` `error` and `warning`, the configuration codes carry only errors.
   A confirmed activation that leaves saved, unreleased documents invalid becomes a dated, recorded exception with an end
   date, a Due item for the category administrators until the documents validate again and a warning after the end date
   (UC-KND-4; today "confirmed, not blocked" has no deadline and no follow-up). AUN-GEN-5 gains the drift signals: the lag of
   the applied configuration commit behind the head, rejected and skipped commits, frozen repositories, and a scheduled
   re-check of stored documents against the current schemas, which makes the time-box measurable.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **A version for category definitions, recorded with each saved document (C5).** The open point "Schema evolution" of
   `doc/use-cases/09-categories.adoc` is answered: each document type's schema has a version (or the configuration commit
   is used), each saved document records it, so that the compatibility report has a baseline and a released document is
   shown and validated against the schema it was saved with. The library has no notion of either, so the page states the
   requirement the application makes of the library (the library side, recording the configuration revision with a save, was
   proposed to `libraries-iteration-2` by the same ingestion session, and its answer is read before the page settles the
   format).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
5. **Published schema files and a CI recipe for the configuration repository (C4).** The page states that the schemas are
   files a CI job and an editor can use, and the deployment page documents a CI recipe that runs `--validate-config` over the
   configuration repository on every push. A configuration change takes effect with the administrator's own save and needs
   no second approval, so the offline check is the only place a second, mechanical look can happen before a change is applied.
   Whether the recipe is recommended or required is the owner's decision, asked at the outline. The files themselves are
   built by the implementation plan of the configuration format, which is not staged.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
6. The add act of a schema table: one wording for all, or a name per table (operator question, asked at the outline). The three pages that state "every table has the same Add row act" (doc/concepts/web-app.adoc:533, doc/concepts/visual-design.adoc:934 and doc/specification/rest-api.adoc:8644) state the decision the operator takes. Today TableField.svelte passes neither addLabel nor rowName to DataTable, so several tables on one page read alike, and the edit and remove acts read "Edit row N" and "Remove row N". The wording is the operator's; the outline asks it and the three pages record the answer. A name per table is a change of the view and is staged as a plan of its own on the operator's word; this deliverable changes pages only.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
7. The limit of each presence check, one sentence each (proposal C10 of the message `data-contracts-ingestion-2026-12-14-001`, placed here because the plan it named, PLAN-14, has shipped; a design proposal, not a defect, under the standing rule for proposals). Three checks prove presence and nothing more: "both languages hold the same keys" (`doc/specification/web-app.adoc:529`, read at `2bcc778`), the code `MESSAGES_MISSING` (`rest-api.adoc:5726`) and the code `FILE_NOT_FOUND` for `web.information-text` (`rest-api.adoc:6303`; the information text is the one the directory form shows, GDPR Art. 13, `directory.adoc:56`). The deliverable adds to each place one sentence that says a green check proves that the key or the file is present, not that the translation or the legal text is adequate. The wording of the three sentences is asked at the outline and the pages record it; no code changes.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
8. Name the limit of the forced-colors check: one page is tested, the views are not (a coverage gap carried from the closed epic quality-improvements, its PLAN-22 residue part (d), inbox `quality-improvements-014`; a design proposal, not a defect, under the standing rule for proposals; the operator chose to place it here at `handle-open`, 2026-12-15, over a trigger-armed Watch). Read at `origin/main`: `web-e2e/tests/forced-colors.spec.js` is the only test that runs with `forcedColors: 'active'`; `a11y-sweep.spec.js` and `theme-readability.spec.js` do not use it, so no view is checked under forced colours. `doc/concepts/visual-design.adoc:901-902` says that the forced-colors test "checks each" of the listed elements, which a reader can take for a check of every view. The deliverable adds one sentence there that names what the test covers (the configuration page) and that neither sweep runs under forced colours. Whether a forced-colors pass over the views is built stays open and is the owner's; the wording of the sentence is asked at the outline and the page records it; no code changes.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Documents only.** No dependency is added. No change to `.github/project.yml` or to `release.current-version`.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`); functional pages say what the
  application does, the technology goes to `doc/concepts/application-architecture.adoc`.
- Every statement about an external product cites the page it was read at (`AGENTS.md`). The framework of the article behind
  the proposals is named by the ingestion message and was not read for this spec: a page that builds on it reads the
  article first or cites only what this repository states.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`; none of its retired words appears.
- A choice inside a deliverable (a page section against an ADR, recommended against required, the format of the version) is
  asked of the owner at the outline. This plan states it as open and never decides it.
- A proposal appended later states its source and its place in the surface here, and does not widen a deliverable that is
  already written.
- At most 100 files in the pull request (the plan changes about 6). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- `doc/specification/configuration.adoc` holds one section with a row per kind of configuration file and the columns of
  deliverable 1, and the named split of schema and policy; the two definitions of a switched-off category are one (met by PLAN-03 (#164), `configuration.adoc:159-161`; the text in code and messages, `CategoryOverview.svelte:14` and `messages_en.properties:2232,2342`, is outside this documents-only plan), and the page and the use case `doc/use-cases/09-categories.adoc` state the same unknown-key policy for the
  category files, the recipes and the catalog declarations.
- The configuration page and the category use case name an optional owner, and the layout of the configuration area lists
  the per-module files, the catalog declarations and the SAMM language variants with the path scope of the second writer.
- Every rule of the configuration codes and the category codes in `doc/specification/rest-api.adoc` carries a severity; the
  time-boxed exception of UC-KND-4 has an end date, a Due item and a warning after it; AUN-GEN-5 lists the drift signals.
- The point "Schema evolution" of the category use case is closed with the recorded version, or names the library answer it
  waits for.
- The deployment page documents the CI recipe for `--validate-config`, and the question "recommended or required" is answered
  by the owner in the page or stated as open with the owner named.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed pages.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; The three pages state one and the same rule for the add act of a schema table, the one the operator named at the outline (one wording for every table, or the label of each table named); no page keeps the sentence "every table has the same Add row act" when the operator named a label per table; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages; Each of the three places states in one sentence that its check proves presence only and not the adequacy of a translation or of a legal text; no page claims, for a green presence check, that the text is correct; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages; The page names in one sentence the page that the forced-colors test covers and states that neither sweep runs under forced colours; no page claims that the views are checked under forced colours; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed page.

## Claim Labels

- OBSERVED: `doc/specification/configuration.adoc:146` says a switched-off category stays in the list, marked `off: true`, and
  `doc/use-cases/09-categories.adoc:404` says anything not listed is off (the contradiction is PLAN-03's deliverable 5) —
  read at `c5a2e85`.
  - verdict: contradicted | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: yes | evidence: Gone: PLAN-03 (#164) made it one rule (configuration.adoc:159-161 re-read; 09-categories.adoc:451-455 re-read: a missing entry is refused, not read as off); the sentence anything not listed is off no longer exists in the documents; code and messages still say it (CategoryOverview.svelte:14 re-read, messages_en.properties:2232,2342) [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `configuration.adoc:199` says the schema requires no key but `application-version`, and `:271` lists a scalar
  setting missing from a configuration the application wrote as a validation rule — read at `c5a2e85`.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: configuration.adoc:222 the schema requires no key but application-version; :379 scalar setting missing in the Validation paragraph; cites drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `configuration.adoc:631` says a change takes effect with the administrator's own save and needs no second
  approval; `:676` says the configuration area's path holds exactly three entries — read at `c5a2e85`.
  - verdict: contradicted | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: yes | evidence: First half holds (configuration.adoc:759); the second is false: configuration.adoc:808-809 (re-read) says the path holds exactly four entries (audit-notary.yaml, modules/, categories/<category>/, texts/), not three [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `doc/use-cases/09-categories.adoc:365` holds the open point "Schema evolution" and `:379` the provisional
  decision "confirmed, not blocked" — read at `c5a2e85`.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 09-categories.adoc:412 Schema evolution is an open point; :429 decided provisionally; cites drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: the category codes carry `severity` `error` and `warning` in `doc/specification/rest-api.adoc` (the example at
  `:5723-5726`) — read at `c5a2e85`; whether a configuration code carries a warning anywhere is HYPOTHESIS: confirm or
  refute at `doc/specification/rest-api.adoc` § the configuration codes (verify-at-outline).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: The category codes carry severity error and warning; the example now stands at doc/specification/rest-api.adoc:5890-5895 (error at :5890-5893, warning UNUSED_MESSAGE at :5895); the old cite :5723-5726 moved with PLAN-16 and PLAN-19; whether a configuration code carries a warning stays HYPOTHESIS (verify-at-outline) [re-grounded c3741ff0 by ui-extensibility/cleanup]
- OBSERVED: the offline check is offered "for example in the CI of the Git server" at
  `doc/concepts/application-architecture.adoc:192` and `doc/use-cases/09-categories.adoc:143` — read at `c5a2e85`.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: application-architecture.adoc:192 and 09-categories.adoc:177 name the CI of the Git server; cite drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: `doc/specification/architecture-and-modules.adoc:310` is the anchor `AUN-GEN-5` — read at `c5a2e85`.
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: architecture-and-modules.adoc:332-333 carries AUN-GEN-5; cite drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- HYPOTHESIS: no `*.schema.json` exists outside `node_modules` — confirm or refute with a search of the repository
  (verify-at-outline; the ingestion message states it at `f1013f4`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: No *.schema.json file is tracked; the bundled schema of configuration.adoc:101 is not built [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- HYPOTHESIS: the proposals and their "built today" statements of the ingestion message hold beyond the lines re-read above
  — confirm or refute at the archived message `inbox/archive/data-contracts-ingestion-2026-12-14/` in the ledger, line by line
  at the outline (verify-at-outline).
  - verdict: contradicted | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: yes | evidence: Several built-today statements of the ingestion message are stale after #164: off is one rule (claim 0); the path holds four entries (claim 2); the pinned SAMM versions live in modules/samm/models/<version>/ (configuration.adoc:318, category-samm.adoc:23,147); C2 to C6 still hold; C7 not re-read [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- Verify-first clause: the line numbers of the configuration page moved by about 15 lines between `f1013f4` and `c5a2e85`
  (#155); every line cited here is re-read at the outline against the head it starts from.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan; every configuration.adoc cite of the spec is stale by 14 to 132 lines; the outline re-reads them [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]

## Expected Surface

- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/specification/rest-api.adoc` [append]
- OBSERVED: `doc/specification/architecture-and-modules.adoc` [append]
- OBSERVED: `doc/concepts/deployment.adoc` [append]
- OBSERVED: `doc/concepts/application-architecture.adoc` [append]
- OBSERVED: `doc/concepts/web-app.adoc` [append]
- OBSERVED: `doc/concepts/visual-design.adoc` [append]
- OBSERVED: `doc/specification/web-app.adoc` [append]
- OBSERVED: `doc/specification/directory.adoc` [append]
- OBSERVED: `doc/specification/category-samm.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-03, PLAN-17
- Overlaps with: PLAN-03 (`doc/specification/configuration.adoc`, `doc/use-cases/09-categories.adoc`, `doc/specification/rest-api.adoc`) and PLAN-17 (the same pages) — sequenced after both, so the proposals extend the settled concepts.
- Adjacent to: PLAN-14 (deliverable 3, presence checks; the tenth proposal goes to its mailbox on the operator's word), PLAN-16 (the SAMM tailoring concept, whose "every business function listed" is a policy check named in deliverable 1) and PLAN-20 (defects only: a proposal never goes there).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-21-proposals.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
