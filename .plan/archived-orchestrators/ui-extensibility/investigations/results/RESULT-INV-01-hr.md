# INV-01 in short: UI reuse, module views, shared library

Short version of `RESULT-INV-01.md` (same folder). The long version has the evidence and the `file:line` citations.
Read at commit `5d94cb17`.

## The answer in five lines

1. **Reuse:** the shared *document logic* is reused well; the *page frames* around it are copied.
2. **The proof:** a copied incident category does not work for the purpose the spec gives it.
3. **Fix:** a small module registry, plus a generic sheet that modules add pieces to. No view picker in config.
4. **Shared library with pm-web-app:** decided: a technical base, `ui-base`, as a module of the new repository `cui-workflow`; its own repository later.
5. **You decide:** A–E at the end. Each takes a one-word answer.

---

## 1. What is shared today

```
                 ┌──────────────── each module's own code ─────────────────┐
                 │  SAMM          Threats         Incidents       ISMS     │
                 │  6,161 lines   5,705 lines     4,213 lines     3,020    │
                 └──────┬──────────────┬───────────────┬─────────────┬─────┘
 page frame             │              │               │             │
 (sheet, release,   OWN (domain)   COPIED ~40-65%  COPIED ~40-45%  USES the
  list column)          │              │               │          generic one
                 ┌──────┴──────────────┴───────────────┴─────────────┴─────┐
 shared logic    │ document controller (855) · ReleaseFlow (633) · diff    │
                 │ save label · history · schema form · kit components     │
                 └─────────────────────────────────────────────────────────┘
                          used by all four modules  →  HIGH reuse
```

| Module | Page frame | Verdict |
|---|---|---|
| SAMM | its own (practice sheet, scores, maturity) | real domain, fine |
| Threat models | copy of the generic sheet + release page | **~465 lines duplicated** |
| Incidents | copy of the generic sheet + release page | **~360 lines duplicated** |
| ISMS | *uses* the generic sheet and release page through small adapters | already the target shape |

So there is one shared logic with two kinds of frame on top: copied frames, and ISMS's adapter way. They are not two
separate systems. ISMS shows the adapter way already works.

**Server:** no document code exists yet. The comparison is only on paper (in the spec). **Mock:** generic, except for one
risk handler.

### Where the shell names modules in code (ADR-0009 is not built)

```
 routes.ts LENSES ──┐
 shell/nav.ts ──────┤
 AppRouter (34 view │── all become "read the registry + configured rail"
   imports, 16      │     → already decided by ADR-0009 / configurable-content
   module branches) │
 canonical-         │
   addresses.json ──┘

 Due view (kind marks)        ┐
 stores/app.ts → SAMM cache   ├── NOT decided yet → small open points (decision D)
 Reports lens (4 module       │
   reports)                   ┘
```

Also: a shared helper sits inside the SAMM folder (`views/samm/workflow.ts`) and 7 non-SAMM files import it,
including the command palette. Easy cleanup.

---

## 2. The case that shows the problem

The spec says: *"need other deadlines or other stages? Copy the incident category."* The copy is a document category,
so it shows in the generic view:

```
  Incident module view                     Copied category (generic view, today)
  ─────────────────────                    ─────────────────────────────────────
  [Triage][Response][Notif.][Review]       (no tabs)
   stage tabs, complete / reopen     ──►   only the FIRST stage can be edited
  ⏱ deadline clock                   ──►   gone
  release diff grouped by stage      ──►   kept
  notifications, report preview      ──►   gone   (real domain, OK to lose)
```

The copy loses exactly what it was copied for. Yet another concept (`staged-documents.adoc`) calls stages a
**generic** structure. Stage tabs and the clock are a view that only happens to sit in the incident module.

---

## 3. Recommended shape

