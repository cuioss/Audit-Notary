# Landing Analysis: PLAN-21 — Proposals (configuration-file contract and design proposals)

epic: ui-extensibility
workstream: WS-10
pr: #190 (https://github.com/cuioss/Audit-Notary/pull/190), merged through the merge queue as `e4e25e6f` (squash on `c56800e1`)

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commit, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. One contract per kind of configuration file; schema and policy apart (C1, C2) | shipped; the codes of the two policy checks are named as "not listed yet" (L2-1) | contract table in `configuration.adoc`; `:186-195` states schema versus policy and says "Their codes are not listed among the codes of a violation yet" |
| 2. A named owner per category and module; the layout of the configuration area (C8, C9) | shipped, with an invented catalog path (L1-1) and no carrier for the owner display (L2-2) | `owner` row `configuration.adoc:424-426`; layout `:92-94` names `catalogs/<catalog>/` |
| 3. A severity per rule, a time-boxed exception, drift monitors (C3, C6, C7) | shipped | `configuration.adoc:487-495` (four warnings), `rest-api.adoc:6770-6773`, metrics `architecture-and-modules.adoc:350-354` |
| 4. A version for category definitions recorded with each saved document (C5) | shipped, for module document types by the release version (L1-3) | `09-categories.adoc:460-469` |
| 5. Published schema files and a CI recipe (C4) | shipped; the recipe's timing is stated honestly (L1-2) | `deployment.adoc:133-161` |
| 6. Per-table Add row wording | shipped as a decided design, no code | `visual-design.adoc:978-980`, `rest-api.adoc:9245-9248` |
| 7. The limit of each presence check (C10) | shipped | `web-app.adoc` diff (two sentences) |
| 8. Forced colours: one sentence in `visual-design.adoc` | shipped, one sentence that contradicts itself (L3-1) | `visual-design.adoc:915-922` |

Surface delta (`inbox landing-check`): `unmeasured` (the landing supplied neither a declared nor a realized surface).
The merge diff holds 12 files, all documents (`git show --stat e4e25e6f`), +313 −43: two ADRs, five concepts, three
specifications, one use case. No code, mock, message file or test changed. Within the 100-file limit. The leaf lists
`category-samm.adoc` and `directory.adoc` as declared and untouched, and ADR-0006, ADR-0008 and
`configurable-content.adoc` as touched beyond the declaration (L2-6). `landing-check`: `complete: false`, missing
`sonar_open_new_issues`.

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the landing (dispatch level from `orchestrator.analyze`), one leaf
for this landing. It read by reading only and returned 24 findings. The leaf graded four findings major
(its `display_detail` says "3 major"); the orchestrator records two as major (L1-1, L2-2) and two as minor (L3-1,
L3-2), with the reason below. The orchestrator re-read these points at `e4e25e6f` before recording them:
`visual-design.adoc:908-923` and `:968-982`, `configuration.adoc:92-101`, `:139-142`, `:150-163`, `:186-195`,
`:420-432` and `:487-496`, `architecture-and-modules.adoc:350-354`, `deployment.adoc:133-145` and `:157-161`,
`rest-api.adoc:6770-6774` and `:6820-6831`, `terms.adoc:154` and `:262-268`, `configurable-content.adoc:348-375`,
`web-e2e/tests/forced-colors.spec.js:170-178`, the `web-app.adoc` diff, and the library's `doc/requirements/` listing
(no `doc/specification/` directory in the local clone). The leaf's other points were not re-read and stay its reading;
the leaf itself did not read `web-app.adoc` before line 500, the UC-KND-4 flow, the module READMEs or the library's
`main`, fetched no URL, ran no validator, and read `configuration.adoc`, `rest-api.adoc`, `visual-design.adoc` and
`choices-and-catalogs.adoc` in ranges only.

