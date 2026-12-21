# Landing Analysis: PLAN-07 — Tags on persons (set, remove and filter in the directory, the profile and the person picker)

epic: ui-extensibility
workstream: WS-05
pr: #195 (https://github.com/cuioss/Audit-Notary/pull/195), merged through the merge queue as `3b86141a` (squash on `830ff7fc`)

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commit, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The requests and the mock (tags in the person rows, the filter, four refusals, erasure, `GET /directory/me` in every signed-in scenario) | shipped | register rows PROVISIONAL, "The Tag Filter" `rest-api.adoc:2565-2593`; `MockEngine.directoryPersons`; scenario-list test `ProfilesTest.java:95`, `:129-131` (per the leaf; whether it fails at the plan's base for `local` was not run) |
| 2. Own tags and prefilled persons; the profile residue (failed-again read, unbound entry, one name) | shipped; the unbound entry is a stated branch with one weak test (L1-3) | `TagsEditor.svelte`; `ProfileView.svelte:133-160` (assertive announce), `:334-343` (`entry === null`); `profile.test.ts:203`, `:536` |
| 3. Chips and filters; `personName` never shows a pseudonym | shipped | `PersonsView.svelte:137-143`, `:173-231`; `TagFilter.svelte:118-137`; `personName` falls back to `form.mark.former`; `pickers.test.ts:736` (artificial `bound` person) |
| 4. Tests | shipped; four screenshot critiques not done (L1-1), e2e of the new write routes not run | landing message "Not run" |
| 5. Documentation (directory, use case, visual design, web-app README) | shipped | the diff of the four pages (per the leaf) |
| 6. The catalog picker offers the descriptor of each entry | shipped; moved to the Combobox for every catalog field (L1-6) | `CatalogPicker.svelte:113-119`, `:126-139`; `pickers.test.ts:315` |
| 7. Correct the statements about what the mock answers for the catalogs | partly: points (1) and (2) done, the profile lists of point (3) wrong again (L1-2) | `testing.adoc:144-152`, `rest-api.adoc:311-316` against `degraded.json:242-262`, `release.json:169-189`, `empty.json:186-206` (all re-read) |
| 8. The scope rule names the exception of a key that completes a sequence | shipped; the header comment of `shortcuts.ts:11` still says "the topmost acts" (L1-4) | `web-app.adoc` and `visual-design.adoc` diffs against `shortcuts.test.ts:377-441` (per the leaf) |

Surface delta (`inbox landing-check`): see Reconciliation Actions. The merge diff holds 98 files, +4,767 −515
(`git show --stat 3b86141a`), within the 100-file limit with two to spare: `web-e2e/tests` 13, `views/directory` 6,
`forms` 6, `doc/specification` 4, `web-mock` scenarios and handlers, the rest one to three per directory.

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the landing (dispatch level from `orchestrator.analyze`), one leaf
for this landing. It reported 3 majors, 8 minors and 23 infos. The orchestrator keeps all three majors (re-read,
below) and the eight minors. The orchestrator re-read these points at `3b86141a` (main) before recording them:
`doc/development/screenshot-critique.adoc:185-208`, `testing.adoc:144-152`, `rest-api.adoc:311-316`, the
`catalogs/company` and `catalogs/skill` routes of `degraded.json`, `release.json` and `empty.json`,
`ProfileView.svelte:258-275`, `CatalogPicker.svelte:108-122`, the uses of `tagDescriptor` (`PersonPicker.svelte:6`,
`:289`, `TagsEditor.svelte:8`, `:56`, `:82`, `TagFilter.svelte:11`, `:83`, `:104`, `directory.ts:307`), and in the
PLAN-08 worktree `api/types.ts:2108`, `directory/directory.ts:425-468`, `catalogs/tags.ts` and `git log`. The leaf's
other points were not re-read and stay its reading. The leaf itself did not read `MockEngine` whole, `scenarioFetch.ts`,
the e2e specs, `Combobox.svelte` at HEAD, `CatalogLabel.svelte`, `catalogs.ts`, `WelcomeView.svelte`, `services.ts` at
HEAD, `Notice.svelte`, nor the German word for "tag" in `terms.adoc`; it ran no build, test or sweep and read neither
Sonar nor the CodeRabbit state.

**Verdict line.** Layer 1: two majors (L1-1, L1-2), three minors. Layer 2: no major, two minors. Layer 3: one major
(L3-2), a consequence for the running PLAN-08, not a defect of PLAN-07; three minors. No blocker for main.

### Layer 1 — Specified

- **L1-1 (major).** The Done-when asks for the screenshot critique of the catalog picker (name, icon, colour,
  description, a held retired entry), "recorded in the plan's landing" and in `doc/development/screenshot-critique.adoc`,
  and the Standing Constraints ask it for the profile, the persons table and the picker. None was done. The doc records
  both picker rows as "Not seen" (`screenshot-critique.adoc:197`, `:204`, re-read) and says "The capture is taken before
  the pull request is created" (`:198`, `:205`), which is false now that the pull request is merged. The landing message
  and the PR body disclose it. The profile, the persons table and the person picker have no row at all.
- **L1-2 (major).** Deliverable 7's third point is wrong again at `3b86141a`. A later commit of the pull request made
  `degraded`, `empty` and `release` serve the lists of `company` and `skill` (`degraded.json:242-262`,
  `release.json:169-189`, `empty.json:186-206`, re-read), and the two pages were not updated:
  `testing.adoc:147-150` says `degraded`, `first-login` and `release` answer `team` and `role` only, "so `degraded` has
  no list of … `company`, `skill`"; `rest-api.adoc:314` gives `company` and `skill` as served "in `local`" only. Both
  pages then say "checked against" the very files that contradict them. This is the defect the deliverable existed to
  remove. The fix is two sentences.
- **L1-3 (minor).** The unbound entry of deliverable 2(b) is a stated branch in the Javadoc (`ProfileView.svelte:39-41`)
  and in the copy of `profile.missing.body`, but there is no distinct code branch: it is the `entry === null`
  empty state (`ProfileView.svelte:334-343`), and its one test (`profile.test.ts:203`) runs on the `first-login`
  profile, not on a prefilled entry that holds tags and no binding.
- **L1-4 (minor).** `shortcuts.ts:11` still says "Of overlapping scopes the topmost acts" (disclosed in the PR body;
  deliverable 8 named only the two pages).
- **L1-5 (minor).** The Standing Constraints say the tag filter is "sent in the request body or a query the server does
  not log". The build sends `tagAll`, `tagAny`, `tagNone` as GET query parameters, as the register states
  (`rest-api.adoc:2570`, `:2592-2593`). No page says the server does not log a query string, and the server has no
  persons endpoint yet. The constraint and the register are not reconciled (per the leaf; the mock logs the path only,
  `MockHttpServer.java:93`, `:109`).
- **L1-6 (info).** `CatalogPicker` moved from the native `<select>` to the Combobox for every catalog field. The spec
  said the choice is asked of the owner at the outline; neither the landing nor the PR body records the answer. About
  14 e2e specs and helpers follow from it.

### Layer 2 — Implemented

- **L2-1 (minor).** A refusal shown at a tag field stays after the person fixes it: `errors` is cleared only at the
  next save (`ProfileView.svelte:266`, re-read), and `TagsEditor.svelte:103`, `:113` hands it to the Combobox as is;
  the rows of `PersonsView` reset `rowTagErrors` at the next add. Memberships have `forgetMembershipErrors`, tags have no
  equivalent, and no test covers clearing (per the leaf).
- **L2-2 (minor).** `CatalogPicker.descriptorOf` (`CatalogPicker.svelte:113-119`, re-read) is a further copy of
  `tagDescriptor` (`directory.ts:307`); the simplify step merged three copies and missed this one.
- **L2-3 to L2-10 (info), kept in this record.**
  - The local narrowing of the persons table runs on the previous server answer while a request is in flight
    (`PersonsView.svelte:137-141`); the count announcement waits for the server.
  - `TagsEditor.svelte:102` switches a field from single to multiple mode when a `one` catalog holds more than one tag,
    which remounts the Combobox; focus is not tested.
  - The own-entry save sends the full tag list with no precondition (`ProfileView.svelte:271-275`, re-read); accepted in
    review `3c8c61` and a library-contract point.
  - Privacy: no log line or address carries a person's tags in the diff; the mock server binds loopback only
    (`MockHttpServer.java:64`), which settles the point the landing said was not verified.
  - 25 message keys in both languages (the catalogue-parity test was not run); no raw colour in the new styles.
  - The "Loading…" line for tags is not a live region (`ProfileView.svelte:421-425`).
  - Not read by the leaf: how `CatalogLabel` exposes a description, and whether `loadDeclaredCatalogs` caches a failed
    read, in which case the tag retry at `ProfileView.svelte:189-204` could not recover.
  - The picker's tag options use the value prefix `tag:`; a catalog whose id starts with `tag:` would be misread.
  - The refusals in the mock are canned scenario states (`entry-tags-invalid`, `persons-tags-invalid`), not computed
    from the sent tags.

### Layer 3 — Correct

- **L3-1 (info). The expected rebase conflict is moot.** The PLAN-08 worktree (`.plan/local/worktrees/tags-on-documents`)
  already stands on `3b86141a` with four commits of its own (`e65b49f1`, `9e1e4f58`, `779cb807`, `cfafde52`, re-read), so
  PLAN-08 was rebased onto PLAN-07 before it landed. Nothing is recorded as a collision to be resolved at PLAN-08's
  landing. The symbols PLAN-07 added in the shared files (`api/types.ts` `tags?` on four types; `api/client.ts`
  `listPersons`; `Combobox.svelte` descriptor; `forms/services.ts`; the person rows and "The Tag Filter" of
  `rest-api.adoc`; the tag paragraph, persons page, scope exception and account link of `visual-design.adoc`) are
  listed in the leaf's report and stay its reading.
- **L3-2 (major, for the running PLAN-08).** PLAN-08 diverged from PLAN-07's pieces instead of reusing them (the
  worktree's `git status` shows it still changing files). Re-read: `api/types.ts:2108` declares an interface `TagFilter`
  and `directory/directory.ts:432` a type `TagFilter` (a record of three string arrays), two shapes under one name;
  `catalogs/tags.ts` (`tagCatalogsFor`, `appliesTo`, `heldTag`, `offeredTags`, `filterTagOptions`) is a second set
  beside `directory.ts` `personTagCatalogs`, `describeHeld` and `optionsOf`. Per the leaf, not re-read: `TagField.svelte`
  hands no descriptor to the chip, so a document tag chip has no icon or colour while a person's has; the refusal texts
  exist twice (`form.tag.error.*` and `form.error.tag-*`); the Java filter is a class for documents and inline for
  persons; and the German word splits, "Kennzeichnung(en)" in PLAN-07 (`profile.tags`) and "Tag(s)" in PLAN-08 with no
  recorded word of the owner. This is the cost of the operator's choice at the PLAN-08 emit (parallel, unamended). It
  cannot be amended in the running plan; the choices are in Follow-Ups.
- **L3-3 (minor).** `TagsEditor` and `TagFilter` as built are not yet INV-01's shared piece. Their logic is generic
  (they take `catalogs`, a bindable value, `errors`, `testId`: `TagsEditor.svelte:20-31`, `TagFilter.svelte:25-34`), the
  shell is not: they live in `views/directory/`, import `directory/directory.ts`, use `directory.persons.filter.*` keys
  and `loadPersonTagCatalogs` hard-codes `'persons'`. The tag chip is not a component (inline in `PersonsView`, `tagsOf`
  at `:251-263`), so five list columns would copy the cell. INV-01's one shared chip/filter piece needs a `TagChips`
  component, a target-parameterised loader, neutral keys and a move out of `views/directory/`.
- **L3-4 (minor).** The PLAN-18 / PLAN-19 inconsistency is real and PLAN-07 wrote more of it: its own rows in
  `rest-api.adoc` say the server waits for the libraries' PLAN-18 ("The Tag Filter", `:2568`, also), `directory.adoc:251-252`
  says PLAN-19, and the spec says PLAN-18 is the concept and PLAN-19 holds the field and `find`. PLAN-08's `types.ts`
  comment says "PLAN-18 and PLAN-20".
- **L3-5 (info). Library contract points owed:** a version precondition on `PUT /me`; a request to change the tags of an
  existing entry (`03-catalogs.adoc`); whether an unbound entry's tags carry over at the first-login binding; that a held
  retired tag is accepted on save; the pointers `/tags/n` and `/persons/r/tags/n` with `MAX_ITEMS`; that the filter stays
  in the query.
- **L3-6 (minor, for PLAN-22).** PLAN-07 left dated or plan-named running text on the pages PLAN-22 sweeps: "since
  PLAN-07 (tags on persons)" in five `rest-api.adoc` rows, "first used by PLAN-07 … and PLAN-08" at
  `rest-api.adoc:2568`, and `screenshot-critique.adoc:185-208` ("PLAN-07 moved CatalogPicker …"). Library ids (PLAN-18,
  -19, -20) are the library's own and exempt. Re-measure PLAN-22's counts at its emit.
- **L3-7 (info). For INV-03.** PLAN-07 adds no right check of its own: tagging a prefilled person rides on the
  administer right of `PersonsView` (the leaf did not find or read that declaration), an own tag needs no right, no right
  derives from a tag (`directory.adoc:239`). The R1-R4 migration has nothing of PLAN-07 to move except that declaration.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec Done-when / Standing Constraints | screenshot critique of profile, persons table, picker | deviates | L1-1 |
| AGENTS.md | statements about the mock are checked against the files | deviates | L1-2 |
| AGENTS.md | every `/api/v1` request is a row before the mock or screen uses it | conforms | the five person rows and "The Tag Filter", PROVISIONAL |
| AGENTS.md / spec | a person's tags never in a log line or a logged address | conforms for the app and the mock; the server-side rule for a query is open | L1-5, L2-3 to L2-10 |
| AGENTS.md | every visible text a catalogue key in both languages | conforms by the leaf's diff reading; parity test not run | L2-3 to L2-10 |
| AGENTS.md | PR at most 100 files | conforms, 98 files | `git show --stat 3b86141a` |
| AGENTS.md | no dependency, no `.github/project.yml`, no release version | conforms by the leaf's reading of the diff | the stat lists none |
| AGENTS.md step 6 | `coderabbit` reviewed at least once | conforms by the lane's report: CodeRabbit reviewed head `9ede222a` only, the merged head `6c9d335c` has no bot review; `review-gate` read 0 unresolved threads, 0 review-body findings, `merge_allowed: true` | landing message; `review-gate` on #195 |
| Sonar | open finding fixed or operator-selected | `0` by the landing facts; not re-verified (the Sonar server is down) | landing message |

## Minors kept here (no deliverable)

L1-3 to L1-6, L2-1 to L2-10, L3-3 to L3-7 stay in this record (`default` profile). The fixes that need no decision:
L1-2 (two sentences in two pages), the stale "before the pull request is created" sentences of L1-1, L1-4 (one comment),
L2-2 (use `tagDescriptor`). They belong to a documentation-leftover plan, to PLAN-22's sweep of the same pages, or to
the plan that next touches `CatalogPicker`, on the operator's word.

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 8 of 8 done (7 and 1 in part: L1-2, L1-1) |
| Tokens / wall clock | 43,277,432 tokens (a floor: 21 of 34 dispatch records show 0), 42,167 s (about 11.7 h), harness `claude`, model `claude-opus-5-5` (start-time, self-reported; the finalize phase ran from a session switched to Sonnet 5.5 and `refresh-runtime-stamp` returned `model_unknown`), effort `low` |
| Steps | all done; `archive-plan` pending (the orchestrator's) |
| Review at analysis | `review-gate` on #195: 0 unresolved threads, 0 review-body findings, `merge_allowed: true` |
| Sonar | open new issues `0` (landing facts), not re-verified |

Anomalies: CodeRabbit's hourly quota was spent for the later heads (`d5ab074c` to `6c9d335c`), so the merged head has no
bot review (an earlier head counts under AGENTS.md). The PR body's Test Plan says the verify passed and does not
mention the fix commits (tasks 24 to 26). The whole-tree verify (1,519 tests) and the web-mock bundle gate were green at
the merged head; the web-app and web-e2e bundle gates were not re-run in the third pass. Three accepted e2e flakes in
the login helpers. Twenty-two candidate lessons arrived (all HELD).

## Routing and Merge Behavior

Merged through the merge queue as `3b86141a`. The overlap with PLAN-08 (13 shared files, accepted by the operator at the
emit) did not become a conflict at the merge: PLAN-08's lane had already rebased onto it. It became the duplication of
L3-2.

## Reconciliation Actions

- Row `queue/PLAN-07.json`: `running` to `shipped`; `pr=195`, `landing=landings/PLAN-07.md`,
  `plan_marshall_plan_id=tags-on-persons`.
- `epic.md`: Queue annotation for PLAN-07; two Open Defects (L1-1 the owed critiques with the stale sentences, L1-2 the
  wrong profile lists); one Open Defect for L3-2 (PLAN-08 does not reuse PLAN-07's pieces; the INV-01 amendment is now
  the reconciliation); a Watch for the PLAN-18/PLAN-19 wording; the Decisions entry for the landing.
- The expectation "rebase conflict between PLAN-07 and PLAN-08 on 13 shared files" retired: PLAN-08 stands on `3b86141a`.
- PLAN-22's counts are re-read at its emit.
- `archive-plan` moves the pair and the charter `WS-05` only if no row of WS-05 stays live (PLAN-08 is in WS-05, so the
  charter stays).

## Follow-Ups

Recorded, none staged without the operator's word:

1. **Open Defect** (L1-1): the four screenshot critiques (catalog picker with options and a held retired entry, profile
   tags, persons table with chips and filter, person picker with tags) and the stale "before the pull request is
   created" sentences.
2. **Open Defect** (L1-2): two sentences in `testing.adoc` and `rest-api.adoc`.
3. **Open Defect** (L3-2): PLAN-08 duplicates PLAN-07's pieces. Options: tell the running lane to reuse them (the
   operator's word to the lane), accept the duplication and reconcile in a follow-up plan that makes the INV-01 shared
   piece (`TagChips`, a target-parameterised loader, neutral keys, one `TagFilter`), or accept it. The German word for a
   tag (Kennzeichnung or Tag) is the owner's, and unrecorded.
4. The PLAN-18 / PLAN-19 wording of L3-4 (a one-sentence fix beside L1-2).
5. The 22 held candidate lessons of this plan.
