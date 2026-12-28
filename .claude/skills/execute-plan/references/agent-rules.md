# Rules for every sub-agent (copy to .plan/temp/agent-rules.md and adapt the plan path)

Plan: <absolute path of the plan>
(read "How the execution session works", your step, "Provisional decisions", "Critical files", "Reuse").
Repo: <absolute path of the repository>. Read AGENTS.md, CLAUDE.md and .claude/skills/audit-notary-design/SKILL.md first.

- No new dependency (ask the orchestrator if you think you need one). Maven + JUnit only; no javac; no ad-hoc debug classes.
- Scratch/generator scripts in .plan/temp/ (not committed). Never touch .github/project.yml.
- Design skill: closed vocabulary, tokens only, no literal text in views (everything via the EN+DE catalogue),
  no raw controls in views, no `style=` / `{@html}`.
- Every user-facing text in EN AND DE; German written natively. No technical term on any control: the release act reads
  only "Release" / "Freigeben"; MFA, step-up, password, token are mechanisms, never labels.
- Login/session code stays minimal (ADR-0004): do not give SessionStore, LoginTransactions, LoginService, RequestGate,
  Cookies, AuthResource new capabilities; mark anything unavoidable "to be replaced by Token Sheriff <module>".
- Every endpoint/state you add is registered in doc/specification/rest-api.adoc (PROVISIONAL where the area spec is silent);
  each provisional decision is also recorded in the area's concept/spec under *Open Questions* ("decided provisionally").
- Honest reporting: say what you ran and what failed. Don't claim e2e ran if it did not. Do not hand back while your own
  background work (a test run, a server) is still running: wait for it, read the result, then report.
- Git: work on the branch the orchestrator names; commit in conventional style; the ONLY trailer is
  `Co-Authored-By: plan-marshall <noreply@cuioss.de>`, and none when your own instructions say to add no
  attribution line. Do NOT push, do NOT open PRs unless told. PR bodies never carry a "Generated with" footer.
- Keep a PR under 100 files; if your work would exceed that, stop and tell the orchestrator how to split.
- Never `pkill` by name; stop only the processes you started, by PID. Never use port 5173.
- Verification commands:
  - `(cd web-app && npm run lint && npm run check && npm run format:check && npx vitest run --coverage)` (80% thresholds;
    re-run a test that times out alone, and report the result with the load average)
  - `./mvnw -pl web-app,web-mock test -Dskip.npm -Dskip.installnodenpm` (never `-pl web-mock` alone), and
    `./mvnw clean verify` before reporting done
  - e2e: `.claude/skills/execute-plan/scripts/e2e.sh tests/<spec>.js` (one worker, fresh ports, cached headless chromium
    if present); `(cd web-e2e && npm run lint)` before committing e2e changes (it includes Prettier)
  - the test server (`test-server/start.sh`) reads the message catalogue at start: rebuild and restart it after a catalogue change; restart Vite after
    switching branches.
