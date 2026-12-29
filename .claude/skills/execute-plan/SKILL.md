---
name: execute-plan
description: Run a multi-step plan for the Audit Notary web app as the orchestrator — the sizeable stages of a step (contract, mock, UI, e2e, review, critique, PR) handed to sub-agents, one at a time where they touch the same files, every step landed through its own pull request and the merge queue before the next begins. Covers the step cycle, the briefs, the PR size rule, the bot-review handling, the known load flakes, the stale-agent cleanup and the final report. Use when the operator hands over a written plan ("execute the plan step by step") or asks to land a large piece of work in several PRs.
user-invocable: true
allowed-tools: Bash, Read, Edit, Write, Agent, SendMessage, TaskStop, ListAgents, Skill, AskUserQuestion
---

# Execute a Plan as Orchestrator

How to carry out and land a long, multi-step plan (the web app, the mock and the tests) in this repository. The
orchestrator plans, briefs, checks and lands. It hands a stage of §2 to a sub-agent when the stage is a sizeable,
self-contained piece of work; a stage it can finish in a handful of tool calls (a few register rows, a small fix) it
does itself, because every sub-agent has to read the rules and the code again. Review and critique keep an agent of
their own (§2). The rules of `AGENTS.md`, `CLAUDE.md`, the design skill `/audit-notary-design` and the written plan take
precedence over everything here.

Arguments (optional, `key=value`): `plan=<path>` (default: the plan the operator names), `from=<step>`, `to=<step>`.

## 0. Ground rules (read before the first step)

- **The operator's constraints are the brief.** Read the plan's "How the execution session works", the step, the
  "Provisional decisions", "Critical files" and "Reuse" sections before the first agent starts. Ask the operator only
  for a decision that is truly theirs (a new dependency, `.github/project.yml`, a change of the design vocabulary, a
  security or login question). Everything else is decided provisionally and **recorded** (step 6).
- **Never:** add a dependency; touch the release fields of `.github/project.yml`; give login/session code
  (`SessionStore`, `LoginTransactions`, `LoginService`, `RequestGate`, `Cookies`, `AuthResource`) new capabilities
  (ADR-0004: minimal, marked "to be replaced by Token Sheriff `<module>`"); merge outside the merge queue; `pkill` by
  name (stop only your own processes, by PID); use `javac` or ad-hoc debug classes (Maven + JUnit only); use the GitHub
  MCP (use `gh`); use the JetBrains MCP for anything but file diagnostics.
- **Commit trailer:** `Co-Authored-By: plan-marshall <noreply@cuioss.de>` and no other; none at all when the session's
  own instructions say to add no attribution line. **PR bodies carry no "Generated with …" footer.**
- **Temporary files** go under `.plan/temp/` (never commit them); scratch scripts and generators too.
- **Texts:** every user-facing text exists in English and German, written natively. The release act reads only
  "Release" / "Freigeben"; no mechanism word (MFA, step-up, token, password, SHA, commit) and no internal right name is
  a label, a button or a column header.
- **A PR stays under 100 files** (mock PR first, UI second, docs/skills separate). If a step would exceed that, split
  it before the UI starts: the contract and mock first, then the UI in parts (A, B, …).
- **Merging needs the operator's word** (`AGENTS.md`, Git Workflow, step 6). Ask once, before the first step, whether the
  pull requests of this plan may be merged through the queue. Without that yes, stop at each PR that is ready to merge
  and report it.
- **Land every PR before the next step starts.** Agents that touch the same files run one at a time; independent work
  (for example a docs agent and nothing else) may run in parallel only when the file sets are disjoint.

## 1. Set up once

1. Copy `references/agent-rules.md` to `.plan/temp/agent-rules.md` (the common brief; adapt the plan path). Every agent
   prompt starts with "Read `.plan/temp/agent-rules.md` first".
2. The helper scripts are called in place from `.claude/skills/execute-plan/scripts/`: `wait-pr.sh <pr>` (CI and bot
   checks), `land-pr.sh <pr>` (guards, merge queue, pull) and `e2e.sh <playwright args>` (one worker, fresh ports).
3. `git checkout main && git pull`; confirm `main` CI is green (`gh run list --branch main --limit 5`).

## 2. The step cycle

For each step, on a branch `feature/<name>` (CI recognises `feature/`, `fix/`, `chore/`):

