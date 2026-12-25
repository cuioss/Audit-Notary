# INV-01: How close are modules and document categories, can a component contribute its views, and what is a shared UI library?

Read `INV-00-ground-rules.md` in this directory first; it binds this task.

Result file: `/Users/oliver/git/Audit-Notary/.plan/temp/ui-extensibility-research/RESULT-INV-01.md`

## Background

The application has two kinds of content element (`doc/adr/0009`, `doc/concepts/configurable-content.adoc`, sections
"Three Kinds of Rail Item" and "Module and Document Category"):

- a MODULE (SAMM, threat models, incident reports, ISMS): code delivered by a release (server requests and evaluations,
  scenario-mock answers, a web view) plus structure (switch, parts, settings);
- a DOCUMENT CATEGORY: only configuration (`category.yaml`, `kinds.yaml`, `schema.json`, `workflow.yaml`,
  `template.adoc`), shown by the one generic documents view.

The operator asks how close together the two are implemented, and whether that is high reuse or in fact two separate
ways, for the server AND for the UI. The operator asks whether a component (a module) can provide UI specifics such
as views, instead of the web app hard-coding every module. A third part of the question comes from the operator's
newest remark: `/Users/oliver/git/pm-mcp-clients/pm-web-app` creates a similar-looking UI, so consider what can be
generalised or extracted into a separate library or repository.

## Part A: the reuse inside Audit Notary (measure, do not guess)

1. **Inventory with numbers.** For each of the four modules and for the generic documents view, list what is shared
   and what is its own. Web app: `web-app/src/lib/documents/*` (controller, fields, diff, history, stage lock, save
   label, leave guard), `web-app/src/lib/components/*` (Sheet, StageTabs, ReleaseSeal, HistoryList, GridTable,
   FieldFrame ...), `web-app/src/lib/views/{documents,samm,threats,isms,incidents,categories}`, and the module folders
   `lib/{samm,threats,isms,incidents}`. Take the import graph (which module file imports which shared file, which
   shared file is re-implemented in a module) and count files and lines per area. A table of "shared / module-only /
   duplicated" per module is the expected product. Server: what the generic document use cases cover and which
   requests, evaluations and extension points (`ScoreCalculator` and the like) are module code; the scenario mock
   (`web-mock`) likewise.
2. **Where a module's identity is hard-coded.** `LENSES` in `web-app/src/lib/routes.ts`, `shell/nav.ts`, `views/AppRouter.svelte`, the
   command palette, the Due view, the reports, the i18n catalogue, the mock, the e2e tests. For each place: what would
   change if an entry were declared by a descriptor and not by code. Separate what the target design of ADR-0009
   already decides from what it leaves open. State which parts of ADR-0009 are built.
3. **How close are the two kinds, in one verdict.** For one realistic case, say what a user gets from a copied module
   (`UC-KND-2`) against the module itself, and which of the differences are the module's real domain (evaluations,
   scores, deadline clock, matrix) and which are merely a view that could have been generic.

## Part B: can a component provide UI specifics?

Evaluate, with the repository's own constraints (ADR-0007: modules are code delivered by a release, no runtime plugin
loading, no new dependency, the web app is built statically):

- (i) the status quo: the shell knows every module;
- (ii) a typed registry in the web app: one entry per module id naming its lazily loaded view, its tabs or panels and
  its extension slots, so the shell, the router, the palette and the rail read the registry and the module registry of
  the server (`configurable-content.adoc`, "The Module Registry") names the id;
- (iii) named SLOTS in the generic documents view (header action, stage tabs, side panel, list column, detail section)
  that a module fills, so a module is "the generic view plus contributions" instead of "a separate view";
- (iv) a CLOSED vocabulary of generic presentations declared in `kinds.yaml` (for example sheet, stage tabs, list with
  detail, matrix) that a document category can choose without code, so a category reaches module-grade UI by
  configuration. Judge whether any current module view is in truth one of these presentations.

Decide what belongs to the display descriptor (label, icon, colour, tooltip; `choices-and-catalogs.adoc`, "The Display
Descriptor") and what must stay in code. The descriptor will also carry access information (see INV-03); say whether the
view binding and the access declaration can share one descriptor without making it a second configuration language.

## Part C: what can be extracted into a shared library with pm-web-app

`/Users/oliver/git/pm-mcp-clients/pm-web-app` and `web-app` of this repository use the same stack (SvelteKit 3,
Svelte 5, `adapter-static`) and a similar look. Compare, with evidence and not by impression:

- the components (`pm-web-app/src/lib/components` against `web-app/src/lib/components`: Button, Chip, Card, Dialog /
  ConfirmDialog, ActionBar / ActMenu, Tooltip, FieldFrame / CheckField, Breadcrumb ...), the shell
  (`src/lib/shell`), the tokens and styles (`src/styles`, `doc/concepts/visual-design.adoc` of this repository against
  the sibling's), the icon sets, the i18n mechanism and vocabulary lint, the focus and shortcut handling, the test
  setup and the accessibility checks;
- for each candidate, one of: IDENTICAL (same API and behaviour), SAME ROLE, DIFFERENT API (a merge costs a redesign),
  or DOMAIN-SPECIFIC (stays);
- the cost and the shape of a shared library: the repository and organisation that would own it (the two projects sit
  in different organisations and under different licences; read both `LICENSE.md` files and `package.json`), how it is
  published and consumed (npm package, git dependency, a source copy kept in step), how a design change reaches both,
  how the tests, the scenario mock and the accessibility and theming sweeps (`web-e2e`) keep working, and what the
  "Register" visual language of `doc/concepts/visual-design.adoc` and the design skill
  (`.claude/skills/audit-notary-design`) would lose if tokens were shared;
- the smallest first extraction that pays (for example only the tokens plus the five or six identical primitives),
  against the option of extracting nothing and only aligning the APIs by convention.

A shared library is a new dependency and a new repository: present it as an OWNER DECISION with the cost; do not
recommend building it unless the evidence shows a large IDENTICAL population.

## Specific questions the result must answer

1. Is the reuse of the generic documents machinery by the four modules high or low, in numbers?
2. Which module views are really generic presentations in module clothing?
3. Is there a minimal contract by which a module contributes a view (registry, slots, presentation vocabulary), and
   what is the smallest of them that fits ADR-0007 and ADR-0009?
4. Which components and tokens are candidates for a shared UI library, which are not, and what is the first step?
5. Which staged plans of the epic (PLAN-07 tags on persons, PLAN-08 tags on documents, PLAN-22 no change history)
   would change their surface if the recommendation were adopted?

## Boundaries with the other investigations

INV-02 owns the workflow model; where your subject touches the transition buttons (ActionBar / ActMenu / step-up
dialog), only say who shares which component. INV-03 owns permissions; you only say where an access declaration could
sit in the descriptor.
