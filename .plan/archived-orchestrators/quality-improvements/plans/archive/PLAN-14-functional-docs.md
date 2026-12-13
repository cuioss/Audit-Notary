# PLAN-14: The README and the functional concepts say what Audit Notary does; the technology lives in the architecture document

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-14-functional-docs.md` and is queued as one row file, `queue/PLAN-14.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-06): "the README combines functional (what it does) with technical input (git,
> quarkus native); focus at least the README on the functional aspect; one block about the git persistence and its
> reasoning is fine; the technical stuff belongs in a central architecture document; add the notion to load the
> documentation skills from plan-marshall; the plan merges itself after the CodeRabbit review is completely green".

## Objective

A reader of the root `README.md` learns WHAT Audit Notary does and for whom (the four kinds of document, the two ways
in, what a person gets out of it), with exactly one block on why Git is the persistence and what follows from it. The
technology (Quarkus, the native image, Java 25, the module and library names, the CI lanes) moves to ONE central
architecture document, which the README, the documentation index and the functional concepts link to. The documents
are written and reviewed with the plan-marshall documentation skills, and the repository's agent guidance says so, so
the next documentation change loads them as well.

## Deliverables

1. **The root `README.md` is functional.**
   - Keep: the title, the mascot, the badges, the licence section (unchanged), the documentation links.
   - Rewrite "What is it?", "How it works", "Project state" so they answer, in this order: the problem (security
     documentation in four places), what the application does (SAMM assessments, threat models, incident response
     reports, ISMS documents as one kind of versioned, reviewed, approved document with deadlines and links), who uses
     it and how (people in the web app, AI agents for a user through MCP; one rule set for both), and what is built
     and what follows, in words a security officer reads without a glossary.
   - One block, "Why Git", keeps the persistence and its reasoning: the documents live as versioned documents on the Git
     server the organisation already runs; no second database, no client clone; every change is a commit, so the
     history is the history of the Git server. Nothing else of the technology stays: no Quarkus, no native image, no Java
     version, no module, library or CI names, no build commands (the `Development` link carries them).
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation, pm-documents:ref-narrative-styles
   - Persona: documenter
2. **The central architecture document receives the technology, and nothing is lost.**
   - The central document is `doc/concepts/application-architecture.adoc` (the reasoning) with
     `doc/specification/architecture-and-modules.adoc` (the requirements); the outline confirms that and states it in
     both lead paragraphs. `application-architecture.adoc` gets one section, "Technology at a Glance", placed right
     after "Shape": the runtime (Quarkus, native image, Java 25), the web app (Svelte), the libraries it builds on
     (`git-document-repository`, Token Sheriff), the test lanes and the pointer to `doc/development/README.adoc` for
     the build. It states each item once and links to the section that owns it (Native Image, Testing, Libraries).
   - Every technical sentence removed from deliverables 1 and 3 appears there or is already stated in a section it
     links to; the moved text is checked statement by statement against the removed text (a list in the pull request body:
     removed statement, where it lives now). A statement that is unverifiable keeps its source or is dropped, per the
     "verify claims" rule of `CLAUDE.md`.
   - `doc/README.adoc`: its lead paragraph names the functional picture and points to the architecture concept for the
     technology; the reading order stays.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
3. **The functional concepts are reviewed against the same line.**
   - Population: `doc/concepts/audit-notary-overview.adoc`, `category-samm.adoc`, `category-threat-models.adoc`,
     `category-incident-reports.adoc`, `category-isms.adoc`, `staged-documents.adoc` and `service-catalog.adoc`. The
     technical concepts (`application-architecture`, `web-app`, `visual-design`, `authentication-and-identity`,
     `mcp-server`, `local-mcp-gateway`, `deployment`, `data-protection-and-repository-layout`, `brand`) and the module
     READMEs are NOT in scope: they are technical by purpose.
   - Per document: a sentence whose subject is the technology (a framework, a runtime, a build or test tool, a class or
     module name) moves to the architecture document or becomes a link; a sentence that says what a person can do stays.
     The overview's table "What the Application Builds On" keeps the parts and their role in one functional sentence each
     and links the row "Quarkus, native" to "Technology at a Glance". The outline lists, per document, what was moved, what
     was kept on purpose and why.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation, pm-documents:ref-narrative-styles
   - Persona: documenter
