# Landing Analysis: PLAN-05 — Declared catalogs: the catalog list from the server, the display descriptor, order, read-only catalogs

epic: ui-extensibility
workstream: WS-02
pr: #166 (merged as `4e04703712035d0aac2a357ab37de2934e90b827`, merge queue, 2026-12-15)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-15, message
> `plan-05-declared-catalogs-022.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

74 files, +3,898 −512 (`git show --stat 4e04703`; the pull-request limit is 100 files, so the spec's rule to stack above 100 does not
apply, and the outline's three stacked pull requests collapsed into one: lesson candidate `plan-05-declared-catalogs-016`, held). The
lane reports 7 of 7 deliverables; the spec carries six numbered ones (a seventh, the correction of register decisions 2 and 3, is
the lane's own and traces to `rest-api.adoc` at the merge, 6972-6988).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The requests and the mock | shipped-as-specified | `GET /api/v1/catalogs` and the list, schema and entry routes in `workshop.json`, `read-only.json`, `catalog-admin.json`; `catalogs-declared.json` with eight catalogs; nine profiles answer the list; `409 READ_ONLY` for `notification-channel` in `catalog-admin` |
| 2 Catalogs from the server in the app | shipped-as-specified | `CATALOGS` and `CatalogId` deleted; the declared list is a store (`catalogs.ts:31-139`); `CatalogsView`, `CatalogListColumn`, `EntryListColumn`, `EntrySheet` use the descriptor; a read-only catalog offers a `disabledReason` act and a link to `/settings/configuration` (`EntryListColumn.svelte:125-140`) |
| 3 The descriptor wherever a catalog value is offered or shown | **shipped-modified, partly not delivered** | `CatalogPicker.svelte:98-113` offers options `{value, label, group}` only: the description, the icon and the colour appear for the held entry (the `lead` snippet), not on the options; `CatalogPicker` stays on `Select` (the lane says so, the spec's `Combobox` clause cannot trigger because the merged concept gives no size threshold); `ResolvedValue` draws a `CatalogLabel` (`ResolvedValue.svelte:98-113`) but no test names it |
| 4 Tests | shipped-modified | declared order, language switch (en, de), retired entry held and not offered, icon and colour before the held choice (`pickers.test.ts`), the lens and the entry (`lens.test.ts`, `entry.test.ts`, `catalogs.test.ts`), `catalogs.spec.js` (6 tests) and 5 sweep rows; no test of the descriptor in a resolved value, none for `GET /api/v1/catalogs` in `first-login` |
| 5 Documentation | shipped-modified | `visual-design.adoc`, `web-app/README.adoc`, the REST rows, `testing.adoc`, `web-mock/README.adoc`; three statements disagree with the profile files (see Layer 3) |
| 6 Data classes as references (AUN-DIR-5) | shipped-as-specified | schema block `rest-api.adoc` 2062-2065, `catalog-schema-service.json:115-123`, `DirectoryAndCatalogsTest.java:1869-1905` |

Done-when, clause by clause: the constant clause is true (no literal catalog array outside tests and fixtures); the lens clause is
true of the mock; "the tests fail at the base" holds by reading (they import `loadDeclaredCatalogs`, which does not exist at the base);
lint, check, vitest with coverage, the web-mock tests and the declared end-to-end subset are **not shown by reading**; the Sonar clause
is `n/a` (see Routing).

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, one leaf per landing, reason: reading 74 files
of merged code is the depth the dispatch rule names), and the orchestrator re-read the points that carry a decision at `4e04703`
(`CatalogPicker.svelte:98-169`, the spec's deliverable 3, `catalogs.ts:52-60`, `CatalogListColumn.svelte:76-84`,
`ImportView.svelte:244-248`, `testing.adoc:140-148`, `rest-api.adoc:283-287` and `6979-6983`, ADR-0007 `287-292`, the profile files
`degraded.json`, `empty.json`, `first-login.json`). The reading is by reading: no build, no test run, no write.

- **Dispatch:** one read-only leaf per landing — reason: the depth of the merged code; the leaf wrote nothing.
- **Verdict:** layer 1 findings (4 minor); layer 2 findings (1 major: deliverable 3; 2 minor); layer 3 findings (no blocker, no major;
  minors).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 | the spec has six numbered deliverables, the lane's seventh has no spec text | checked | refutes | spec 30-68 |
| L1-2 | the last Done-when bullet fuses the Sonar condition and the AUN-DIR-5 condition | checked | confirms | spec 98 |
| L1-3 | the `Combobox` clause points at a concept threshold the merged concept does not give | checked | confirms | `choices-and-catalogs.adoc` (merged), spec 49-53 |
| L1-4 | `cardinality: one` for the `company` tag catalog is an assumption the spec leaves open | checked | confirms | `catalogs-declared.json:119`, concept 427-429 |
| L1-5 | "hides New, Edit and Retire" and `disabledReason` (shown but disabled) in one sentence | checked | confirms | spec 43-46 |

**Layer 1 verdict:** findings — 4 minor, 1 info. The premises about the base code were corroborated; nothing in the spec contradicts main.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `catalog-admin.json:159-198`, `catalogs-declared.json` | `DirectoryAndCatalogsTest` (declared list in 3 profiles, the same list in 5 others) | none | checked |
| 2 | `catalogs.ts:31-139`, `EntryListColumn.svelte:125-140` | `catalogs.test.ts`, `lens.test.ts`, `entry.test.ts` | none | checked |
| 3 | `CatalogPicker.svelte:98-169` | `pickers.test.ts:202-310` (order, language, retired) | **the description, icon and colour are not offered per option; "7 of 7 done" is not borne out** (L2-1, major) | checked |
| 4 | `pickers.test.ts`, `catalogs.spec.js:321-441` | declared subset | no test of `ResolvedValue`'s `CatalogLabel` (L2-2); none for `first-login` list (L2-3) | checked |
| 5 | pages named above | — | `web-e2e/README.adoc:14-16` counts probably stale (L2-4) | checked |
| 6 | `DirectoryAndCatalogsTest.java:1869-1905` | two new tests | none | checked |

No touched file is unexplained (`Select.svelte`, `CatalogLabel.svelte`, `errors.ts`, five callers of the removed constant, the READMEs).
The lane's claim that `catalogs.new` and `catalogs.new.title` are unused is **refuted** (used at `EntryListColumn.svelte:110,120`,
`CatalogsView.svelte:347`, `EntrySheet.svelte:360`); its claim that the `source`, `descriptor` and `readOnly` fields are unread is
**partly refuted** (`DeclaredCatalog.descriptor` and `.readOnly` are read at `CatalogListColumn.svelte:66`, `EntryListColumn.svelte:48`,
`EntrySheet.svelte:128`).

**Layer 2 verdict:** findings — 1 major (L2-1), 3 minor.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `CatalogListColumn.svelte:80`, `catalogs.ts:52-60` | a declared catalog `{id:'x', descriptor:{}, tag:{}}` or a `tag` without an `appliesTo` array: `isDeclaredCatalog` checks id and descriptor only | `TypeError` at `catalog.tag.appliesTo.map`; the whole first column fails to render | minor |
| L3-2 | `ImportView.svelte:244-248` | an import result row of one entry | the `Kind` column shows the catalog's plural title (Teams) where it showed the singular word (Team) | minor |
| L3-3 | `catalogs.ts:110-115` | a list the server tailors per user, or one that changes after `configuration-applied` | `forgetDeclaredCatalogs` has only test callers: the list stays for the page session | minor |
| L3-4 | `rest-api.adoc:285-286` | a reader of the register | says the mock answers the descriptor shape for every catalog; `degraded`, `empty` and `first-login` answer `team` and `role` as plain `{id, name}` (`degraded.json:102-147`) | minor, a false statement |
| L3-5 | `rest-api.adoc:6979-6983` | a reader | the heading "The list is light, the entry is whole" stays while the body puts description, icon and colour on every list entry | minor |
| L3-6 | `testing.adoc:144-147` | a reader | says `degraded` has no list of `company`, `data-class`, `notification-channel`; it serves `team` and `role` only, so `service`, `system`, `external` are missing too | minor, understated |
| L3-7 | `EntrySheet.svelte:360`, `EntryListColumn.svelte:110-120` | any catalog | the new-entry act and the sheet heading no longer name the catalog: every catalog offers an act of the same accessible name | info |
| L3-8 | `DirectoryAndCatalogsTest.java:1872-1875` | a renamed heading in the register | the test calls `indexOf` before asserting `marker >= 0`: it fails with another block's parse error, not the assertion's message | minor |
| L3-9 | ADR-0007 `287-292` | a reader | the inventory row still names the removed `CATALOGS`; the section frames its rows as the state "when this record was accepted", so this is a stale to-do ledger, not a present-tense false claim | minor |

**Layer 3 not shown by reading:** whether writes to `company`, `data-class`, `notification-channel` in `workshop` and `read-only` answer
`403 FORBIDDEN` as `testing.adoc:155-158` says (the diff adds only `GET` routes for them: they may answer `404 MOCK_NO_ROUTE`); whether
the lens in `degraded` and `empty` behaves acceptably when most entry lists answer `404`; whether a real server keeps `color` and `icon`
on a whole-entry `PUT` for catalogs whose schema lacks them (the spec is silent); contrast of the swatches in light and dark.

**Layer 3 verdict:** findings — 7 minor, 1 info; no blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | no dependency without the owner's approval | conforms | none of the 74 files is a `pom.xml` or `package.json` |
| AGENTS.md | every `/api/v1` request is a register row before the screen or mock | conforms | the rows exist at the base (`rest-api.adoc` 292-305, 350-376) |
| spec | at most 100 files per PR | conforms | 74 files |
| spec | no constant lists the catalogs | conforms | `CATALOGS` and `CatalogId` removed |
| spec | no raw colour in a stylesheet | conforms | `CatalogLabel.svelte:68,149` |
| javascript review | no floating promise, no empty catch, no leaked listener | conforms | `catalogs.ts:98-107` never rejects; `onDestroy` clears the timer |
| AGENTS.md | pages state what the code does | **deviates** | L3-4, L3-5, L3-6, L3-9, L2-4 |
| AGENTS.md | merge only after `coderabbit` reviewed the merged head | **deviates** | the lane's own residue and the operator's "Merge anyway" (see Routing) |
| spec | every visible text a catalogue key in both languages | not_shown_by_reading | `catalogue.test.ts` parity not run |
| spec | the PR names every difference between spec and concept; the design skill and the screenshot critique run before `.svelte` edits | not_shown_by_reading | the critique is **incomplete** by the lane's own account (see Follow-Ups) |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 to L1-5: spec wording (count of deliverables, fused Done-when, the `Combobox` clause, `cardinality: one`, "hides" versus `disabledReason`) | minor | spec 30-98 |
| L2-2: no test of the descriptor in a resolved value | minor | `ResolvedValue.svelte:98-113` |
| L2-3: no test for `GET /api/v1/catalogs` in `first-login` (nor for the `403 FIRST_LOGIN_REQUIRED` before the registration) | minor | `first-login.json:54-57`, `MockEngine.java:167-170,282-284` |
| L3-1: a malformed `tag` block crashes the first column | minor | `CatalogListColumn.svelte:80` |
| L3-2: the import `Kind` column reads the plural title | minor | `ImportView.svelte:244-248` |
| L3-3: `forgetDeclaredCatalogs` has no production caller | minor | `catalogs.ts:110-115` |
| L3-7: the new-entry act has the same name in every catalog | info | `EntrySheet.svelte:360` |
| L3-8: the schema-copy test's marker lookup | minor | `DirectoryAndCatalogsTest.java:1872-1875` |
| L3-9: ADR-0007 still lists `CATALOGS` as moved by PLAN-05 | minor | ADR-0007 `287-292` |
| duplicate `CONFIGURATION_ADDRESS` constant | info | `EntrySheet.svelte:83`, `EntryListColumn.svelte:41` |
| `forgetDeclaredCatalogs` exported with test callers only | info | `catalogs.ts:110` |
| the two `README` test-impl-mapping rows (`web-mock/src/test/` against `rest-api.adoc`; `web-app/src/lib/` against the scenario data) are missing | minor | `doc/developer/test-impl-mapping.adoc` |
| the company tag catalog's `cardinality: one` is an assumption | info | `catalogs-declared.json:119` |

## Metrics and Anomalies

- Tokens: 35,068,913 (the lane's `total_tokens`).
- Duration: 36,169 s wall clock (about 10 h).
- Anomalies: the review rate limit (one CodeRabbit review per hour) spent the quota; two review rounds of the same finding (lesson `2026-12-15-07-004`);
  `mark-step-done pre-push-quality-gate` reads `verify -Ppre-commit` as an unreadable scope (held lesson 015, plan-marshall's).

## Routing and Merge Behavior

- Review: CodeRabbit reviewed the earlier heads (`c3d402d`, `9d0f068`; reviews at 01:36 and 02:33 UTC) and never `f9691a6`, the merged head;
  the operator selected "Merge anyway (record reason)"; the merge ran under a `barrier-ask-override` for the gap class
  `review-barrier-gap`. AGENTS.md step 6 requires a review of the merged head: a further operator exception, recorded on the Watch
  "Review-bot capacity and the merged-head rule". The lane's three review numbers are `unknown`; the re-read at 2026-12-15T07:54Z
  (`review-gate` on #166) gives 0 unresolved threads, 0 review-body findings, 0 handled, `merge_allowed: true`; the number of handled
  findings is not re-verified (the progress file is not read here). The 3 earlier review comments the lane fixed are in the PR history.
- CI/merge: the merge queue, `4e04703`; the checks of the PR were green at the merge.
- Sonar: `n/a`, the lane's value: `sonar-roundtrip` was not in the plan's manifest, because the step had `lane: full` and the
  `standard` posture dropped it. Fixed after this plan started by #167 (`39dad0d`, 2026-12-15). The project analyses with Sonar.
- The landing's `complete: false` (`unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled` `unknown`) is the
  accepted producer gap of the closed Open Defect "PLAN-04's landing facts incomplete" (operator, 2026-12-15); the eleventh landing, recorded here, not as a new defect.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-05 --status shipped`
