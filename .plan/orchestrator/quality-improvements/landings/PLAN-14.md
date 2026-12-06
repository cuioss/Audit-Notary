# Landing Analysis: PLAN-14 — The README and the functional concepts say what Audit Notary does; the technology lives in the architecture document

epic: quality-improvements
workstream: WS-01
plan: PLAN-14 (runbook lane, sender `rb-14-functional-docs`)
pr: #111 `4c5292a` (squash-merged through the merge queue 2026-12-06 14:16 UTC), 7 files (+100, -33)
landing message: `inbox/rb-14-functional-docs-001.md` (kind `landing`; `landing-check`: `complete: false`, missing `total_tokens`, `model`, `effort`; all three read `unknown` in the lane's runtime stamp)

> Read from the message, `git diff fad2563 4c5292a`, the provider (`ci pr reviews`, `runbook_lane review-gate --pr-number 111`) and a
> read-only three-layer leaf (one landing, level 3, 17 findings, 10 conformance rows). The spec and the narrative were handed to the
> leaf as copies outside `.plan/` (session scratchpad). Not re-run by the orchestrator: the AsciiDoc validation, the link check and any
> build; the lane's reports under `.plan/temp/rb-14-functional-docs/` were not read (the lane's own evidence, in the main checkout).
> Re-read by the orchestrator at `4c5292a`: the points marked "re-read"; the others are the leaf's leads.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|---|---|---|
| 1 The root `README.md` is functional | shipped-as-specified | diff starts at line 14, no hunk touches the badges (5-12), the mascot or the licence (71-81); no technology name outside the badges (leaf read in full); one "Why Git" block at lines 48-55; "planned" is stated for MCP and the directory (re-read `README.md:38-42`) |
| 2 The architecture document receives the technology | shipped-as-specified, with two small gaps (L3-1, L3-3) | section "Technology at a Glance" with its own id, directly after Shape (`application-architecture.adoc:62-92`, re-read); both lead paragraphs name the central document (`application-architecture.adoc:17-20`, `architecture-and-modules.adoc:10-12`); "in-memory index dashboards" lives in Run-Time State, which the new section does not link |
| 3 The functional concepts are reviewed | shipped-as-specified, one claim of the lane's report unborne (L2-1) | overview interface row and row "Quarkus, native" changed; incident concept reworded; the other five kept, reasons only in the PR body; the leaf read all seven and found no technology sentence in the five kept ones |
| 4 The agent guidance loads the documentation skills | shipped-as-specified | one 6-line bullet in `AGENTS.md` (Conventions), one paragraph in `doc/README.adoc`, `CLAUDE.md` unchanged (imports `AGENTS.md`) |

Added unplanned: one hunk in the Testing section of `application-architecture.adoc` ("Keycloak and Gitea" became "Keycloak (and Gitea once the Git round trip is built)"). It is the lane's self-review F2, needed so that the new table and the section agree, and it matches `integration-tests/README.adoc` and `doc/specification/testing.adoc:39-41`.

## Three-Layer Analysis