4. **The agent guidance loads the documentation skills.**
   - `AGENTS.md` (Conventions) gets one rule: documentation work (a change to `README.md`, `doc/`, a module `README.adoc`)
     loads the plan-marshall documentation skills first — `pm-documents:ref-documentation` (content quality, tone,
     organisation), `pm-documents:ref-asciidoc` (format, validation, link check) and `pm-documents:ref-narrative-styles`
     (the voice for the kind of page); functional pages say what the application does, technology goes to
     `doc/concepts/application-architecture.adoc`. `CLAUDE.md` imports `AGENTS.md`, so it needs no second line; the outline
     confirms that. No other line of `AGENTS.md` changes.
   - `doc/README.adoc` or `doc/development/README.adoc` gets the same rule in one sentence where documentation
     conventions are stated (the outline picks the place; no new page).
   - Done when: the rule is in `AGENTS.md`; the README states no technology name from the list of deliverable 1; every
     moved statement is accounted for; the AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new
     finding on the changed files; the `xref` anchors that point into `application-architecture.adoc` resolve.
   - Skills: pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- Documentation only: no source, no test, no workflow, no dependency, NOT `.github/project.yml`; the root `README.md` stays
  Markdown (owner's decision, `AGENTS.md`), everything else AsciiDoc.
- Load the documentation skills BEFORE the first edit: `pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter`. Page voice: the README is an
  engineering narrative for a security reader; the architecture section is reference.
- Every statement about an external product, standard or law keeps the source it was checked against; no new unverified
  statement. Functional claims are checked against the concepts and the specification, not invented.
- `README.md` keeps the badges, the mascot and the licence text byte for byte; the licence paragraph is not rewritten.
- One pull request, under 100 files (the plan changes about ten). Branch `chore/functional-docs`. The commit trailer is the
  one the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the operator's word of 2026-12-06 for THIS plan only):** the review bots stay on (no
  `skip-bot-review`). Every CodeRabbit comment is answered and resolved as `AGENTS.md` (Git Workflow, step 5) says; a
  review-body finding is disposed through the lane's `review-gate --disposition`. When `review-gate` answers
  `merge_allowed: true` with `all_handled`, `coderabbit` has reviewed the head, the checks are green and no thread is
  open, the plan hands the pull request to the merge queue itself (`gh pr merge --squash`, the queue merges) and stops
  at `MERGED`. A comment the plan is not sure about (not 100 %) is NOT guessed: the plan stops there and reports it. The
  plan never touches `release.current-version`, never enables auto-merge any other way and never merges a second pull
  request.

## Claim Labels

- OBSERVED: the root `README.md` states the stack in two places: line 31 ("runs as a Quarkus native application on Java 25")
  and lines 46-47 ("the Quarkus application … the native image runs against Keycloak in CI"); the rest is functional
  (read 2026-12-06 at `fad2563`).
  - verdict: contradicted | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/analyze | rescoped: yes | evidence: the premise 'the rest is functional' was too narrow: technology also stood in README.md lines 14-16, 28-31 and 36-37 at fad2563; the Done-when lists module, library and CI names and stayed consistent; the plan met it
- OBSERVED: `doc/concepts/application-architecture.adoc` exists with the sections Shape, Maven Modules, Libraries,
  Configuration, Run-Time State, One Instance, Native Image, Testing, Open Questions, Related; it has no "Technology at a
  Glance" section (read 2026-12-06).
- OBSERVED: `doc/README.adoc:10-11` names Quarkus, native and Java 25 in its lead paragraph;
  `doc/concepts/audit-notary-overview.adoc` names them in the table "What the Application Builds On" (read 2026-12-06).
- OBSERVED: `AGENTS.md` and `CLAUDE.md` name no documentation skill; `.plan/marshal.json` configures the `pm-documents` bundle
  for triage only (grep 2026-12-06).
- OBSERVED: no CI workflow checks AsciiDoc or links (grep of `.github/workflows/*.yml` for asciidoc, adoc, link-check, 2026-12-06),
  so the validation of deliverable 4 is the skill's, run by the plan.
- HYPOTHESIS: the functional concepts of deliverable 3 carry few technical sentences (the term count of Quarkus, native,
  Maven, Svelte, Vite, Playwright is 3 in the overview, 1 in each of the incident and ISMS concepts, 0 in the others) —
  confirm or refute by reading each file at outline; a refutation widens deliverable 3, it does not change the line.
- HYPOTHESIS: the skills `pm-documents:ref-documentation`, `ref-asciidoc` and `ref-narrative-styles` are loadable in the
  runbook lane and `ref-asciidoc` offers a validation and link-check workflow usable on `doc/` (verify-at-outline: load the
  skill and run its validation on one unchanged file first).

## Expected Surface

- OBSERVED: `README.md`
- OBSERVED: `doc/README.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `doc/concepts/audit-notary-overview.adoc`
- HYPOTHESIS: `doc/concepts/category-samm.adoc`, `doc/concepts/category-threat-models.adoc`, `doc/concepts/category-incident-reports.adoc`, `doc/concepts/category-isms.adoc`, `doc/concepts/staged-documents.adoc`, `doc/concepts/service-catalog.adoc` (each only where the read finds a technical sentence; verify-at-outline)
- OBSERVED: `AGENTS.md` [append]
- HYPOTHESIS: `doc/development/README.adoc` [append] (only if the outline places the documentation rule there)
- HYPOTHESIS: `doc/specification/architecture-and-modules.adoc` (only the lead paragraph, if the outline names the central document there)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-12 touches `doc/specification/web-app.adoc` or the design skill's kit table and `web-e2e/README.adoc`; this plan touches neither. No shared file.
- Adjacent to: `doc/concepts/web-app.adoc`, `visual-design.adoc` and the module READMEs, which stay technical and untouched.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-14-functional-docs.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
