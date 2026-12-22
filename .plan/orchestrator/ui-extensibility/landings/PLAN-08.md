# Landing Analysis: PLAN-08 — Tags on documents (the tag field of the form kit, chips in the lists, filters and search)

epic: ui-extensibility
workstream: WS-05
pr: #202 (`5f36d774`), #207 (`34752f55`), #210 (`98f40152`), all merged on 2026-12-22 through the merge queue

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the three merge commits, GitHub, CI, SonarCloud, the staged spec). The plan sent NO landing message: its plan-marshall
> lifecycle still stands in `6-finalize`, because its finalize assumes one pull request from the plan branch.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The requests and the mock | shipped; three profiles declare the `topic` catalog without its route (L3-4) | rows of `rest-api.adoc` (`:555`, `:572`, `:636`, per the leaf); the profiles counted by the orchestrator |
| 2. The tag field in the form kit | shipped | `forms/TagField.svelte`, `forms/schema.ts:298`, `:339`; `forms/tags.test.ts:121`, `:154`, `:289-323` (per the leaf) |
| 3. Chips, filters and search | shipped for all five lists and the palette; the release diff and the ISMS compare view were not adapted (L3-1); the palette takes one tag, the requirement says three lists (L1-1) | `components/TagChips.svelte`, `components/TagFilter.svelte`; `CommandPalette.svelte:200-228` |
| 4. The vocabulary | shipped in both message catalogues; the concept section still announces it as future (L2-1) | `choices-and-catalogs.adoc:454-467` |
| 5. Tests and documentation | shipped; no screenshot critique is recorded (L1-2); sweep rows for the generic lens only (L2-2) | `documents.spec.js:1031`, `:1061`, `:1089`, `:1108` (per the leaf) |

68, 87 and 57 files, each below the limit of 100. No `pom.xml`, `package.json` or `.github/project.yml` in the three file
lists.

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the three merges as one landing. It reported 1 major, 15 minors and
14 infos. The orchestrator re-read at `53096a99` (after PLAN-40) the points marked *re-read* below; the others stay the
leaf's reading. By reading only: no build, no test run, no browser.

**Verdict line.** Layer 1: two minors. Layer 2: two minors. Layer 3: one major (L3-1), eight minors. No blocker.

### Layer 1 — Specified

- **L1-1 (minor, re-read).** `web-app.adoc:883` (AUN-WEB-12) says the persons, the document lists *and the search* must
  offer a filter of three lists. The spec asked for "takes a tag", and the same page's row *Search by tag* describes one tag
  sent as `tagAll`. The requirement contradicts the row and the build.
- **L1-2 (minor, re-read).** The Standing Constraints ask for a screenshot critique of the tag field, a list with chips and
  an open filter. `screenshot-critique.adoc` names none of them, neither as seen nor as not seen.

### Layer 2 — Implemented

- **L2-1 (minor, re-read).** `choices-and-catalogs.adoc:456-467` still says "Where the interface says "tag" for a Git
  version today" and "The texts change with the implementation of the tags", and quotes texts that are gone.
- **L2-2 (minor).** `sweep-views.js:251-283` has rows for the generic list and document only; the open filters of the ISMS,
  threat-model and incident lists and the palette's tag field have none.

### Layer 3 — Correct

- **L3-1 (major, re-read). The release diff and the ISMS version comparison print a tag as its raw reference.** `tag` is
  left out of `SCALAR_KINDS` (`forms/schema.ts:34`) and `DiffValue.svelte` (`:67-73`, `:114-128`, `:161-182`) handles a
  scalar, a table and a section only, so a tag field falls to `plainValue` (`:181`). Trigger: an approver opens the release
  view of an incident whose diff adds `/tags` (`incident-credential-stuffing-diff.json:28`). Effect: `topic:key-management`
  in place of the tag's name, against the component's own contract (`:19-21`). It is used by the release views of the
  generic documents, the incidents and the threat models and by `isms/DocumentCompareView.svelte`. No test covers it.
