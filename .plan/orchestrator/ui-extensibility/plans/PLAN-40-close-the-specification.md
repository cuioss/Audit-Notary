# PLAN-40: Close the specification — the statements the epic left wrong, missing or unreconciled in the pages (a final plan of the epic, documents and one script)

epic: ui-extensibility
workstream: WS-11

> Staged plan spec — one shippable unit of work, ready for `/land-spec` hand-off (`.claude/skills/land-spec/SKILL.md`).
> Lives at `plans/PLAN-40-close-the-specification.md` and is queued as one row file, `queue/PLAN-40.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> There is no outline phase and no owner gate in the run: every owner's choice is settled under "Owner's Choices".

## Objective

The epic is near its close. Its landings left a short list of statements in the specification pages that are wrong,
missing or not reconciled with each other: a requirement the pages say the views show and no register row carries, two
statements about the mock that its own files contradict, two sentences that call an obligation done which is not, a library
plan number that two pages give differently. The operator's word (2026-12-21, at `handle-open`): collect every open aspect
and move it into one or two final plans that prepare the closing. This plan is the documents half; its sibling PLAN-41 is
the code and tests half. Both run before PLAN-22, which sweeps every page for history and is the last plan of the epic.

It is documents, except deliverable 5, which changes one script of a project skill and that skill's page. Each other deliverable corrects or adds a statement in the page that owns it and in the pages that
correspond to it, in the same commit. The owner's choices are settled below. A page states the current design: no sentence says what changed, when or by whom.

## Deliverables

1. **The warnings and the owner have a carrier, and the one-line fixes of PLAN-21's record are made.** The administration
   views are said to show the warnings of the applied configuration (`configuration.adoc:485-490`) and the owner of a
   category or module (`configuration.adoc:429-431`), and no member of the register's view read carries either:
   `rest-api.adoc:6532` and `:6551` carry `head.violations` only, the violations of a rejected head. The deliverable adds
   the members to the register's configuration read (as `PROVISIONAL` rows, per AGENTS.md before any screen or mock uses
   them) and one sentence in `web-app.adoc` that says what the administration views show. The same commit makes these
   one-line fixes: `owner` in the module file's key table (`configurable-content.adoc:348-375`); `terms.adoc:154`
   names all five entries of the path scope; the `GDR-FORMS-1` link at `configuration.adoc:141` points at a page the library
   has (its `doc/requirements/`, not `doc/specification/`); the metric label `kind` in `architecture-and-modules.adoc:352-353`
   reads as the library's or the wire's word only where `terms.adoc` allows it; the forced-colours sentence of
   `visual-design.adoc:935-940` says "one element of each kind on one view" and then lists elements on several views, so
   it states what the test covers; the "Decided provisionally" list of `visual-design.adoc` no longer holds a point that
   is decided.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The statements about the mock, the library plan numbers and the capture records are true.** (a) `testing.adoc:145-150`
   says `degraded`, `first-login` and `release` answer the lists of `team` and `role` only and that `degraded` has no list of
   `company` or `skill`, and `rest-api.adoc:312-316` gives `company` and `skill` "in `local`" only; the profiles
   `degraded`, `empty`, `release`, `workshop`, `read-only`, `catalog-admin` and `local` serve them (read the scenario files).
   Each statement is rewritten against the files and names them. (b) The person tags rows in `rest-api.adoc` (`:264`, `:276`,
   `:414`, `:446`, `:461`, `:2568`) name the library's PLAN-18 where `directory.adoc:251-252` names PLAN-19 for the field of
   a person entry and its search; the plan numbers are read from the library's queue and each row says the right one.
   (c) `doc/development/screenshot-critique.adoc:197` and `:204` say "The capture is taken before the pull request is
   created", which is not true any more, and the rows for the profile, the persons table and the person picker are
   absent: the sentences state what is recorded and what is not seen, and the rows exist with the reason they are not
   seen. The captures themselves are the operator's `/audit-notary-design` run; this deliverable writes none.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
3. **The configuration endpoint, the overtaken save and the incident report say each thing once.** (a) The boundary of
   `categories` and `rail` in `PUT /api/v1/admin/configuration` is stated (it is unsaid today), and the rule for an
   overtaken save, restated in five places, is stated once at the page that owns it and referred to from the others.
   (b) Item 4 of the Implementation Order of `configurable-content.adoc` (around `:956`) bundles four plans in one line;
   it is split so that each plan is one item. (c) The sentence of the incident report "Until they are in the configuration,
   the report shows the stored values" (the raw-value list of `category-incident-reports.adoc:20-45`) is decided against the
   report preview as built: it is kept if the report still shows stored values, and removed or reworded if the served
   labels reach the preview.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **The configuration list, the catalog declarations and the logged address follow the owner's decisions.** (a) A module or document category without an entry in `categories` is refused by validation (`configuration.adoc:266-268`, `:510-511`), and `rest-api.adoc:5971-5972` still says that a category the configuration does not list is `enabled: false`: the row says that `enabled: false` means an entry with `off: true`. (b) The catalog declarations stay at `catalogs/<catalog>/` in the configuration area; the page that owns the path scope states that a catalog's name, description and order stay with its entries, and names as an open point for the library that it resolves the `schema` path of a declaration relative to the root of the directory's repository, which does not fit when the configuration area and the catalogs lie in different repositories. (c) The persons list keeps its filter in GET query parameters: `data-protection.adoc` (AUN-DP-5) states that the application never logs the query string of a request, the typed name in `q` and the tags alike, and that an administrator configures a reverse proxy in front of the application the same way; the persons rows of `rest-api.adoc` and `directory.adoc` refer to it. The default and the setting of the Quarkus HTTP access log are checked against the Quarkus documentation first and cited. No test is written here: the one that enforces (c) comes with the server.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-narrative-styles
   - Persona: documenter
5. **The merge script of `/execute-plan` refuses a pull request without a CodeRabbit review.** `.claude/skills/execute-plan/scripts/land-pr.sh` checks failing or pending checks, unresolved threads and the file count, and a CodeRabbit check in the state "skipping" passes it. It refuses a pull request that `coderabbit` has not reviewed at least once, read at GitHub; a review of an earlier head counts, as in `AGENTS.md` (Git Workflow, step 6). The label `skip-bot-review` is accepted, and an explicit flag overrides the refusal and is named in the output. How a CodeRabbit review without findings shows at GitHub is established first, on merged pull requests of this repository, so that a clean review is not refused; a failed read refuses and never counts as reviewed. The skill's section on landing a pull request describes the check, the label and the flag.
   - Skills: plan-marshall:ref-code-quality
   - Persona: implementer

## Standing Constraints

- **Documents, and the one script of deliverable 5.** No dependency is added. No change to `.github/project.yml` or to `release.current-version`; no other
  code, no mock file and no message file changes in this plan (PLAN-41 owns those).
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`); functional pages say what the
  application does, the technology goes to `doc/concepts/application-architecture.adoc`.
