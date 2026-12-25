# Landing Analysis: PLAN-23 — SAMM tailoring leftovers

epic: ui-extensibility
workstream: WS-03
pr: #185 (https://github.com/cuioss/Audit-Notary/pull/185), merged through the merge queue as `0e646e7e`

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commit, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The SAMM specification and the use case agree with the rule | shipped-as-specified, plus the ADR (see L2-1) | comparison row now `<<AUN-SAMM-5>>, fourth point` (`category-samm.adoc:306-310`, same on `configurable-content.adoc:180-183`); AUN-SAMM-5 gives score 0.0 and target 0 apart (`category-samm.adoc:100-103`, `concepts/category-samm.adoc:155-157`, ADR-0007 `:235-237`); UC-SAMM-8 flow step (`04-samm.adoc:336-339`) — re-read at `0e646e7e` |
| 2. The REST register and the configuration example show the tailoring the text describes | shipped-as-specified, and beyond (see L2-3) | cross-scope trend example carries `tailoringDiffers`, `maximum`, `tailoring` (leaf reading, `rest-api.adoc:3118-3146`); single-scope second point gains `maximum`/`tailoring` (`rest-api.adoc:2902-2908`, re-read); SAMM example holds a complete `tailoring` list per pinned version with `off: true` on `ta` (`configurable-content.adoc:396-424`, re-read) |

Surface delta (`inbox landing-check`): `unmeasured` (the landing supplied neither a declared nor a realized surface).
The merge diff holds exactly six `.adoc` files (re-read with `git diff --name-only 0e646e7e^1 0e646e7e`): five declared
in the spec's Expected Surface and the ADR. No code, mock, message file or test changed. Within the 100-file limit.

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the landing, one leaf for this landing, because reading merged code
is the depth the Dispatch Decision Rule exists for and one landing's read must not share context with another's. The
leaf read by reading only (no build, no test run, no write). The orchestrator re-read these points at the merge commit
`0e646e7e`: `category-samm.adoc:100-110` and `:306-310`, `04-samm.adoc:334-340`, ADR-0007 `:233-238`,
`concepts/category-samm.adoc:154-158`, `configurable-content.adoc:180-183`, `:396-424` and `:481-492`,
`rest-api.adoc:2896-2910`, `:3154-3157`, `:3172` and `:7733`, and the file list of the merge diff. The leaf's other
points were not re-read and stay the leaf's reading.

**Verdict line.** Layer 1: holds, two minors (L1-1, L1-2). Layer 2: holds, no finding beyond info. Layer 3: no defect
in the changed text; one pre-existing info (L3-1) outside the diff. No major, no blocker.

### Layer 1 — Specified

- **L1-1 (minor).** The Deliverable 2 text says the single-scope trend example "already" carries the members. At the
  parent it did not: the second point of `GET /api/v1/samm/payments/trend` had no `maximum` or `tailoring`, while the
  bullet below says "each point carries". The spec's claim label (2) missed it. The lane fixed it
  (`rest-api.adoc:2902-2908`, re-read: both points carry `maximum` and `tailoring`).
- **L1-2 (minor).** The spec's Expected Surface names five files and not ADR-0007, which carries the same left-out
  sentence as AUN-SAMM-5 and the concept. The standing constraint ("a change a page makes is made on the corresponding
  page in the same commit") covers it only by inference. The lane touched the ADR (`ADR-0007 :235-237`, re-read).
- Premises 1, 3 and 4 hold at the parent: the comparison was the fourth point while the row said second, UC-SAMM-8 read
  "count only the parts in use", and the SAMM example was one flat list with no version key against two pinned
  versions (info, confirms).
- Every remaining `second point` reference was checked and is correct: AUN-SAMM-6 second point and AUN-TM-4 second
  point each name the bullet that states what they cite (info).

### Layer 2 — Implemented

- **L2-1 (info).** ADR-0007, the sixth file, is explained by deliverable 1 ("and the same sentence") and is rewritten in
  place, with no change prose.
- **L2-2 (info).** Lane claims (a) to (e) are borne out by the diff; the claim that no code, mock, message file or test
  changed is borne out.
- **L2-3 (info).** The second point of the single-scope trend example is an edit the lane's report does not list. It
  is correct and within the intent of deliverable 2 (L1-1).
- The claim that the ids and names of `v2.1.0` were checked against OWASP SAMM core at that tag is not borne out by the
  diff and the leaf fetched no third-party source: `not_shown_by_reading`. The page cites the tag
  (`configurable-content.adoc:487-492`, re-read).

### Layer 3 — Correct

- No defect in the changed text. The rule is coherent across the pages: `category-samm.adoc:100-103` (score 0.0, target
  0), `:134`, the worked average (Design 2.00, overall 2.80 with `ta` off, `(3+2+3+3+3)/5`), the REST register's
  absent-from-`practices` rule, and the concept's no-score-shown rule do not contradict each other.
- **L3-1 (info, pre-existing, outside the diff).** `rest-api.adoc` carries change-history wording the pages must not
  carry: "(as before)" at `:3156`, "which the register had left as shape PROVISIONAL" at `:3172`, and "is now written
  down" at `:7733` (all re-read). The lane's own hunks add none. This is the kind of residue PLAN-22 (the
  no-change-history sweep) exists to remove, and `rest-api.adoc` is in its reach.
- **L3-2 (info).** In `concepts/category-samm.adoc:155-157` the clause "the target is no part of an average" sits inside
  "(the owner's decision (k))". The ADR records decision (k) as "a target of 0, in the averages". The lane sharpened the
  sentence and kept the owner attribution; it is a precision of AUN-SAMM-5 (which averages scores only), not a changed
  requirement, and is flagged only because the lane's reading hangs on the owner's decision (re-read: the attribution
  stands as the leaf states).