- **L3-2 (minor, re-read; also CodeRabbit on #210, unanswered).** `CommandPalette.svelte:99-107`: one failed read of the
  tag catalogs is remembered as "no catalogs", so *Search by tag* stays away until the app is loaded again, with no message.
- **L3-3 (minor, re-read; also CodeRabbit on #210, unanswered).** `TagChips.svelte:36` keys the chips by the tag, and
  `orderTags` (`catalogs/tags.ts:77-91`) removes no duplicate: a row that lists one tag twice breaks the list. Whether a
  server ever sends that is open.
- **L3-4 (minor, re-read).** `degraded`, `local` and `release` declare the fourteen catalogs and do not route
  `catalogs/topic`; `loadTagCatalogs` reads all catalogs in one `Promise.all` (`catalogs/tags.ts:110`), so one 404 removes
  names, filter and palette field. Mock only.
- **L3-5 (minor, re-read; also CodeRabbit on #210, unanswered).** `isms/lists.svelte.ts:113-118`: a 403 first seen by the
  filtered read is shown as a general failure and the list read before stays visible.
- **L3-6 (minor, re-read; also CodeRabbit on #207, unanswered).** The threat model `payment-api-checkout-flow` holds two
  tags as released v3 and none in its in-review, released v4 and reopened fixtures. Mock only.
- **L3-7 (minor).** A failed read of the tag catalogs is silent in the lists too (`DocumentListColumn.svelte:76-89`).
- **L3-8 (minor).** All tooltips of a row's chips follow the focus of the row's link and open together
  (`CatalogLabel.svelte:100`, `Tooltip.svelte:181-204`, re-read); whether they overlap needs a browser.
- **L3-9 (minor, re-read). What is left of the duplication with PLAN-07.** Part 3 moved `TagFilter.svelte` to
  `components/`, made `TagChips` one component and moved `tagDescriptor` to `catalogs/tags.ts`. Still double: the name
  `TagFilter` for two shapes (`api/types.ts:2108`, `directory/directory.ts:36`), `personTagCatalogs` beside
  `tagCatalogsFor` (used by its test only), `filterTagOptions` (used by its test only), the two families of refusal texts,
  the persons' own predicate in the mock (`MockEngine.java:409-420`, per the leaf), and "Kennzeichnung" for persons.
  `messages_de.properties:488` says "einen Tag … ihn" where the owner's word is "das Tag".

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec Done-when | tag and untag, filter, palette; four refusals; retired held | conforms by reading; CI green on the three merge commits | build, integration tests and `e2e (default)` succeeded |
| spec Done-when | Sonar open findings `0` or each key operator-selected | **deviates** | #202 merged with 7 open findings (3 blocker `java:S1845` in `TagFilter.java`, 3 critical, 1 major), #207 with 1 major; all 8 open on `main`; no selection in the plan's decision log or findings store |
| spec Standing Constraints | `coderabbit` reviewed the head that is merged | deviates for #202 and #210 (the fix commits), conforms for #207; `AGENTS.md` step 6 accepts an earlier head | reviews at `7201be46`, `8ecab6a0`, `51cfc1bc`; heads `bbb76555`, `8ecab6a0`, `c4dc8de9` |
| `AGENTS.md` step 5 | every review comment gets a reply | conforms for the 17 inline threads; **25 findings in the review bodies have no reply** (12, 7 and 6) | reader extraction, 42 findings |
| spec Standing Constraints | screenshot critique | deviates | L1-2 |

**The review gate does not see the new CodeRabbit layout.** `runbook_lane review-gate` answers
`review_body_findings_total: 0` for all three. The groups of the new layout are titled by a badge image and a count after a
middle dot ("Additional comments · 11"); the parser reads a count only as "(11)" or ": 11" (`runbook_lane.py:3211`, at
plan-marshall `19597266b`), and an entry under "Architecture Findings" declares none. The `0` recorded for earlier plans
rests on the same parser. Reported to plan-marshall as an addendum to `libraries-iteration-2-129`.

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 5 of 5 |
| Tokens / wall clock | unknown (190,601 tokens measured for 1 of 6 phases); finalize never closed |
| Harness / model | `claude`, `claude-opus-5-5`, effort `low` (self-reported at the start) |
| Sweep on `main` | red. `34752f55`: 6 failures; `98f40152`: 7. New with part 3: the keyboard walk of `categories.category filtered by a tag`. The run for `5f36d774` was cancelled |

## Routing and Merge Behavior

PLAN-40 and PLAN-41 were started before part 3 merged, on the operator's side; both merged `main` into their branches
afterwards without a conflict (their progress files). The predicted overlap became no collision.

## Reconciliation Actions

- Row `queue/PLAN-08.json`: `running` to `shipped`; `pr`, `landing` and `plan_marshall_plan_id=tags-on-documents` stamped.
- `epic.md`: queue annotation, three Open Defects (L3-1; the eight Sonar findings; the unanswered review findings with the
  gate), the duplication defect reduced to L3-9, a Watch for the open lifecycle, the sweep Watch.

## Follow-Ups

Recorded; the operator said yes to the proposals on 2026-12-22 (epic.md, Decisions):

1. L3-1, L3-2, L3-3 and L3-9 go to PLAN-41 deliverable 4 (the tag piece), handed to that session by the operator.
2. The eight Sonar findings go to PLAN-41 the same way; three are the names in `TagFilter.java`.
3. L1-1 and L2-1 are folded into PLAN-22, deliverables 3 and 2.
4. The parser of `review-gate`: reported to plan-marshall's `lessons-routing` inbox on the operator's word.
5. L1-2: joins the operator's capture session.
6. The plan-marshall plan (steps, worktree, local branches) is closed in its own session, without its remaining steps.

Minors kept here only: L2-2, L3-4 to L3-8.