- **No history in what it writes.** A sentence states the current design: no plan id of this epic, no letter of a
  decision, no "since", "no longer", "corrected" or a date of an owner's answer (the rule PLAN-22 checks).
- Every `/api/v1` request or member is a row of `rest-api.adoc`, marked `SPECIFIED` or `PROVISIONAL`, before a screen or
  the mock uses it.
- The names of the kinds of content are those of `doc/concepts/terms.adoc`; none of its retired words appears. `kind`
  stays only where it is the library's or the wire's word.
- Every statement about an external product, standard or law cites the source it was checked against; a statement about
  the mock names the scenario files it was checked against.
- A page that corresponds to a changed one is changed in the same commit.
- One pull request (this plan changes about 15 files, far below the limit of 100). Builds as `/land-spec` states, _Builds_.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** every open finding is fixed in a pushed commit; the run dismisses none, and a finding it cannot fix is put to the
  owner. The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Owner's Choices

No choice is open. Deliverable 3 (c) is decided by reading the report preview as built, not by the owner. Where a page can
state a rule in two ways and the spec names none, the run decides and names the decision in its landing.

## Done when

- Every statement of deliverable 1 that says a view shows the warnings or the owner points at a row of `rest-api.adoc` that carries the member, and the page `web-app.adoc` says it once.
- The five one-line fixes of deliverable 1 are made, each at the line the deliverable names, and no other statement of those pages changed meaning.
- No page says that `degraded`, `empty` or `release` serve no list of `company` or `skill`, and each statement about a profile's catalog lists names the scenario files it was checked against.
- No row of `rest-api.adoc` names PLAN-18 for the field of a person entry or its search where the library's queue names PLAN-19.
- `doc/development/screenshot-critique.adoc` contains no sentence that says a capture is taken before a pull request is created, and has a row for each of the profile, the persons table and the person picker.
- The overtaken-save rule is stated at one page and the others refer to it; the Implementation Order of `configurable-content.adoc` has one plan per item.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed pages.
- The Sonar open-finding read at the head is `0`; a failed read is `unknown` and is not `0`.
- No page says that a category without an entry in `categories` is off or `enabled: false`; one page states where the name, description and order of a catalog live and names the `schema` path as an open point for the library; AUN-DP-5 states that no query string of a request is logged, by the application or by a proxy in front of it, with the Quarkus documentation cited, and the persons rows of `rest-api.adoc` and `directory.adoc` refer to it.
- `land-pr.sh` refuses a pull request without a CodeRabbit review before it enqueues anything, accepts one with a review of an earlier head, one whose review had no findings and one with the label `skip-bot-review`, and refuses when the read fails; each case is shown in the pull request by a run that merges nothing, and the skill describes the check and the override flag.

