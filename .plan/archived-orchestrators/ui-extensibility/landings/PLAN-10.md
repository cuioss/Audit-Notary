# Landing Analysis: PLAN-10 — The incident report preview renders its tables

- **Plan:** PLAN-10 (`asciidoc-preview-tables`), workstream WS-06
- **PR:** #134, merged through the merge queue as `e5c4f14` (first parent `0aa2799`) on 2026-12-10T13:09Z
- **Source:** inbox `asciidoc-preview-tables-018.md` (landing), with seventeen candidate lessons `-001` to `-017`
- **Drain-completeness:** `complete: false` — `missing_keys`: `review_body_findings_total`,
  `review_body_findings_handled`, `sonar_open_new_issues` (all three `unknown`: no lifecycle step records them)
- **Analysed:** 2026-12-10, by the orchestrator, with one read-only leaf for the three-layer read (`execution-context-level-3`,
  resolved on `orchestrator.analyze`; reason: reading merged code is the depth the dispatch rule exists for)

## Deliverable Fidelity vs Spec

The lane reports 7 of 7 deliverables: its own split of the spec's four.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. Red: the renderer's tests and the fixture test | shipped-as-specified | `AsciiDocPreviewTest.java` (tables without and with header rows, `cols` forms, spaced attributes, bounds, empty `cols` entries, inline marks and escaping in cells, two description-list shapes); `RenderedFixturesTest.java` (the 14 incident reports, section by section, expected set from the `body_file` references). Red-first order is in the PR's commit list; the run itself is not shown by reading |
| 2. Green: tables and the missing constructs in the renderer | shipped-modified | tables and description lists rendered, whole source escaped first (`AsciiDocPreview.java:101`); **ordered lists**, used by the five `document-test-note-n9*.json` fixtures, are neither rendered nor named in the Javadoc's _Not supported_ list (`AsciiDocPreview.java:55-58`) — L2-1 |
| 3. The survey, the views' styles, the e2e check | shipped-modified | survey table in the PR body, but it does not cover the test-note documents ("the rest of the scenario resources were not swept", PR _Known gaps_); styles in `RenderedHtml.svelte:116-150`; the e2e check `incidents.spec.js:1808-1828`. The phone cell-width fix was prepared and not committed (lane residue) |
| 4. Documentation | shipped-as-specified | `web-mock/README.adoc:855-900`, the Javadoc, `testing.adoc:212-222` (_Shared fixtures_ rule) |

## Three-Layer Analysis

**Verdict:** layer 1 — partly sound (one false OBSERVED premise, one internal contradiction, a Done-when that cannot
see the gap); layer 2 — **one major** (D2/D3: ordered lists left as source, and the `testing.adoc` rule this PR wrote is
broken at `e5c4f14`); layer 3 — minors only, no blocker, no major. The escape-first invariant and the bounds on
malformed or huge `cols` hold by reading.

