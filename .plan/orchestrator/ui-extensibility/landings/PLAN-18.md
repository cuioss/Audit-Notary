# Landing Analysis: PLAN-18 — Repository placement: a map from each content element to a repository and a path (ADR-0008)

epic: ui-extensibility
workstream: WS-03
pr: #149 (merged as `c0cf02f8684801978ae896c9acfb41df55bf5647`, squash by the merge queue)

> Landing record for one shipped plan. Lives at `landings/PLAN-18.md`. Written by the `analyze` verb (inbox scan of
> 2026-12-13, message `plan-18-repository-topology-004.md`) after verifying claims against ground truth. The lane's
> landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

Documents only: 11 files, +1,306 −290 (re-read: `git show --stat c0cf02f`). The spec names four deliverables; the lane
reports 4 of 4 done.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. ADR-0008 (placement map, two repositories by default, personal-data test, rights per element, path-scoped signer and frozen repository, links, move, rollover, alternatives, implementation order) | shipped-modified | `doc/adr/0008-…adoc:97-145,147-163,165-227,229-243,276-308,310-345,347-354,356-397,523-552,554-622` (leaf read). Modified: catalogs neither move nor roll over (Open Points, `:389-394`, `:508-521`), the owner's removal of the ten-round retention rule |
| 2. The pages that name the old places (concepts, `configuration.adoc`, `directory.adoc`, `data-protection.adoc`, `architecture-and-modules.adoc`, `rest-api.adoc`, `terms.adoc`) | shipped-modified | AUN-CONF-2/4/5, AUN-DIR-1/4, AUN-DP-1/2/4 and AUN-GEN-3 rewritten, marked "not yet built"; 11 files against the spec's "about 9" and an Expected Surface of 8 (`terms.adoc`, `rest-api.adoc` beyond the one row and `repository-cut.svg` were not declared) |
| 3. The implementation order | shipped-as-specified | ADR-0008 Implementation Order table (`:554-622`) |
| 4. Verify-first clause on the library requirements R6 and R7 | not shown by reading | the libraries' repository is not readable from here; ADR-0008:80-83 says R6 and R7 are "staged plans of libraries-iteration-2" while the spec's own claim label says they "appear nowhere in the libraries' epic or PLAN-18 at library HEAD" — the two statements conflict, and neither was re-read |

Unexplained files: none beyond the three undeclared above. Unborne lane claims: "the open question how one document type
addresses a repository per year is closed" holds in the ADR (`:419-422`) and fails against the use-case pages (L2-1).

## Three-Layer Analysis

The landing was read on three layers by **one read-only leaf** (`execution-context-level-3`, `orchestrator.analyze`
surface, level resolved from `plan.effort`; the leaf did not have the Grep tool and used read-only `git grep` through
Bash, and skipped the logging calls under its read-only limit). The orchestrator re-read the points below at their
`file:line` on `c0cf02f` before recording them; every other finding is recorded as the leaf's reading, **not re-read**.
By reading: no build, no test run, no AsciiDoc validation, no link check, no write.

- **Dispatch:** one read-only leaf per landing — reason: the depth rule (the leaf reads the 11 changed files and greps
  the whole `doc/` tree for the old model), and one landing's read must not share context with another's.
- **Verdict:** layer 1 findings (all minor or info); layer 2 findings (one major); layer 3 findings (**two majors and a
  third the orchestrator downgraded**, see L3-1).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec cites AUN-SAMM-2 for the SAMM assessment ULID; it is AUN-SAMM-1. The slip did not reach the diff (`data-protection.adoc:81` and ADR:339 cite AUN-SAMM-1) | checked (not re-read) | confirms | `category-samm.adoc:12-48` |
| L1-2 | The spec's claim label says R6 and R7 appear nowhere at library HEAD; ADR-0008:80-83 says both are staged plans of `libraries-iteration-2` | not_shown_by_reading | none | spec claim label; ADR:80-83 |
| L1-3 | "about 9 files" and an Expected Surface of 8 against 11 changed files | checked (re-read: `git show --stat`) | confirms | diff stat |
| L1-4 | ADR-0008 is `Proposed (2026-12-12)` but records owner decisions of 2026-12-13 and drives normative AUN requirements | checked (not re-read) | confirms | ADR:17,288,386 |

