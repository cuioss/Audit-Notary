# Landing Analysis: PLAN-03 — Content structure concept: modules and document categories, the configuration format and the rail

epic: ui-extensibility
workstream: WS-02
pr: #164 (merged as `0b9abf43ddfc3c05879f8581605a8cc59c79c7e0`, merge queue, 2026-12-15)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-15, message
> `plan-03-content-structure-concept-010.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

25 files, +1,662 −167 (`git show --stat 0b9abf43`), all under `doc/`; the lane says 6 of 6 deliverables. The spec said "about 15" files and its
Expected Surface omitted six files the plan had to touch (ADR-0007, ADR-0008, `authentication.adoc`, `concepts/deployment.adoc`,
`concepts/authentication-and-identity.adoc`, `10-operations.adoc`).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The concept | shipped-modified | `doc/concepts/configurable-content.adoc` (new, 825 lines): kinds, module settings, layout, four example files, migration, the entry of a document category, the display descriptor, order, registry, addresses, rail, rights, icons, Implementation Order (788-805); **the operator's `content-language` finding is not carried into the Implementation Order** (see L2-2) |
| 2 The ADR | shipped-as-specified | `doc/adr/0009-Content_elements_are_modules_or_document_categories.adoc` (status Proposed, three rejected alternatives with the owner's quotes; the quotes match epic decisions (a), (b), (h)) |
| 3 Requirements and REST rows | shipped-modified | AUN-WEB-3, AUN-CONF-1 with the Validation paragraph, the display block, four `Configuration` sections, the `GET /api/v1/rail` row `PROVISIONAL`; **the Validation paragraph does not hold all the refusals the pages promise** (L3-2) |
| 4 The changed remote and the vocabulary | **shipped-modified, vocabulary partly not delivered** | the remote part is consistent (`configuration.adoc` placement, AUN-CONF-2, ADR-0008); `configuration repository` stays in `specification/deployment.adoc`, `authentication.adoc`, `concepts/deployment.adoc`, `rest-api.adoc` where the area is meant (L2-1) |
| 5 One rule for a switched-off category | shipped-as-specified, residue | `git grep "anything not listed is off"` finds no match; ADR-0007 "Corrected" note (25-29) and the changed _Removing_ clause (134-147) |
| 6 No "user menu" | shipped-as-specified | `git grep -i "user menu" 0b9abf43 -- doc` returns nothing; `TopBar.svelte:87,97` confirm the profile link and the sign-out button |

Done-when: the Sonar clause ("0 open findings at the head") cannot be measured for a documents-only change (`n/a`, the CI `sonar-build` check was skipped);
the clause "no page says the configuration repository where it means the area" cannot be falsified by search (the phrase is right wherever the repository is
meant, ADR-0008:476) and is not met in the listed pages; the AsciiDoc validation and link check are **not shown by reading**.

## Three-Layer Analysis

Read by one read-only leaf (`execution-context-level-3`, one leaf per landing; reason: 25 pages of interlocking normative text). The orchestrator re-read the
points that carry a decision at `0b9abf43`: `configuration.adoc:139-149` and `375-398`, `configurable-content.adoc:793-799`, `rest-api.adoc:6169-6172`,
`category-samm.adoc:151-153`, `ADR-0009:29-32`, the `git grep` of `configuration repository` in `specification/deployment.adoc`, the owner attribution at
`configurable-content.adoc:268-274` and the SVG sentence at `779-783`. By reading: no build, no render, no write.

- **Dispatch:** one read-only leaf per landing — reason: the depth of the pages; the leaf wrote nothing.
- **Verdict:** layer 1 findings (2 major, 2 minor); layer 2 findings (3 major, 1 minor); layer 3 findings (2 major, 9 minor); no blocker.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | the spec was stale against PLAN-14 and the operator's finding: it says content language is a setting "which PLAN-14 adds" although PLAN-14 had merged (#155) with the refusal unbuilt, and its Implementation Order example never names the refusal | checked | confirms | spec 105-107, 172-182; `landings/PLAN-14.md:59` |
| L1-2 | the last Done-when is one run-on line fusing deliverables 4 to 6 and the Sonar clause; two clauses cannot be falsified or measured | checked | confirms | spec 224, 247-251, 261-262 |
| L1-3 | deliverable 5 states no rule; ADR-0007 said the opposite of what was adopted; the Expected Surface omits six touched files | checked | confirms | spec 219, 243, 315-334 |
| L1-4 | the spec says each REST row is `PROVISIONAL`, while AUN-WEB-9 fixes the request (the register's own rule makes that `SPECIFIED`) | checked | confirms | spec 209 |

**Layer 1 verdict:** findings — 2 major, 2 minor. The premises about the base code were corroborated at `39dad0d`; the line numbers of deliverable 4 had drifted.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `configurable-content.adoc` | Done-when 255-257 (a missing bullet) | content-language not carried (L2-2) | checked |
| 2 | ADR-0009 | fewer than three alternatives | none | checked |
| 3 | `web-app.adoc:77-114`, `configuration.adoc:37-46,139-171,245-320,369-395`, `rest-api.adoc:170-192` | a missing section or mark | Validation gaps (L3-2) | checked |
| 4 | `configuration.adoc`, `ADR-0008`, `data-protection.adoc:197-204`, `10-operations.adoc:63-66` | "no page says …" (not falsifiable) | vocabulary partly applied (L2-1, major) | checked |
| 5 | `configuration.adoc:151-166`, `09-categories.adoc`, ADR-0007 | a match of "anything not listed is off" | UC-KND-5 stale line (L3-6) | checked |
| 6 | `web-app.adoc`, the SVG, `01-access.adoc:157` | a match of "user menu" | none | checked |

- **L2-1 (major):** `git grep "configuration repository"` at `0b9abf43` still matches in `specification/deployment.adoc:55,84,111,143,150` (a file the diff did not touch), `authentication.adoc:246,253`, `concepts/deployment.adoc:33,69,88,113,117` and `rest-api.adoc:1240,5909,6391`; many mean the repository (allowed, ADR-0008:476), but no per-occurrence judgement is recorded, and ADR-0008:527-530 was changed to "a repository that holds no configuration area" while `authentication.adoc:252-254` and `concepts/deployment.adoc:117` keep the old phrase. (re-read: the `git grep` hits above)
- **L2-2 (major):** the operator's finding (the mailbox, 2026-12-15 06:32) asked for the `content-language` refusal to be in the concept's Implementation Order and named in the landing. Item 1 (`configurable-content.adoc:795-798`) lists "their validation (unknown module, setting, part or icon; a part off that another relies on; the reserved segments)" and nothing on the language; the landing message does not mention `content-language`. The finding arrived 11 minutes before the merge (see Routing).
- **L2-3 (major):** the merged-head review and the Sonar clause are unmet (the landing's own residue).
- L2-4 (minor): `administer-categories` may never write more than three entries of `audit-notary.yaml` on activation, stated in six places (`configuration.adoc:781-785`, `authentication.adoc:161-166`, `rest-api.adoc:5569-5573`, `09-categories.adoc:335-339`, concept 764-769): a design addition no deliverable names; an owner check.
- L2-5 (info): the landing's claims for 25 files, ADR-0009, the ADR-0007 "Corrected" note (25), the removal refusal for parts and module-catalog entries (`configuration.adoc:385-386`) and the rail request deferred behind `firstLoginRequired` (`rest-api.adoc:170-192`, `web-app.adoc:617-622`) are borne out.

**Layer 2 verdict:** findings — 3 major, 1 minor.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `configuration.adoc:139-149,377-378,396-397`; `category-samm.adoc:151-153`; `rest-api.adoc:6169-6172` | `content-language: fr` with SAMM switched off | the Validation text accepts it ("the language is not checked", 146-148); the editor shape's static `enum` of `en` and `de` refuses it; at the base the refusal was unconditional (`39dad0d:configuration.adoc:269-270`) and the merged text made it conditional; no page decides the static list versus the list derived from the model variants, and the sentence "not built yet" (396-397) names no plan (re-read: confirmed) | major |
| L3-2 | `configuration.adoc:369-395` | a configuration with a missing `categories` entry, a removed SAMM tailoring function or practice, a category definition still carrying a name key, a switched-on module without its file | other pages promise a refusal (`configuration.adoc:162-164,37-40`, concept 568-571 and 635-636) that the Validation paragraph, the place that "holds the refusals", does not list | major |
| L3-3 | `rest-api.adoc:8331`, `5978-5982` | a reader of the editor shape | a module entry still carries `exclude-kinds` (refused at `configuration.adoc:157,387`) and the shape has no `rail` key | minor |
| L3-4 | `configuration.adoc:747-757` and the rail rule (about 266-268) | `rail.groups[].entries` | AUN-CONF-5 says removing an entry removes it, the rail rule says an unlisted entry is listed again by the next write | minor |
| L3-5 | `ADR-0009:31,38,43,107` | any reader | the retired word `delivered categories` of `terms.adoc` (re-read: confirmed) | minor |
| L3-6 | `02-documents.adoc:37`, `09-categories.adoc:400-401` | a reader | eight lenses against AUN-WEB-3; "none yet" for a switch the plan added | minor |
| L3-7 | `web-app.adoc:617-622` against `rest-api.adoc:170,192` | the register | AUN-WEB-9 fixes the request as a must, the row says `PROVISIONAL` | minor |
| L3-8 | ADR-0009:24; ADR-0007:25-29,134-147; ADR-0008:104,136-146,403-406,527-530 | a reader | ADR-0009 says it "amends neither" ADR-0007 nor ADR-0008 while the same pull request rewrites ADR-0007's _Removing_ clause in place; `terms.adoc` says an accepted record is not reworded; the correction itself is internally consistent. The owner decision is listed in the landing as a check owed (**not shown by reading**) | minor |
| L3-9 | `terms.adoc` (not in the diff) | a reader | the concept adds "module file", "module registry" and the states used, shown, off that `terms.adoc` lacks; the spec said to add none or go back to the terms page | minor |
| L3-10 | `configurable-content.adoc:268-274`, `779-783` | a reader | "the owner answered on 2026-12-14" for deadlines and the risk rating is not borne out by the pages read (the 2026-12-14 answers of `choices-and-catalogs.adoc:486-499` are about severity, response action and external-party type), and the SVG sentence ("An SVG file can carry script and links") has no source; **an owner check, not a refutation** (the ledger is not re-read here) | minor |
| L3-11 | `configurable-content.adoc:290,751,387-392,59-60` | a reader | no page says what the fixed Reports and Due lenses show while a module or its `comparison` part is off; the go-to keys have no limit; the SAMM example lists v2.2.0 only; the Maven module `categories` in the present tense | info |
| L3-12 | `configurable-content.adoc:626-627`, `configuration.adoc:25-27` | the AsciiDoc render | a list item after a closing `----` without a blank line; a long NOTE line | not shown by reading |

**Layer 3 not shown by reading:** the AsciiDoc validation and link check, the SVG rendering, the `lens.*` and `shell.group.*` catalogue keys, and the owner decisions behind L3-8 and L3-10.

**Layer 3 verdict:** findings — 2 major, 9 minor, 1 info; no blocker.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md Naming | Audit Notary in prose, `audit-notary` in identifiers | conforms | the pages read |
| AGENTS.md Naming | the words of `terms.adoc`, none of its retired words | **deviates** | L3-5 (and L3-9) |
| AGENTS.md Project | every external statement cites its source | **deviates** | L3-10 (the SVG sentence) |
| AGENTS.md Conventions | every `/api/v1` request is a register row marked `SPECIFIED` or `PROVISIONAL` | conforms | `rest-api.adoc:192`; see L3-7 |
| AGENTS.md Git Workflow 6 | merge only after `coderabbit` reviewed the merged head | **deviates** | see Routing |
| AGENTS.md | no new AUN id duplicated | conforms | no new id; the sampled `AUN-*` targets exist |
| spec | AsciiDoc validation and link check | not_shown_by_reading | not run |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-3, L1-4: the spec's deliverable 5 and its `PROVISIONAL` wording | minor | spec 209, 219 |
| L2-4: the three-entry limit of `administer-categories`, an owner check | minor | `configuration.adoc:781-785` |
| L3-7, L3-8, L3-9: register rule, ADR-0009 back-reference, terms | minor | see Layer 3 |
| L3-10: owner attributions and the unsourced SVG sentence (owner checks owed) | minor | concept 268-274, 779-783 |
| L3-11, L3-12 | info | see Layer 3 |

## Metrics and Anomalies

- Tokens: 20,099,645 (the lane's `total_tokens`).
- Duration: 39,367 s wall clock (about 10.9 h).
- Anomalies: the plan ran 35 Maven builds (`verify -Ppre-commit`, 8,689 s, 63.8 percent of all script time) for 25 documents it could not judge: the manifest composed at 4-plan kept the full verification set because no worktree existed to read the footprint (held lesson 009, plan-marshall's); one gate hit the daemon's 530 s timeout, one failed on an occupied port. A review round was spent on a design contradiction with the accepted ADR-0007 (lesson `2026-12-15-08-001`).

## Routing and Merge Behavior

- Review: CodeRabbit's only formal review covers `09fbafa0`; on `f6a9730` and the rebased head `ff6aee4` its check was neutral (hourly quota). The operator decided "merge / finalize" with that known. The plan-marshall done-rule (`review_complete_after_handling`) counted the earlier review. `review-gate` on #164 at 2026-12-15 08:20Z: 0 unresolved threads, 0 body findings, 0 handled, `merge_allowed: true`. The lane's three review numbers are `unknown` (the producer gap the operator accepted); the handled count is not re-verified. This is another instance of the merged-head rule (the Watch and the Open Defect on rule 6).
- CI/merge: the merge queue, `0b9abf43`; the lane rebased onto `main` after #166 landed (one upstream commit, operator-authorized); the immediate merge was refused because the base branch requires the merge queue; `record-merge` refuses the rebase facts on a queue record, so the record reads "rebase deferred to queue" (held lessons 002 and 003).
- Sonar: `n/a`, the lane's value; there was no `sonar-roundtrip` step (`lane: full`, fixed by #167).
- The operator's finding on `content-language` (mailbox, 2026-12-15 06:32, sent from the handle-open pass) arrived 11 minutes before the merge. The run did not read it into the concept: the refusal is unowned (L2-2, L3-1).

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-03 --status shipped`
- [x] row `pr` stamped (`164`), `landing` stamped, `plan_marshall_plan_id` stamped (`plan-03-content-structure-concept`)
- [x] epic.md narrative reconciled (Queue annotation, Decisions entry, Watches)
- [x] 9 candidate lessons dispositioned (see Follow-Ups)
- [x] resume anchor updated; `queue-view.md` regenerated

