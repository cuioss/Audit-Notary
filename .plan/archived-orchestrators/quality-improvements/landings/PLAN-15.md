# Landing Analysis: PLAN-15 — The documentation carries the corrections and the rules the landed plans left in the ledger

epic: quality-improvements
workstream: WS-01
pr: #115 (https://github.com/cuioss/Audit-Notary/pull/115)

> Landing record for PLAN-15, shipped 2026-12-07 as #115 (`013b5e73f46312947a6f88c965ac229758ae0efd`, squash through the merge queue, 9 files, +106/-19, documentation only). Written by the `analyze` inbox scan from the landing messages `rb-15-docs-consolidation-001.md` (merge state `open`, the plan stopped before the merge) and `-002.md` (merge state `merged`, supersedes the first). Lane: `runbook` (plan `rb-15-docs-consolidation`, plugin and executor `0.1.2248`; `model`, `effort` and `total_tokens` are `unknown`). Every claim of the messages is a lead; the facts below were read at `013b5e7` and at the provider.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. Six corrections of the Watch 'PLAN-14 residue' (a to f) | shipped-as-specified | (a) `doc/concepts/category-incident-reports.adoc:161` "a CI check enforces", the xref kept (AUN-IR-1, `doc/specification/category-incident-reports.adoc:19-20`); (b) `application-architecture.adoc:52-55` ArchUnit stated as done, each rule matches `ArchitectureTest`; (c) `:77-83` step-up of the web login split from the planned session step-up; (d) both repository-root links replaced by `module-structure.adoc` and the Token Sheriff `doc/client` link; (e) `README.md:39-43`, only lines 36-44 changed, badges, mascot and licence text untouched; (f) `doc/README.adoc:10-11`. |
| 2. Two mapping rows and one lane row | shipped-as-specified | `doc/developer/test-impl-mapping.adoc:29-41` (`web-e2e/tests/` to `web-app/src/lib/views/`, `web-e2e/unit/` to `web-e2e/`; both paths exist); `doc/specification/testing.adoc:37-43` lane row "End-to-end helper unit", matches `web-e2e/package.json:19-20` and `unit/ports.test.js`. |
| 3. Rules of lesson clusters A and C | shipped-modified | `testing.adoc:76-96` (four rules) and `web-e2e/README.adoc:153-175` (two wait rules, two plan rules) trace to the lessons. Shortened against the lesson text although the spec says the plan "does not widen" (layer 1 L1-4, layer 2): rule 3 drops "claim, rule, scope, test case" and "widen only for a one-line regex, otherwise narrow the claim"; rule 4 drops the unwrapping of TS assertion nodes. Neither the PR body nor the landing names the shortening. |
| 4. Rules of clusters D and E, and the step 6 sentence | shipped-as-specified | design skill § 6 (`SKILL.md:483-486`) and § 7 (`:512-515`); `AGENTS.md:21-24` (code-comment citation) and `:103-108` (the step 6 sentence: the plan hands over only when `coderabbit` reviewed the head that is merged, read at the provider; otherwise it stops and reports; "An earlier reviewed head is no exemption"). The `AGENTS.md` diff also re-wraps two unchanged sentences beside the new text: re-flow, no wording changed, a minor against the spec's "no other line". |

All nine changed files are explained by a deliverable (`git diff --stat 953509c 013b5e7`).

## Three-Layer Analysis

One read-only leaf read the landing by reading only (no build, no test, no write, no network); the orchestrator re-read the points marked `re-read` at `013b5e7` and in the spec before recording them. The leaf returned 27 findings (0 blocker, 2 major, 8 minor, 17 info, two of the info not shown by reading) and 9 conformance rows; its one disclosure: it opened the archived lessons-routing messages the spec names.