**Layer 1 verdict:** findings — 4 (minor and info); 1 not shown by reading (the library claim).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | ADR-0008 | none (documents only; no test verifies a document) | `terms.adoc`, `rest-api.adoc` (beyond the frozen-repository row), `repository-cut.svg` outside the declared surface | checked |
| 2 | `configuration.adoc`, `directory.adoc`, `data-protection.adoc`, concepts | none | the lane's claim "the open question per year is closed" fails against three use-case pages (**L2-1, major**) | checked |
| 3 | ADR-0008:554-622 | none | none | checked |

- **L2-1 (major, re-read).** ADR-0008:419-422 says the rollover closes the open question of how the one document type
  `incident` addresses a repository per year, and the concept page's Open Questions (`:186-193`) no longer holds it; but
  `doc/use-cases/06-incidents.adoc:50-53`, `doc/use-cases/10-operations.adoc:117-119` and `doc/UseCases.adoc:273-275`
  still list it as open and link to that list. The three pages are not in ADR-0008's "Pages Left to Later Plans".
- **L2-2 (minor, not re-read).** Scope growth: AUN-DP-4 grew a retention-start and placement-history machine
  (`data-protection.adoc:127-191`, `rest-api.adoc:6201-6206`) that is the residue of the ten-round retention rule the
  owner removed; AUN-DP-4:187-190 still defines a carry-over check of `directory` records for a first placement map
  although the ADR says no installation exists (ADR:428-429).
- **L2-3 (minor, not re-read).** The reading-path table's column header "The requirement that states the filter"
  (ADR:251) is false today; `:273` admits it in a later sentence (see L3-1).

