# CLAUDE.md

@AGENTS.md

Claude Code specifics, in addition to the shared guidance above.

- The release runbook is the project skill `/release` (`.claude/skills/release/SKILL.md`). Use it for every
  release; do not improvise the steps.
- Use the project skill `/e2e-sweep-findings` (`.claude/skills/e2e-sweep-findings/SKILL.md`) to check and fix what the
  latest run of `e2e-sweeps.yml` on `main` found, in the accessibility and theming sweeps and in the default end-to-end
  target, also as a step of a release.
- `/land-spec <spec> effort=<level>` (`.claude/skills/land-spec/SKILL.md`) implements one staged orchestrator spec
  in a single session and lands it; started by the user only. A written multi-step plan for the web app, landed in
  several pull requests, is `/execute-plan` (`.claude/skills/execute-plan/SKILL.md`).
- Plan before changing the module structure or adding a module: the order and the decisions are in
  `doc/specification/architecture-and-modules.adoc` and `doc/adr/`, and the open questions are at the end of each
  concept.
- Ask before adding any dependency and before touching `.github/project.yml` (see _Releases_ in `AGENTS.md`).
- Every change to the look or the interaction of the web app goes through the project skill `/audit-notary-design`
  (`.claude/skills/audit-notary-design/SKILL.md`): its rules, its checklist and its screenshot critique.

## Temporary Files

Use `.plan/temp/` for ALL temporary and generated files.

## Tool Usage

- Use proper tools (Edit, Read, Write) instead of shell commands (echo, cat).
- Verify claims about external products, standards and APIs against their documentation or source before writing
  them into the documentation.

## Development Notes

### Build Commands

Run every Maven build through the wrapper below, never through `./mvnw` directly. `AGENTS.md`, the READMEs and the
skills write `./mvnw <arguments>` because they serve every reader: pass those arguments as `--command-args`, with the
`--canonical` of the closest entry. A query that builds nothing (`help:evaluate` in the release runbook) and the npm
commands run as written.

- Compile: `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "compile" --canonical compile`
- Quality gate: `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify -Ppre-commit" --canonical quality-gate`
- Tests: `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "test" --canonical module-tests`
- Full verify: `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify" --canonical verify`
- Coverage: `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify -Pcoverage" --canonical coverage`
- Integration tests (audit-notary-integration-tests): `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify -Pintegration-tests -pl integration-tests -am" --canonical integration-tests` — only on audit-notary-integration-tests
- E2E (audit-notary-web-e2e-maven): `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify -Pe2e -pl web-e2e -am" --canonical e2e` — only on audit-notary-web-e2e-maven
- Sweeps (audit-notary-web-e2e-maven): `python3 .plan/execute-script.py plan-marshall:build-maven:maven run --command-args "verify -Pe2e-sweeps -pl web-e2e -am" --canonical e2e` — only on audit-notary-web-e2e-maven; on demand and in CI only

The quality gate runs `-Ppre-commit`, which rewrites files (license headers, OpenRewrite recipes): review and commit
the resulting diff.

Use a Bash timeout of 600000ms for builds, and analyze each build's TOON result (`status`,
`errors[N]{file,line,message,category}`, `log_file`).
