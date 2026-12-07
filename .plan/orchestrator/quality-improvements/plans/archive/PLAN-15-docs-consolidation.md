# PLAN-15: The documentation carries the corrections and the rules that the landed plans left in the ledger

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-15-docs-consolidation.md` and is queued as one row file, `queue/PLAN-15.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-06, handle-open item 1, proposal 1): one consolidated documentation plan for the
> Watches 'PLAN-14 residue', 'Architecture data', 'PLAN-12 residue' (the documentation items) and 'Lessons routed to this
> epic' (clusters A, C, D and E). Runs on the runbook lane like PLAN-14; the merge rule below is the one PLAN-14 had.

## Objective

Four sets of small documentation changes that the ledger carries as open Watches land in the repository, where the next
plan reads them: six factual corrections that the three-layer read of PLAN-14 found in merged documentation, the two
mapping rows and the lane row that every plan pairing an end-to-end spec with a view re-discovers, the testing and
end-to-end rules that two lesson clusters (A and C) ask for, and the two rules about a finished kit or view change and
about cited sources in code comments (clusters D and E). Documentation only: no source, no test, no workflow.

## Deliverables

1. **Six factual corrections to the documentation PLAN-14 merged.** Each is checked against the file named before it is
   changed; a correction whose premise no longer holds is dropped and listed with the reason.
   - (a) `doc/concepts/category-incident-reports.adoc` (around lines 161-162): the sentence "The committed `report.adoc`
     has to equal a fresh generation, which a check enforces" states a CI check in `AUN-IR-1`
     (`doc/specification/category-incident-reports.adoc:19`, "a CI check must fail"); say "a CI check" and keep the
     existing xref.
   - (b) `doc/concepts/application-architecture.adoc` (Shape, around lines 52-53): "The layering is planned to be enforced
     by ArchUnit rules" while the table "Technology at a Glance" lists ArchUnit as a lane and `ArchitectureTest` exists
     (`audit-notary/README.adoc`, around line 43); state it as done, with the rules `ArchitectureTest` keeps.
   - (c) the same file, the "Test lanes"/"Libraries" rows (around line 76): the Libraries cell calls "step-up" planned;
     only the step-up INTO THE SESSION is planned (`doc/specification/architecture-and-modules.adoc`, around lines 35-42,
     the rows for the OIDC client and for the session); split the sentence accordingly.
   - (d) the same cell (around lines 75-76): it links the two repository roots; `AGENTS.md` allows links into the library
     documentation only to its concepts and specifications, by absolute address. Replace each root link by the link of
     the concept or specification that states the matter, the one `architecture-and-modules.adoc` already uses.
   - (e) `README.md` (around lines 39 and 42): "decided once, in the server" is ambiguous now that the README also names
     the Git server — say "in Audit Notary"; "MCP server" and "recipe" are not explained where they first appear — one
     clause each. The badges, the mascot and the licence text stay byte for byte.
   - (f) `doc/README.adoc` (around line 8): the index states the MCP server in the present tense; the MCP server is not
     built (`doc/specification/architecture-and-modules.adoc`, the list of built modules) — say "will".
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **The two mapping rows and the lane row.**
   - `doc/developer/test-impl-mapping.adoc`: two rows after the existing one — `web-e2e/tests/` to
     `web-app/src/lib/views/` (an end-to-end spec and the view it drives) and `web-e2e/unit/` to `web-e2e/` (the unit
     test of a helper and the helper), each with the reason in the style of the existing row. Check each row against the
     validator's rule stated in the file's lead paragraph (path-based, test cell and implementation cell).
   - `doc/specification/testing.adoc`, table "Lanes": a row for the `web-e2e/unit` lane (`npm run test:unit`,
     `node --test "unit/**/*.test.js"`, run as a part of `npm run lint` of `web-e2e/package.json`); say what it covers
     (the helper modules and the port guard) after reading `web-e2e/unit/` and `web-e2e/scripts/guard-ports.js`.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