- [x] row `pr` stamped (`166`), row `landing` stamped, row `plan_marshall_plan_id` stamped (`plan-05-declared-catalogs`)
- [x] epic.md narrative reconciled (Queue annotation, Decisions entry, Watches)
- [x] 21 candidate lessons dispositioned (see Follow-Ups)
- [x] resume anchor updated; `queue-view.md` regenerated

## Follow-Ups

Routed under the plan profile `default` (Handling leftovers: a major defect, a false claim or a cannot-fail test goes first into a staged plan
with a similar surface, otherwise into the leftover plan; minors stay here):

- **L2-1 (major): the catalog picker does not offer the descriptor per option** — placed in **PLAN-07 deliverable 6** (staged, `forms/pickers.test.ts`
  shared; PLAN-07 is now 7 of 8). The choice between extending `Select`, another listbox and the `Combobox` is asked at PLAN-07's outline.
- **L3-4, L3-5, L3-6 (false or understated statements of the register and the testing page)** — placed in **PLAN-07 deliverable 7** (documents only).
- **L2-4 (the end-to-end test counts in `web-e2e/README.adoc:14-16`)** — already PLAN-20 deliverable 2, a running plan: a mailbox finding goes to it only on the operator's word
  (PLAN-05 added 6 tests and 5 sweep rows after PLAN-20's base).
- **The owed screenshot critique of the Catalogs lens** (list columns, a read-only catalog reference, a retired entry already chosen in a picker): not one of the three
  classes, so a Watch, armed until the next change of `views/catalogs/` or an `/audit-notary-design` run on the lens.
- **`x-catalog` keyword name:** the lane did not re-check it against the library (it read the finding `ui-extensibility-001`); the Watch on the library stays armed. Places
  that would change if the library names another keyword: `web-app/src/lib/forms/schema.ts:247` (`catalogsOf`, dispatch at `:261`), the comment `CatalogPicker.svelte:24`,
  about 30 mock schema files under `web-mock/src/main/resources/scenarios/data/`, the tests (`schema.test.ts`, `pickers.test.ts`, `DirectoryAndCatalogsTest.java`,
  `ProfilesTest.java`), and ten pages (`rest-api.adoc`, `choices-and-catalogs.adoc`, `specification/web-app.adoc` and others) and the design skill.
- **Lessons (21):** promoted 4 (002, 004, 008, 009 as `2026-12-15-07-001` to `-004`); discarded 8 (001 duplicate of 002; 007 shipped; 011, 012, 013, 014 placeholders superseded by 017 or refuted by it;
  005 and 006 kept as the minor "missing rows of `test-impl-mapping.adoc`" above, not a plan); folded 2 (010 into the review-bot Watch; 021 into the screenshot-critique Watch);
  held 7, unconsumed, for the operator's route to plan-marshall (003, 015, 016, 017, 018, 019, 020). 4 + 8 + 2 + 7 = 21.