**Layer 2 verdict:** findings — 3 (one major).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/adr/0008-…adoc:273`, `doc/specification/authentication.adoc:114-120,153-155` | a reading path for a content element | ADR says "The rule itself is stated in AUN-AUTH-2"; AUN-AUTH-2 maps groups to repositories and says nothing about a filter by content element; no requirement states it. Re-read: the ADR's next sentence discloses it ("Those requirements still name the repository; they are rewritten by the later epic's plan for the rights"), so this is a disclosed deferral to a plan outside this epic, not a hidden gap | major as the leaf read it; **minor after the re-read**, owner: the later epic's rights plan |
| L3-2 | `doc/specification/configuration.adoc:240-242` (and `data-protection.adoc:175-177`, ADR:389-392), `:295-296` | the address of the Git server (the `remote`) of the repository that the `catalogs` alias names changes | save and apply refuse any configuration in which that `remote` differs from the applied one, while the configuration area sits in the same repository and shares its remote: the configuration can neither be saved nor applied with the new address, and no way out is specified. Re-read: both passages read as the leaf says | **major** |
| L3-3 | `doc/specification/data-protection.adoc:101-102,109-111` against `:33-34`; `doc/concepts/data-protection-and-repository-layout.adoc:167` | an erasure | AUN-DP-3 says an erasure "must not rewrite history" and "the history keeps the earlier versions"; the amended AUN-DP-1 table says `persons` is "rotated on erasure", and ADR-0008:150-153 says a rotation starts a new history so that erased entries leave it. Re-read: both statements are on the pages | **major** |
| L3-4 | ADR:200-203 against `data-protection.adoc:101` | the contents of `erasures.yaml` | ADR says it holds "a pseudonym, a date and the memberships the person held"; AUN-DP-3 says the pseudonym and the date, "never the person". Re-read | minor (a false claim) |
| L3-5 | `doc/concepts/service-catalog.adoc:20` | reading the page | "They lie in the `directory` repository" against AUN-DIR-4 (`directory.adoc:95-105`: the `catalogs` entry, by default not with persons). Re-read | minor (a false claim) |
| L3-6 | `doc/specification/rest-api.adoc:1211-1212` | the register row of `POST /api/v1/repositories/{alias}/deletion` | lists `409 NOT_EXPIRED`, `404`, … but not `409 STILL_PLACED`, which AUN-DP-4 and the text at `:6213-6216` define; the register's rule is that every request lists its outcomes. Re-read | minor (a false claim) |
| L3-7 | `doc/specification/configuration.adoc:160` | reading the fetch row | "the configuration repository included" survives in an amended page. Re-read | minor |

Further layer-3 findings of the leaf, **not re-read**, all minor or info and kept below: rotation is a manual task of
the operator (ADR:66-67) while the pages state "rotated on erasure" as a property of the default and no operating duty
names it; the default changes silently (class `restricted` and no retention for `content`, AUN-DP-6 now writes a SIEM
read record for every read of SAMM and catalog documents, the `P5Y` incident default is gone); `rest-api.adoc:3996`
cites a `P5Y` default that AUN-DP-1 no longer states; the ROLLOVER date wording differs between the register
(`:6181`) and AUN-DP-4 (`:129-131`); the register's editing shape of the configuration is not rewritten to the new model
(`rest-api.adoc:5748-5812`: no `placement`, rights rows `{group, repository, actions}`, `directory.persons.repository`);
the frozen-repository repair is a commit outside the configuration path, which the R6 scope forbids
(`configuration.adoc:585-587` against `:664-684`); the library links use `doc/requirements/` and `doc/specification/`
for the same ids (`configuration.adoc:416` against `:682`, `data-protection.adoc:87` against `:90`); `data-protection.adoc:58`
says *kind* in re-authored prose; the alias `content` clashes with the term *Content* (`terms.adoc:38-42`, Clashes
Checked not updated); the API paths and members keyed on a repository alias are not covered by the "names the element,
never the repository" rule (ADR:92-95, `rest-api.adoc:3594,4674,4832,5086`).

**Layer 3 not shown by reading:** the ADR's account of the libraries (their ADR-0012, GDR-GEN-7/-8, GDR-FORMS-1/-8,
GDR-STORE-14, "nothing changed since `0f7c7f8`"); whether the mock or the web app returns `retired` for the new
reference-resolve contract; the AsciiDoc validation and the link check (the Done-when's own conditions); whether the
ten amended pages' anchors all resolve (the leaf checked the cross-page targets by hand and found them).

**Layer 3 verdict:** findings — 7 recorded (two majors, one downgraded after the re-read); 3 not shown by reading.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` | Every statement about an external product cites the source it was checked against | not_shown_by_reading | GDPR Art. 4(1) and Recital 26 cited (ADR:171-174); the library statements cannot be fetched here; the `erasures.yaml` memberships claim and AUN-DIR-4's "the library's catalogs of roles and teams" cite nothing |
| `AGENTS.md` | Documentation links into the library only to its concepts and specifications | deviates | the ADR links `doc/requirements/*.adoc` (`:55-78`); the pages mix both bases (leaf; not re-read) |
| `doc/concepts/terms.adoc` | New prose says *document type*; terms are one set | deviates | `data-protection.adoc:58` (*kind*); the alias `content` against the term *Content* |
| `AGENTS.md` | Every `/api/v1` request is a row marked SPECIFIED or PROVISIONAL | deviates | no request added; the deletion row omits `STILL_PLACED` (L3-6); the editing shape lacks `placement` |
| `AGENTS.md` | Login and session belong to Token Sheriff (ADR-0004) | conforms | ADR:142-145 |
| `AGENTS.md` | An accepted ADR is a record and is not reworded | conforms | ADR-0006 and ADR-0007 untouched; ADR-0008 amends them |
| plan constraint | Documents only, at most 100 files | conforms | 11 files, no code, mock, message file or test |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 AUN-SAMM-2 against AUN-SAMM-1 in the spec | info | spec; `category-samm.adoc:12-48` |
| L1-4 ADR is `Proposed` yet drives normative requirements | info | ADR:17 |
| L2-2 retention machine surplus; carry-over check of `directory` records | minor | `data-protection.adoc:127-191`, `rest-api.adoc:6201-6206` |
| rotation is manual, the pages promise it as a property | minor | ADR:66-67; `data-protection.adoc:34`; `terms.adoc:136-138` |
| the default changes silently (class, retention, SIEM record) | minor | `data-protection.adoc:33-36,213` |
| `P5Y` dangling in the register | minor | `rest-api.adoc:3996` |
| ROLLOVER date wording; `YEAR_END` limited to `isms-incidents-<year>` | minor | `rest-api.adoc:6179-6181`; `data-protection.adoc:129-131` |
| editing shape of the configuration on the old model | minor | `rest-api.adoc:5748-5812,5903,6152` |
| frozen-repository repair against the R6 scope | minor | `configuration.adoc:585-587,664-684` |
| library link bases mixed | minor | `configuration.adoc:416,682`; `data-protection.adoc:87,90` |
| *kind* in re-authored prose; alias `content` against the term | minor | `data-protection.adoc:58`; `terms.adoc:38-42,244-251` |
| API paths keyed on a repository alias | minor | ADR:92-95; `rest-api.adoc:3594,4674,4832,5086` |
| L3-1 downgraded: the per-element filter is stated in no requirement; disclosed, owner: the later epic's rights plan | minor | ADR:273; `authentication.adoc:114-120` |
| old-model statements on pages the ADR lists under "Pages Left to Later Plans" (use-case pages, category pages, deployment, authentication, web-mock README) | info | the leaf's list; ADR:434-469 |

