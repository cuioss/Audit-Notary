# PLAN-24: Incident report leftovers — the rule, the design skill and the mock agree with the report in the content language

epic: ui-extensibility
workstream: WS-08

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-24-incident-report-leftovers.md` and is queued as one row file, `queue/PLAN-24.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

PLAN-19 (#173, merged as `c3741ff0`) generates the incident report in the content language. Its three-layer read
(landings/PLAN-19.md) found no functional defect, five places where a document, the design skill or the mock does not
yet agree with what the plan built, and a verification the lane named and did not do. This plan closes them. It changes no decision: the content language (decision (t)),
the recorded language of a report (decision (af)) and the 9 German reports the operator chose at the outline stay as
they are.

## Deliverables

1. **The rule is complete in the specification and the concept.**
   - `doc/specification/category-incident-reports.adoc` (AUN-IR-1) says the language "must be recorded with the incident at
     the first generation of its report" and names no act and no request that records it. `GET .../report` is a read-only
     preview. The requirement names the act that records the language (the first generation of a report, as the owner's
     decision (af) states it), says what `language` answers for a draft whose report was never generated and for `?at=` a
     revision from before the recording, and puts into the register of open points each of the three that decision (af)
     does not answer, as a question for the owner, not as a rule invented here.
   - The same requirement lists the raw values the report still shows until PLAN-06 lands (state, severity, the ids of the
     classification, the kinds of an action, channels, role references). The list is completed against the fixtures
     (verify-at-outline): the category of the root cause (`software-defect`, `third-party`), the levels of the protection
     need, the references `service:<id>` and `isms-register:risk/<id>`, and the names of recipients.
   - `doc/concepts/category-incident-reports.adoc` and `doc/concepts/visual-design.adoc` say that a passage a user wrote
     inside a section keeps the language it was written in and is read with the language of the report: the preview cannot
     mark it, because no request of the contract states the language of a user text and the sanitizer removes an inner
     `lang`. The sentence cites WCAG 2.2 SC 3.1.2 (_Language of Parts_), the page it was read at.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The design skill says what the preview does.** `.claude/skills/audit-notary-design/SKILL.md` section 2 (the line that
   describes the report preview as "in English") and section 4 (the rule that "the report preview of an incident is English
   in both interfaces") say that the preview names the report's language, every section carries it as its `lang`, and the
   interface note inside a section carries the interface's `lang` (`AsciiDocView`'s `noteLang`). No other place of the
   repository says the report is English.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The mock and its test follow the rule.**
   - The risk prefill of `GET /api/v1/isms/risks/draft` answers its title and description in the content language of the
     scenario state, as `doc/specification/rest-api.adoc` (the prefill bullet and its example) says; today
     `RiskDraft.java` writes English text in every state. A German term the plan is unsure of is listed for the owner,
     and the `web-mock/README.adoc` row of the request says how the mock answers.
   - `IncidentReportLanguagesTest` checks the base-to-German direction too: every English base report that a route names
     has its German twin and every one that has none is named in the test, and the nine German routes of
     `content-language-de` are compared with their base routes in `status` and `requires`, so that a change of a base route
     fails the test instead of leaving the German route behind. The constant `INCIDENTS = 9` is derived from the routes,
     not mirrored.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
   - Verify-first: the plan reads how `RiskDraft` learns the language of the state and states it; if the state does not
     reach the handler, the plan says what it needs and stops at the owner's word rather than widening the scenario engine.
4. The verification PLAN-19 left open: the preview in both content languages, its screenshot critique and the base-fails run
   - Skills: pm-dev-frontend:jest-testing, pm-dev-frontend:javascript
   - Persona: module-tester

## Standing Constraints

- No dependency. At most 100 files in the pull request (the plan changes about 12). Builds through the registered build
  server. The pages state the current design only: no sentence about how a rule changed.
- **Design skill first** (`/audit-notary-design`) before any `.svelte` edit; deliverable 4 may edit `ReportPreview.svelte` or
  `AsciiDocView.svelte` when its screenshot critique finds a defect, and a fix goes through the skill's rules and checklist.
- Every statement about a law, a standard or an authority's form cites the page it was read at.
- A row of `rest-api.adoc` changes BEFORE the mock that uses it.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on, and the merge condition is the one
  `AGENTS.md` states at the time of the pull request.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION; the gate
  reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- AUN-IR-1 names the act that records the report's language and the open points for the draft and the `?at=` case are in the
  register; the list of raw values matches the fixtures; the concept and `visual-design.adoc` state the limit for user text
  with its reason and its source.
- A search of `.claude/skills/audit-notary-design/SKILL.md` for `English` finds no sentence that says the incident report
  preview is English; the design skill names the report's language and the interface note's own `lang`.
- With the scenario state `content-language-de`, the risk prefill of the mock is German; with the base state, English; the
  test of the handler states both.
- `IncidentReportLanguagesTest` fails when a base route's `requires` is changed and its German route is not, and when a base
  report has no twin that the test does not name; the web-mock tests pass at the head.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; The incident report preview is captured against the scenario mock with the content language English and with German, in each of the two interface languages, at the widths the design skill's checklist names, and the screenshots are in the pull request. The screenshot critique of the design skill (`/audit-notary-design`) is run on those captures, its findings are fixed or named in the pull request, and the interface note of a section that cannot be rendered is captured with an English interface over a German report and carries the interface's `lang`. The language tests of the preview (the four cases over the sections and the note case in `sheet.test.ts`) are run once against the sources of the commit before #173 (`c39b7c6d`) in a throwaway worktree and fail there, and run at the plan's head and pass; both results are in the pull request, and the worktree is not committed.

## Claim Labels

- OBSERVED: AUN-IR-1 says the language "must be recorded with the incident at the first generation of its report"
  (`doc/specification/category-incident-reports.adoc:24-26`) and names no act that records it — read at `c3741ff0`.
- OBSERVED: the design skill says in section 2 that the report preview is "in English" (`.claude/skills/audit-notary-design/SKILL.md:152`)
  and in section 4 that "the report preview of an incident is English in both interfaces" (`:434`) — read at `c3741ff0`.
- OBSERVED: `RiskDraft.java:171-172` writes the title and the description of the prefill in English text, while
  `doc/specification/rest-api.adoc:5529` says the prefill is "written by the server in the content language" — read at
  `c3741ff0`.
- OBSERVED: `IncidentReportLanguagesTest` checks members, sections and headings from each German fixture back to its English
  twin only (`:257`), declares `INCIDENTS = 9` (`:73`), and the route check (`:350-362`) compares the body files of the
  German routes, not their `status` and `requires`; the nine German routes copy both from the base routes in
  `web-mock/src/main/resources/scenarios/workshop.json` — read at `c3741ff0`.
- HYPOTHESIS: the fixtures show more raw values than the list at `doc/specification/category-incident-reports.adoc:29-33`:
  the levels of the protection need (`very-high`, `normal`), `service:<id>`, `isms-register:risk/R-004` and recipient names
  — confirm or refute at the fixtures in `web-mock/src/main/resources/scenarios/data/` (verify-at-outline).
- HYPOTHESIS: the preview cannot mark a passage a user wrote because the sanitizer strips an inner `lang` and no request
  states the language of a user text (the lane's account) — confirm or refute at `web-app/src/lib/forms/AsciiDocView.svelte`
  and `doc/specification/rest-api.adoc` (verify-at-outline).

## Expected Surface

- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/concepts/category-incident-reports.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `doc/specification/rest-api.adoc` [append]
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`
- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/RiskDraft.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/RiskDraftTest.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java`
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `web-app/src/lib/views/incidents/ReportPreview.svelte`
- OBSERVED: `web-app/src/lib/forms/AsciiDocView.svelte`
- OBSERVED: `web-app/src/lib/views/incidents/sheet.test.ts`

## Dependencies and Sequencing

- Depends on: PLAN-19
- Overlaps with: PLAN-06 (the incident module's value labels, which also touch the raw-value list in
  `doc/specification/category-incident-reports.adoc`; the gate decides), PLAN-07 and PLAN-08 (append to `rest-api.adoc`
  and `web-mock/README.adoc`), PLAN-17 and PLAN-21 (`rest-api.adoc`).
- Adjacent to: PLAN-22 (the no-change-history sweep), which runs after this plan and sweeps the pages it changes.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-24-incident-report-leftovers.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
