# Landing Analysis: PLAN-15 — Code and structure, one set of names (ADR-0007, terms page, AUN-GEN)

epic: ui-extensibility
workstream: WS-03
pr: #135 (https://github.com/cuioss/Audit-Notary/pull/135), squash merge commit `233aea28eb4e011aaa22f6d450034a3d87ea40bb`

> Provider read (`pr queue-state`): `pr_state: merged`, merge-group run 48840108644 `completed` / `success`; the checks of the
> PR are green (`build / conclusion SUCCESS`). The landing message's `pr=#135` is right and the lane's narrative is the
> source of the head facts: the merged head is `b52494b` and `233aea2` is the squash of it.

## Deliverable Fidelity vs Spec

Read at `233aea2` by one read-only leaf (`execution-context-level-3`). The points the orchestrator re-read are named in the
next section. The merge is one squash commit, so the order of the review-fix commits is not visible from git.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The ADR | shipped-as-specified | `doc/adr/0007-Code_holds_what_the_logic_relies_on_and_the_configuration_holds_the_complete_structure.adoc`: four places l.54-76, both lists and the organisation-catalog exclusion l.78-108, structure always in the configuration l.110-115, complete configuration, removal and the three-way merge l.117-147, migration l.149-192, second writer amending ADR-0006 l.194-221, "hidden is not computed" with SAMM's rule and both blog citations l.223-247, two languages and the binding-text test l.249-262, rejected alternatives l.366-378 (plus a third "not chosen" l.380-384). |
| 2 The terms page | shipped-as-specified | `doc/concepts/terms.adoc` has the 20 rows (l.26-155), SAMM's own names (l.158-190), the retired words (l.192-214, `kind` kept as specified), the clashes (l.219-226); linked from `doc/README.adoc` and `AGENTS.md` Naming. |
| 3 Requirements and the pages | shipped-modified | AUN-GEN-1 rewritten (`architecture-and-modules.adoc:99ff`), new AUN-GEN-7 (l.340), AUN-CONF-4 and AUN-CONF-5 extended. Done-when (c) holds: `git grep` for the retired phrases finds them only in ADR-0006 and the terms page's retired-words list. Modified: the stale interim rule survives in two use-case pages (Layer 3). |
| 4 The inventory | shipped-modified | `ADR l.271-326`: every listed row has its plan or `unplanned`, and the plan mapping matches the spec. It is not complete (Layer 2): the repository aliases fixed in the web app are missing. |

Declared surface (14 paths) against the realized footprint (40 files): every declared path was touched. **Added, never
declared** — 26 files: five concept and specification pages (`authentication-and-identity.adoc`,
`data-protection-and-repository-layout.adoc`, `deployment.adoc`, `specification/authentication.adoc`,
`use-cases/02-documents.adoc`), `CategoryOverview.svelte` with its test, and 19 web-mock fixtures. The pages were swept for
the retired words and the new rules (lesson `2026-12-11-19-002`); the code and the fixtures were a review fix (below). Spec
count: the lane says "deliverables 5 of 5", the spec has four; the fifth is not identifiable by reading. 40 files is
within the 100-file limit.

## Three-Layer Analysis

One leaf per landing, by reading, no build, no test run, no write. **The orchestrator re-read these points at `233aea2`:**
`ConfigurationAdminTest.java:296-306`; `doc/use-cases/09-categories.adoc:18-25`; `doc/use-cases/10-operations.adoc:273-281`;
`ADR l.210-216` and `l.217-222`; `git grep` of the retired phrases is the leaf's, not re-run; the repository-alias
constants at `web-app/src/lib/samm/rights.ts:8`, `threats/model.ts:24`, `isms/model.ts:16,19`, `incidents/model.ts:40`
(the leaf cited `views/` paths for the ISMS ones, which do not exist; the constants do) and the ADR's inventory table
`l.271-334`, which names none of them; the message key `category.configuration.audit-notary.field.categories.off` (absent:
0 matches; the sibling keys `.id` and `.exclude-kinds` exist at `messages_en.properties:2296-2297`); the mock file count
(`git show --name-only` over `web-mock`: 19). **The other `checked` rows are the leaf's reading and are not re-read:** the
ADR line references of Layer 2 beyond those above, the `CategoryOverview.svelte` logic, the fixtures' consistency with the
schema block, `forms/texts.ts` showing the raw name `off`, and the contradictions between `configuration.adoc` l.191 and
`ADR l.135` and between the path-scope sentences. Third-party text (the review-bot bodies) was not read by anyone.