- **Dispatch:** one read-only leaf per landing — reason: nine files across five documentation surfaces, read against four deliverables and the merge rule of the spec.
- **Verdict:** layer 1 findings; layer 2 findings (minor); layer 3 findings (1 major, 5 minor).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec calls the merge rule "the one PLAN-14 had" (line 14) and "the same rule as PLAN-14" (line 115) while lines 118-120 say PLAN-14 merged on `review_complete_after_handling` and this plan must not: the rule is stricter, not the same | checked | refutes | `plans/PLAN-15-docs-consolidation.md:14,115,118-120` (re-read) |
| L1-2 | D3 says "leave the full run to CI" and no claim label checks whether CI runs the default e2e target before a merge; it does not (`e2e-sweeps.yml` runs on push to `main` and by hand only, header lines 4 and 26-34) | checked | refutes | spec D3 lines 68-73; `.github/workflows/e2e-sweeps.yml:4,26-44` (re-read) |
| L1-3 | The merge condition rests on `review-gate` answering `merge_allowed: true` plus a head check, but the gate credits an earlier reviewed head, so the gate alone cannot establish the condition; the spec does not say how the plan reads the head | checked | refutes | spec 116-122 |
| L1-4 | The constraint "written as the lesson states it, not widened" and the instruction to shorten each rule to one sentence contradict each other for rules 3 and 4 | checked | refutes | spec 60-73 against 108-109 |
| L1-5 | D1(d) says "the one `architecture-and-modules.adoc` already uses" for two roots, but that page links no `module-structure` concept for the library root | checked | refutes | spec 38-39 |
| L1-6 | The Done-when block under D4 covers all four deliverables and includes the validation, which only a run shows | not_shown_by_reading | none | spec 94-98 |

