# PLAN-10: The incident report preview renders its tables — and every rendered AsciiDoc source is checked

epic: ui-extensibility
workstream: WS-06

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-10-asciidoc-preview-tables.md` and is queued as one row file, `queue/PLAN-10.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08, with a screenshot of an incident's report section): "the report preview renders wrongly
(adoc source-code). Analyze and fix and find similar issues." The screenshot shows the sections _Summary_ and
_Deadlines_ of "Phishing mail with a forged payment link" with `[cols="1,3"]`, `|===` and `|State |draft` as text.

**Cause, read by the orchestrator at `9a4ceb5`.** `views/incidents/ReportPreview.svelte` splits the report's AsciiDoc
into sections (`incidents/report.ts:29`) and has the server render each one (`POST /api/v1/render/asciidoc`,
`api/client.ts:621-623`). In the web mock that request is the built-in handler `render-asciidoc`
(`web-mock/src/main/java/de/cuioss/notary/audit/mock/scenario/Handler.java:25`), whose renderer
`runtime/AsciiDocPreview.java` is "deliberately tiny": headings, `* ` lists, paragraphs and three inline marks; every
other block becomes a paragraph with `<br>` between its lines. Tables are not among them, so a table's source is drawn
as text. The app's allow-list already keeps tables (`forms/sanitize.ts`, `table`, `thead`, `td` among `ELEMENTS`, lines
28-61), so the defect sits in the mock. All 14 incident report fixtures carry tables (`|===`), and other fixtures use
constructs the renderer does not know either (`link:` in the Due fixtures, ordered lists in the test-note documents).

After this plan the mock renders every AsciiDoc construct its own fixtures and the app's templates use, tables first;
tests written first pin it; and every place the app shows rendered AsciiDoc is checked for the same defect.

## Deliverables