- **Dispatch:** one read-only leaf per landing (`execution-context-level-3`, `orchestrator.analyze`) — reason: reading the merged text against the rest of the documentation is the depth the dispatch rule reserves for a leaf. It wrote nothing; the orchestrator re-read the points marked "re-read".
- **Verdict:** layer 1 findings (1 refuting, an imprecise premise); layer 2 findings (1 major: a claim of the lane's report the diff does not bear out); layer 3 findings (5 minor, documentation accuracy; no blocker, no major).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---|---|---|---|---|
| L1-1 | Premise "the README states the stack at line 31 and lines 46-47" holds at `fad2563` | checked | confirms | `README.md:31`, `:46-47` at `fad2563` |
| L1-2 | Premise "the rest is functional" is too narrow: technology also stood in lines 14-16 (mock server, end-to-end suite), 28-31 (the libraries) and 36-37 (YAML with AsciiDoc free text). The Done-when stays consistent, because D1 lists "module, library or CI names" | checked | refutes | `README.md:14-16,28-31,36-37` at `fad2563` |
| L1-3 | The anchors the spec relies on resolve: `_technology_at_a_glance` is an explicit id, `_native_image`, `_libraries`, `_testing`, `_maven_modules` are auto-ids of existing headings; all 5 inbound xrefs use the right path | checked | confirms | `application-architecture.adoc:55`; `doc/README.adoc:12,24`; `audit-notary-overview.adoc:111,113` |
| L1-4 | D2's "statement by statement" list lives in the PR body and D4's validation reports in `.plan/temp`, so neither is settled by reading the repository | not_shown_by_reading | none | PR body, `.plan/temp/rb-14-functional-docs/` |

**Layer 1 verdict:** findings — 1 refuting premise (persisted: claim 0 `contradicted`, `rescoped: yes`; the spec is shipped), 1 not shown by reading.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|---|---|---|---|---|
| D1 | `README.md` hunks from line 14 | none (documentation; the spec states `order: none`) | none | checked |
| D2 | `application-architecture.adoc:62-92`, `doc/README.adoc` lead | none | the Testing-section hunk (explained above) | checked |
| D3 | `audit-notary-overview.adoc`, `category-incident-reports.adoc:161-162` | none | **L2-1 (major):** the narrative says "the CI-check sentence now links AUN-IR-1". The xref at `:162` is an unchanged context line that already existed at `fad2563`; the diff only rewords "A CI check fails when the committed `report.adoc` differs from a fresh generation" to "The committed `report.adoc` has to equal a fresh generation, which a check enforces". No link was added, and the rewording drops "CI", which `AUN-IR-1` states (re-read `category-incident-reports.adoc:161-162` and the diff) | checked, refutes the narrative |
| D4 | `AGENTS.md` bullet, `doc/README.adoc` paragraph | none | none | checked |

**Layer 2 verdict:** findings — 1 (L2-1, a false claim in the lane's report; the merged text is accurate apart from the dropped word "CI").

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|---|---|---|---|---|
| L3-1 | `application-architecture.adoc:62-92` against `:52-53` | the new table lists "Unit tests with JUnit 5 and ArchUnit" as a lane; the Shape paragraph directly above still says "The layering is planned to be enforced by ArchUnit rules" | the page contradicts itself; `ArchitectureTest` exists (`audit-notary/README.adoc:43` describes it as built); the staleness is old, the new section exposes it (re-read both lines) | minor |
| L3-2 | `application-architecture.adoc:76` | "Token Sheriff carries the web login; step-up and the session follow its planned session layer" | the owner text says the client module carries "web login, step-up, logout" (`:113`) and `architecture-and-modules.adoc:37` lists step-up (RFC 9470) as Token Sheriff client behaviour; only "the step-up into the session" is planned (`:41`). The summary widens "planned" to all of step-up | minor |
| L3-3 | `application-architecture.adoc:75-76` | the Libraries cell links the repository roots of `git-document-repository` and `TokenSheriff` | `AGENTS.md` and the `doc/README.adoc` NOTE say library documentation is linked only to concepts and specifications, by absolute address (re-read `:75-76`) | minor |
| L3-4 | `README.md:42` | "decided once, in the server" | the README no longer says "server application" and also names "the Git server", so "the server" is ambiguous; "MCP server" and "recipe" (`:39`) are not explained for a reader without a glossary (re-read `:38-42`) | minor |
| L3-5 | `doc/README.adoc:8` | "People use it in a web app, and AI agents acting for a user through an MCP server; both follow the same rules" | present tense for an MCP server that is not built; the README hedges ("planned"), the index does not; the original sentence stated it flatly too, so the change keeps the problem and does not add it | minor |

**Layer 3 not shown by reading:** the AsciiDoc validation and link-check counts the narrative reports (8 / 9 / 2 / 15 / 2+5 warnings equal to `main`, 0 broken links, 0 review issues) — only a run shows them.

**Layer 3 verdict:** findings — 5 minor. No blocker, no major.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|---|---|---|---|
| `AGENTS.md` | README keeps badges, mascot and licence byte for byte | conforms | first hunk `@@ -11,9 +11,8 @@`, none reaches lines 71-81 |
| `AGENTS.md` | documentation is AsciiDoc except the root `README.md` | conforms | `README.md` stays Markdown; the others are `.adoc` plus `AGENTS.md` |
| `AGENTS.md` | documentation only: no source, test, workflow, dependency, not `.github/project.yml` | conforms | 7 files, none of those |
| `AGENTS.md` / `CLAUDE.md` | no unverified external statement | conforms | the new statements are internal and match their owner sections |
| `AGENTS.md` | library documentation linked only to its concepts and specifications | deviates | L3-3 |
| `AGENTS.md` | naming (`Audit Notary` in prose, `AUN` ids) | conforms | the new text |
| `AGENTS.md` | never touch `release.current-version` | conforms | not in the diff |
| `AGENTS.md` | `AGENTS.md` carries the documentation-skills rule once and `CLAUDE.md` imports it | conforms | one bullet, `CLAUDE.md` unchanged |
| spec PLAN-14 | README names no technology from the D1 list; one "Why Git" block | conforms | leaf read in full |
| spec PLAN-14 | the landing narrative is faithful to the diff | deviates | L2-1; every other checked claim (README starts at 14, no technology names, placement, both lead paragraphs, one bullet, `CLAUDE.md` unchanged) is borne out |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---|---|---|
| L3-1 ArchUnit "planned" beside "lane" | minor | `application-architecture.adoc:52-53` and `:82` |
| L3-2 step-up summarised wider than its owner | minor | `application-architecture.adoc:76` |
| L3-3 repository-root links | minor | `application-architecture.adoc:75-76` |
| L3-4 "the server" ambiguous; "MCP server" and "recipe" unexplained | minor | `README.md:39,42` |
| L3-5 index states the MCP server in the present tense | minor | `doc/README.adoc:8` |
| L2-1 the incident sentence lost the word "CI" and no link was added (report claim false) | major as a claim, minor as text | `category-incident-reports.adoc:161-162` |

## Metrics and Anomalies

- Tokens: `unknown` (the harness measured none; recorded as unobserved, not as zero).
- Duration: staged 2026-12-06; recorded running on the operator's word; PR #111 opened about 13:45, merged 14:16 UTC (about 30 minutes from the first review trigger to the merge).
- Builds: 9 routed builds (quality-gate 1, test-compile 4, module-tests 4), all `daemon_longpoll`, 1167 tests, all success (the lane's own report, not re-run here). CI skipped its build jobs by its own footprint rule; `build / conclusion` was green.
- Anomalies: runtime stamp `model` and `effort` `unknown`; one false claim in the lane's report (L2-1).

## Routing and Merge Behavior

- Review: re-read at the provider (`ci pr reviews`, `review-gate --pr-number 111`, 2026-12-06 after the merge): 0 unresolved threads, 0 review-body findings, `merge_allowed: true`, `all_handled`; both match the landing's `unresolved_review_threads=0`, `review_body_findings_total=0`. Reviews on record: sourcery 13:47 (two), approved 14:10:12; coderabbit 13:54:14 and 14:02:17; the lane's own replies 14:00-14:01 and 14:09. Four Sourcery and four CodeRabbit inline findings, all handled in `a3ba230`; one CodeRabbit follow-up handled in `42bf838`. `review_body_findings_handled` `0` of `0`: nothing to dispose.
- **The required reviewer did not confirm the merge head.** CodeRabbit reviewed `e621e22` (13:54) and posted a follow-up (14:02); then it refused a review of `a3ba230` for its hourly limit, and it never reviewed `42bf838`, the head that merged. The lane merged on the `review_complete_after_handling` exemption (a qualifying review exists and every finding of it is handled). The operator's word for this plan was "merge after the CodeRabbit review is completely green"; `review-gate` read green and every comment was handled, but CodeRabbit's own confirmation of the last head is missing. Recorded for the operator; the merged text is covered by the leaf's read above.
- CI/merge: merge-queue `merge_group` run 47659808126 success; squash commit `4c5292a`; the squash body lists the seven commits, each with the trailer `Co-Authored-By: plan-marshall <noreply@cuioss.de>` and no CodeRabbit block (the operator's squash-setting question of 2026-12-06 is closed by this: the first squash commit after the change carries only the plan-marshall input, re-read from `git show 4c5292a`).
- Sonar: `n/a` in the landing; not measured by this analysis (a documentation-only change).
- Collisions: none; PLAN-14 and PLAN-12 shared no file (cross-check 0), and `main` carried no conflict.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr`, `landing`, `plan_marshall_plan_id` stamped
- [x] `epic.md` narrative: queue annotation, decision, Watch "PLAN-14 residue", Closeout line
- [x] layer-1 claim 0 persisted as `contradicted`, `rescoped: yes`
- [x] resume anchor, `queue-view.md` regenerated, inbox message archived, pair archived
- [x] `compact` run (read-only half)

## Follow-Ups

Routed under the `default` plan profile (Handling leftovers): minors stay in this record; no follow-up becomes a spec without the operator's word.

- L2-1 and L3-1 to L3-5: one Watch in `epic.md` ("PLAN-14 residue"), `[keep: open_item]`. A small documentation-fix plan would correct six lines in three files; it is staged only on the operator's word.
- The squash-commit question (CodeRabbit input in the squash message) is closed by `4c5292a`.
- The lane's missing runtime stamp (`model`, `effort` `unknown`) is a plan-marshall matter, not this epic's.