| # | Agent | What it does | Output |
|---|---|---|---|
| 1 | **contract** | Registers every endpoint and state in `doc/specification/rest-api.adoc` (SPECIFIED or PROVISIONAL, numbered "Decided provisionally for …" points, "For the owner" lists); canonical addresses (`canonical-addresses.json`, `routes.ts`, `CanonicalAddresses`, tests) | docs commit |
| 2 | **mock** | Scenarios, profiles, states, `body_file` data, static fixtures with drift tests, `web-app/src/lib/test/scenarioFetch.ts` kept in step; **PR 1 of the step** | mock PR |
| 3 | **UI** | Views, components, EN+DE catalogue keys, vitest, README/skill lines; one part per PR when large | UI commit |
| 4 | **e2e** | Playwright specs (EN and DE), axe rows in `theme-readability`, phone tests in `mobile`, rows in `navigation`; a run of the changed specs and of the specs that use a changed helper; screenshots | e2e commit |
| 5 | **review** | `/code-review medium` style review of `main...HEAD` **and** fixes of what it finds; checks the rules of section 0 | fix commit |
| 6 | **critique** | Screenshots at 1440/1024/390, light/dark, EN/DE through `/audit-notary-design`; fixes what is clearly wrong inside the closed vocabulary | fix commit |
| 7 | **PR** | Pushes, handles every bot comment, waits for CI | merged-ready PR |

Rules for the cycle:

- The orchestrator **briefs each agent in a prompt of its own**: goal, branch, what is already ruled out, the files
  and docs worth reading, the verification commands, "do not push / no PR" (only the PR agent pushes), commit-trailer
  rule, "report honestly what ran". A brief that you cannot write clearly means you do not yet understand the step.
- **Agents do not hand back while their own background work runs.** If a hand-back says "INCOMPLETE" or the agent
  stopped waiting on a shell, resume it with `SendMessage` and the exact remaining steps. Never infer a result from a
  pending agent.
- **Verify the hand-back yourself** before the next stage: `git status`, `git log`, `git diff --stat main...HEAD`
  (file count), lint (`(cd web-e2e && npm run lint)`, `(cd web-app && npm run format:check)`) — the e2e lint includes
  Prettier.
- Review and critique are separate agents from the author: a fresh read finds what the author cannot see.
- A finding that is an owner decision (vocabulary, dependency, ADR-0004) is not fixed: it is recorded as a provisional
  decision with an owner question (step 6).

## 3. Verification commands (what "ran" means)

```bash
(cd web-app && npm run lint && npm run check && npm run format:check && npx vitest run --coverage)   # 80 % thresholds
./mvnw -pl web-app,web-mock test -Dskip.npm -Dskip.installnodenpm        # never -pl web-mock alone
./mvnw -pl test-server -am test -Dskip.npm -Dskip.installnodenpm         # after a new request: its row in answers.txt
./mvnw clean verify                                                        # before reporting done
.claude/skills/execute-plan/scripts/e2e.sh tests/<spec>.js                 # one worker, fresh ports
```

- The end-to-end suite and manual runs use the test server (`test-server/start.sh`, `test-server/README.adoc`): the
  application with a test login, which hands every request it does not answer to the mock's scenario. A request in no
  row of `test-server/src/main/resources/answers.txt` is answered `404 TEST_SERVER_NO_ROW`, once the application has
  let it in: without a session the answer is `401 UNAUTHENTICATED`, whatever the path.
- The test server reads the message catalogue **at start**: rebuild and restart it after
  a catalogue change, and restart Vite after switching branches (HMR keeps stale modules).
- Tests must not read the real clock for date-relative logic: the mock's "today" is 2026-11-26T10:00:00Z
  (Europe/Berlin), pinned by `pinClock`.
- Dialog content is always in the DOM: a test that types into a step-up dialog must first wait for `dialog[open]`
  (`vi.waitFor` / `toBeVisible`), never type first.
- **Known load flakes** (pass alone, fail on a loaded machine), all of them e2e: `access.spec`, `samm-completion`,
  `documents-release` search focus, `theme-readability`/signed-out timeouts, `samm.spec` event stream, a SIGABRT of the
  phone-project worker. Re-run the failing test **alone**, report it as a flake with the evidence, never inflate a
  timeout to hide it.
- **A unit test that times out is a finding first**, not a known flake: the recorded runs stay far below the 15 s
  `testTimeout` of `web-app/vite.config.ts` (`doc/development/README.adoc`, _The slowest Vitest files_). Re-run it alone;
  call it a load artefact only when it passes there, and report the load average with it. Use `--maxWorkers=4` for vitest
  on a loaded machine.
- **The full e2e run is left to CI** (`web-e2e/README.adoc`): `e2e-sweeps.yml` runs it after every merge on `main` that
  changes `web-app`, `web-e2e`, `web-mock`, `audit-notary`, `test-server` or the workflow itself, without gating. Read
  its result, the default target included, before the next step builds on the merged one.
- Report honestly what ran and what did not (for example "the full coverage run was not repeated after the last fix").

## 4. Landing a PR

```bash
git push -u origin feature/<name>
gh pr create --repo cuioss/Audit-Notary --head feature/<name> --base main \
  --title "<conventional title>" --body-file .plan/temp/pr-<name>.md          # [--label skip-bot-review only if the operator asks]
.claude/skills/execute-plan/scripts/wait-pr.sh <pr>        # re-run until it prints a final result
# the PR agent handles every comment (below), then:
.claude/skills/execute-plan/scripts/land-pr.sh <pr>        # checks, enqueues, polls MERGED, pulls main
.claude/skills/execute-plan/scripts/land-pr.sh --dry-run <pr>   # the same guards, merges nothing
```