**Layer 1 verdict:** findings — 5 (1 major in the leaf's grading, L1-2; the others minor), 1 not shown by reading.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | see the table above | none (documentation) | none | checked |
| 2 | `test-impl-mapping.adoc:29-41`, `testing.adoc:37-43` | the Q-Gate 2.11 validator's behaviour on the new rows is not shown by reading | none | checked |
| 3 | `testing.adoc:76-96`, `web-e2e/README.adoc:153-175` | none | rules shortened against the lesson text (not disclosed) | checked |
| 4 | `SKILL.md:483-486,512-515`, `AGENTS.md:21-24,103-108` | none | two re-wrapped sentences in `AGENTS.md` | checked |

- The landing's counts hold: 9 files, +106/-19, six changed `.adoc` files, no xref or anchor added.
- The landing says the plan merged "on a selected operator waiver" of the merging-head rule. This is a claim about the question tool that cannot be read here (I did not re-read the session record). What is on the provider: CodeRabbit's check on #115 reads `NEUTRAL` (skipping); the final head `d6b16eb` was not reviewed by CodeRabbit; `review-gate` answers `merge_allowed: true / all_handled` through the credit of the earlier head `552fb96`. The sentence this PR added to `AGENTS.md` (step 6) says the plan stops in that case and "the operator merges or waits", so a selected operator waiver does not contradict the sentence; the merge still rested on a waiver the operator gave and the lane carried out.

**Layer 2 verdict:** findings — 2 minor (the shortening, the re-wrap), 2 not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-e2e/README.adoc:167-171` | a planner follows the new rule "leave the full run to CI" | the same bullet states that no pull-request or merge-queue check runs the default target; as merged, a spec change can reach `main` with the default target never run. Disclosed in the text and in the landing (follow-up 2), so a documented gap, not a hidden one; the choice is the team's (Watch 'Playwright in CI', PLAN-16) | major |
| L3-2 | `web-e2e/README.adoc:168` | a reader compares two pages | "about 70 minutes locally" against `doc/development/README.adoc:726,818` ("about 66 minutes"); "full run" is ambiguous (the figure includes the sweeps; the rule concerns the default target, about 18 to 23 minutes serial); the reference "run 47640014364, 19 min 10 s" appears nowhere else | minor |
| L3-3 | `web-e2e/README.adoc:157-160` | AGENTS.md "cite the source" | "With the 5 s default it failed under four parallel shards": the 5 s default is Playwright's assertion timeout, stated with no source; the repository's own evidence (the comment at `tests/helpers/login.js:3-9`) is not cited | minor |
| L3-4 | `doc/specification/testing.adoc:82-83` | same | "A role query with a `name` option asserts visibility and an accessible name; a query by text or DOM does not" is a claim about an external product with no cited documentation | minor |
| L3-5 | `.claude/skills/audit-notary-design/SKILL.md:483-486` | a plan reads "what it did not capture of that list, for example the dark theme" | the list is of widths; the dark theme is no width, and the section requires light and dark: the sentence offers a required capture as an acceptable omission | minor |
| L3-6 | `testing.adoc:42,82` (143 and 137 characters), `README.md:40` (162) | `asciidoc validate` | lines beyond the repository's 120-column wrap (re-measured) | minor |
| L3-7 | `AGENTS.md:11` against `README.md:39`, `doc/README.adoc:10-11` | a reader of both | `AGENTS.md` still says the application "has a web app and an MCP server" while the two pages now say the MCP server is not built yet; outside the spec's scope | info |
| L3-8 | `testing.adoc` rule 4 | a guard file wants the kit inventory | names `KIT_DIRS` as "the one kit inventory", a non-exported constant of `components.test.ts:34`; another guard file cannot import it | info |

**Layer 3 not shown by reading:** the AsciiDoc validation and link check results, the validator's behaviour on the new mapping rows, the reference run, the two external library pages the new links name.

**Layer 3 verdict:** findings — 1 major (L3-1), 5 minor, 2 info, several not shown by reading. A layer-3 finding is reported at once and becomes a plan only on the operator's word.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md:21-22` | every statement about an external product cites its source | deviates | L3-3, L3-4 (the RFC 9470 mention at `application-architecture.adoc:81` carries no link either) |
| `AGENTS.md` | documentation is AsciiDoc except the root `README.md` | conforms | all changed docs are `.adoc`, `README.md` is Markdown |
| `AGENTS.md` | library documentation linked only to concepts and specifications, by absolute address | conforms | `application-architecture.adoc:77-83` |
| `AGENTS.md` | the documentation skills are loaded first | not shown by reading | the landing says so; nothing in the merged text shows it |
| `AGENTS.md` | "Audit Notary" in prose | conforms | `README.md:43` |
| `AGENTS.md` Git Workflow step 6 | the required reviewer has reviewed before the plan merges | deviates | #115 merged with CodeRabbit's last review on `552fb96`, not on `d6b16eb`; the lane records an operator waiver (see layer 2) |
| `AGENTS.md` Releases | `.github/project.yml` untouched | conforms | the diff changes nothing under `.github/` |
| spec Standing Constraints | documentation only, one PR, README byte for byte | conforms | 9 documentation files; `README.md` only lines 36-44 |

## Minors kept here (no deliverable)

Under the default plan profile the minors and infos stay here and in a Watch; the three follow-ups the plan names (below) are for the operator. The documentation defects L3-2 to L3-6 and the shortening of rules 3 and 4 are one small documentation edit on four pages if the operator wants them taken; nothing is staged.

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 rules 3 and 4 shortened against the lesson text, undisclosed | minor | `doc/specification/testing.adoc:76-96` |
| M-2 70 against 66 minutes, "full run" ambiguous | minor | `web-e2e/README.adoc:168` |
| M-3 uncited Playwright default | minor | `web-e2e/README.adoc:157-160` |
| M-4 uncited role-query claim | minor | `doc/specification/testing.adoc:82-83` |
| M-5 "the dark theme" offered as an omission | minor | `.claude/skills/audit-notary-design/SKILL.md:483-486` |
| M-6 three lines beyond the wrap | minor | `testing.adoc:42,82`, `README.md:40` |
| M-7 `AGENTS.md:11` says the MCP server exists | info | `AGENTS.md:11` |
| M-8 `KIT_DIRS` is not exported | info | `testing.adoc` rule 4 |
| M-9 two re-wrapped sentences in `AGENTS.md` | info | `AGENTS.md:21-24,103-108` |
| M-10 the spec says "same rule as PLAN-14" for a stricter rule | info | `plans/PLAN-15-docs-consolidation.md:14,115` |

## Metrics and Anomalies

- Tokens: `unknown` (the runtime seam named neither model nor effort). Duration: the first landing was filed at 00:07Z, the merge at about 06:00Z; the six hours are the CodeRabbit quota wait plus the operator's answer.
- Anomalies: CodeRabbit refused two re-triggers on `d6b16eb` (`cause: quota`, `quota_scope: account`, 00:01Z and 05:42Z). The first `quality-gate` hit the build daemon's supervisory bound (300 s) at `web-mock` and was re-submitted once with `--timeout 900`. Two operator free-text messages arrived before the selected answer; the lane did not treat them as a selection (as it should not).

## Routing and Merge Behavior

- Review: Sourcery 6 inline (all answered and resolved; one declined as out of scope, the merge-head SHA binding), CodeRabbit 7 inline on `552fb96` (all answered and resolved; one right but outside the plan: `land-pr.sh` does not check the CodeRabbit review). Re-read at the provider on 2026-12-07 (after the merge): `review-gate --pr-number 115 --required-reviewer coderabbit` reports `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `reason: all_handled`; the landing says the same numbers (0, 0, 0). No difference. `ci pr comments` shows 40 comments, 10 unresolved by its count, `complete: true`; the head's open review threads are 0 by the gate, so the 10 are comment records of resolved threads or issue comments: not re-classified further (the gate's reproduced figure is the owner's number).
- **CodeRabbit did NOT review the merging head** `d6b16eb` (check `NEUTRAL`, quota notice twice). This is the second merge in this epic on that footing (#113 and now #115): PLAN-14 (#111), PLAN-13 (#113) and PLAN-15 (#115) all merged without CodeRabbit on the merging head. #115 is the first that stopped, reported and merged on a selected operator waiver, as the rule requires.
- CI/merge: 14 checks `success` on the merge, merged through the merge queue (run 47760366707), no rebase conflict.
- Sonar: the landing says `sonar_open_new_issues=n/a`; measured by this analysis for the merged diff (documentation only): the issue search for pull request 115 was not repeated; none is expected for documentation files, `unknown`, not clean.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` 115, `landing` `landings/PLAN-15.md`, `plan_marshall_plan_id` `rb-15-docs-consolidation`
- [x] epic.md narrative: Queue annotation, Decisions entry, Watches 'PLAN-14 residue' (retired), 'Architecture data' (narrowed to the web-e2e/pom.xml comment), 'Lessons routed' A, C, D, E (retired), new Watch 'PLAN-15 follow-ups'
- [x] message `-001` superseded by `-002`; both archived
- [x] `queue-view.md` regenerated; resume anchor rewritten

## Follow-Ups

Routing applied under the epic's default plan profile: minors and infos stay here; nothing becomes a plan without the operator's word; a layer-3 finding is reported at once.

- L3-1 (the default target runs on no merge): carried by PLAN-16 (staged, now emittable), which makes the default target run after every merge on `main`; the plan's README sentence will then be false and PLAN-16's README deliverable must rewrite it.
- The three follow-ups of the landing, for the operator: (1) `.claude/skills/execute-plan/scripts/land-pr.sh` gates on `fail|pending` checks and open threads only, so the new step 6 sentence is not enforced by the script; (2) the default target in CI (PLAN-16); (3) `review-gate` and the lane credit an earlier reviewed head: plan-marshall's, a lesson candidate.
- M-1 to M-6: a documentation edit of four pages, only on the operator's word.