- **L3-3 (info).** `configurable-content.adoc:492` ("since the mock holds no model file of `v2.1.0`") states a fact
  about the mock, not the design, and will go stale when the mock gains a `v2.1.0` file. The leaf checked that the mock
  holds `samm-model-v2.2.0(.de).json` only.
- Not shown by reading: the upstream GUID and the `v2.1.0` names at `configurable-content.adoc:487-492` (a source is
  cited, but the value cannot be read in the repository), the AsciiDoc validation and link check, and the Sonar read.

### Conformance to the Project's Own Rules

| Rule | Verdict | Evidence |
|------|---------|----------|
| Every statement about an external product, standard or law cites its source | conforms (the cited source saying what is claimed is not shown) | `configurable-content.adoc:487-492`, SAMM blog citations kept |
| Documentation is AsciiDoc; no unverified link or anchor | conforms by eye; the validate and link-check runs are not shown | targets exist: AUN-SAMM-5, `#_tailoring`, `#_configuration` |
| Terms follow `terms.adoc`, no retired word | conforms | the six hunks use the current terms |
| Pages state the current design only | conforms for the lane's own lines | pre-existing residue at L3-1 |
| ADRs are living, no "corrected/amended" prose | conforms | ADR-0007 `:235-237` rewritten in place |
| No `AUN-` identifier renumbered or reworded in meaning | conforms | AUN-SAMM-5 reworded for precision; the comparison stays the fourth bullet |
| `PROVISIONAL` rows keep their marker; rows are `SPECIFIED` or `PROVISIONAL` | conforms | no register row changed |
| Examples agree with the row and bullet beside them | conforms | both trend examples, `rest-api.adoc:2893-2908` and `:3118-3146` |
| At most 100 files per PR | conforms | 6 files |
| The documentation skills are loaded first | not shown by reading | the lane's skill loads are not in the diff |
| Sonar read is 0 or operator-selected | not shown | see Metrics |

## Minors kept here (no deliverable)

Under the `default` plan profile minors and infos stay in the landing record and become a spec only on the operator's
word.

- L1-1 and L1-2 describe a spec gap the lane repaired; there is nothing left to fix.
- L3-1 is the residue for PLAN-22's sweep: `rest-api.adoc:3156`, `:3172`, `:7733`.
- L3-2 is worth the operator's one glance: the owner's decision (k) is quoted with a sharper clause than the ADR records.
- L3-3 will go stale when the mock gains a `v2.1.0` model file.

## Metrics and Anomalies

- 5 of 5 deliverables done, tokens 13,574,895, wall time 15,126 s (about 4.2 h), model `claude-sonnet-5-5`, effort
  `medium` (self-reported; `refresh-runtime-stamp` reported `model_unknown`).
- `sonar_open_new_issues=unknown`, so the landing is incomplete (`complete: false`, `missing_keys:
  sonar_open_new_issues`). CI skips `build / sonar-build` for a docs-only PR, so no analysis exists; the operator chose
  to record `sonar-roundtrip` as skipped. Sonar was not re-verified (the Sonar server is down in this session).
- The pre-push quality gate needed an operator-recorded build-verdict override at `c7e9f44c`
  (`build_verdict_no_gate_arm`: the freshness tie cannot read `-Ppre-commit`); the recorded answer carries
  `answered_by: unknown`, so it is flagged here as an answer source the halt gate cannot enforce, not credited as
  authenticated operator consent. At `85a16537` the plain whole-tree `verify` was accepted without an override.
- One review-fix commit (`85a16537`, the example ids in `configurable-content.adoc`) caused one loop-back replay.
  CodeRabbit refused on quota after the re-push; its earlier review was accepted as the participation on record.
- The step list carries one benign `decision_log_error` on `ci-verify`.
- Review state re-read at the provider: `review-gate` read 0 unresolved threads and 0 review-body findings, equal to the
  landing (`merge_allowed: true`).

## Routing and Merge Behavior

- Merged through the merge queue as `0e646e7e` (first parent `96d47465`); merge-group run `50646157749` completed
  `success`.
- Overlap record: the plan shared `category-samm.adoc` and `rest-api.adoc` with PLAN-06 (running). PLAN-06's branch
  (`feature/plan-06-choices-from-catalogs`, based on `d660f0db`) merges against the new `main` without a conflict
  (`git merge-tree`, read at analysis time). No collision the gate failed to predict.

## Reconciliation Actions

- Landing report written here; row `PLAN-23` `running` → `shipped`; `pr`, `landing`, `plan_marshall_plan_id` stamped.
- Landing message `samm-tailoring-leftovers-009` archived on consume; pair archived with `archive-plan`.
- Watches that named PLAN-23 retired or updated in `epic.md`.
- Eight candidate lessons (`samm-tailoring-leftovers-001..008`) HELD in the inbox, not routed (see Follow-Ups).

## Follow-Ups

- **Candidate lessons, held for the operator's word.** `-001` (outline keeps citing a settled question, phase-3-outline),
  `-003` (invented verb `qgate query`, manage-findings), `-004` (build-verdict tie cannot parse `-Ppre-commit`,
  manage-tasks), `-005` (finalize passes a bare skill notation, phase-6-finalize), `-006` (sonar-roundtrip fails closed
  on a docs-only PR), `-007` (a data point on the CodeRabbit quota refusal, not a defect) and `-008` (the build-server
  wait floods the work log) are plan-marshall's. `-002` (check an identifier attributed to an upstream model against
  the upstream file) is this project's documentation rule. `-004` is the cause of the override recorded in Metrics.
- L3-1 goes to PLAN-22's sweep; L3-2 is for the operator.
- PLAN-06's branch already changes 136 files against the project's 100-file limit (observed at analysis time).