- A GitHub `504` on `gh pr create` or `gh pr view --json …` is transient: check `gh pr list --head <branch>` before
  retrying so that no second PR is created.
- **Bot reviews are on by default** (CodeRabbit, Sourcery, Copilot). They may be rate-limited ("skipping"): the wait
  script requests one review after the stated wait, never more. The label `skip-bot-review` turns them off and is used
  only when the operator asks for it (for instance for a skill or doc-only PR).
- **Every comment gets a reply and is resolved** (`gh api repos/cuioss/Audit-Notary/pulls/<n>/comments`, reply via
  `…/comments/<id>/replies`, resolve with the GraphQL `resolveReviewThread`): fix + reply with the fix, or reply with
  the reason (disagree, out of scope, owner decision) and resolve. Verify a comment against the code before changing
  anything; a review-body comment has no thread (nothing to resolve). Not 100 % sure → ask the operator.
- **Merge only through the queue**: `gh pr merge <n> --squash` enqueues ("the merge strategy is set by the merge
  queue" is the normal answer); then poll `gh pr view <n> --json state` until `MERGED` (`isInMergeQueue` is not a valid
  field). Never enable auto-merge, never merge with an unresolved thread or a red check. The land script refuses both.
- **No merge without a CodeRabbit review.** The land script refuses a pull request that CodeRabbit has not reviewed at
  least once, read at GitHub before it enqueues (`AGENTS.md`, _Git Workflow_ 6). It counts as reviewed:
  - a review by `coderabbitai[bot]` on any head of the pull request: a review of an earlier head counts, and the
    script waits for no re-review of a later push. A reply of CodeRabbit in a review thread is no review;
  - a review without findings, which leaves no review object at GitHub: CodeRabbit's comment then says "No
    actionable comments were generated in the recent review", and the script reads that sentence (seen on the merged
    pull requests #159, #125 and #93).

  A CodeRabbit that was rate limited or that skipped the pull request has not reviewed it, and a read of the labels,
  the reviews or the comments that fails refuses as well: it never counts as reviewed. A read of the checks or of the
  number of files that fails refuses the same way. Two things land without a
  review, each only when the operator says so: the label `skip-bot-review` on the pull request, and the flag
  `land-pr.sh --without-bot-review <pr>`, which the output names in a line that starts with `OVERRIDE:`. After a
  refusal, wait for the review or request it once (`@coderabbitai review`), then run the script again.
- After the merge: `git checkout main && git pull`, and look at `gh run list --branch main` (the workflows of the
  merge commit).
- A PR that touches `.github/project.yml` starts the Release workflow on merge and is not part of a plan.

## 5. Keep the machine and the agent list clean

- **Ports:** `scripts/e2e.sh` picks free ports itself. Never use `5173` or ports another process holds; a stale Vite
  on 5173 and IDE Playwright test servers are not yours — leave them and tell the operator.
- **Processes:** each agent stops only the processes it started, by PID (`test-server/stop.sh` for the test server). Check with
  `ps -eo pid,ppid,etime,command | grep -E "test-server|web-mock|vite|playwright"` before stopping anything and never match by
  name with `pkill`.
- **Stale agents:** a finished agent that "waits on shells" stays in the agent list. After a PR is merged run
  `ListAgents`, then `TaskStop` every completed/stale subagent of this plan (not the running ones, not peer sessions).
  Confirm with `ListAgents` that they read "killed" and that no process of theirs remains. Do this after every
  merged PR, not only at the end.
- An agent notification that repeats an already-handled report is not new work; say so in one line.

## 6. Record every provisional decision

Where the area's spec is silent, decide so that no screen is blocked and **record it twice**: in
`doc/specification/rest-api.adoc` ("Decided provisionally for …", numbered without gaps, with a "For the owner" list)
and in the area's concept under *Open Questions* (point numbers). Statuses of use cases and specs stay DRAFT. The
final docs PR cross-checks the register against `client.ts` and the mock routes, fixes numbering,
lists what the real server serves today and adds "Built:" lines to the use cases' Design lines.

## 7. The final report

When the last PR is merged and `main` CI is looked at, report to the operator (short, plain):

1. What landed (PR numbers, the step each closes) and the state of `main` CI.
2. **Deviations** from the plan (a stage folded into another, a profile or engine change the plan did not list, a PR
   over or near the size limit, bots skipped, a check that was pending).
3. **Provisional decisions and owner questions** (the register points, grouped by theme).
4. **Accepted limits** (known gaps that were found and not fixed, with the reason).
5. What did **not** run or failed locally (with the evidence that it is a load flake or a gap), and processes left
   alone that are not yours.

Never state that something is verified when it was only reasoned; never claim an e2e run that did not finish.