**Verdict line.** Layer 1: one major (L1-1), three minors. Layer 2: one major (L2-2), eight minors. Layer 3: no false
statement of an external product found; two inconsistent sentences, one broken library link, one stale term. No
blocker. A run alone shows what reading cannot: AsciiDoc validity and the link check, which `not shown by reading`.

### Layer 1 — Specified

- **L1-1 (major, refutes).** Deliverable 2 asks for the catalog declarations in the layout of the configuration area,
  and the base says only "structure in the configuration" (`choices-and-catalogs.adoc:477-478`, per the leaf). The lane
  wrote `catalogs/<catalog>/` into the layout (`configuration.adoc:92-94`, re-read) and into the contract table
  (`:150-163`, re-read), and it became the fifth entry of the path scope in `configuration.adoc`, ADR-0008 and
  `configurable-content.adoc` (per the leaf's greps). The page states honestly that "the file format of a declaration is not decided, the library owns it" and links GDR-DIR-9 to -11. What is not backed
  is the placement: the library keeps a catalog's texts and order in its own directory (`catalog.meta.yaml`, the leaf's
  reading of the local clone, `git-directory.adoc:149-150`, not re-read). The name `catalogs/<catalog>/` also repeats
  the entry path `catalogs/<catalog>/<id>`. The place is a design choice the spec said to take and the base did not
  give; it is the operator's, and it is recorded as an Open Defect, not changed.
- **L1-2 (minor).** The premise of deliverable 5, that the offline check is "the one place for a second look before a
  change is applied", is partly wrong, and the lane corrected it: the text says a push-triggered job runs after the
  commit reached the server and "holds nothing back" (`deployment.adoc:140-145`, re-read). The sentence at `:135-137`
  still calls the offline check "the one place where a second, mechanical look can happen", and the heading "Before It
  Is Pushed" fits only a run on the pusher's clone. Read together they hold; the heading is the narrow part.
- **L1-3 (minor).** The spec's "a version, or the configuration commit" does not fit a module's document types, which
  ship with the release; the lane wrote the application release as their version (`09-categories.adoc:460-469`).
- **L1-4 (minor).** Deliverable 8 says the test covers "the configuration page"; `forced-colors.spec.js` covers six
  views (the leaf's count; the switch's dialog re-read at `:170-178`). The lane read the test and wrote the longer
  list, which is how L3-1 arose.

### Layer 2 — Implemented

- **L2-1 (minor).** The "own code" of deliverable 1 is announced and not given: `configuration.adoc:193-194`
  (re-read) says each code "is added there with its check".
- **L2-2 (major, refutes).** Two new requirements have no carrier. The administration views "show the warnings"
  (`configuration.adoc:489-490`, re-read; `rest-api.adoc:6772-6773`, re-read) and "show the owner"
  (`configuration.adoc:429-431`, re-read). The register's view read carries `head.violations`, which is the violations
  of a rejected head (`rest-api.adoc:6820-6831`, re-read), and no member for the warnings of the applied configuration
  or for `owner`; the `web-app.adoc` diff adds two sentences about the presence check and nothing on either
  (re-read). AGENTS.md says every request or member is a register row. The lane named the end date and the Due-item kind
  as "designed with the implementation" (`rest-api.adoc:8836-8839`, per the leaf) and these two not at all.
- **L2-3 (minor).** The Done-when's "the page and the use case state the same unknown-key policy" is met by a cross
  reference only (`09-categories.adoc:98-100`, per the leaf); UC-KND-1 "What is checked" does not state it.
- **L2-4 (minor).** `owner` is missing from the module file's key table, which opens "Every module file has the same
  top-level keys" (`configurable-content.adoc:348-375`, re-read: no `owner` row), while `configuration.adoc:424-426`
  adds it. `terms.adoc:154` ("The path that holds `audit-notary.yaml`, the document categories and the texts", re-read)
  names three of the five entries.
- **L2-5 (minor).** UC-KND-1's flow still reads "a category invalid → nothing saved, one message per violation"
  (`09-categories.adoc:175`, per the leaf), though a warning refuses nothing.
