# PLAN-16: SAMM tailoring — an installation leaves out business functions and security practices; the concept, the scoring rule and the provisional requests

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-16-samm-tailoring-concept.md` and is queued as one row file, `queue/PLAN-16.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09): "SAMM consists of a number of modules and practices. Not every organization needs the
full-blown catalogue. So we need a way to disable certain modules and / or practices (the actual questions)." And,
clarifying: "modules, e.g. Governance, Design, Practices: like Threat Assessment or Architecture Assessment. Use the
proper names here." The owner's "modules" of SAMM are its *business functions* and the "practices" its *security
practices*. SAMM v2.2.0's five business functions are Governance, Design, Implementation, Verification and Operations; its 15
security practices are Strategy and Metrics, Policy and Compliance, Education and Guidance (Governance); Threat
Assessment, Security Requirements, Secure Architecture (Design); Secure Build, Secure Deployment, Defect Management
(Implementation); Architecture Assessment, Requirements-driven Testing, Security Testing (Verification); Incident
Management, Environment Management, Operational Management (Operations) — read from
`web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.json` on 2026-12-09.

SAMM's own parts keep SAMM's proper names (PLAN-15: business function,
practice, stream, question), and *module* names only Audit Notary's modules.

**Settled by the owner** (`epic.md` § Decisions (k)): an installation can leave out business functions (e.g.
Operations) and security practices (e.g. Threat Assessment, Architecture Assessment) of the SAMM model. The tailoring is
structure of the SAMM module in the configuration (decision (i); its repository is PLAN-18's); a left-out part is neither shown nor
asked. **Two levels to start with** (owner, 2026-12-09: "We start with enabling / disabling 2 levels: leave out the
individual question"): business function and security practice. A single question or stream is not tailorable in this
step; the concept lists it as a deferred extension. A security practice in use is asked in full, so its score stays
exactly the toolbox's.

**The scoring rule** (decision (k), settled by the owner on 2026-12-09: "Model as proposed"). It concerns only the
business function and overall scores, which average security practices:

- the toolbox formula of AUN-SAMM-5 stays unchanged; a left-out security practice counts as *not performed*
  (0.0), the SAMM core team's advice for work an organisation chooses not to do (SAMM blog, 2023-02-28, "The Not
  Applicable Question"), with a target of 0, the core team's way of marking what does not matter (SAMM blog,
  2025-01-21, "Percent to Target and Progress to Date"); beside each business function and overall score the views
  show the maximum achievable under the tailoring, as the 2023 post recommends;
- rejected: the business function and overall scores average only the security practices in use; the SAMM core
  team says changed scores no longer compare with other assessments or the benchmark (2023 post);
- either way every assessment records the tailoring it was taken with, as it records its model version.

**Settled in the owner's spec review** (`epic.md` § Decisions, 2026-12-09, decision (s)):

- one tailoring per installation; a scope does not tailor further (a deferred extension, beside single streams and
  questions);
- the tailoring is **live** for an open assessment: it follows the current tailoring. Answers already saved for a
  security practice that is then left out stay in the file, hidden and counted as not performed (0), and come back
  when the practice is switched on again; a practice switched on during an open assessment shows its questions
  unanswered, and they count 0 like any unanswered question (AUN-SAMM-5: "an unanswered question counts 0";
  AUN-SAMM-4 asks no completeness before a release, and this plan adds none);
- the tailoring an assessment records is the one in force when it is released, and a released assessment keeps it;
- the comparison and the trend compare two assessments with different tailorings on the same scale and show a notice
  that names the security practices whose tailoring differs; they do not refuse.

Today the application asks every question: the concept says "the application accepts only the answers of the model's
answer sets, which contain no not-applicable answer" (`doc/concepts/category-samm.adoc:78-82`), and the use cases
"No not-applicable answer" (`doc/use-cases/04-samm.adoc:116`). Tailoring is not an answer, so both statements stay; the
pages say how the two relate.

This plan writes the concept, DOCUMENTS ONLY. Its implementation plans (the mock and the requests, the settings editor,
the assessment form, the scores and the reports) are cut from it once the owner has reviewed its pull request.

## Deliverables

1. **The concept of tailoring** (`doc/concepts/category-samm.adoc`, a section *Tailoring*):
   - **What can be left out:** a business function (e.g. Operations) or a security practice (e.g. Architecture
     Assessment), the owner's two levels. The section names SAMM's parts by their proper names throughout, read from
     the pinned model: the five business functions and the 15 security practices. Leaving out a single stream or
     question is listed as a deferred extension, with the SAMM core team's caution about leaving out earlier
     activities of a stream (2023 post) noted for it.
   - **What leaving out means:** the part is not shown and not asked, in the assessment form, the scope's targets and
     every report.
   - **What it does not mean:** no answer changes; the answer sets keep no not-applicable answer.
   - **One tailoring per installation**, as part of the SAMM module's complete configuration (decision (m), in the
     layout PLAN-03 shows): when SAMM is switched on the file lists every business function and security practice
     of the pinned model, with its readable name beside its id, all in use. An administrator leaves a part
     out by removing it or marking it off, in the editor or in the file (PLAN-15's removal rule); the application's
     next write lists it again, marked off.
     A scope does not tailor further (decision (s)); per-scope tailoring is listed as a deferred extension.
   - **The tailoring in SAMM's configuration view** (decision (n); the views are PLAN-17's since the split (r)): the
     content of the view's tailoring section — the five business functions with their security practices, each with a
     switch, and what the view says about the scores (the maximum achievable) and about open assessments (they follow
     the change, decision (s)). Stated here in words; PLAN-17 draws it in SAMM's configuration view.
   - **The tailoring per model version:** a tailoring names the ids of one pinned model version (`samm.yaml`). The
     concept says what happens to it when a model version is added.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-narrative-styles, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The scoring rule and the assessment's record** (`doc/specification/category-samm.adoc`):
   - AUN-SAMM-5 states the rule of decision (k) with its sources: security practices in use scored exactly as today;
     a left-out security practice counts as not performed (0.0) with a target of 0 in the business function and
     overall averages; the *maximum achievable* under the tailoring beside each business function and overall score.
   - A new AUN-SAMM requirement (next free number): an open assessment follows the current tailoring (answers of a
     practice left out are kept, hidden and counted 0; the questions of a practice switched on start unanswered and count 0
     like any unanswered question); an
     assessment records the tailoring in force at its release in its header, and a released assessment keeps it
     (decision (s)).
   - AUN-SAMM's comparison and trend requirements: two assessments with different tailorings are compared, with a
     notice naming the security practices whose tailoring differs (decision (s)); `MODEL_VERSIONS_DIFFER` is unchanged.
   - The concept decides, marked provisional for the owner:
     - how the targets of left-out security practices are written (0, per the 2025 post) and what the gap list and
       the ISMS bridge do with them.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The use cases** (`doc/use-cases/04-samm.adoc`): a use case for tailoring the model (who does it, with which
   right, and that it is a configuration change: AUN-CONF-5), and the effect on the existing use cases. "No
   not-applicable answer" stays and names tailoring as the way to leave a part out.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **The provisional requests** (`doc/specification/rest-api.adoc`): rows marked `PROVISIONAL` for reading and saving
   the tailoring (or the place in the configuration requests where it is saved), the tailoring in the assessment's
   header, and the maximum achievable in the score responses (the scope sheet, the comparison, `GET
   /api/v1/reports/samm-trend`). Every decision the concept makes provisionally is recorded in the register's _Open
   Questions_ with its number, as the SAMM completion did.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