Every `checked` point below was re-read by the orchestrator at `e5c4f14`: the `link:` hits (`git grep "link:"` over
the scenario data), the n9 bodies (`document-test-note-n9.json:28`, five files, `body_file` in `workshop.json:506` and
`read-only.json:509`), the phishing report's Deadlines source, `testing.adoc:212-220`, `AsciiDocPreview.java:53-59,
99-103, 150-166, 180-184, 228-236`, `RenderedFixturesTest.java:40-53`, `scenarioFetch.ts:195-206`,
`RenderedHtml.svelte:120-150` and `incidents.spec.js:1808-1828`.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 (minor) | The OBSERVED claim "three Due fixtures hold `link:`" is false as an AsciiDoc construct: the hits are the plain title text "forged payment link: gdpr-art33"; no `link:` macro exists in any mock fixture. The lane's non-goal "`link:` not covered" costs nothing | checked | refutes | `due-incident-clock.json:38`, `due-workshop-lifecycle.json:38`, `due-workshop-lifecycle-n5-released.json:38` |
| L1-2 (minor) | The OBSERVED claim on ordered lists holds: the n9 test-note bodies use `. ` items, previewed through `render-asciidoc` | checked | confirms | `document-test-note-n9.json:28` and four variants |
| L1-3 (minor) | D1 asks for a header-row case "in the exact shape" of Summary and Deadlines, but those tables have no header row under the rule D2 cites (Deadlines' first row is followed by the next row without a blank line). The renderer emits `td`, correctly | checked | refutes | `incident-phishing-link-report.json:5` |
| L1-4 (major → routed as L2-1) | The Done-when conditions check only `|===`, `[cols=` and `::` in incident reports; D2's "nothing the fixtures use is left on that list" is met by omission, so the ordered-list gap cannot turn any stated condition red | checked | refutes | `testing.adoc:216`, `RenderedFixturesTest.java:53` |

No layer-1 verdict is persisted: PLAN-10's spec is no longer staged (shipped, archived), so its claims name no
staged spec of the corpus.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| D1 | `AsciiDocPreviewTest.java:88-…`, `RenderedFixturesTest.java` | both | none | checked |
| D2 | `AsciiDocPreview.java:101-236` | `AsciiDocPreviewTest`, `scenarioFetch.test.ts` | **L2-1 (major):** ordered lists neither rendered nor listed as unsupported; a `. ` block falls to the paragraph branch (`:153`) and the test note shows `. Incident lead …` as text | checked, refutes |
| D2/D4 | `testing.adoc:216` | `RenderedFixturesTest` (incident reports only) | **L2-2 (major, same root):** the rule the PR wrote ("a fixture that uses a construct the mock does not render is changed, or the construct is added") is broken by the five n9 fixtures at `e5c4f14` | checked, refutes |
| D3 | `incidents.spec.js:1808-1828` | the e2e check (`getByRole('table')` in sections 0 and 2, no `|===`, no `[cols=`) | L2-3 (minor): an accessibility-tree assertion, not a layout one — a collapsed table would pass | checked, confirms |
| D3 | `RenderedHtml.svelte:116-150` | — (styles) | L2-4 (minor): the phone cell-width fix is not in the PR (lane residue a); "five columns fit a phone" is not shown by reading | not_shown_by_reading |
| all | 9 files | — | every file traces to a deliverable; no dependency, pom or `package.json` change | checked, confirms |
| — | — | — | L2-5 (info): the trailing-empty `cols` rule is labelled the mock's own in README, Javadoc and twin, not presented as Asciidoctor's (lane residue b holds as documented) | checked, confirms |

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `scenarioFetch.ts:195-206`, `:378` | NBSP, U+FEFF or U+0085 in a source; `cols=""` | Java `strip`/`isBlank` and JS `trim` disagree on those characters, so the twin renders differently from the mock; `"".split(",")` is `[""]` in Java and `[]` in TS, masked only by `Math.max(1, …)`. No TS twin of `RenderedFixturesTest`; `reportSections` is copied into the test (drift risk) | minor |
| L3-2 | `AsciiDocPreview.java:164` | `Intro\nSeverity:: high`; a first line `* a:: b` | a term is recognised on a block's first line only, so a later `::` line stays raw (guarded for incident reports only); `* a:: b` becomes a term `* a`. No test for a continuation line or a mixed block | minor |
| L3-3 | `AsciiDocPreview.java:182-183` | text before the first `|` of a row; an escaped pipe `\|` | the text is dropped; the escaped pipe splits the cell. Neither is on the _Not supported_ list. Each continuation line re-concatenates the last cell (quadratic, bounded by the 64 KiB request cap; cost not measured) | minor |
| L3-4 | `RenderedHtml.svelte:129,148` | a right-to-left context | the cell padding uses the physical shorthand while the last-child override is logical (`padding-inline-end`), so the right padding stays in RTL | minor |
| — | `AsciiDocPreview.java:101`, `:232` | any source | escape-first holds: `MockEngine.escapeHtml` runs on the whole source before any split; no attribute is echoed; `bounded()` never calls `parseInt` on more than the digit limit; unclosed `|===` ends at the source end; the row loop terminates | checked, confirms |

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md Project | comments on external behaviour cite their source | conforms | Javadoc `AsciiDocPreview.java:19-52` and the TS JSDoc cite the Asciidoctor pages; the mock's own rules are labelled as such |
| AGENTS.md Conventions | Javadoc on public types and methods; license header | conforms | `render()` and the helpers documented; `RenderedFixturesTest` has the FSL header |
| AGENTS.md Conventions | no dependency | conforms | no pom, `package.json` or lock change |
| `testing.adoc` _Shared fixtures_ (written by this PR) | a rendered fixture renders without AsciiDoc source | **deviates** | L2-2 |
| library conventions | results, not exceptions; tests in JUnit/Vitest only | conforms | `render` throws on no input read |
| spec standing constraints | escape first; `sanitize.ts` not widened; no dependency | conforms | `sanitize.ts` untouched; its allow-list already holds `dl`, `dt`, `dd`, `thead`, `tbody`, `tr`, `th`, `td` |
| audit-notary-design | design skill and screenshot critique before a `.svelte` edit | not_shown_by_reading | the PR states screenshots at 1440 and 390 px, both themes, both languages; 1024 px not captured (PR _Known gaps_) |

## Follow-ups (routing under the default plan profile)

- **L2-1 / L2-2 (major) and L2-4 (the phone cell width) → folded into PLAN-09** on the owner's word (2026-12-10,
  asked at this landing): PLAN-09 deliverable 6, with its `## Expected Surface` widened by six entries in the same edit
  (14 → 20, read back from `corpus surfaces`). PLAN-09 now has six deliverables; the owner's choice is its recorded
  rationale.
- **L3-3's two silent limits** ride the same deliverable (named in the Javadoc and README).
- **Minors kept here** (no deliverable): L1-1, L1-3, L2-3, L2-5, L3-1, L3-2, L3-4.

## Review Numbers, Re-read

| Fact | Landing | Re-read (2026-12-10T15:05Z) | Classification |
|------|---------|-----------------------------|----------------|
| `unresolved_review_threads` | 0 | 0 (`review-gate`, `merge_allowed: true`) | agrees |
| `review_body_findings_total` | `unknown` | 0 | not compared: `unknown` claims nothing observed |
| `review_body_findings_handled` | `unknown` | — | not re-verified |
| `sonar_open_new_issues` | `unknown` | — | not re-read (`unknown`); the `sonar-build` check passed at the head |

CodeRabbit (the required reviewer) hit its hourly quota on the final head; the lane waited 5,400 s on the operator's
authorisation, and the `CodeRabbit` check run is `SUCCESS` at the merged head with no actionable comment. The last
CodeRabbit review record is 11:59:59Z; the head review produced a check run and a walkthrough, not a review record.

The Done-when "the end-to-end check passes at the head" is **not shown before the merge**: the PR's test plan leaves
`verify -Pe2e` to the post-merge `e2e-sweeps.yml` run on `main`, which is not a pull-request check. Unverified lead;
the next sweep-findings pass reads it.

## Metrics and Anomalies

- **Tokens:** 19,360,899 (n = 5 of 6 phases; 1-init unmeasured) — a floor. 6-finalize alone 11,316,374 (three review
  rounds: sourcery, then two CodeRabbit rounds on the bounds of `cols`).
- **Wall:** 28h27m reported, 31m55s worked (n = 5 of 6). 5-execute: 16h30m wall over 4 closes for 24 s of recorded
  work; 7 of 8 execute dispatches ended `verification_handback` (lesson `2026-12-10-15-006`).
- **Log noise:** the plan's work log repeats one `build-server wait result` line up to 24 times under one hash
  (`02062d`, 07:56:11Z), noted in lesson `2026-12-10-15-006`.
- **Script failures:** 6 lines over 5 notations, each read in the log (see the inbox drain decision in `epic.md`).

## Routing and Merge Behaviour

Merge queue, after green checks (15, `overall_status: success`), no open thread, and the CodeRabbit check at the merged
head. `cleanup_owed=false`; `branch-cleanup:done`. No collision with a running plan: PLAN-04 and PLAN-15 touch no file
of this diff, and the overlap the spec named (PLAN-09: `web-mock/README.adoc`, `testing.adoc`) is not live (PLAN-09 is
staged).

## Reconciliation Actions

- [x] Landing report written (this file)
- [x] `queue/PLAN-10.json` → `shipped`; `pr` 134, `landing` `landings/PLAN-10.md`, `plan_marshall_plan_id`
  `asciidoc-preview-tables`
- [x] `epic.md`: decision "PLAN-10 shipped", the lesson drain decision, Open Defect for the incomplete landing facts
- [x] PLAN-09 fold (deliverable 6, surface +6), owner's word
- [x] Seventeen candidate lessons dispositioned and archived; the landing message archived; `archive-plan PLAN-10`
