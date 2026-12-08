# Epic: UI extensibility — dialog keys, configurable content, catalog-backed choices, tags, person combobox

slug: ui-extensibility

> Hand-written narrative for one epic under `.plan/orchestrator/ui-extensibility/`. The layout and
> authority contract live in the central standard — see
> `persona-plan-orchestrator/standards/orchestration-model.md`. The ledger JSON files
> (`status.json`, the `queue/{PLAN-ID}.json` rows) and `resume_anchor.md` are the machine
> authority; any statement here that conflicts with them is stale prose.
>
> START HERE and the Ordered Queue are not in this file. They live in the generated,
> git-tracked `queue-view.md` next to it (see the Persist / Stop-Resume Contract in that
> standard). `queue-view.md` is never hand-edited. A merge conflict in it is never merged by
> hand: merge the source files, run
> `python3 .plan/execute-script.py plan-marshall:plan-orchestrator:orchestrator regenerate-view --slug ui-extensibility`
> on the merged tree, and `git add` the result.

## Vision

The owner's UI findings of 2026-12-08 on the Audit Notary web app, in five strands:

1. **Dialogs save from the keyboard.** Escape closes every dialog; nothing saves. Cmd+S (Mac) / Ctrl+S saves a
   dialog that has a save act, so Return stays free for text areas (owner: "The second is preferred ... So we can use
   return in the modals as well, e.g. for textareas").
2. **Configurable content.** The fixed parts of the shell (Due "Fällig", Catalogs "Kataloge", Reports "Berichte",
   Settings) stay in code; every content element (SAMM, threat models, incidents, ISMS, custom categories) is declared
   in configuration files that live in the configuration repository, in one uniform way: label, tooltip (mouseover),
   icon (owner: "the content elements are complete configurable using config files").
3. **Every choice is a state or a catalog** (owner: "It must be not plain text in the application but either a state
   or a catalog"): no hard-coded option list, no free text where a choice is meant.
4. **Tags in the UI**: the tags of `libraries-iteration-2` (WS-07, PLAN-18 to PLAN-20 of
   `cuioss/git-document-repository`) are maintained in the UI, set and removed on persons and documents, and filter
   lists.
5. **Selecting a person** through a combobox grouped by team (teams first), replacing the select with a narrowing field.

Too large for one plan: it touches the dialog kit, the shell, the form kit, the catalogs lens, the directory views, the
mock and five specification documents, and the configurable structure needs a design the owner reviews before code.
Done when every staged plan has landed, the configurable-content implementation plans staged after PLAN-03's concept
have landed, and the library requirements sent to `libraries-iteration-2` are either in its plans or answered.

## Queue annotations

- **PLAN-01** dialog save key — independent of every other plan; may run first, beside PLAN-02.
- **PLAN-02** concept "choices are states or catalogs; tags" — documents only; it defines the display descriptor of a
  catalog entry (label and description per language, icon, colour, order) that PLAN-03 reuses for content elements.
- **PLAN-03** concept "configurable content" — documents only, after PLAN-02 (shared descriptor, shared files
  `doc/concepts/web-app.adoc`, `doc/specification/web-app.adoc`, `doc/specification/rest-api.adoc`). Its
  implementation plans are NOT staged yet: they are cut from the concept once the owner has reviewed its pull request
  (the default profile: nothing staged on an undecided design).
- **PLAN-04** combobox and person picker — independent of the concepts; PLAN-07 and PLAN-08 reuse its combobox.
- **PLAN-05 to PLAN-08** — the implementation chain of WS-02 and WS-05, against the mock (mock first, then UI, per the
  owner's rule of 2026-11-25: at most 100 files per pull request).
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to
  PLAN-20 (not landed on 2026-12-08). The UI plans build against the mock with the shapes those specs decided; the
  gaps found here went to that epic's inbox (Decisions, 2026-12-08).

## Decisions

- 2026-12-08 — **Epic created** from the owner's five UI findings (pasted in the session of 2026-12-08). Answers to
  the init questions: a NEW epic rather than workstreams in `quality-improvements` (whose `epic.md` is 199 KB and is
  the UI-audit epic); parallelization scope **2**; plan profile **default**; lane **plan-marshall** for every plan.
- 2026-12-08 — **Design decisions of the owner** (four questions, every recommendation accepted):
  (a) a content element's display attributes (label and description per language, icon, colour) are declared in its
  own definition files (`category.yaml` and the document type's entry in `kinds.yaml`); `audit-notary.yaml` lists only
  the order and the groups of the rail;
  (b) SAMM, Threat models, Incidents and ISMS become configured content entries like any category; an entry names the
  view it is shown in — the generic documents view or a specialised view the app registers by id (`samm`,
  `threat-models`, `incidents`, `isms`);
  (c) value sets fixed by a method or a format (STRIDE kinds, threat status, mitigation status, scope subject kinds)
  become catalogs that the category delivers, read-only where the method fixes them, stored as `<catalog>:<id>` like
  every other catalog reference;
  (d) the dialog save key is Cmd+S / Ctrl+S (the owner's preference, stated in the finding).
- 2026-12-08 — **Analysis read at `9a4ceb5`** (Audit-Notary) and `7a24435` (git-document-repository), by one
  read-only leaf (decompose Step 2) plus the orchestrator's own reads: 14 files host a `Dialog`
  (`grep -rln "<Dialog\b"`), `Dialog.svelte` has no key handler; `CATALOGS`, `WORKFLOW_STATES`, `THREAT_TREATMENTS`,
  `STRIDE_CATEGORIES`, `MITIGATION_STATUSES` are constants in `web-app/src/lib/api/types.ts`; the rail is
  `shell/nav.ts` + `routes.ts` `LENSES` + `AppRouter.svelte`; `PersonPicker` is a `Select` with a narrowing field
  (decided in `.claude/skills/audit-notary-design/SKILL.md:60`, now overruled by the owner's finding 5).
- 2026-12-08 — **Library requirements sent** to `libraries-iteration-2`'s inbox (see that message; the plan ids it
  names are the library epic's): a link field restricted to named catalogs and checked by the library on save
  (`x-catalog` is an application keyword the library ignores today, `GDR-FORMS-8` checks existence only); catalog
  entries with a name and description per language; a declared display order of a catalog's entries; a text
  criterion in `PersonQuery` and `CatalogQuery` for a combobox; whether `anyMembership` covers sub-teams.

## Open Defects

- None.

## Watches

- **The library's tag, catalog-listing and person-search contract** (libraries-iteration-2 PLAN-18 to PLAN-20 and the
  requirements sent on 2026-12-08): the REST rows of PLAN-02 are `PROVISIONAL` until the library lands them; re-check
  at each landing of those plans and at PLAN-05's outline.
- **Catalog repository** — the library decided catalogs live in the `content` repository (its PLAN-18, D11); Audit
  Notary's `doc/specification/directory.adoc` (AUN-DIR-4) places its catalogs in `directory`. PLAN-02 names the
  difference; the alignment itself belongs to the plan that adopts the library's two-repository topology. — at
  PLAN-02's landing.
- **Escape discards a changed dialog without asking** — `Dialog.svelte` closes on Escape through the native `close`
  event (`web-app/src/lib/components/Dialog.svelte:14-16`, `:86`); a row editor's changes live in a copy that a close
  drops (`web-app/src/lib/forms/RowEditor.svelte:23`). With a save key coming (PLAN-01), a person who types into a
  textarea and presses Escape loses the text silently. Not in PLAN-01's scope; an owner question (ask before closing a
  changed dialog, or not) — raise at PLAN-01's outline or landing.