3. **The testing and end-to-end rules of the lesson clusters A and C.** The text of both clusters is in the epic ledger
   (`inbox/archive/lessons-routing/lessons-routing-001.md` and `-003.md`); read both first.
   - `doc/specification/testing.adoc`: the four rules of cluster A, each as one short rule with the reason in one
     sentence — (1) a task that replaces an assertion for speed lists the properties the old one asserted and checks each
     replacement against the list; (2) for UI state derived from a parent value plus a local marker, the test matrix comes
     first and a test of a transformation uses inputs that differ before and after; (3) a document that names a mechanism
     (a lint rule, a check) is checked claim by claim against the configuration before the pull request; (4) a guard that
     scans component source parses it with the Svelte parser, takes its file population from the one kit inventory and
     ships planted counter-examples beside the positive control. A rule the file already states is not repeated: it is
     named in the PR body as "already there, at `{line}`".
   - `web-e2e/README.adoc` (and `testing.adoc` where it already names the e2e lane): the two budget rules of cluster C —
     only the first wait of a sign-in helper takes `FULL_LOAD_TIMEOUT` (`web-e2e/tests/helpers/login.js`), and a helper's
     worst-case sum of waits stays under the test timeout; an outline that changes e2e specs declares the spec subset it
     runs (the changed specs and their helpers) and leaves the full run to CI, the CI reference being the default-target
     run of 2026-12-06 (run 47640014364, 19 min 10 s), and the browser build the pinned Playwright version needs is checked
     before execute. State each as a rule; do not add a guard or a lint (that is a plan of its own, if the operator wants one).
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
4. **The two rules of the clusters D and E, where the next plan reads them.** The text is in
   `inbox/archive/lessons-routing/lessons-routing-004.md` and `-005.md`; read both first.
   - `.claude/skills/audit-notary-design/SKILL.md`, § 6 or § 7 (where its checklist is): (D1) a plan whose footprint
     touches `web-app/src` components or views schedules the screenshot critique as a task BEFORE the pull request, in
     both languages and at both widths, and the pull request names what it did not see (dark theme, a disabled-reason
     frame, the widths between); (D2) a capability that replaces a reach-in or a remount lists what the old form did
     implicitly (re-running an `onMount` load, resetting an error state, the layout of the other states), keeps each
     behavior explicitly, checks every state of the component in its real container and tests the property. If the skill
     already says either, the plan states which line and adds nothing.
   - `AGENTS.md` (Project, after the sentence "Every statement about an external product, standard or law cites the
     source it was checked against"): one sentence that the rule holds for code comments as well — a comment that explains
     why code works around or relies on the behavior of an external product cites the documentation it was checked
     against (URL or section) or drops the claim.
   - `AGENTS.md` (Git Workflow, step 6): one sentence for the self-merging plan (the operator's word of 2026-12-06,
     handle-open item 3, proposal 1): the plan hands the pull request to the merge queue only when `coderabbit` has reviewed
     the head that is merged, read at the provider; when it has not (its rate limit, for example), the plan stops and
     reports, and the operator merges or waits. No exemption for an earlier reviewed head. Read step 6 first and fit the
     sentence to its wording. No other line of `AGENTS.md` changes.
   - Done when: every correction of deliverable 1 is made or dropped with its reason; the two mapping rows and the lane
     row exist and match what the files they point at say; each rule of deliverables 3 and 4 is in its home or named as
     already there; the AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` report no new finding on the
     changed `.adoc` files, and the `xref` anchors the plan adds resolve; no source, test or workflow file is changed.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- Documentation only: no source, no test, no workflow, no dependency, NOT `.github/project.yml`; the root `README.md` stays
  Markdown (owner's decision, `AGENTS.md`), everything else AsciiDoc, the design skill Markdown as it is.
- Load the documentation skills BEFORE the first edit: `pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter` (the rule of `AGENTS.md`, Conventions).
  The testing and e2e pages are reference; the rules are stated as rules, not as a story.
- Every statement about an external product, standard or law keeps the source it was checked against; no new unverified
  statement. A rule the lessons state is written as the lesson states it; the plan does not widen it.
- `README.md` keeps the badges, the mascot and the licence text byte for byte.
- A rule that already stands in its home is not written a second time: the plan reads the home first and says in the PR body,
  per rule, "added at `{file}`" or "already there at `{file}:{line}`".
- One pull request, under 100 files (the plan changes about nine). Branch `chore/docs-consolidation`. The commit trailer is
  the one the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the same rule as PLAN-14, the operator's word of 2026-12-06 for the documentation plans of this epic):**
  the review bots stay on (no `skip-bot-review`). Every CodeRabbit comment is answered and resolved as `AGENTS.md` (Git
  Workflow, step 5) says; a review-body finding is disposed through the lane's `review-gate --disposition`. When
  `review-gate` answers `merge_allowed: true` with `all_handled`, `coderabbit` has reviewed THE MERGING HEAD (read it at the
  provider, not from an exemption: PLAN-14 merged on `review_complete_after_handling` although CodeRabbit had not reviewed
  its head), the checks are green and no thread is open, the plan hands the pull request to the merge queue itself
  (`gh pr merge --squash`, the queue merges) and stops at `MERGED`. If CodeRabbit has not reviewed the head, the plan
  STOPS and reports it; it does not merge on an exemption. A comment the plan is not sure about (not 100 %) is NOT guessed:
  the plan stops there and reports it. The plan never touches `release.current-version`, never enables auto-merge any other
  way and never merges a second pull request.

## Claim Labels

- OBSERVED: the sites of deliverable 1 were read at `8c9e8d2` on 2026-12-06: `category-incident-reports.adoc:158-164`,
  `application-architecture.adoc` Shape (the ArchUnit sentence) and the "Libraries" row, `README.md:36-44`,
  `doc/README.adoc:6-10`; the lines named above are those of that read, and the plan reads the text, not the number.
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: sites read at 8c9e8d2: category-incident-reports.adoc:158-164, application-architecture.adoc Shape and Libraries row, README.md:36-44, doc/README.adoc:6-10
- OBSERVED: `doc/developer/test-impl-mapping.adoc` holds one row (`web-app/src/lib/` to `web-app/src/lib/`) and states that
  the rule is path-based (read 2026-12-06).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: doc/developer/test-impl-mapping.adoc holds one row web-app/src/lib/ to web-app/src/lib/ and states the rule is path-based
- OBSERVED: `doc/specification/testing.adoc` "Lanes" has the rows Unit, Web unit, Mock server, End-to-end, Integration and
  Benchmarks and no row for `web-e2e/unit`; `web-e2e/package.json` defines `test:unit` as `node --test "unit/**/*.test.js"`
  and runs it inside `lint` (read 2026-12-06).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: testing.adoc Lanes rows Unit, Web unit, Mock server, End-to-end, Integration, Benchmarks; no web-e2e/unit row; web-e2e/package.json:19-20 test:unit inside lint
- OBSERVED: the design skill `.claude/skills/audit-notary-design/SKILL.md` has `## 6. The screenshot-critique loop` (line 440)
  and `## 7. Verify` (line 483) (read 2026-12-06).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: audit-notary-design SKILL.md '## 6. The screenshot-critique loop' at line 440 and '## 7. Verify' at line 483
- HYPOTHESIS: the design skill does not already schedule the critique before the pull request or list the implicit
  behaviors of a replaced form — confirm/refute by reading `.claude/skills/audit-notary-design/SKILL.md` § 6 and § 7
  (verify-at-outline; the lessons-routing sweep did not read it).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: SKILL.md sections 6 and 7 read in full: section 6 says run the loop and look at every screen touched, names no schedule before the pull request and no list of implicit behaviors of a replaced form
- HYPOTHESIS: `doc/specification/testing.adoc` and `web-e2e/README.adoc` do not already state the four rules of cluster A or the
  budget rules of cluster C — confirm/refute by reading both files (verify-at-outline; the sweep did not read them).
  - verdict: corroborated | checked_at: 013b5e73f46312947a6f88c965ac229758ae0efd | by: quality-improvements/analyze | rescoped: n/a | evidence: git show 953509c:doc/specification/testing.adoc and :web-e2e/README.adoc carry none of the cluster A and C rules (grep for 'accessible name', 'transition matrix', 'FULL_LOAD_TIMEOUT' read 0 hits on the base); the leaf read both files
- HYPOTHESIS: `AGENTS.md` carries the sentence on external products at the place named and no sentence on code comments —
  confirm/refute at `AGENTS.md` § Project (verify-at-outline).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: AGENTS.md:21 carries the external-product sentence; no sentence in AGENTS.md mentions a code comment as a place the rule holds (grep comment: lines 95 and 99 only, about review comments)
- OBSERVED: `web-e2e/pom.xml:25-26` still names the ports 5173 and 7420 (PLAN-12 residue (e)); it is a build file, not
  documentation, and is NOT in this plan: it stays in the Watch.
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/handle-open | rescoped: n/a | evidence: web-e2e/pom.xml:25-26 comment reads 'the ports of web-e2e/tests/helpers/ports.js (5173 and 7420) apply'; a build file, not in this plan

## Expected Surface

- OBSERVED: `README.md`
- OBSERVED: `doc/README.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `doc/concepts/category-incident-reports.adoc`
- OBSERVED: `doc/developer/test-impl-mapping.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `AGENTS.md`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none in files. PLAN-13 (running) writes `doc/development/screenshot-critique.adoc` and appends to
  `doc/development/README.adoc`; this plan touches neither, so the two run side by side.
- Adjacent to: `web-e2e/pom.xml` (the stale port comment) and every source file of the PLAN-12 residue, which stay
  untouched; a plan that follows PLAN-13's findings may touch the design skill again, and then reads the lines this plan added.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-15-docs-consolidation.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