1. **Red: the renderer's tests.** `AsciiDocPreviewTest` gains failing cases: a table with `[cols]`, a header row and
   cells (the exact shape of the incident report's _Summary_ and _Deadlines_ sections), and every further construct the
   survey of deliverable 3 finds. Plus a test over the fixtures: every incident report fixture, rendered section by
   section as `ReportPreview` does, contains no `|===` and no `[cols=` in its output. Both fail at `9a4ceb5`.
   - Skills: pm-dev-java:junit-core
   - Persona: module-tester
2. **Green: tables and the missing constructs in the mock renderer.** `AsciiDocPreview` renders a table block
   (`[cols="…"]` attribute line, `|===` delimiters, cells split on `|`, the first row as `thead` when the table is
   written with a header row as AsciiDoc defines it — the plan cites the Asciidoctor documentation it read on tables and
   header rows) and the constructs the survey finds, still escaping the whole source first (its XSS guarantee and the
   tests of `render-asciidoc-hostile.json` hold). The renderer stays a mock: what it does not support is listed in its
   Javadoc, and nothing the fixtures use is left on that list.
   - Skills: pm-dev-java:java-core, pm-dev-java:junit-core
   - Persona: implementer
3. **The survey: every rendered AsciiDoc source.** Every place the app shows server-rendered AsciiDoc —
   `ReportPreview.svelte`, `forms/AsciiDocView.svelte` and `AsciiDocField.svelte` (every `gdr-asciidoc` field),
   `forms/RenderedHtml.svelte` and `ReadValue.svelte`, `views/categories/OutputPreview.svelte` (a document type's
   template output), `views/threats/RecipeWizardSheet.svelte`, `views/samm/PracticeSheet.svelte` — and every source the
   mock feeds them (fixtures, scenario rows with `body_file`, the categories' templates) is listed with the constructs it
   uses; each construct is rendered or named as unsupported with the reason. Where a view draws a rendered element
   without styles (a table without the kit's table look, for example), the plan fixes the view's styles through the
   design skill. A one-line check in the end-to-end suite opens one incident report preview and asserts a table is
   drawn (it fails at `9a4ceb5`).
   - Skills: pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
4. **Documentation.** `web-mock/README.adoc` (what the built-in renderer supports), the Javadoc of `AsciiDocPreview`,
   and `doc/specification/testing.adoc` if the fixture test is a rule worth stating (every rendered fixture renders
   without AsciiDoc source in its output).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **Test first.** Deliverable 1 and the end-to-end check are committed and shown red before the fix; the pull request
  shows both runs.
- The renderer escapes the whole source before it builds markup, as today; no construct is rendered by passing source
  through. The app's allow-list (`forms/sanitize.ts`) is not widened unless a construct needs it, and then with tests in
  `sanitize.test.ts` against the mutation-XSS cases.
- Every statement about AsciiDoc cites the Asciidoctor documentation page it was read at (tables, header rows, the
  other constructs).
- **Design skill** (`/audit-notary-design`) before any `.svelte` or stylesheet edit; the screenshot critique runs for
  the report preview in both themes and both languages.
- Out of scope: the report's English text and its raw values (`security-incident`, `very-high`) — the report is English
  by the owner's earlier decision, and the values are WS-02's subject; the plan names them in the pull request if seen.
- No dependency (no AsciiDoc library in the mock without the owner's approval). At most 100 files. Builds through the
  registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The renderer tests and the fixture test fail at `9a4ceb5` and pass at the head; the end-to-end check fails at
  `9a4ceb5` and passes at the head.
- The incident report preview of "Phishing mail with a forged payment link" shows its _Summary_ and _Deadlines_ as
  tables (end-to-end check, and a screenshot in the pull request).
- The survey table is in the pull request: every rendering place, every source, every construct and its outcome.
- The hostile-source tests and `sanitize.test.ts` hold at the head.
- The web-mock tests, `npm run lint`, `npm run check`, `npx vitest run --coverage` (thresholds) and the declared
  end-to-end subset pass; the sweeps are left to CI after the merge, and the pull request says so.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `AsciiDocPreview.java:18-30` documents its supported constructs (blank-line blocks, `* ` lists, headings
  `==` to `======`, paragraphs, `*x*`, `_x_`, `` `x` ``); it has no table handling (read at `9a4ceb5`).
- OBSERVED: the allow-list of `forms/sanitize.ts` holds `table`, `thead` and `td` (lines 54-61).
- OBSERVED: 14 fixtures under `web-mock/src/main/resources/scenarios/data/` hold `|===`, all of them incident reports;
  three Due fixtures hold `link:`; four test-note documents hold ordered lists (`. `) — a pattern search at `9a4ceb5`.
- HYPOTHESIS: the delivered and custom category templates of the mock produce further constructs through
  `OutputPreview` — confirm at the category fixtures (verify-at-outline).
- Verify-first clause: the plan re-reads the renderer and the fixtures at its base; constructs added since are part of
  the survey.

## Expected Surface

- OBSERVED: `web-mock/src/main/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreview.java`
- OBSERVED: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/AsciiDocPreviewTest.java`
- HYPOTHESIS: `web-mock/src/test/java/de/cuioss/notary/audit/mock/runtime/RenderedFixturesTest.java` (verify-at-outline: new file; the name is the plan's)
- OBSERVED: `web-app/src/lib/views/incidents/ReportPreview.svelte`
- HYPOTHESIS: `web-app/src/lib/forms/AsciiDocView.svelte`, `web-app/src/lib/forms/RenderedHtml.svelte` (verify-at-outline: only for styles of rendered tables)
- HYPOTHESIS: `web-app/src/lib/forms/sanitize.ts`, `web-app/src/lib/forms/sanitize.test.ts` (verify-at-outline: only if a construct needs the allow-list)
- OBSERVED: `web-e2e/tests/incidents.spec.js` [append]
- OBSERVED: `web-mock/README.adoc`
- OBSERVED: `doc/specification/testing.adoc` [append]

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-09 (`web-mock/README.adoc`, `doc/specification/testing.adoc`) — one shared file at most per
  side; the gate decides.
- Adjacent to: WS-02 (raw values in the report), the incident report's language (owner's decision: English).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-10-asciidoc-preview-tables.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