## Claim Labels

- OBSERVED: the register's view read carries `head.violations` (the violations of a rejected head) and no member for the
  warnings of the applied configuration or for `owner` (`rest-api.adoc:6532`, `:6551`; read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- OBSERVED: `testing.adoc:145-150` says `degraded` serves no list of `company` or `skill`, while `degraded.json:242-262`,
  `release.json:169-189` and `empty.json:186-206` serve both (read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- OBSERVED: `doc/development/screenshot-critique.adoc:197` and `:204` record the catalog picker rows as "Not seen" and say
  the capture is taken before the pull request is created (read at `07261135`).
  - verdict: corroborated | checked_at: e3abcc8e0c52777297c138ce35bb86d9f33436a6 | by: ui-extensibility/handle-open | rescoped: n/a | evidence: The files this claim names are unchanged between 07261135, where it was read, and e3abcc8e (git diff --name-only)
- HYPOTHESIS: the library's PLAN-19 holds the field `tags` of a person entry and the person search, and PLAN-18 the concept
  (verify-at-outline against `git-document-repository` `.plan/orchestrator/libraries-iteration-2/queue-view.md`).
  - verdict: corroborated | checked_at: 5f36d774cdf767975b207f5c4f66eab6e301acef | by: ui-extensibility/analyze | rescoped: n/a | evidence: The library's staged PLAN-19 carries the person search (deliverable 2) and the field tags of a person entry (deliverable 4); its shipped PLAN-18 is the concept, ADR and requirements only (libraries-iteration-2, plans/PLAN-19-person-search-and-labels.md and plans/archive/PLAN-18-labels-concept.md)

## Expected Surface

- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/concepts/configurable-content.adoc`
- OBSERVED: `doc/concepts/terms.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `.claude/skills/execute-plan/scripts/land-pr.sh`
- OBSERVED: `.claude/skills/execute-plan/SKILL.md`

## Dependencies and Sequencing

- Depends on: PLAN-06, PLAN-07, PLAN-08, PLAN-21, PLAN-24
- Overlaps with: PLAN-08 (running; `rest-api.adoc`, `web-app.adoc`, `visual-design.adoc`) — sequenced after it lands. PLAN-41 touches no page of this surface except where a code change needs a page sentence, which it leaves to this plan.
- Adjacent to: PLAN-22 (the sweep for history, last) — this plan runs before it and writes no history.

## Hand-Off Command

The session runs on Fable (`/model fable` before the command). The spec is read from `main`, so the ledger is landed first.

```text
/land-spec .plan/orchestrator/ui-extensibility/plans/PLAN-40-close-the-specification.md effort=high
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