- **Dispatch:** one read-only leaf per landing: reading a 40-file, 1,183-line merge (an ADR of 401 lines, a 234-line terms page, five specification pages) is the depth the dispatch rule exists for.
- **Verdict:** layer 1 — one major (premise), one minor; layer 2 — two majors, one minor; layer 3 — one major, four minors; four points not shown by reading. No blocker.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 | "DOCUMENTS ONLY … No test verifies a document" is false on `main`: `ConfigurationAdminTest.shouldBeTheBlockOfTheRegister` asserts that the schema block of `rest-api.adoc` equals the mock's `admin-configuration-schema.json`, so adding the member `off` to that block forces mock edits | checked | refutes | `ConfigurationAdminTest.java:301-304` (re-read) |
| L1-2 | AUN-GEN-7, a "must" requirement, names no verification (no test, rule or check), unlike AUN-GEN-1/3/4; it follows the "no test verifies a document" premise | checked | refutes | `architecture-and-modules.adoc:340-354` |
| L1-3 | The five claims hold: ADR-0006 l.58 and l.34-35; AUN-GEN-1 at `790da05`; `category-samm.adoc:79-82`; the German words (line numbers drifted: 103, 411, 413, 414); no terms page before the plan | checked | confirms | persisted below |

Persisted through `corpus set-verdict` (producer `ui-extensibility/analyze`, checked at `233aea2`, `rescoped n/a`): claims 0
to 4 all `corroborated`; claim 3 notes the drifted line numbers in its evidence. L1-1 and L1-2 are premises of the
Standing Constraints, not claim labels, so they have no verdict row. The spec is terminal and is archived with this
record; the correction of the premise is the lesson `2026-12-11-19-003` (filed in this drain), not an edit of the spec.

**Layer 1 verdict:** findings — 2 (1 major, 1 minor).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|----------------------------------|---------|
| 1, 2, 3 | as in the table above | documents; the spec says none | none unexplained apart from the 26 added files | checked |
| 4 | ADR inventory `l.271-326` | n/a | **major:** the inventory is not complete, though Done-when (d) says it "lists every place found". Not listed and not marked `unplanned`: the repository aliases fixed in the web app — `SAMM_REPOSITORY = 'samm-assessments'`, `THREAT_REPOSITORY = 'threat-models'`, `DOCUMENTS_REPOSITORY = 'isms-core'`, `REGISTER_REPOSITORY = 'isms-register'`, the pattern `isms-incidents-${year}`, and the literal `'samm-assessments'` in SAMM views (all re-read as constants). They are `repositories` entries of `audit-notary.yaml`, so structure held in code against ADR-0007's own rule. Also unlisted, from the leaf's reading, not re-read: the hard-coded module category ids (`INCIDENT_CATEGORY`, `THREAT_CATEGORY`, `DueView.svelte:63`). The ADR's "other constants are code" paragraph (l.328-332) does not name them. | checked |
| narrative | the lane says 20 web-mock fixtures; the diff has 19 (re-read) | n/a | count wrong, content explained: 15 carry the `off` schema member, 4 `diff` fixtures carry a new row; every `exclude-kinds` schema also has `off:{type:boolean}` | checked, minor |
| narrative | the lane says "deliverables 5 of 5" | n/a | the spec has four | info |

**Layer 2 verdict:** findings — 3 (1 major, 2 minor/info). The AGENTS.md step-6 deviation (the merged head `b52494b` was
never reviewed by `coderabbit`) is a major in the leaf's list; it is recorded under Routing and Merge, where the operator's
decision sits.

### Layer 3 — Correct