```
                       ┌──────────────────────────────┐
   configuration       │ display descriptor (YAML)     │  name, tooltip, icon, colour, order
   (structure)         │ + access rules (INV-03)       │
                       └──────────────┬───────────────┘
                                      │ joined by id only
                       ┌──────────────┴───────────────┐
   code                │ module registry (TypeScript)  │  view, address grammar, settings view,
                       │ samm · threat-models ·        │  reports?, "config applied" hook
                       │ incident-reports · isms       │
                       └──────────────┬───────────────┘
                                      │
          ┌───────────────────────────┴─────────────────────────────┐
          │                    generic document sheet                │
          │  ┌ title ─────────────────────────── facts ◄─ slot ┐    │  clock, review date
          │  │ stage tabs   (drawn when the type DECLARES      │    │
          │  │               stages; nobody picks them)        │    │
          │  │ form │ partEditor ◄─ slot                      │    │  threat table
          │  │      │                        aside ◄─ slot    │    │  report preview, risk origin
          │  └ transition bar · history · conflicts ──────────┘    │
          └─────────────────────────────────────────────────────────┘
```

- **Four slots.** Each has a current user today, and three already exist as props.
- **No `presentation:` key in `kinds.yaml`.** The view follows what the schema and workflow declare. A picker would
  undo owner decision (h).
- **SAMM keeps its own views.** Its views are real domain.
- **Config and code stay apart.** Config holds structure, code holds views. They share only the id, so no second config language is needed.

---

## 4. Shared library with pm-web-app

```
 40 component pairs compared
 IDENTICAL API   █                                   1   (Icon)
 SAME ROLE       ██████████████                     14
 DIFFERENT API   ██████████████████████             22
 DOMAIN-SPECIFIC ███                                 3

 really identical: Icon · columnWindow · layers · theme · uniqueId
                   + 55 neutral tokens + 18 SVGs + 1 font   ≈ 650 lines (of 64,000)
```

**Decided by the owner (2026-12-22): extract, in two steps.**

```
 now     cui-workflow (repository)
           ├── workflow-core, workflow-api   the engine and its REST API
           ├── workflow-ui                   viewer and editor: the base's first users
           └── ui-base                       19 general controls · mechanisms · token names
 later   ui-base moves to a repository of its own, unchanged
```

- **Not the 650 identical lines.** Each control is written once, in runes, with both apps' needs in its interface.
- **The old Svelte style in pm** is an improvement due anyway, done once in the base.
- **The Register stays.** The base reads token *names*; every colour, the serif and the seal stay Audit Notary's.
- **Organisation and licence** are no obstacle: both repositories are the owner's own. The package's owner is cuioss.
- **Each app keeps its own kit** and replaces a control by the base's one at a time.
- **Still open:** how the two packages are published.

The details are in `workflow/` (07, 02B, 03B, 04B, 05U).

---

## 5. Follow-up plans (proposed; the orchestrator stages them)

```
 PLAN-06 lands
      │
      ▼
 F1 tidy (≈12 files) ─► F2 stages in generic view (≈25) ─► F3 threat model on generic sheet (≈15)
  move SAMM-folder        needs decision A                    partEditor slot
  helpers to documents

 F4 registry = Implementation Order item 2 of configurable-content (already planned;
    independent, but cheaper after F2/F3)
```

Effect on the staged plans:

| Plan | Effect |
|---|---|
| PLAN-06, PLAN-21 (running) | none |
| PLAN-07 | none |
| **PLAN-08** | **amend spec:** build tag chips and filter once and use them in all 5 lists, not 5 copies |
| PLAN-22 | waits for F1–F3 if they join the epic |

---

## 6. Your decisions

| | Question | Options | Suggested |
|---|---|---|---|
| **A** | Generic view draws declared stages and deadlines, so a copied incident category keeps them? | yes / no | **yes** |
| **B** | A view picker in `kinds.yaml`? | no / yes | **no** (yes reverses (h)) |
| **C** | Shared UI library with pm-web-app? | none / align / extract | **decided: extract**, as a module of `cui-workflow` first, its own repository later |
| **D** | Module reports leave *Reports* when the module is off? | yes / no | **yes** |
| **E** | If C = extract: who owns the package? | cuioss / plan-marshall / new org | **decided: cuioss** |