- **L2-6 (minor).** Declared and untouched: `category-samm.adoc`, `directory.adoc`; the `FUNCTION_EMPTY` rule lives
  in `configuration.adoc` and `rest-api.adoc`, not in the SAMM tailoring page. Touched beyond the declaration: ADR-0006,
  ADR-0008, `configurable-content.adoc`. The severity design needed the ADRs; the spec did not name them.
- **L2-7 (minor).** `acknowledgeFailing` stays a boolean and the end date and the Due kind are not register rows
  (`rest-api.adoc:8836-8839`, `:9245-9248`, per the leaf); declared as deferred.
- **L2-8 (minor).** The rule for `owner` has no validation row for an unknown owner reference
  (`configuration.adoc:496-530`, per the leaf), though catalog entries are content.
- **L2-9 (info, not shown by reading).** The Sonar Done-when has no value: the head is docs-only and CI skips the
  build, so the landing carries `unknown`.

### Layer 3 — Correct

- **L3-1 (minor, refutes; the leaf says major).** `visual-design.adoc:917-922` (re-read) says the test "checks one
  element of each kind on one view" and then lists six different views, among them "the switch in a note's table row",
  which the spec shows in the dialog of "Add row" (`forced-colors.spec.js:175-177`, re-read). The sentence contradicts
  itself and the deliverable asked for one short one. Graded minor here: a documentation sentence with no consumer.
- **L3-2 (minor, refutes; the leaf says major).** Point 170 reads "the owner's decision of 2026-12-20" and stands in the
  list headed "Decided provisionally … the owner may change each one" (`visual-design.adoc:968-982`, re-read), so a
  decided point sits in a provisional register. Graded minor: the register is a list, and the wording is the only fault.
- **L3-3 (minor).** The `GDR-FORMS-1` link goes to `doc/specification/git-forms.adoc`
  (`configuration.adoc:141`, re-read); the local library clone has `doc/requirements/git-forms.adoc` and no
  `doc/specification/` directory (re-read). The same table links `requirements/` for GDR-DIR. Not checked on GitHub.
- **L3-4 (minor).** The metric `audit_notary_documents_failing_schema` carries the label `kind`
  (`architecture-and-modules.adoc:352-353`, re-read), which `terms.adoc:262-268` (re-read) keeps for the library's
  term, `kinds.yaml` and the wire key; a metric label is none of these. The series also has no category, while the
  exception is recorded per category activation.
- **L3-5 (minor).** `deployment.adoc:159-160` (re-read) says the check answers `0` and `1`; the leaf read
  `ConfigValidation.java:24-25` returning 2 for a missing directory argument and `:47-48` returning 1 on any invalid
  result, so the severity rule is design, not today's behaviour (not re-read).
- **L3-6 (minor).** The same codes (`UNUSED_MESSAGE`, `ICON_UNKNOWN`, `TEXT_NOT_TRANSLATED`) sit in two registers with
  two catalogue key prefixes (`category.problem.*` and `form.error.*`, per the leaf), and the named list of texts equal
  in both languages is "designed with the rule" with no open point.
- **L3-7 (info).** The docker run reference URL was not fetched by the leaf and not here; the commands are the
  well-known ones and the README cross reference held (`audit-notary/README.adoc:105`, per the leaf).
- **L3-8 (info).** Dates in running text ("the owner's answer of 2026-12-20") are the project's style for owner
  decisions (`terms.adoc:10`, per the leaf); the answers themselves are not in the spec and are not verified here.