No blocker. Under the `default` plan profile a layer-3 defect is reported to the operator in the same turn and never fixed inline.

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/use-cases/09-categories.adoc:21-23`, `doc/use-cases/10-operations.adoc:276-279` | a reader of the use cases | both still say "until the editor is built" and the operator's key "listed in the allowed signers for that period only", the interim of AUN-CONF-5; `ADR-0007:213-214` says the interim becomes the permanent rule, and AUN-CONF-5 (`configuration.adoc`) no longer carries an interim paragraph (the only "interim" left in the specification, concepts and use cases is `09-categories.adoc:22`). The xref promises text that is gone and "for that period only" contradicts the permanent second writer. Re-read | major |
| L3-2 | `messages_en.properties:2295`, `messages_de.properties:2293-2296` | the generated configuration editor | the schema member `off` makes the editor show a boolean per category row, and no key `…field.categories.off` exists (re-read: 0 matches); the leaf reads `forms/texts.ts:4,33` as showing the raw name "off" when a label is missing, and `categories.help` says only "A category that is not listed is off." The spec forbade message-file changes; the review fix shipped a user-visible field. The fallback is the leaf's reading, not re-read | minor |
| L3-3 | `configuration.adoc:~366-376` against `:~540-542`, `ADR-0007:363-364`, `deployment.adoc` | a reader asking what is guaranteed today | the path scope of an administrator's commit is stated both as enforced by the application and as "not enforced until the library has it"; reconcilable (key level against application level) but contradictory as written | minor |
| L3-4 | `configuration.adoc:191` against `ADR l.135-136` and `rest-api.adoc:5744` | a hand-written or older minimal configuration | "a scalar setting missing from a configuration the application wrote completely" is refused, but nothing says when a configuration counts as written completely, while no key is required by the schema | minor |
| L3-5 | `configuration.adoc:103`, `doc/UseCases.adoc:67` | the word "category" | AUN-CONF-1's row says "List of the enabled modules" for a list that also holds document categories; the UseCases terms bullet still defines *category* as the union; terms.adoc has *content element* for the union but no ruling on the bare word, which is also the wire word, the config key and the folder `categories/` | minor |
| L3-6 | `ADR-0007:219-221`, `configuration.adoc:~543-544` | AGENTS.md's rule that a statement about an external product cites its source | "the library has taken it into a staged plan, and its form is not decided there yet" (library requirement R6) has no citation; only GDR-STORE-14 is cited. The statement agrees with the library's own reply in this epic's inbox, which is not a citable page. Re-read | minor |

**Layer 3 not shown by reading:** (a) concurrent migration — several instances, or a restart during a migration, writing step
commits at start have no stated compare-and-swap or ordering rule (the spec says only that redoing is safe because steps
are idempotent); (b) the accuracy of the quotes from the two SAMM blog posts and from GDR-STORE-14 (third-party text, not
fetched); (c) Done-when (e), the AsciiDoc validation and the link check (a tool run): reading finds every xref target and
anchor present at `233aea2`; (d) the pass of `configuration.test.ts` (a run).

**Layer 3 verdict:** findings — 6 (1 major, 5 minor); not shown by reading — 4.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md Git Workflow 6 | hand the PR to the merge queue only when `coderabbit` reviewed the merged head; an earlier reviewed head is no exemption | deviates | the lane's narrative: `b52494b` was merged with no CodeRabbit review of it (its limit); the last review covers `e3cb371`; provider: the CodeRabbit check on the head reads `SKIPPED`. The owner decided to merge (the plan stopped and reported, as the rule intends) |
| PLAN-15 spec | documents only | deviates | `CategoryOverview.svelte`, its test and 19 mock fixtures changed; forced by the review fix (L1-1) |
| CLAUDE.md | a change to the look or interaction of the web app goes through `/audit-notary-design` (checklist and screenshot critique) | deviates | the lane says the critique and the e2e specs were not run in execute (CI covered the e2e run); `CategoryOverview`'s displayed state changed and the generated form gained a field |
| AGENTS.md | statements about an external product cite their source | deviates | L3-6; the SAMM blogs and GDR-STORE-14 are cited |
| AGENTS.md | no dependency; no `.github/project.yml`; at most 100 files | conforms | 40 files; no pom, package.json or project.yml in the stat |
| AGENTS.md | every `/api/v1` request is a row of `rest-api.adoc` marked SPECIFIED or PROVISIONAL | conforms | no new request; `off` is declared provisional like the rest of the body (`rest-api.adoc:8068`) |
| AGENTS.md Naming | one set of names; `kind` only as the library's or the wire's word | conforms | `delivered` and `custom` are kept as wire values (`rest-api.adoc:1073` and others), outside the Done-when phrase |
| AGENTS.md | documentation skills; validation and link check clean | not_shown_by_reading | no run |
| AGENTS.md | a rule stated in one place | deviates | the interim-writer rule is stated differently in `09-categories.adoc:22`, `10-operations.adoc:276` and `ADR-0007:213` (L3-1) |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 (L1-2) AUN-GEN-7 names no verification | minor | `architecture-and-modules.adoc:340-354` |
| M-2 (L2) the lane's fixture count (20) is 19; "deliverables 5 of 5" against four | minor / info | the diff |
| M-3 (L3-2) the `off` field has no label key | minor | `messages_en.properties:2295` |
| M-4 (L3-3) path scope enforced and not enforced | minor | `configuration.adoc`, `ADR-0007:363-364` |
| M-5 (L3-4) "written completely" undefined | minor | `configuration.adoc:191` |
| M-6 (L3-5) "category" without a ruling; AUN-CONF-1 row wording | minor | `configuration.adoc:103`, `UseCases.adoc:67` |
| M-7 (L3-6) the library's R6 status has no citable source | minor | `ADR-0007:219-221` |
| M-8 the advisory about the stale "user menu" alt text in `doc/concepts/web-app.adoc:57` was not acted on (re-read by the leaf: line 57 still says "user menu") | info | `web-app.adoc:57` |

## Metrics and Anomalies

- Tokens: 59,329,762 across populations ("spans populations"): 6-finalize 35,430,961 (60 percent), 5-execute 20,394,727, 3-outline 1,968,690, 4-plan 877,219, 2-refine 595,739, 1-init 62,426. The lesson's figure (5.06M of 7.9M) counts the dispatched population only.
- Duration: 52h8m reported wall-clock (5-execute 27h40m, 6-finalize 22h54m); 3h50m worked.
- Anomalies: the review-fix loop-back budget was spent at 6 of 6 (three rounds granted by the owner); six review rounds; 41 tasks over 12 execute dispatches (10 initial tasks, 31 review-fix tasks); the scope-creep check fired three times (17, 23 and 26 files); 17 `script_failure` lines over 11 notations (13 argparse rejections, 2 `malformed_bot_flag`, 2 change-ledger gate refusals), read at the source; the change ledger holds no build row for the plan (`summed_rows: 0`). Each is a filed lesson or a recurrence (see the Decisions entry).

## Routing and Merge Behavior

- Review: CodeRabbit reviewed the plan over six rounds (102 findings recorded, 36 fixed); its last review covers `e3cb371`. **The merged head `b52494b` was never reviewed:** the trigger was refused at 17:30Z for its review limit and the CodeRabbit check on the head reads `SKIPPED`. The owner decided to merge. The change since `e3cb371` is documentation only, per the lane. This is the third operator exception in this epic (#133, #141, #135).
- **Provider re-read of the review keys** (`review-gate --pr-number 135`, read after the merge): `unresolved_review_threads` 0; `review_body_findings_total` **3**, `review_body_findings_handled` **0**, `merge_allowed: false`, `reason: body_findings_undisposed`; the three are CodeRabbit "additional comments" (`additional-1` to `additional-3`). The lane recorded all three keys as `unknown` ("no finalize step records them yet; the merge went through the plan's own pre-merge gate, not the runbook lane's review-gate"). Their content was not read: it is third-party text and was not ingested.
- CI/merge: all checks green on the merged head, merge queue (`step.branch-cleanup.merge_mechanism=merge_queue`), merge-group run 48840108644 `success`.
- Sonar: the lane's `sonar_open_new_issues` is `n/a` (sonar-roundtrip was not in the manifest); read at PR 135: 0 open issues, quality gate `OK`. Done-when (f) holds as read.
- Cleanup: `cleanup_owed=false`. Not run in execute: the e2e specs and the `/audit-notary-design` critique; the sweeps stay with CI on `main`.
- Collisions: none observed so far. The merge changed `doc/specification/web-app.adoc` (2 lines), which the running PLAN-11 also declares (`corpus cross-check`: one shared file, rewrite against rewrite); PLAN-11 rebases over it.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped `135`
- [x] row `landing` stamped `landings/PLAN-15.md`
- [x] row `plan_marshall_plan_id` stamped `plan-15-code-structure-and-names`
- [x] epic.md narrative reconciled (Decisions entry; Open Defects and Watches)
- [x] layer-1 verdicts persisted (claims 0 to 4)
- [x] resume anchor updated, `queue-view.md` regenerated

## Follow-Ups

Routed under the `default` plan profile (`standards/plan-profiles/default.md`): the layer-3 major is an Open Defect and is
reported to the operator in this turn; nothing is staged or folded without the operator's word.

- **L3-1 stale interim rule in two use-case pages** (major) — Open Defect. A candidate home is PLAN-03, whose Expected Surface already carries `09-categories.adoc` (not `10-operations.adoc`).
- **L2 inventory incomplete** (major) — Open Defect. The repository aliases are the placement PLAN-18 maps (its default cut of `isms-core`, `isms-register`, `isms-incidents-<year>`, `samm-assessments`, `threat-models`); a candidate home is PLAN-18, as one more inventory row and one deliverable line.
- **L3-2 the `off` field has no label** — Watch; the nearest running plan with the message files is PLAN-11.
- **The three undisposed CodeRabbit review-body findings** — Watch (needs the operator's word to ingest them through the reader).
- **The stale "user menu" alt text** (`doc/concepts/web-app.adoc:57`) — routed on 2026-12-11 into PLAN-15's mailbox as a finding (`epic.md`, Decisions, the routing entry); PLAN-15 did not act on it, and the leaf read line 57 as still saying "user menu". Open Defect.
- The remaining minors stay in this record.
