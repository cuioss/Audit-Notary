# Landing Analysis: PLAN-19 — A reference to a catalog entry has the form `catalogs/<catalog>/<id>`

epic: configurable-content-implementation
workstream: WS-07
pr: five parts through the merge queue: #285 as `e8905268` (2026-12-27, 93 files), #287 as `c7d3c51b` (2026-12-27, 73 files), #290 as `a8932e83` (2026-12-27, 89 files), #292 as `786bffa3` (2026-12-27, 92 files), #293 as `3e5820ea` (2026-12-28, 27 files)

> Landing record for one shipped plan (`/land-spec`, lane `runbook`). Written by the `analyze` verb from the inbox message
> `rb-19-catalog-references-in-the-path-form-001.md`, checked against the five merge commits, GitHub, the lane's progress file
> (`.plan/temp/rb-19-catalog-references-in-the-path-form/progress.md`) and the spec.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. One reader and one writer | shipped-as-specified | `web-app/src/lib/catalogs/reference.ts:29` (`parseCatalogReference`); the six places use it and `parseCatalogRef` is gone; `reference.test.ts` holds the cases of the library's `TypedLinkTest`. `isGdrLink` also takes the colon form of a link to a document until PLAN-06, as the spec says. |
| 2. The mock | shipped-modified | 242 fixtures and the mock's code in the path form; `ServedReferencesTest` walks every text and every member name, a superset of the fields the spec names. Modified: a reading of either form at load (`ColonReferences`, `inPathForm`) bridged the parts and is gone at `3e5820ea` (no hit in a tracked file). |
| 3. The tests | shipped-as-specified | `web-app/src/lib/forms/validate.test.ts:150-152` and `:182-183` refuse `team:payments` and `company:gip` as link and as tag; ten end-to-end files use the new form. |
| 4. The pages | shipped-as-specified | The pages of `doc/`, `web-mock/README.adoc` and ADR-0008 state the path form and what the library offers of R7; a search of `doc/` finds no `<catalog>:<id>`. |
| The owner of a content element in `audit-notary` | added-unplanned | `DescriptorReader.java:41-42` requires `catalogs/(team\|role)/<id>` and refuses `new` and `schema`; at `13aaea55` it required `(team\|role):<id>` (line 37) and `ContentRulesTest.java:67` held `owner: team:security`. The spec's claim that `audit-notary` holds no such reference was wrong. |
| Longer waits in two end-to-end files | added-unplanned | `web-e2e/tests/configuration.spec.js` (one test takes `loginToStart`) and `web-e2e/tests/navigation.spec.js` (five waits after a reload); no assertion removed. |

Five parts instead of the four the spec names; each stays below 100 files.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf, and the orchestrator re-read the points marked "re-read" below
at their file and line before writing them here. The reading is **by reading, no build, no test run, no write**: what only
a run could show is tagged `not shown by reading`.