No false external-product statement found; the new xref anchors resolve, the contract table's spans add up, and the
four warnings in `configuration.adoc` match the register (all per the leaf, not re-read).

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | every `/api/v1` request or member is a row of `rest-api.adoc` | deviates | L2-2 (warnings and owner display), L2-7 |
| AGENTS.md / `terms.adoc` | no retired word; `kind` only as library or wire term | deviates (minor) | L3-4 |
| AGENTS.md | library links by absolute address to concepts and specifications | deviates (minor) | L3-3 |
| AGENTS.md | every external statement cites its source | conforms, one URL unfetched | L3-7 |
| AGENTS.md | no dependency, no `.github/project.yml`, no release version | conforms | no non-document file in the diff |
| AGENTS.md | PR at most 100 files | conforms | 12 files |
| project memory | ADRs are living, no change history | conforms | ADR-0006 and ADR-0008 edited in place, no "now/no longer" prose found by the leaf |
| spec Standing Constraints | a choice is "asked of the owner, never decided in the spec" | not shown by reading | the owner's answers of 2026-12-20 are asserted in the text (L3-8) |
| AGENTS.md step 6 | `coderabbit` reviewed at least once | conforms by the lane's report; `review-gate` read 0 unresolved threads, 0 review-body findings, `merge_allowed: true` | the lane says the final head `dda76266` was never reviewed and the earlier head `8ad999ce` was |

## Minors kept here (no deliverable)

L1-2 to L1-4, L2-1, L2-3 to L2-9, L3-1 to L3-8 stay in this record (`default` profile). The cheapest fixes, which need
no decision, are all one-line edits of existing pages: L2-4 (the `owner` row and `terms.adoc:154`), L3-1, L3-2, L3-3,
L3-4; they belong to the next documentation-leftover plan or to PLAN-22's sweep of the same pages, on the operator's
word.

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 8 of 8 done |
| Tokens / wall clock | 19,249,884 tokens, 56,106 s (about 15.6 h), harness `claude`, model `claude-sonnet-5-5`, effort `medium` |
| Steps | `sonar-roundtrip` skipped (documents only); the others done |
| Review at analysis | `review-gate` on #190: 0 unresolved threads, 0 review-body findings, `merge_allowed: true` |
| Sonar | `unknown`, accepted by the operator in the lane |

Anomalies: CodeRabbit never reviewed the final head and its last comment was a per-PR quota refusal; the merge relied on
its review of the earlier head (`re_review_on_branch_cleanup=false`). The merge queue offers no per-enqueue message, so
the squash message lists the intermediate commits. Sixteen candidate lessons arrived (all HELD).

## Routing and Merge Behavior

Merged through the merge queue as `e4e25e6f`. The overlap with PLAN-07 on `visual-design.adoc`, `rest-api.adoc` and
`web-app.adoc` (accepted by the operator at the emit) is now real: PLAN-07 rebases onto these pages. No conflict is
recorded yet.

## Reconciliation Actions

- Row `queue/PLAN-21.json`: `running` to `shipped`; `pr=190`, `landing=landings/PLAN-21.md`,
  `plan_marshall_plan_id=plan-21-proposals`.
- `epic.md`: Queue annotation for PLAN-21; the Watches that waited on PLAN-21 ("the proposals C1 to C10 armed until
  PLAN-21 lands", the Add row wording, the forced colours sentence, the PLAN-21 residue) settled with a pointer here;
  two Open Defects (L1-1, L2-2).
- PLAN-22's counts (PLAN-id lines, dates in running text) are read again at its emit, because PLAN-21 added dated
  decisions to the pages it sweeps.
- `archive-plan` moves the pair and the charter `WS-10` after the message is archived.

## Follow-Ups

Recorded, none staged without the operator's word:

1. **Open Defect** (L1-1): where the catalog declarations live. Options: keep `catalogs/<catalog>/` in the
   configuration area, or follow the library's per-catalog directory; five pages carry the path scope.
2. **Open Defect** (L2-2): the warnings of the applied configuration and the `owner` have no member in the view read of
   the register and no sentence in `web-app.adoc`; a documents-only plan or a deliverable of the next one.
3. The one-line fixes of L2-4, L3-1 to L3-4.
4. The 16 held candidate lessons of this plan (project-level ones: 010 to 016).
