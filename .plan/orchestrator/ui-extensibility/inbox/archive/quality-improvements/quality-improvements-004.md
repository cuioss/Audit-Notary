envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=ui-extensibility
kind=finding
created=2026-12-13T18:04:44Z

# Routed from quality-improvements: Residual: the configuration rights test can time out (the forms/ trigger)

The epic `quality-improvements` is being closed (operator's word, 2026-12-13: move all open issues to the inbox of `ui-extensibility`). This item was still open there and is handed to `ui-extensibility` to own from now on. The sender stages nothing; the receiving epic disposes of it under its own rules (Decisions (ak)).

Source: `quality-improvements/epic.md` § Watches, lines 527,528,529,530,531,532,533,534,535,536, verbatim below. After the close the full text is also in `quality-improvements/history.md`; the landing records cited below are under `.plan/orchestrator/quality-improvements/landings/` (after the archive: `.plan/archived-orchestrators/quality-improvements/landings/`). Plan ids such as PLAN-NN in the text are quality-improvements' plans, not this epic's.

## The entry

- Residual (2026-12-02, PLAN-09): the rights test of `views/configuration/configuration.test.ts` can still time out at a
  load of about 40 (19 to 26 s; 15.5 s alone). Its time is the two row-editor dialogs and the save of the whole form;
  a fix is a component-side or concurrency change, outside PLAN-09. Staged as PLAN-10 (2026-12-02). CI is green. [2026-12-03: PLAN-10
  landed a test-side fix; the form kit's open and save, 46 % of the test, is the part left, and a change of `forms/` is its only
  remedy (`landings/PLAN-10.md`).]
  [Decided 2026-12-05 (operator, handle-open item 3a): no `forms/` plan now. TRIGGER: stage one only when the rights test, or any test, times out or runs above 7.5 s in a CI run or in a run at a load of 40 or more. Last figures read: rights test 437 and 1,354 ms, slowest 1,809 ms (PLAN-05, load 12.7 to 17.5).]
  [Decided 2026-12-06 (operator, handle-open item 6, proposal 2): the trigger stays as it is, and its 7.5 s clause is made readable in CI: PLAN-18 (staged). CI reading of #112: no timeout, 138 files passed, the file total of the rights test's file 25,582 ms, per-test durations not in the log.]
  [2026-12-07: PLAN-18 shipped (#116, `adc70ff`): `slowTestThreshold: 7_500` is set and the page `doc/development/README.adoc` names the log line to search for. The 7.5 s clause of the trigger is readable in a CI log; the reading is one observation of the plan's own throwaway run (not re-run here), and a test at exactly 7.5 s may or may not print.]
  [Read 2026-12-08 (operator-given run ids): the Vitest step of the two `Maven Build` push runs on `main`, `48026454424` (`7ff3608`) and `47956735327` (`ffe1075`): 138 files and 3,497 tests passed, 3 skipped, 169 s and 179 s, and no line contains 'slow' and no per-test time of 7,500 ms or more. The file total of `configuration.test.ts` is 32,970 ms in the first run. TRIGGER NOT MET in two runs. Weak reading: I did not check how this reporter prints a single slow test (the default reporter shows file totals; the earlier note says a test at exactly 7.5 s may or may not print), so this is the absence of a signal, not proof of a fast test.]
  [keep: open_item — no `forms/` plan staged; the trigger above stages it (the form kit's open and save, 46 percent of the rights test at load 27.5, SchemaForm 75 to 80 percent of a warm open); read the Vitest step of the next CI runs for a line above 7,500 ms]