## Follow-Ups

Routed under the plan profile `default` (Handling leftovers):

- **L2-1, L3-2, L3-3, L3-4, L3-5, L3-6 (the vocabulary applied in part, the Validation paragraph, the `exclude-kinds` and `rail` shape, the AUN-CONF-5 rule against the rail rule, the retired word, the stale text)** — placed in **PLAN-17 deliverable 7** (documents only; staged, shares `rest-api.adoc`, `09-categories.adoc`).
- **L2-2, L3-1 (the `content-language` rule, unowned and contradictory)** — placed in **PLAN-17 deliverable 8** (the choice of the static list versus the list derived from the model variants, and of the condition, is asked of the owner at PLAN-17's outline); PLAN-17 is now 8 of 8. The configuration-format implementation plan, when staged, names the refusal and the migration as deliverables of its own (the Watch on the content-language validation stays armed).
- **L3-8, L3-9, L3-10, L2-4 (ADR-0007's correction against the no-reword rule, the terms the concept adds, the owner attributions and the SVG source, the three-entry limit)** — owner checks, as the landing says; they stay in this record and are named on the Watch for the owner's reading.
- **Lessons (9):** promoted 1 (008, `2026-12-15-08-001`); discarded 3 (001, 005, 007: duplicates of routed messages); folded 1 (006, into the Open Defect on rule 6, a recurrence line for #164); held 4, unconsumed, for the operator's route to plan-marshall (002 the `queue_wait=forbidden` routing, with `client-framework-aspects-029` as an addendum; 003 `record-merge` and the rebase; 004 `ci-verify` and GitHub's `unknown` merge state; 009 the documents-only manifest, an addendum to the routed message `ui-extensibility-009`). 1 + 3 + 1 + 4 = 9.