- **Dispatch:** one read-only leaf for this landing — reason: 374 files in five merge commits; the fixtures were compared in full with the mechanical conversion, the code was read.
- **Verdict:** layer 1 findings (two premises of the spec were wrong; the run corrected both); layer 2 findings (minor); layer 3 findings (two minors, both in the strength of `ServedReferencesTest`; no defect in the served behaviour).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | (a), (b) the counts of files with a reference | checked | confirms as estimates | a scan at `13aaea55` finds 309 files, role 151, team 111, service 123, topic 96; the spec calls its count an estimate, and the cut by area held. Not re-read: taken from the leaf's scan and the lane's own count of 326. |
| L1-2 | (c) no file of `audit-notary` holds such a reference | checked | refutes | `ContentRulesTest.java:67` and `DescriptorReader.java:37` at `13aaea55` (re-read) |
| L1-3 | (d) the form is the library's GDR-STORE-28 and ADR-0018 | checked | confirms | the library's `git-store.adoc:522-530`, read by the leaf in its local checkout; not re-read |
| L1-4 | (e) a reader of both forms lets the parts land one after the other | checked | refutes | references are compared as texts (`TagFilter.java`, `CatalogPicker.svelte`, `tags.ts`, as the lane's progress file names them); the run added a reading at load instead. Not re-read line by line. |
| L1-5 | Done when: the old form is refused, the path form accepted | checked | confirms | `validate.test.ts:150-152`, `:182-183` (re-read) |
| L1-6 | Done when: no page of `doc/` names the old form | checked | confirms | the leaf's search; not re-read |
| L1-7 | Done when: the walk fails before part 1 and passes after part 5; both end-to-end targets and Sonar | not_shown_by_reading | none | the lane reports 3180 and 1826 findings at `1ba07ff6` and the runs of `e2e-sweeps.yml` |

**Layer 1 verdict:** findings — 2 (L1-2 and L1-4, both absorbed by the run); not shown by reading — 1

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `reference.ts:29` (re-read) | `reference.test.ts:19-53` | none | checked |
| 2 | the mock's code; 246 changed scenario files equal the mechanical conversion | `ServedReferencesTest` | `DescriptorReader.java`, `ContentRulesTest.java` (follow from L1-2) | checked |
| 3 | ten end-to-end files, `validate.test.ts` | the tests themselves | `configuration.spec.js`, `navigation.spec.js` (waits) | checked |
| 4 | the pages, ADR-0008 | a search | none | checked |

Claims of the lane's report the diff does not bear out, both re-read:

- "`doc/specification/service-catalog.adoc`: the alignment of one comment column": the file is `doc/concepts/service-catalog.adoc` (lines 31 and 35).
- "`directory-persons.json` holds the team list twice": the file has one member `teams` (line 2).

**Layer 2 verdict:** findings — 3 (L2-1 to L2-3 below, minor and info)

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-mock/src/test/java/de/cuioss/notary/audit/mock/ServedReferencesTest.java:233` (re-read) | a walked `GET` route that answers 404 or 500 where the scenario states 200 | only an unexpected 401 is a finding; the error body is walked and the walk passes without having read the data | minor |
| L3-2 | `ServedReferencesTest.java:119` (re-read) | a half-converted text such as `catalogs/team:payments`, or an old form followed by `#` or `/` | the pattern's boundary rules let it pass; no file holds one, and the lane names it | minor |

**Layer 3 not shown by reading:** that the longer reference texts change no picture (chips for an entry that is not found, stored references).

**Layer 3 verdict:** findings — 2 (minor, in a test); no defect found in the served behaviour

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | license header on every source file | conforms | `ServedReferencesTest.java`; the TypeScript files have none, as everywhere in `web-app` |
| AGENTS.md | Javadoc on every public type and method | conforms | no new public Java type; the new methods are documented |
| AGENTS.md | no new dependency, `.github/project.yml` untouched | conforms | no pom, package or `.github` file in the five commits |
| AGENTS.md | the documents carry no history | conforms | the page diffs state the current design |
| AGENTS.md | a statement about an external product cites its source | conforms | `reference.ts`, `validate.ts`, `ServedReferencesTest` cite the library's pages |
| AGENTS.md | every `/api/v1` request is a row of the register | conforms | no new request |
| AGENTS.md | login and session classes get no new capability | conforms | none is in the diff |
| CLAUDE.md | the look and the interaction do not change | not_shown_by_reading | only values and test ids changed in the Svelte files |
| spec | at most 100 files per pull request | conforms | 93, 73, 89, 92, 27 |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L2-1: the negative cases of "only into a declared catalog" are still colon or bare texts, so the parser refuses them before the catalog is asked; no case asks a well-formed `catalogs/<undeclared>/<id>` | minor | `web-app/src/lib/catalogs/catalogs.test.ts:369-372` |
| L2-2: "stores the reference with the prefix of the catalog it came from" describes the colon form | info | `web-app/src/lib/forms/CatalogPicker.svelte:28` |
| L2-3: "stores the reference with its prefix" | info | `doc/specification/rest-api.adoc:7842` |
| L3-1, L3-2: the walk compares no status but 401, and its pattern has the boundary gaps | minor | `ServedReferencesTest.java:233`, `:119` |
| The alignment of two comment columns | info | `doc/concepts/service-catalog.adoc:31`, `:35` |
| The walk reads a route with a placeholder, the answer to a change and the computed owner of a risk draft as the files hold them; `GET /api/v1/messages` and the user of a scenario are not walked (the lane's residue). The computed owner is asserted in `RiskDraftTest`. | info | `ServedReferencesTest.java:256` |
| Eleven waits of `configuration.spec.js` with the default time right after a full load | info | lines 619, 646, 677, 704, 747, 979, 1630, 1674, 2036, 2051, 2058 at `65309a40` |

## Metrics and Anomalies

- Tokens: `unknown`; the lane measures none. The completeness check of the landing names `total_tokens` as its one missing key for that reason.
- Duration: first commit 2026-12-27 about 15:10 local, last merge 2026-12-28 02:15 UTC.
- Model `claude-fable-5-2`, effort not named, plugin 0.1.2351.
- Anomalies: three local end-to-end runs failed for the load of the machine (other sessions were building); the default target of parts 4 and 5 was measured by manual runs of `e2e-sweeps.yml` on the branch instead. CodeRabbit was rate-limited on #287 and #293 and reviewed after a wait; Sourcery did not review four of the five (its monthly limit).

## Routing and Merge Behavior

- Review: re-read with `review-gate` at 2026-12-28T09:24Z. Unresolved threads: 0 on all five, as the landing says. Review-body findings: 3, 3, 0, 1, 1, in all 8; the landing says 9 and explains the ninth as an "Architecture context" of #285 it counted itself. `review_body_findings_handled` (9): **not re-verified**; the progress file holds the dispositions as prose, not as lines the gate reads.
- CI/merge: all five `merged` through the merge queue, read at GitHub; `main` moved under #287 and #292, each merged in and built again.
- Commits no reviewer saw, as the landing names them: `58ea04ad`, `06d8257b` (#285), `3ba94cea`, `fe16312f` (#287), `79f27161` (#292), `d95f7f2d` (#293; the reviewer confirmed the fix in a reply).
- Halt-answer provenance: none; the run asked no question.
- Sonar: the landing says 0 at the head of each pull request. A re-read of #293 is `undecidable` (`head_revision_unavailable`: the branch is deleted); the analysis it names is of `d95f7f2d`, the last head. Not a difference.
- `e2e-sweeps.yml` on `main` at each merge commit, both targets `passed` (1310 and 1102, flaky 0), as the landing lists them; not re-read at the provider.
- No collision with PLAN-04 of `mock-becomes-the-server` (#286) beyond the two merges of `main`: it touched ADR-0008, `configuration.adoc`, `rest-api.adoc` and `ContentRulesTest`, all resolved in #287.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-19 --status shipped`
- [x] row `pr` stamped — `#285, #287, #290, #292, #293`
- [x] row `landing` stamped — `landings/PLAN-19.md`
- [x] row `plan_marshall_plan_id` stamped — `19-catalog-references-in-the-path-form`
- [x] verdicts of the spec's claims stamped at `3e5820ea`: (c) and (e) contradicted and absorbed by the run, (d) corroborated
- [x] epic.md narrative reconciled: the order, the watch on R7, the decision
- [x] the message archived, then the pair of PLAN-19 archived
- [x] resume anchor updated and `queue-view.md` regenerated

## Follow-Ups

Routed by the profile `default` (`standards/plan-profiles/default.md`, _Handling leftovers_): the two layer-3 minors are
reported to the operator and stay here; minors and infos are not chased; nothing becomes a spec without the operator's word.

- The links to documents keep the colon form until PLAN-06 (its sixth deliverable): carried by that staged plan.
- L2-2 and L2-3 (two sentences that say "prefix") lie in files PLAN-06 changes; not folded, recorded here.
- What the runbook missed, as the lane says: no way for the default end-to-end target when other sessions load the machine. A matter of the skill `/land-spec`, not of this epic; reported to the operator.
