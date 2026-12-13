envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=ui-extensibility
kind=finding
created=2026-12-13T18:04:43Z

# Routed from quality-improvements: UA-110, focus ring of the first list column

The epic `quality-improvements` is being closed (operator's word, 2026-12-13: move all open issues to the inbox of `ui-extensibility`). This item was still open there and is handed to `ui-extensibility` to own from now on. The sender stages nothing; the receiving epic disposes of it under its own rules (Decisions (ak)).

Source: `quality-improvements/epic.md` § Watches, lines 487,488,489,490,491,492,493,494,495,496,497, verbatim below. After the close the full text is also in `quality-improvements/history.md`; the landing records cited below are under `.plan/orchestrator/quality-improvements/landings/` (after the archive: `.plan/archived-orchestrators/quality-improvements/landings/`). Plan ids such as PLAN-NN in the text are quality-improvements' plans, not this epic's.

## The entry

- UA-110 (focus ring of the first list column possibly clipped) was not reproduced at 1440 — PLAN-01 checks it at 390
  and 1024 before fixing; re-check at its landing. [decided 2026-11-29: stands until PLAN-01's landing — see
  Decisions, handle-open watches] [2026-12-03: PLAN-01 landed; neither its landing message nor the three-layer read
  records the 390/1024 check, so the question is OPEN — not shown; the owner sees it in the screenshot critique, which
  was not run]
  [Decided 2026-12-05 (operator, handle-open item 2): PLAN-13 `screenshot-critique` is staged and takes UA-110 (at 390 and 1024), the margin column and the owed critique of PLAN-01 to PLAN-05 and PLAN-12.]
  [2026-12-06: PLAN-12 landed (#112). Its own critique (TASK-17: 48 captures, 12 screens, English and German, 1440 and 390 px, light theme) found nothing and did not include the triage list column, so UA-110 is still open; PLAN-13 is admitted (its dependency is shipped).]
  [Decided 2026-12-06 (orchestrator, handle-open, threshold 70, confidence 90): PLAN-13 is `running` (the queue row; launched on the operator's word) and its spec names UA-110 at 390 and 1024 px in deliverable 2 (`plans/PLAN-13-screenshot-critique.md:42-43`, re-read); nothing to decide before its landing, the Watch stays open.]
  [2026-12-06, PLAN-13 landed (#113, `fd0e759`; message `plan-13-screenshot-critique-001.md`): SEEN, DEFECT. At 1440 and 1024 px, light and dark, the first list column of nine views (`incidents.year`, `incidents.incident`, `isms.risks`, `isms.risk`, `isms.documents`, `categories.document`, `catalogs.catalog`, `catalogs.entry`, `samm.scope`) clips the left side of the 4 px focus ring of the row control; `threat-models.service` is fine; at 390 px there is no list column. Re-read this session: `web-app/src/lib/templates/TriagePage.svelte:209-216`, `.triage__column--list` sets `overflow-y: auto` and `padding-inline-end` but no `padding-inline-start` (only the second list column has one, `:218-219`). A one-file fix; not staged: the default profile keeps a minor out of a plan without the operator's word.]
  [2026-12-08, DECIDED (handle-open at threshold 70, orchestrator, confidence 76, with the Watch 'PLAN-13 findings' and 'Owner points 169 and 170'): NO plan now; fold into the next change of `TriagePage.svelte`. Re-read this run: `.triage__column--list` sets `overflow-y: auto`, `padding-inline-end` and `scrollbar-gutter` and no `padding-inline-start` (`TriagePage.svelte:209-216`); only the second list column has one (`:218-221`). Whether the ring is clipped is NOT shown (the captures are gone); the fix is one file and one or two lines plus a capture at 1024 and 1440 through `/audit-notary-design`. FOLLOW-UP NAMED: none (a decision not to plan; the keep marker stands).]
  [keep: open_item — owner of the choice: the operator; options: one small view-fix plan with the other PLAN-13 defects (see 'PLAN-13 findings'), fold into the next change of `TriagePage.svelte`, or none]
