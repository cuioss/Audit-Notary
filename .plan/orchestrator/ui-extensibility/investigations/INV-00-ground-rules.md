# INV-00: Ground rules for the three architecture investigations

Read this file first. It binds INV-01, INV-02 and INV-03. Each of them is a research and design task whose product is
ONE result document. None of them is an implementation, a plan-marshall plan or a runbook run.

Staged by the plan orchestrator of the epic `ui-extensibility` on 2026-12-21, at the request of the operator. The results
are the input of the next orchestrator session, which uses them to amend or add staged plans.

## What you do and do not do

- You READ code and documents, you THINK, and you WRITE exactly one file: your result document (path in your prompt).
- You change no product code, no `doc/` page, no `pom.xml`, no `package.json`, no `.github/` file.
- You create no branch, no commit, no pull request, no worktree. Never `git stash`.
- The other repositories are read-only reference: `/Users/oliver/git/pm-mcp-core`, `/Users/oliver/git/pm-mcp-clients`,
  `/Users/oliver/git/git-document-repository` (the library that owns `workflow.yaml`, `category.yaml`, `kinds.yaml`),
  `/Users/oliver/git/TokenSheriff`, `/Users/oliver/git/plan-marshall-documentation`.
- Temporary files go to `.plan/temp/`. Results go to `.plan/temp/ui-extensibility-research/` of the checkout
  `/Users/oliver/git/Audit-Notary` (create the directory if it is missing).
- The Sonar and JetBrains MCP servers are unavailable; do not use them. Run no build unless you need a number only a
  build gives (then through Maven as `CLAUDE.md` states, never `javac`).
- Do not ask the operator questions while you work. Where something is unclear, state the assumption in the result and
  go on. Open decisions belong in the result's section 9.

## Method

1. Start with `git rev-parse --short HEAD` in `/Users/oliver/git/Audit-Notary` and state it in the result. Everything
   you cite is read at that state.
2. The documentation describes the TARGET design and says in many places "nothing of it is built yet" (ADR-0007,
   ADR-0008, ADR-0009). Separate in every finding what the CODE does today from what the SPECIFICATION says it will do.
   A claim about the code cites `file:line`; a claim about the specification cites the page and section.
3. A claim about an external product, standard or library (Keycloak, OAuth, RFCs, Svelte, the sibling repositories) is
   verified against its documentation or source and cites it, or is marked UNVERIFIED. This is a rule of the repository
   (`AGENTS.md`).
4. Use the vocabulary of `doc/concepts/terms.adoc` (module, document category, document type, module setting) and none of
   the words it retires.
5. Read the history of decisions before you propose against it: `doc/adr/0007`, `0008`, `0009`,
   `doc/concepts/configurable-content.adoc`, `doc/concepts/choices-and-catalogs.adoc` (section "The Display Descriptor"),
   and grep (do not read whole; it is 200 KB) the epic narrative
   `/Users/oliver/git/Audit-Notary/.plan/local/worktrees/_orchestrator/.plan/orchestrator/ui-extensibility/epic.md`
   for the owner's lettered decisions on your subject. A recommendation that reverses an owner decision says so openly
   and names the decision.

## Do not over-engineer (the operator's explicit demand)

- Recommend the SMALLEST mechanism that serves a need that exists in this repository today or is specified. For every
  element you recommend, name the concrete current case that needs it (a document type, a view, a transition, a test).
- An element justified only by a hypothetical future case goes to section 6, "Deliberately not doing", with the trigger
  that would change your mind.
- At most three options per question; one of them is always "leave as is", with its real cost stated.
- Prefer extending a structure that already exists (the display descriptor, `category.yaml`, `kinds.yaml`,
  `workflow.yaml`, `rights`) over a new file or a new layer.
- Never recommend a new dependency, a new module or a new repository as a decision. Describe it as an OWNER DECISION in
  section 9 with its cost (`AGENTS.md`: never add a dependency without the owner's approval).
- A sketch (YAML, a TypeScript interface, a Java signature) illustrates the shape and is as short as it can be. You
  implement nothing.

## Work in flight: do not disturb it

The epic's plans PLAN-06 (choices from catalogs) and PLAN-21 (proposals) are RUNNING in their own branches; PLAN-07,
PLAN-08 and PLAN-22 are staged. Their specs are in
`/Users/oliver/git/Audit-Notary/.plan/local/worktrees/_orchestrator/.plan/orchestrator/ui-extensibility/plans/`.
Read them. Never recommend stopping or reworking a running plan. Where a result touches a surface they declare, say which
plan, which file, and whether the effect is "none", "amend the spec before it starts" (staged only), "a later plan
changes it" or "collision to resolve".

## Result document: mandatory structure

A Markdown file, at most about 450 lines, with these numbered sections in this order:

1. **Question as understood**: your reading of the question and its boundary, including any reading you chose among
   several.
2. **Evidence base**: the commit, the files and pages read, the counts you took and how.
3. **Findings**: what is true today, split into BUILT and SPECIFIED, each with its citation.
4. **Options**: at most three, each with what it changes, what it costs and what it forecloses.
5. **Recommendation**: the smallest sufficient option, with the short sketch.
6. **Deliberately not doing**: each item with the trigger that would change it.
7. **Impact on the plans**: a table, one row per plan PLAN-06, -07, -08, -21, -22 and per area you propose to change:
   plan or area / effect (`none`, `amend spec`, `later plan`, `collision`) / what changes.
8. **Proposed follow-up plans**: title, at most six deliverables, the surface (files or areas) each touches, the
   dependency order, a size estimate (files). The orchestrator stages them; you do not.
9. **Owner decisions needed**: lettered (A, B, C, ...). Each is a question the owner can answer in one word, with the
   options and your recommended default.
10. **Notes for the other two investigations**: what INV-01, INV-02 and INV-03 must know of each other's subject. The
    three run in parallel; assume the others' results are not available and state what you assumed.

End your session with a chat message of at most ten lines: the path of the result and the recommendation in one
paragraph.