## Metrics and Anomalies

- Tokens: 22,736,897, a floor (the lane says two earlier subagent usages were entered as estimates and the triage rounds 1
  to 6 of #149 were not accumulated). Wall time 109,254 s (about 30 h, most of it waiting for the review quota).
- Anomalies: the first pull request, #146, was closed after four CodeRabbit rounds on the operator's instruction and
  replaced by #149 on the same branch (the `create-pr` record still names #146); #149 had ten further rounds, 1 to 4
  comments each, nearly all of them edge cases of the retention rule the earlier fixes had added; the loop ended when the
  operator removed the rule (lesson `plan-18-repository-topology-001`, held, see Follow-Ups). `archive-plan` reads
  `pending` in the lane's steps (it had not run when the landing was written).

## Routing and Merge Behavior

- Review: CodeRabbit had **not** reviewed the merged head `d8b8a83` (its last review covered `1669858`; its follow-up on
  that head is answered in `d8b8a83`); merged on the operator's chat ruling of 2026-12-13 ("no need for another coderabbit
  review. land and finalize"), the fourth operator exception to the merged-head rule after #133, #141 and #135 (and the
  `automatic-review` step was force-done under that ruling, the re-fire of `finalize-step-simplify` waived at `d8b8a83`).
  Read back at the provider at analysis time: `review-gate --pr-number 149` gives `unresolved_review_threads: 0`
  (the landing: 0, equal), `review_body_findings_total: 1` and `review_body_findings_handled: 0` (`merge_allowed: false`,
  `body_findings_undisposed`: reviewer `coderabbit`, section `additional`, id `additional-1`), where the landing says
  `unknown` for both: `unknown` asserts only that nothing was observed, so this is no difference. The finding's text is
  third-party text and **was not read**; it waits for the operator's word, as the three review-body findings of #135 do.
- CI/merge: the merge queue, squash, `c0cf02f`; checks green (the lane's `ci-verify: done`).
- Sonar: `sonar_open_new_issues=n/a` (the lane's `sonar-roundtrip` is not in this plan's manifest). Not measured by this
  analysis (documents only). It is the known producer gap (the Open Defect "PLAN-04's landing facts incomplete", seventh
  landing).

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-18 --status shipped`
- [x] row `pr` stamped — `149`
- [x] row `landing` stamped — `landings/PLAN-18.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-18-repository-topology` (stamped earlier, 2026-12-12)
- [x] epic.md narrative reconciled: Decisions entry; the Open Defect "ADR-0007's inventory of structure held in code is incomplete" closed (answered by ADR-0008's table "What Follows for Today's Places", re-read `:399-423`); the Open Defects "The interim writer rule survives in two use-case pages" and the new L2-1 placed into PLAN-17; the landing-facts defect gets its seventh recurrence
- [x] resume anchor updated; `queue-view.md` regenerated
- [x] the plan's message archived, then `archive-plan --plan-id PLAN-18`

## Follow-Ups

Routing applied under the `default` plan profile's **Handling leftovers** section as amended by the operator's standing
rule, decision (ak) (`standards/plan-profiles/default.md`; `epic.md` § Decisions (ak)): only majors, false claims and
cannot-fail tests become deliverables, in an existing STAGED plan with a similar surface (up to 8 deliverables).

- **L2-1 (major) and the earlier interim-writer major** → **PLAN-17** (deliverable 5; its surface already claims
  `09-categories.adoc` and `10-operations.adoc`; `06-incidents.adoc` and `UseCases.adoc` added).
- **L3-3 (major), L3-4, L3-5, L3-6 (false claims)** → **PLAN-02** (deliverable 5; its surface already claims
  `data-protection.adoc`, `service-catalog.adoc` and `rest-api.adoc`; the concept page and ADR-0008 added). The design
  question of what an erasure promises while rotation is manual is asked at the plan's outline.
- **L3-2 (major), L3-7** → **PLAN-03** (deliverable 4; its surface already claims `configuration.adoc`;
  `data-protection.adoc` added). The design question of what a changed remote means is asked at the plan's outline.
- L3-1 (disclosed deferral) and every minor and info above: this record only.
- The lessons of the lane: `plan-18-repository-topology-001` to `-003` belong to plan-marshall; the store refused them
  (`wrong_store`) and they are **held** for the operator's word (see the decision log).
- The review-body finding `additional-1` of #149: the operator's word to read it.
