envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=ui-extensibility
kind=finding
created=2026-12-13T18:04:52Z

# Routed from quality-improvements: Operator questions open at the close

The epic `quality-improvements` is being closed (operator's word, 2026-12-13: move all open issues to the inbox of `ui-extensibility`). This item was still open there and is handed to `ui-extensibility` to own from now on. The sender stages nothing; the receiving epic disposes of it under its own rules (Decisions (ak)).

Source: `quality-improvements/resume_anchor.md` (the OPEN FOR THE OPERATOR clause), summarised; the Watches it names are routed in their own messages. After the close the full text is also in `quality-improvements/history.md`; the landing records cited below are under `.plan/orchestrator/quality-improvements/landings/` (after the archive: `.plan/archived-orchestrators/quality-improvements/landings/`). Plan ids such as PLAN-NN in the text are quality-improvements' plans, not this epic's.

## The entry

- Operator questions open in the resume anchor at the close (2026-12-13, quality-improvements `resume_anchor.md`), the ones not carried by one of the routed Watches:
  (1) The unread low-value runs on `main`: `05b3bd1` (PLAN-16's merge, #117), `3850bb3` (PLAN-17's merge, #118) and the merge_group run `48025431589`. Nobody read their logs; read them or drop them.
  (2) Lessons owed to plan-marshall (not this repository's to fix): the merging-head gap (a plan may merge on a head CodeRabbit did not review; the rule held on #117, #121, #124, #125, waivers on #115, #118, #123 — details in the routed Watch 'PLAN-15 and PLAN-18 merge findings'); `runbook_lane resolve` reads `sonar not_configured` for a project Sonar analyses (`cuioss_Audit-Notary`) — details in the routed Open Defect 'Incomplete landing'; the runbook lane's own rule slips (one shell heredoc append, `grep`/`awk` reads, `cd … &&` forms, and an `npx playwright` that fetched `playwright@1.65.2` into the npx cache of the user's home before `npm ci` ran), recorded in `landings/PLAN-23.md:104`. Run `lessons` or file them with plan-marshall.
  (3) The flake reading of the default end-to-end target (`counts.flaky` in the `e2e-sweeps-default` artifact), the not-seen rendering checks (Firefox and WebKit engines, a fixture: a dependency-class decision) and a forced-colors sweep are carried by the routed Watches 'Playwright in CI', 'PLAN-12 residue' and 'PLAN-22 residue'.
  Standing decision carried with them: the default end-to-end target stays non-gating on the push run (operator, 2026-12-08).
