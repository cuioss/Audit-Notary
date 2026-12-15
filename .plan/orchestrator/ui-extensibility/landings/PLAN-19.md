# Landing Analysis: PLAN-19 — The incident report in the content language

epic: ui-extensibility
workstream: WS-08
pr: #173 (merged as `c3741ff040765e6e28bef888ba34cb724296d467`, merge queue, squash, 2026-12-15 15:12:37Z)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-15, message
> `incident-report-content-language-016.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

43 files, +833 −64 (`git show --stat c3741ff0`). The lane says 7 of 7 deliverables; the spec numbers six (the lane counts
its own task split). The spec declared 12 entries; the diff touches ten files no entry names (`inbox landing-check`:
`surface_delta` unmeasured, because the message supplied neither list, so the comparison was done by hand here):
`web-app/src/lib/api/types.ts`, `AsciiDocView.svelte`, `catalogue.test.ts`, `doc/concepts/visual-design.adoc`,
`doc/concepts/web-app.adoc`, `web-e2e/README.adoc`, `web-mock/.../scenarios/workshop.json`, `IncidentFixtures.java`,
`IncidentsTest.java`, `runtime/RenderedFixturesTest.java`. Each is explained by a deliverable (3, 4 or 5); `AsciiDocView.svelte`
came from a review finding.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The rule and the record | shipped-modified | concept open point (25) answered; AUN-IR-1 states the content language and the recorded language (`doc/specification/category-incident-reports.adoc:20-26`). The raw-value list (`:29-33`) is incomplete (L2-1), and the requirement names no act and no request that records the language (L1-1) |
| 2 The request | shipped-as-specified | the `language` member in the report row and the example (`rest-api.adoc`, rows before the fixtures by commit order); the prefill bullet says "in the content language" (`:5529`) — but the mock does not do it (L2-4) |
| 3 The mock and the app | shipped-modified | 9 German twins of 14 reports (the operator chose 9 at outline: the five state-specific reports stay English); `ReportPreview.svelte:87` sets the section `lang`, notice names the language; `incidents.report.english` is gone from the repository (grep, empty); `noteLang` in `AsciiDocView.svelte` |
| 4 Tests | shipped-modified | `IncidentReportLanguagesTest` (364 lines), `sheet.test.ts` four `it.each` cases and a note case; the browser check with screenshots in both languages is **not delivered** (the lane names it), neither is the design-skill critique, neither the run that shows the preview test fails at the base |
| 5 Three vocabularies closed | shipped-as-specified | `rest-api.adoc:7813`, concept `:263`, `web-app.adoc:373-377` list severity and action kind no longer as provisional; "severity scale" remains only in `choices-and-catalogs.adoc` as the owner's recorded question and answer |
| 6 README blank origin | shipped-as-specified | `web-mock/README.adoc:2366` and `:2732-2735` agree (422 `/origin` `REQUIRED` for a missing or blank origin; an unlisted origin is drafted or refused 404); no `?origin=` example claims a drafted blank |

Done-when: the tests and the lint, check, vitest and web-mock runs are `not shown by reading` here; CI at the head is green
(15 checks, `ci checks status`). The base-fails check was not run by the lane. Sonar read below.

## Three-Layer Analysis

- **Dispatch:** one read-only leaf per landing (`execution-context-level-3`, resolved on `orchestrator.analyze` from `plan.effort`) — reason: a 43-file landing that mixes documents, a Svelte view, a mock and two test tiers, where the claim is that they agree. The orchestrator re-read at their `file:line`: AUN-IR-1's recording sentence (`category-incident-reports.adoc:24-26`) and raw-value list (`:29-33`), the stale design-skill lines (`SKILL.md:152`, `:434`), the English prefill (`RiskDraft.java:171-172`) beside the spec's claim (`rest-api.adoc:5529`), `ReportPreview.svelte:60-66` and `:85-89`, `choices-and-catalogs.adoc:494-497`, `IncidentReportLanguagesTest.java:73`, `:215-220`, `:255-259`, `:350-362`, and the German routes in `workshop.json:15485-15500`; the repository grep for the old key. Not re-read, kept as unverified leads: the leaf's `?at=` and "read-only preview" reading behind L1-1, the leaf's account of what the concept says about user text (`:140-147`) and `visual-design.adoc`, the protection-need and `isms-register` raw values (the fixture grep found `Kategorie: software-defect`, `third-party` and `service:notification-service`, not `very-high` or `R-004` in the German newsletter fixture), the ADR-0007 `:260-263` reading, and every `confirms` finding on `ReportPreview.svelte:64`, `AsciiDocView.svelte:87` and `catalogue.test.ts:69`.
- **Verdict:** layer 1 findings (1 minor, 1 info); layer 2 findings (6 minors, 3 infos); layer 3 findings (3 minors, 3 infos, none functional).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | AUN-IR-1 requires the language "recorded with the incident at the first generation of its report" and names no act and no request; `GET .../report` is a preview, a draft never generated has no recorded language, and `?at=` a revision before the recording is unanswered | checked (the sentence); the preview and `?at=` reading is a lead | refutes | `doc/specification/category-incident-reports.adoc:24-26` (re-read) |
| L1-2 | The Done-when "German in both interface languages" holds only for the base-state routes of `content-language-de`; the spec's "for the scenarios that show a report" is narrower than it reads | checked | confirms | `workshop.json:15485-15500` (re-read), `README.adoc:1876` |
| L1-3 | The spec's declared surface (12 entries) omits ten files each deliverable needs | checked | refutes | the diff list above |

**Layer 1 verdict:** findings — 1 minor (L1-1), 2 info. No claim is re-persisted with `corpus set-verdict`: the labelled claims of the spec describe the state before the plan and already carry `corroborated` at `2bcc778`; neither finding names one of them, and the row is terminal.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | concept and spec of `category-incident-reports.adoc` | none (documents) | the raw-value list is incomplete (L2-1) | findings |
| 2 | `rest-api.adoc` report row, prefill bullet | none | the prefill bullet is not met by the mock (L2-4) | findings |
| 3 | `ReportPreview.svelte`, `AsciiDocView.svelte`, 9 `-de` fixtures, `workshop.json` | see 4 | 9 of 14 fixtures (L2-3); `AsciiDocView.svelte` explained by a review finding | findings |
| 4 | `sheet.test.ts:1074-1135`, `IncidentReportLanguagesTest` | reads as non-vacuous at the base (testid, `lang` and `noteLang` did not exist); the run is not shown | the browser check, the screenshots and the critique are absent | findings |
| 5 | `rest-api.adoc:7813`, concept `:263`, `web-app.adoc:373-377` | none | none | clean |
| 6 | `README.adoc:2366`, `:2732-2735`; `RiskDraft.java:30-43`, `RiskDraftTest:107-131` | `RiskDraftTest` | none | clean |

| Defect | File:line | Severity |
|--------|-----------|----------|
| L2-1 | `doc/specification/category-incident-reports.adoc:29-33`: the list of raw values the report still shows omits the root-cause category (`software-defect`, `third-party`, re-read in the German newsletter fixture), `service:<id>` references (re-read) and, as leads, the protection-need levels, `isms-register:risk/<id>` and recipient names | minor |
| L2-2 | `.claude/skills/audit-notary-design/SKILL.md:152` ("in English") and `:434` ("is English in both interfaces") contradict `ReportPreview.svelte:87`; the next design change could restore `lang="en"` (the lane named it as residue) | minor |
| L2-3 | 9 of 14 reports have a German twin; `content-language-de` has no state-specific routes, so five incident states cannot be seen in German; the operator chose this at outline | minor (chosen, disclosed) |
| L2-4 | `web-mock/.../RiskDraft.java:171-172` writes English title and description in every state, while `rest-api.adoc:5529` says the prefill is written in the content language; `README.adoc:2228` does not record the gap | minor |
| L2-5 | `IncidentReportLanguagesTest.java:257` (and `:312`): the members, sections, headings and labels checks run only German to English; base to German is covered only by the route check (`:350-362`) for the nine routed reports, so a new English report that no route names has no twin check | minor |
| L2-6 | the lane's "7 of 7 deliverables done" is overstated: the browser check, the screenshots, the critique and the base-fails run are not done, and D3 is partial | minor |
| L2-7 | `choices-and-catalogs.adoc:495`: "the register's open question calls the severity scale part of the organisation's incident process" — the register no longer holds that question (historical question beside its answer) | info |
| L2-8 | `ADR-0007:260-263` lists only the SAMM texts as "known to be binding"; the incident report is now treated as binding in the concept without the ADR saying so (the ADR says further classes are decided class by class) | info |
| L2-9 | `incident-archive-access-report.json`: `"adoc": ` to `"adoc":`, a cosmetic edit | info |

**Layer 2 verdict:** findings — 9 (6 minors, 3 infos).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `IncidentReportLanguagesTest.java:215-220`, `:350-362`; `workshop.json:15485-15550` | a change of a base route's `status` or `requires` | the nine German routes copy both as literals; the test compares body files only, so the German route is left behind with no failure (the scenario format has no route inheritance) | minor |
| L3-2 | `IncidentReportLanguagesTest.java:73`, `:121`; `IncidentFixtures:66-86` | a tenth report route; a change of the section rule in `report.ts` | `INCIDENTS = 9` is a mirrored literal, the section cutter is a third copy, the heading list a mirror; a change fails loudly, which keeps close to the "derive, do not mirror" rule | minor |
| L3-3 | `ReportPreview.svelte:87` | a passage a user wrote in another language inside a section | announced with the report's language (WCAG 2.2 SC 3.1.2); no document states the limit (the leaf's reading of the concept and `visual-design.adoc`; the lane filed it as a lesson) | minor |
| L3-4 | `ReportPreview.svelte:64` | a missing or empty `language` from the server | prints "written in undefined" or omits `lang`; the type says `string`, so no defect against the contract | info |
| L3-5 | `AsciiDocView.svelte:87` | `noteLang` unset | no `lang` on the note, other users unchanged; the fallback `<pre>` inherits the section's | info |
| L3-6 | `catalogue.test.ts:69` | a removed key builder | the honesty check requires the prefix text anywhere in the site file, as the lane said | info |

**Layer 3 not shown by reading:** the run of the tests, lint, check, vitest with coverage, the web-mock tests and the end-to-end subset; that the preview's language test fails at the plan's base (by reading it would — the test id, `lang` and `noteLang` did not exist); that the AsciiDoc validation and link check are clean; CodeRabbit's refusal of the rebased head (provider state). Each is an unverified lead.

**Layer 3 verdict:** findings — 3 minors, 3 infos. No functional defect, none to report to the operator as a defect.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | every `/api/v1` request is a row of `rest-api.adoc` before the mock or screen uses it | conforms | the `language` member is in the row and the example before the fixtures (commit order) |
| AGENTS.md | never add a dependency | conforms | no `pom.xml` or `package*.json` in the 43 files |
| AGENTS.md, `terms.adoc` | external statements cite their source; the names of the kinds of content | conforms | `ReportPreview.svelte:17-19` cites the WCAG 2.2 SC 3.1.2 URL; the ADR-0007 xref resolves |
| operator rule 2026-12-15 | ADRs are living, no change history | conforms | ADR-0007 untouched; the new text states the rule in place |
| CLAUDE.md | every change to the look goes through `/audit-notary-design`, including the screenshot critique | deviates | the critique is named not done; the skill still says English (L2-2) |
| repository path instructions | a hardcoded list that mirrors another definition is derived | deviates (low, test-only) | L3-2 |
| WCAG 2.2 SC 3.1.2 | `lang` on parts in another language | conforms, with the user-text limit (L3-3) | `ReportPreview.svelte:87`, `AsciiDocView.svelte:87` |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L2-3 (9 of 14 German twins; chosen by the operator at outline) | minor | `web-mock/README.adoc:1876` |
| L2-7 (historical question in `choices-and-catalogs.adoc`; outside the three places of the Done-when) | info | `doc/concepts/choices-and-catalogs.adoc:495` |
| L2-8 (ADR-0007 lists only the SAMM texts as binding; decided class by class) | info | `doc/adr/0007-…adoc:260-263` |
| L2-9 (cosmetic) | info | `incident-archive-access-report.json` |
| L3-4, L3-5, L3-6 (confirmed or contract-conform) | info | `ReportPreview.svelte:64`, `AsciiDocView.svelte:87`, `catalogue.test.ts:69` |

## Metrics and Anomalies

- Tokens: 26,480,598 (the lane's fact).
- Duration: 28,755 s (8 h) of wall time.
- Anomalies: the branch was rebased once at the branch-cleanup gate on the operator's answer, which forced a second full pre-push gate and CI round; CodeRabbit refused the rebased head with a quota notice (its review is of an earlier head, which AGENTS.md rule 6 counts); the 5-execute to 6-finalize boundary was double-counted in the metrics and no verb corrects it; `marshal.json` is stale (config 0.1.2183, installed 0.1.2266); `effort` is `unknown`; `landing-check` reads `complete: false` (`effort`, `review_body_findings_total`, `review_body_findings_handled`): the known case of plan-marshall lesson `2026-12-11-12-001`, no new defect. Four `script_failure` lines in the work log, all argparse rejections of the calling workflow (`architecture search` flags twice, `build-npm` verb `resolve-test-scope`, `manage-findings list` flag), not tool defects.

## Routing and Merge Behavior

- Review: four inline CodeRabbit threads, each answered and resolved (13:40–14:27Z, before the merge at 15:12:37Z), plus one review-body finding (`d8247c`) the lane fixed. Re-read at the provider at the time of this analysis: `unresolved_review_threads` 0 (the landing says 0: **agrees**); `review-gate` reports `review_body_findings_total` 0, `handled` 0, `merge_allowed: true` (the landing says `unknown` for both: the lane ran no `review-gate`, so there is no difference to classify); no record of the pull request was created after the merge. `review_body_findings_handled` is **not re-verified** (the run's progress file is not read here). CodeRabbit reviewed an earlier head, not the merged head.
- CI/merge: 15 checks green at the head (`ci checks status`, success; CodeRabbit `NEUTRAL`, Sourcery skipped); merge queue, no conflicts after the rebase.
- Sonar: the lane's `sonar_open_new_issues` is 0. Measured at the pull request here: quality gate `OK` (five conditions, all OK) and `issues[0]` from the issue search: **agrees**.

## Reconciliation Actions

- [ ] row `status` → `shipped`
- [ ] row `pr` stamped (173)
- [ ] row `landing` stamped (`landings/PLAN-19.md`)
- [ ] row `plan_marshall_plan_id` stamped (`incident-report-content-language`)
- [ ] epic.md narrative reconciled (queue annotations, Decisions, Watches)
- [ ] 15 candidate-lesson messages dispositioned and archived (3 promoted, 1 folded into an existing lesson, 2 folded into promoted ones, 3 discarded, 6 held for plan-marshall)
- [ ] PLAN-24 staged for L1-1, L2-1, L2-2, L2-4, L2-5 and L3-1, L3-2; PLAN-22 depends on it; L3-3 as a deliverable of PLAN-24
- [ ] resume anchor updated, `queue-view.md` regenerated

## Follow-Ups

Routing applied under the epic's `default` plan profile (`standards/plan-profiles/default.md`) and decision (ak): no layer-3 defect (nothing to report as a defect); a layer-1 or layer-2 finding names the page to correct; every follow-up is folded into a staged spec, staged, or recorded as a watch; minors and infos not placed stay here.

- L1-1, L2-1, L3-3 → **PLAN-24** deliverable 1 (AUN-IR-1 names the recording act and puts the draft and `?at=` cases to the owner; the raw-value list; the user-text limit in the concept and `visual-design.adoc`).
- L2-2 → **PLAN-24** deliverable 2 (the design skill).
- L2-4, L2-5, L3-1, L3-2 → **PLAN-24** deliverable 3 (the risk prefill in the content language, base-to-German coverage, the route comparison, the derived count). PLAN-24 is STAGED (nine files, three deliverables; every staged plan with room was full or in conflict: PLAN-07, PLAN-17 and PLAN-21 are 8 of 8, PLAN-22 is the final sweep, PLAN-23 is SAMM). PLAN-22 now depends on PLAN-24.
- The not-done verification (the browser check with screenshots in both languages, the screenshot critique of the preview note and the base-fails run) → **PLAN-24 deliverable 4** (operator word "1" at `handle-open`, 2026-12-15), with a Watch armed until it lands.
- The German terms the lane lists for the owner (Zusammenfassung, "Nichts erfasst.", "kein Datum", "nicht gesendet", ja/nein, Eingetreten, Entdeckt, "Weitere Meldung 1") → joined to the existing Watch on the doubtful German translations (PLAN-14).
- L2-3 (9 of 14) → kept (the operator's choice at outline); the five state-specific reports in German stay a possible future widening of the scenario engine, an owner decision.
- The lessons of the run: three promoted as `2026-12-15-15-001`, `-002`, `-003`, one recurrence added to `2026-12-14-19-004`; six plan-marshall tooling lessons held for the operator's route.
