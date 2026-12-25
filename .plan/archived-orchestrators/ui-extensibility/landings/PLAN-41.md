# Landing Analysis: PLAN-41 — Close the web app

epic: ui-extensibility
workstream: WS-05
pr: #214, #216, #222, #223, #224, merged through the merge queue on 2026-12-22 and 2026-12-23

> Landing record for one shipped plan (`/land-spec`, lane `runbook`, model `claude-fable-5-2`, effort `high`). Written by
> the `analyze` verb from the inbox message `rb-41-close-the-web-app-001.md`, checked against the merge commits, GitHub,
> CI, Sonar and the spec.

| Part | Pull request | Merge | Files | Deliverables |
|------|--------------|-------|-------|--------------|
| 1 | #214 | `724264a0` | 71 | 2, 3 |
| 2 | #216 | `e93d4dea` | 88 | 1, 5 |
| 3 | #222 | `bd69ca05` | 61 | 4 and the owner's extra points |
| 4 | #223 | `532f9a28` | 9 | 6 |
| follow-up | #224 | `36e274fa` | 7 | 2(a) in a Linux browser |

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. Served labels in forms, state words in lists | shipped | `DocumentListColumn.svelte:26,82` (re-read); fallback order served label, catalogue key, raw member (`forms/texts.ts:102`, per the leaf); `servedLabels.test.ts`, `servedStates.test.ts` |
| 2. Five view defects | shipped; (a) held on macOS only until #224 | add label and row names in `TableField.svelte:56,148-149` (re-read); no end-to-end line looks for "Add row" (re-read); the others per the leaf |
| 3. Sourced comments, one `tagDescriptor` | shipped | `start-menu.sh:74-79`, `dev-server.sh:20-30,111` (re-read) |
| 4. One tag piece | shipped, with one leftover (L2-1) | one `TagFilter.svelte`, one `TagFilter.java`, no "Kennzeichnung" (re-read) |
| 5. A missing category entry is refused | shipped | `admin-configuration.json` lists all seven ids; `configuration.categories.lede`; `web-mock/README.adoc:2509-2510` (re-read) |
| 6. The sweeps are clean | shipped | runs 51235705236 (`532f9a28`) and 51256521784 (`36e274fa`): job `e2e (sweeps)` `success` (read at GitHub) |

**The owner's points of 2026-12-22** (pasted into the run): the tag in the release diff and the ISMS comparison
(`DiffValue.svelte:74-81,170`), the second read of the tag catalogs (`CommandPalette.svelte:103-115`), the duplicate chip
(`catalogs/tags.ts:104-105`), the README line and the eight Sonar findings are done. All eight findings are closed on
`main`, and no open finding there is younger than 2026-12-22 (Sonar, read at the analysis).

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the five merges at `36e274fa`. The orchestrator re-read its three
minor findings and the points marked *re-read*. By reading only: no build, no test run.

**Verdict line.** No blocker, no major. Layer 1: one info. Layer 2: two minors. Layer 3: two minors.

### Layer 1 — Specified

- Info: deliverable 4 assumes two `TagFilter` components; #210 had already removed the second.

### Layer 2 — Implemented

- **L2-1 (minor, re-read).** Two test-only helpers are left: `appliesTo` (`catalogs/tags.ts:257`) has no caller outside
  its test, and `tagBlockOf` (`:233`) is called by it alone. Both are older than the plan.
- **L2-2 (minor, found at the re-read).** `screenshot-critique.adoc:186-231` still says that the record holds no capture of
  the profile's tags and of the persons table; the section _The Tags of Persons and Documents, Captured_ (`:404`) of the
  same page records both.

### Layer 3 — Correct

- **L3-1 (minor, re-read).** `CommandPalette.svelte:106-115`: the palette is opened, closed and opened again while the first
  read of the tag catalogs is pending, then that read fails. The second opening offers no tag field and nothing reads
  again, because `readingTags` is no state; a third opening does. The comment above says the next opening reads again.
- **L3-2 (minor, re-read, older than the plan).** `CatalogsView.svelte:392-398` with `TriagePage.svelte:101-108`: an entry
  chosen inside the Catalogs lens is announced by its loading title, and the focus stays where it was. #223 fixed the
  visit by address only.
- Info: a schema's own `maxItems` on a tag list is reported as the catalog's limit (`fieldErrors.ts:106`); the hits of the
  search show the catalogue word or the id, never the served state word (`CommandPalette.svelte:423`, a decision of the
  run); the sweep's check that a visit takes no focus runs 150 ms after the page settles.
- The change to the sweep in #223 weakens no pass (per the leaf): it adds assertions and two control tests.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec | at most 100 files, no dependency, no `project.yml`, no new request | conforms | the merge stats |
| spec | Sonar `0` at the head | conforms per the landing; not re-readable at a merged pull request (`head_revision_unavailable`) | the open findings on `main` agree |
| `AGENTS.md` step 6 | `coderabbit` reviewed at least once, no open thread | conforms | `review-gate`: 0 open threads on all five; #224 was answered by a comment without a review |
| design rules | no raw colour, every text in both languages | conforms | 2388 keys in both catalogues, per the leaf |

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 6 of 6 |
| Tokens | unknown; `landing-check` `complete: false` for this key alone |
| Findings in CodeRabbit bodies | 17 without a thread by my count, all answered (11 fixed, 6 declined); the landing counts 19; `review-gate` counts 0. The five inline threads each carry a reply |
| CI at `36e274fa` | Maven build, integration tests, Scorecard and both end-to-end jobs green |

- **A failing test stood on `main` through four merges and nobody saw it.** The default end-to-end target runs in CI's
  Linux browser after a merge only, in a job with `continue-on-error` on a push (`e2e-sweeps.yml`), and
  `/e2e-sweep-findings` reads the other artifact only. The run found it itself and fixed it with #224.
- **The merge queue dropped five rounds** (per the landing) on HTTP 429 from `repo1.maven.org` in
  `build / quarkus-alignment`; four failed merge-group runs were read at GitHub, for #222 and #223.
- The run started OrbStack and pulled a Playwright image on the operator's machine, and says that it removed both again.

## Residue

The full list is in the message (inbox archive). What a user can meet: the sheet of a threat model scrolls sideways at
320 px (15 px in English, 22 to 24 px in German), its release by 9 px in German on Linux; the SAMM lens prints state words
from the app's own catalogue; `ConflictPanel` shows a tag as a plain line; a list column says nothing when the tag
catalogs cannot be read; three copy points and mock texts in the wrong language.

## Reconciliation Actions

- Row `queue/PLAN-41.json`: `running` to `shipped`; `pr`, `landing` and plan id stamped; message archived, then the pair.
- `epic.md`: five Open Defects and seven Watches closed and relocated verbatim to `history.md`; two critique entries
  reduced; two Watches added (the residue without a home, the end-to-end job nobody reads).

## Follow-Ups

1. L2-2 is folded into PLAN-22 deliverable 4 at the cleanup of 2026-12-23.
2. The user-visible residue with L3-1, L3-2 and L2-1, and the end-to-end job nobody reads, have no plan: both go to
   `handle-open`.
