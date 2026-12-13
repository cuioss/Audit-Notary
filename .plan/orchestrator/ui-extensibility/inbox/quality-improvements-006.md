envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=ui-extensibility
kind=finding
created=2026-12-13T18:04:45Z

# Routed from quality-improvements: Owner points 169 and 170, the 'Add row' naming

The epic `quality-improvements` is being closed (operator's word, 2026-12-13: move all open issues to the inbox of `ui-extensibility`). This item was still open there and is handed to `ui-extensibility` to own from now on. The sender stages nothing; the receiving epic disposes of it under its own rules (Decisions (ak)).

Source: `quality-improvements/epic.md` § Watches, lines 551,552,553,554,555,556,557,558,559, verbatim below. After the close the full text is also in `quality-improvements/history.md`; the landing records cited below are under `.plan/orchestrator/quality-improvements/landings/` (after the archive: `.plan/archived-orchestrators/quality-improvements/landings/`). Plan ids such as PLAN-NN in the text are quality-improvements' plans, not this epic's.

## The entry

- Owner points 169 and 170 (and the matching accepted limits): a break point after the slashes of a web address in a
  table cell; an add label per table, and no up/down moving for a set. One small plan once the owner decides either.
  [Decided 2026-12-05 (the orchestrator, on the operator's word "you decide both now and record", handle-open item 4d; confidence 60, below the threshold of 90, decided on the delegation): no plan. The long-address break in a table
  cell at 390 px (169) and the add button's wording in a page with several tables (170) are owed points of PLAN-13, as findings with a capture. "No up/down moving for a set" stays an accepted limit, not looked at. Re-read: `Chip.svelte:34`
  has `<wbr>` after slashes, `GridTable.svelte:60` is `overflow-wrap: break-word`; not re-read: the add label's wording and what "a set" is.]
  [Decided 2026-12-06 (orchestrator, handle-open, threshold 70, confidence 90): PLAN-13 is running and its deliverable 2 carries both points as findings with a capture (`plans/PLAN-13-screenshot-critique.md:50-53`, re-read); no plan before its finding, the Watch stays open.]
  [2026-12-06, PLAN-13 landed: 169 SEEN, FINE (the repositories of the configuration and `catalogs.entry` wrap at '/' with no overflow at 390 px; at 1440 px the configuration's column breaks inside 'audi/t' and stays legible; caveat: the probe of the address on `catalogs.entry` at 390 px timed out, a crop is the capture on file). 170 SEEN, DEFECT (message `-002`): `web-app/src/lib/forms/TableField.svelte:133-155` passes neither `addLabel` nor `rowName` to `DataTable` (declared at `DataTable.svelte:43-52`), so every schema table reads 'Add row' / 'Zeile hinzufuegen' and 'Edit row N' / 'Remove row N'; pages: `threat-models.model`, `settings.configuration` (8 tables), `catalogs.new` (3), `isms.risk`, `isms.risks.new`, `isms.documents.new`, `isms.document`, the stage of `incidents.incident`. Re-read this session: the call passes neither prop.]
  [2026-12-08, DECIDED (handle-open at threshold 70, orchestrator, confidence 76; same decision as the Watch 'PLAN-13 findings'): 170 stays a defect and gets NO plan now. Re-read this run: `TableField.svelte:131-156` passes neither `addLabel` nor `rowName` to `DataTable`, which declares both (`DataTable.svelte:44-52`) and falls back to `form.table.add` (`:218`). The fix is larger than 'one file': `TableField.svelte`, the message catalogues (not re-read), `table.test.ts`, and the specs that find the button by the name 'Add row': 9 files and 22 call sites in `web-e2e/tests` (a grep; `configuration.spec.js` scopes most to a table, but `mobile.spec.js:887,889,1511`, `samm-completion.spec.js:976,1064,1182,1428`, `theme-readability.spec.js:878` and `helpers/wizard.js:175` look page-wide). It also needs the per-table wording, which only the owner can give. FOLLOW-UP NAMED: none; stage a view-fix plan when the operator words the texts.]
  [keep: open_item — 169 is closed as fine; 170 is a defect: owner of the choice: the operator; one small fix in `TableField.svelte` (see 'PLAN-13 findings')]
