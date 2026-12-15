# PLAN-17: The administration views — one overview to switch content elements on, one configuration view per module and document category — concept section with wireframes, requirements, provisional requests

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-17-administration-views.md` and is queued as one row file, `queue/PLAN-17.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09, decision (n)): "Plan the admin views as well. There should be one view for enabling components
and one view for each component to configure." The owner's "components" are the content elements: modules and document
categories (PLAN-15's terms).

These views were deliverable 4 of PLAN-03 until the owner's spec review of 2026-12-09 split them off (decision (r)): PLAN-03 keeps
the concept of configurable content (the two kinds, module parts and settings, the complete module configuration, the
order file, the registry, the addresses), and this plan draws the views on it once everything they show is decided —
after PLAN-16 has stated the content of SAMM's tailoring. Two reviews of moderate size replace one very large one.

This plan writes the views, DOCUMENTS ONLY: a section of the concept with a wireframe per view, the requirements and
the `PROVISIONAL` requests. The implementation plans are cut from it by the orchestrator after the owner has reviewed
its pull request.

## Deliverables

1. **The views** — a section of the concept in `doc/concepts/web-app.adoc` (or the concept page PLAN-03 created; the
   plan follows PLAN-03's choice), with a wireframe per view (SVG, `pm-documents:ref-svg-diagrams`):
   - **The overview of content elements**, a page of the lens *Settings* (address and title the plan's):
     - one row per module the release offers and per document category, with its display (icon, label, description),
       its kind (module or document category), its state and its switch, and a link to its configuration view;
     - switching a module on writes its complete configuration (decision (m)); the plan says what switching off does
       to its file (proposed: the file stays, marked off, so switching on again restores it) and what the users of a
       switched-off module see of its documents (they stay in Git);
     - the order and the groups of the rail are edited here, unless the plan finds a reason to place them elsewhere;
     - the category switches leave today's configuration page for this view (today they are the rows of the `categories` list in the
       schema form of `/settings/configuration`, UC-KND; `CategoryOverview` below that form only reads them and writes nothing).
   - **One configuration view per content element** (address per element, from the overview):
     - a module's view holds its module parts (used, shown, off), its module settings, its display descriptor and the
       catalogs it offers for tailoring — the only place they are edited; the Catalogs lens lists them read-only and
       links here (owner, 2026-12-09, decision (ac)) — from the module's declaration in the registry (PLAN-03). The
       plan decides how
       far the form is generated from the declared settings and where a module adds a section of its own in code;
     - SAMM's view holds the pinned model versions and the tailoring section exactly as PLAN-16 states it (the business
       functions with their security practices, each with a switch; the maximum achievable; that open assessments
       follow a change, decision (s));
     - a document category's view holds its display descriptor and the switch of each document type; its definition
       files stay in the category editor (`/categories/<category>`), which the view links;
     - every view names its file in the configuration (administrators may also edit it in Git, decision (m); where the
       configuration sits is PLAN-18's) and shows that file's history and differences, reusing the configuration
       page's history.
   - **The same save for every view** (AUN-CONF-5): the whole resulting configuration validated, a signed commit with
     the administrator in its trailers, step-up when it is on, an overtaken save refused and offered again on the new
     state.
   - **The configuration page** `/settings/configuration` keeps the installation's own settings (repositories, rights,
     step-up, the content language of PLAN-14, the placement map of PLAN-18 — with the notice, when one repository
     also holds `persons`, that an erased entry stays in its history (decision (y)) — and the rest of
     `audit-notary.yaml`) and the history of the whole
     configuration; the plan states the boundary between it and the new views.
   - **Rights:** the switches and the modules' views need `administer-configuration`; whether `administer-categories`
     opens a document category's view (it permits changes under `categories/` only, AUN-CONF-5) is the plan's to state,
     under the rights PLAN-18 decided (granted per content element, decision (y)).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-narrative-styles, pm-documents:ref-asciidoc, pm-documents:ref-svg-diagrams
   - Persona: documenter
2. **Requirements and use cases.** AUN-WEB for the administration views (their addresses in AUN-WEB-3's list, their
   rights) in `doc/specification/web-app.adoc`; **UC-OPS-6** (`doc/use-cases/10-operations.adoc`) and **UC-KND**
   (`doc/use-cases/09-categories.adoc`) for what moves from the configuration page to the new views; rows in
   `doc/UseCases.adoc`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The provisional requests** (`doc/specification/rest-api.adoc`, each `PROVISIONAL`): the read and the write of the
   overview and of each content element's configuration view — a field of the configuration requests, or requests of
   their own; the plan decides and says why.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **The implementation order:** the plans the orchestrator will stage for the views (the overview; the frame and one
   view per module, grouped by size; the document category's view), each under 100 files, mock and requests first,
   then the screens (the owner's rule of 2026-11-25). The plan proposes; the orchestrator stages.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter
5. The use-case pages carry no statement that ADR-0007 and ADR-0008 closed (residue of PLAN-15's and PLAN-18's landings, layer 2 and 3 majors, re-read at c0cf02f): doc/use-cases/09-categories.adoc:21-23 ('until the editor is built they are pushed there by hand, as the interim of AUN-CONF-5 describes') and doc/use-cases/10-operations.adoc:276-279 (an operator's key 'listed in the allowed signers for that period only') describe the interim that ADR-0007:213-214 makes the permanent rule, and AUN-CONF-5 no longer carries an interim paragraph; the open point 'how the one document type incident addresses a repository per year' is still listed at doc/use-cases/06-incidents.adoc:50-53, doc/use-cases/10-operations.adoc:117-119 and doc/UseCases.adoc:273-275, linked to an Open Questions list that no longer holds it, while ADR-0008:419-422 says the rollover closes it (AUN-DP-4)
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
6. The label of the category switch: the schema member `off` of a category row of `/settings/configuration` has no label key, so the generated editor shows the raw name `off` (`forms/texts.ts:4`: a property without a key shows its name). The keys `category.configuration.audit-notary.field.categories.id` and `.exclude-kinds` exist in both message files at `2bcc778`; `.off` does not (found at PLAN-15's landing, kept as a Watch, placed here on the operator's word 2026-12-14 because this plan moves the category switches into its own view). The deliverable adds the key in English and German and a test that every property of the schema of `audit-notary.yaml` has a label in both languages, so the next added member cannot show its raw name; it adds no other text.
   - Skills: plan-marshall:ref-code-quality
7. Correct what PLAN-03 left standing in the configuration pages (leftovers of PLAN-03, found at its landing analysis of 2026-12-15 and placed here under the standing rule for leftovers). Read at 0b9abf43: (1) the Validation paragraph of `doc/specification/configuration.adoc` (369-395) does not hold the refusals other pages promise: a missing `categories` entry (the AUN-CONF-1 row, 162-164), a removed SAMM tailoring function or practice (`doc/concepts/configurable-content.adoc` 568-571), a category definition that still carries a name key (concept 635-636), and a switched-on module without its file (configuration.adoc 37-40); (2) `doc/specification/rest-api.adoc:8331` still gives a module entry an `exclude-kinds` that configuration.adoc 157 and 387 refuse, and the editor shape (rest-api.adoc 5978-5982, schema 6007-6174) has no `rail` key although AUN-CONF-1 has one (configuration.adoc 168); (3) the rule of AUN-CONF-5 for lists without an off marker (configuration.adoc 747-757, removing an entry removes it) and the rail's rule (about 266-268; concept 670-671, an unlisted entry is listed again) disagree about `rail.groups[].entries`; (4) deliverable 4 of PLAN-03 applied the vocabulary only in part: `configuration repository` stays where the configuration area is meant in `doc/specification/deployment.adoc` (55, 84, 111, 143, 150), `doc/specification/authentication.adoc` (246, 253), `doc/concepts/deployment.adoc` (33, 69, 88, 113, 117) and `rest-api.adoc` (1240, 5909, 6391), while ADR-0008 (527-530) now says a repository that holds no configuration area; each occurrence is judged (the repository where the repository is meant, as ADR-0008:476 allows, the area where the area is meant) and the judgement recorded in the pull request; (5) ADR-0009 uses the retired word `delivered categories` (31, 38, 43, 107); (7) ADRs are living documents and carry no change history (the owner's rule of 2026-12-15; history is in git): the "Corrected (2026-12-15, the owner's decision)" paragraph of ADR-0007 (`doc/adr/0007-…adoc:25-29`) is removed, with the rule of _Removing_ standing as the current rule and every page that states it kept consistent, and ADR-0009's sentence "It amends neither" (`doc/adr/0009-…adoc:24`) is re-read against ADR-0007 and ADR-0008 as they now stand and reworded without a statement about change; every other ADR is checked for the same kind of sentence (corrected, amended, no longer, first version) and each one is rewritten as the current rule; (8) in `doc/concepts/configurable-content.adoc`, the sentence that records who answered when (268-271, "the owner answered on 2026-12-14") is dropped and the four bullets under it stay as current rules, and the sentence about SVG files (779-783: a file can carry script and links, the application must reduce it to drawing elements) either cites the SVG specification it is checked against (the element and attribute named, read in this plan) or is dropped; (6) stale text: `doc/use-cases/02-documents.adoc:37` lists eight lenses against AUN-WEB-3, and UC-KND-5 Requirements (`doc/use-cases/09-categories.adoc` 400-401) says the document-type switch is `none yet`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
8. One rule for the installation's `content-language`, owned by a plan (a leftover of PLAN-03, found at its landing analysis of 2026-12-15 and placed here under the standing rule for leftovers; the operator's finding of 2026-12-15 asked for it, PLAN-03 merged 11 minutes before it arrived). Read at 0b9abf43: `doc/specification/configuration.adoc` 139-149 and 377-378 refuse a language without a pinned model variant only while SAMM is switched on, and say so (396-397) without naming the plan that builds the rule; `doc/specification/category-samm.adoc` 151-153 repeats the condition; the editor shape (`doc/specification/rest-api.adoc` 6169-6172) holds a static `enum` of `en` and `de` that refuses every other value whatever SAMM's state; the Implementation Order item 1 of `doc/concepts/configurable-content.adoc` (795-798) lists neither the refusal, nor the migration that writes the key (configuration.adoc 145), nor the pages that follow. The deliverable chooses, as the owner decides at the plan's outline (the static list of two languages or the languages derived from the pinned model variants; refused unconditionally or only while SAMM is on), states the one rule in the three pages, and adds the refusal and the migration to the Implementation Order as lines of their own, naming the plan that builds them.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`), and read the project skill
  `/audit-notary-design` and `doc/concepts/visual-design.adoc` before drawing a view: the wireframes use the app's
  page templates and components.
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (i), (m), (n), the spec review's (o), (r)
  and (s), and the third review's (y) and (ac) of 2026-12-09). The terms are PLAN-15's, the settings and parts PLAN-03's, the tailoring PLAN-16's, the
  repositories and rights PLAN-18's, all as merged; this plan adds no setting, part or term. A question no decision
  settles goes to the owner through the question tool, and the concept records the answer.
- Every `/api/v1` request is a row of `rest-api.adoc` marked `SPECIFIED` or `PROVISIONAL`.
- At most 100 files in the pull request (the plan changes about 8). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The views are described with a wireframe each: the overview, a module's configuration view (SAMM as the example,
  with PLAN-16's tailoring section), a document category's view, and the boundary to the configuration page.
- The rights per view, what switching a module off does to its file and to its documents, and where the rail's order
  and groups are edited are stated.
- AUN-WEB carries the views' addresses and rights; UC-OPS-6 and UC-KND name what moved; the requests are `PROVISIONAL`
  rows.
- The implementation order names the plans to stage.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; `configurable-content.adoc` holds no sentence that records who answered when, and no claim about SVG without its source; No ADR carries a sentence about its own change (no "Corrected" paragraph in ADR-0007, no "amends neither" in ADR-0009, `git grep -n -i "corrected (\|first version of this record" doc/adr` returns nothing); No use-case page describes the interim writer rule of AUN-CONF-5; the three places that listed the per-year question say how the rollover of AUN-DP-4 answers it or no longer list it; the xrefs of the changed lines resolve; the AsciiDoc validation and link check report no new finding on the changed files; A category row of the generated configuration editor shows a label for the switch in English and in German, not the raw name `off`; a test fails when a property of the schema of `audit-notary.yaml` has no label key in either message file; the web-app unit tests and the quality gate report no new finding on the changed files; The Validation paragraph of configuration.adoc lists every refusal that another page promises for the configuration, and no page promises a refusal the paragraph lacks; no page gives a module entry an `exclude-kinds` and the editor shape names the `rail` key; one rule states what removing an entry of `rail.groups[].entries` does; every remaining `configuration repository` in the listed pages means the repository, checked occurrence by occurrence; ADR-0009 uses none of the retired words of doc/concepts/terms.adoc; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages; configuration.adoc, category-samm.adoc and the editor shape of rest-api.adoc state one rule for a `content-language` value, the same with SAMM switched on and with it off; the Implementation Order of configurable-content.adoc carries the refusal and the migration as lines naming the plan that builds them; the sentence `not built yet` in configuration.adoc and category-samm.adoc names that plan; the AsciiDoc validation and link check of pm-documents:ref-asciidoc report no new finding on the changed pages.

## Claim Labels

- OBSERVED (corrected at the cleanup of 2026-12-14, `2bcc778`: the first wording named `CategoryOverview` as the editor, which only displays them; `CategoryOverview.svelte:11-16`, `ConfigurationView.svelte:338-351`): the category switches are the rows of the `categories` list in the schema form of the configuration page
  (`/settings/configuration`, UC-KND; `audit-notary.yaml` `categories: [{id, exclude-kinds}]`,
  `doc/use-cases/09-categories.adoc:95-104`, read at `790da05`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: Holds in the corrected wording: CategoryOverview.svelte:10-16 reads the switches the form above writes (ConfigurationView.svelte:338-355); the entry is now {id, off, exclude-kinds} (configuration.adoc:153) [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: AUN-CONF-5 permits changes under `categories/` to the action `administer-categories` as well as to the
  configuration administrators (`doc/specification/configuration.adoc:387-390`, read at `790da05`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: configuration.adoc:777-785 (AUN-CONF-5) permits changes under categories/ to administer-categories on configuration; rights :133-137; cite drifted [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- OBSERVED: UC-OPS-6 is the use case in which "the administrators write or repair" the configuration
  (`doc/use-cases/10-operations.adoc:12,46,104`, read at `790da05`).
  - verdict: corroborated | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 10-operations.adoc:12,48,110 and UC-OPS-6 at :230-231; cites drifted by 0 to 4 [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]
- Verify-first clause: the plan re-reads PLAN-03's, PLAN-16's and PLAN-18's merged pages at its base; a setting, part,
  right or address they changed is followed, and the difference is named in the pull request.
  - verdict: unverifiable | checked_at: c3741ff0 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan about merged pages (PLAN-03 #164, PLAN-16, PLAN-18) [re-grounded c3741ff0 by ui-extensibility/cleanup: the cited paths are unchanged in 6f8cc87..c3741ff0 (git diff of them is empty; types.ts changes only at :1673, messages_en.properties only at :1503); verdict stands]

## Expected Surface

- OBSERVED: `doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc`
- HYPOTHESIS: `doc/adr/` (verify-at-outline: the sweep of deliverable 7 (7) names every ADR with a sentence about its own change)
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/use-cases/10-operations.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/UseCases.adoc` [append]
- OBSERVED: `doc/resources/diagrams/` [append] (the SVG figures of the documentation, e.g. `repository-cut.svg`)
- OBSERVED: `doc/use-cases/06-incidents.adoc`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties` [append]
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties` [append]
- OBSERVED: `web-app/src/lib/forms/SchemaForm.test.ts` [append]
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/deployment.adoc`
- OBSERVED: `doc/specification/authentication.adoc`
- OBSERVED: `doc/concepts/deployment.adoc`
- OBSERVED: `doc/adr/0009-Content_elements_are_modules_or_document_categories.adoc`
- OBSERVED: `doc/use-cases/02-documents.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-03, PLAN-16
- Overlaps with: PLAN-03 (`doc/concepts/web-app.adoc`, `web-app.adoc`, `rest-api.adoc`, `09-categories.adoc`) and
  PLAN-16 (`rest-api.adoc`); this plan runs after both.
- Adjacent to: PLAN-14 (the content language on the configuration page) and PLAN-18 (the repositories and the
  rights) — cited, landed before this plan in the documents chain.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-17-administration-views.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
