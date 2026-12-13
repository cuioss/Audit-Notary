envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=ui-extensibility
kind=finding
created=2026-12-13T18:04:51Z

# Routed from quality-improvements: The shell tests have no CI job

The epic `quality-improvements` is being closed (operator's word, 2026-12-13: move all open issues to the inbox of `ui-extensibility`). This item was still open there and is handed to `ui-extensibility` to own from now on. The sender stages nothing; the receiving epic disposes of it under its own rules (Decisions (ak)).

Source: `quality-improvements/epic.md` § Watches, lines 614,615,616, verbatim below. After the close the full text is also in `quality-improvements/history.md`; the landing records cited below are under `.plan/orchestrator/quality-improvements/landings/` (after the archive: `.plan/archived-orchestrators/quality-improvements/landings/`). Plan ids such as PLAN-NN in the text are quality-improvements' plans, not this epic's.

## The entry

- The shell tests have no CI job (2026-12-08, PLAN-20, #121): `web-app/scripts/dev-server.test.sh` and `web-mock/scripts/start-menu.test.sh` run by hand (`bash <file>`); the spec said no job runs them and none is added, so a later change to the scripts is checked by no pull-request check, and the glue of `web-mock/start.sh` is covered by none at all. The sweeps and the default target run in CI after a merge; a third workflow step (or a Maven wrapper, which the lane declined because it needs a `pom.xml` or dependency change) is a decision of the operator.
  [2026-12-08, DECIDED (handle-open at threshold 70, orchestrator, confidence 73): NO CI step now. Re-read this run: both tests say 'Run by hand (no CI job runs it)' (`dev-server.test.sh:15`, `start-menu.test.sh:14`) and no file under `.github/workflows/` names either script (grep). The two places a job could go: `e2e-sweeps.yml` runs on a push to `main` and by hand only, so a job there is a post-merge signal with no pull-request check; `maven.yml` is the pull-request and merge-queue workflow, its first line says 'Example: Copy this to your repo' (whether an organisation sync overwrites a local job was not checked). Neither is worth a workflow edit and a first Linux run that may be red for `lsof`, `ps` or PID 1 reasons of the tests themselves (not checked). The `-s` path of `web-mock/start.sh` is the one the end-to-end suite starts a mock through (the PLAN-21 spec's statement, not re-read this run), so that path runs in every end-to-end run and the menu and the `web-app` scripts do not. FOLLOW-UP NAMED: none. What would change it: the scripts change again, or the operator wants the pull-request check and accepts the first red run.]
  [keep: open_item — owner of the choice: the operator (add a CI step for the two scripts, or leave them by hand)]