5. **The implementation order:** a short list, at the end of the concept section, of the implementation plans the
   orchestrator cuts after the owner's review (mock first, then the screens; at most 100 files per pull request).
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`).
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions (i), (k), (l), (m), (n), the spec review's
  (o), (r) and (s), and the third review's (ab)); the scoring rule of (k) and the live tailoring of (s) are
  settled. The tailoring names the ids of the read-only original (decision (ab)), so it holds for every translation
  of that model version; the tailoring is edited in SAMM's configuration view (decision (n), PLAN-17) or in its file.
- **The terms are PLAN-15's**, and the module-settings format is PLAN-03's; this plan adds neither.
- Every statement about OWASP SAMM cites the page it was read at. The plan re-reads both SAMM blog posts at its start
  and the SAMM toolbox's scoring (the sources of AUN-SAMM-5); a statement the pages do not support is dropped.
- At most 100 files in the pull request (the plan changes about 5). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- `category-samm.adoc` (concept) has the section *Tailoring* with every point of deliverable 1, and the paragraph on
  scores says how tailoring and the missing not-applicable answer relate.
- AUN-SAMM-5 states the scoring rule of decision (k) with its sources and the maximum achievable; the new
  requirement for the assessment's record exists; each provisional decision of deliverable 2 is in the register.
- `04-samm.adoc` has the tailoring use case; the PROVISIONAL rows of deliverable 4 exist.
- The implementation order is in the concept.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: the SAMM concept says the application "accepts only the answers of the model's answer sets, which contain
  no not-applicable answer", citing the SAMM blog of 2023-02-28 (`doc/concepts/category-samm.adoc:78-82`, read at
  `790da05`).
  - verdict: corroborated | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: doc/concepts/category-samm.adoc:78-82 holds the quoted sentence and cites SAMM blog 2023-02-28
- OBSERVED: AUN-SAMM-5 computes scores as the toolbox does: a stream score as the sum of its answers, a practice score
  as the average of its streams, business function and overall scores as averages, without rounding
  (`doc/specification/category-samm.adoc:87-100`, read at `790da05`).
  - verdict: corroborated | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: AUN-SAMM-5 at category-samm.adoc:87-93 (moved from 87-100 end ~:101): stream score sum; practice average of streams; function and overall averages; no rounding
- OBSERVED (2026-12-09, owaspsamm.org): the post "The Not Applicable Question" (2023-02-28) scores work the
  organisation chooses not to do as "not performed" (0.0), recommends reporting against a "maximum achievable score"
  (its example 2.50 of 3.00), and says changed scoring makes benchmark comparisons invalid; it does not discuss leaving
  out whole practices or business functions.
  - verdict: unverifiable | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: web fact (owaspsamm.org blog) not checkable by reading
- OBSERVED (2026-12-09, owaspsamm.org): the post "Percent to Target and Progress to Date" (2025-01-21) handles a stream
  that does not matter through "a low or even zero target score", and offers no exclusion mechanism.
  - verdict: unverifiable | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: web fact (owaspsamm.org blog) not checkable by reading
- OBSERVED (2026-12-09, `samm-model-v2.2.0.json`): five business functions with three security practices each, two
  streams per practice.
  - verdict: corroborated | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: samm-model-v2.2.0.json: 5 functions with 3 practices each and 2 streams per practice
- HYPOTHESIS: the SAMM model v2.2.0 has 5 business functions, 15 security practices, 2 streams per security practice and 3 levels, one
  question per activity, 90 in all (`category-samm.adoc:78-79`) — the concept re-reads the model file.
  - verdict: corroborated | checked_at: fb315d6 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: model json gives 5 functions; 15 practices; 2 streams each; 3 questions per stream = 90; stated in doc/concepts/category-samm.adoc:77-79 (not specification/category-samm.adoc:78-79 which is AUN-SAMM-4)

## Expected Surface

- OBSERVED: `doc/concepts/category-samm.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/use-cases/04-samm.adoc`
- OBSERVED: `doc/specification/rest-api.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-03
- Adjacent to: PLAN-17 (the administration views) runs after this plan and draws the tailoring section this plan
  states in SAMM's configuration view.
- Overlaps with: PLAN-14 (`doc/specification/category-samm.adoc`, `rest-api.adoc`); PLAN-14 runs earlier in the
  chain, and this plan does not change how the model's language is chosen.
- Adjacent to: PLAN-15 (the terms and the principle "hidden is not computed; left out is declared"; cited) and PLAN-03
  (the module-settings format this plan writes the tailoring in; it runs after it).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-16-samm-tailoring-concept.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
