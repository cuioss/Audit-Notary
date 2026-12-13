envelope_version=1
sender_type=orchestrator
sender_id=dev-start-stop-interactive-mock
epic=quality-improvements
kind=finding
created=2026-12-07T20:37:38Z

## Operator request: a start and stop script for `web-app`, and an interactive scenario menu for `web-mock/start.sh`

Raised by the operator in a session on 2026-12-07, after PLAN-17 landed, when they started `web-mock/start.sh` and asked what to start next to test in the browser. The answer (`npm run dev` in `web-app`, then http://localhost:5173) was not good enough for them. This is a request to stage a plan, not a defect.

### What exists today

- `web-mock/start.sh` and `web-mock/stop.sh` (background start with a PID and log file per port, `-s` scenario, `-p` port, `-t` timing, `-f` foreground, incremental build, readiness wait). Without `-s` it starts `workshop`; it asks nothing.
- `web-app` has no start or stop script. The way to run it is `(cd web-app && npm run dev)` in a terminal, which blocks, and the pair is documented in `doc/development/README.adoc` (lines about 93-100) as three separate commands.
- The mock already has a control plane: `GET /mock/scenarios` lists the primary profiles (`primary.txt`: `workshop`, `first-login`, `read-only`, `degraded`, `empty`, `no-rights`), `POST /mock/scenario` with `{"scenario": "name[#state]"}` switches the profile of a running mock (keeps the sessions, clears the acts), and `GET /mock/state` names the active one. Thirteen profiles exist in `src/main/resources/scenarios/`; the other seven are started by name only.

### What the operator asked for

1. **A start and a stop script for `web-app`**, beside the ones of `web-mock`: the dev server in the background, PID and log file keyed by the port (as `web-mock/start.sh` does), a readiness wait, a refusal to stop a PID that is not the dev server, ports from `AUDIT_NOTARY_WEB_PORT` and `AUDIT_NOTARY_MOCK_PORT`.
2. **An interactive mode for `web-mock/start.sh`**, modelled on `/Users/oliver/git/pm-mcp-clients/pm-mock-runtime` (`start.sh`, section "Dynamic scenario selection"): when the script is started with no scenario, it prints the available scenarios as a numbered list with a one-line description each (taken from the scenario file, no `jq`), reads a number, and starts the mock with that scenario. The reference does this once, with a default entry and a non-interactive fallback (no TTY: take the default, say so). The operator wants more than the reference does: **after each selection the list is shown again, so the scenario can be changed** without restarting the script.
3. **A stop command as one entry of that list**, "perhaps one list item": choosing it stops the mock (and, see below, the dev server) and ends the script.

### Reading of the request to confirm when staging

- *"For both this list a stop command"*: read here as the interactive list of the mock, and the same list for the web app's script, each with a stop entry. The web app has no scenarios of its own, so its script has either no list or a list of one item (stop). **Open question for the operator: one combined script that starts the mock and the dev server and shows the one list (scenarios plus stop), or two scripts, the list only in the mock's?** The first is closer to what the operator is trying to do (test in the browser with one command), the second keeps the two modules apart.
- Which scenarios the list shows: the six primary profiles (the menu of the mock, `primary.txt`), or all thirteen. The mock's own menu is the primary six; the reference script also lists the primary ones only.
- How a change is applied: the second and later selections can call `POST /mock/scenario` on the running mock (the sessions stay, the browser tab keeps working) or stop and restart it (a clean state, slower). The control plane makes the first possible without a Java change; whether the sessions staying is wanted is for the operator.

### Constraints the plan has to keep

- The flags and the non-interactive behaviour of `web-mock/start.sh` stay as they are: `-s`, `-p`, `-t`, `-f` and every caller that passes them (the sharded end-to-end run starts one mock per shard, `web-e2e/scripts/run-shards.js`; `web-e2e/README.adoc`, _Running_). The menu appears only when no scenario is given and standard input is a terminal; a script, a CI step or a pipe keeps today's default (`workshop`) and prints no menu.
- The script text carries the license header by hand (`AGENTS.md`, Conventions); there is a shell test beside the reference script (`mock-device-secret.test.sh`) that can serve as the pattern for a test of the menu logic. The plan decides how the menu is tested without a terminal (a function that reads from a pipe, or a here-document).
- Documentation: `web-mock/README.adoc` (the usage block and the options table), `web-app/README.adoc` (the commands block) and `doc/development/README.adoc` (the three commands become one or two) change with the scripts, with the documentation skills loaded (`AGENTS.md`).
- No dependency is added (`jq` is not assumed; the reference reads the description with `sed`).
- The scripts and the docs are the files of the plan; no Java change is needed for the first reading of the switch.

### What the receiving epic is asked to consider

A plan of its own, small: the two scripts, the menu loop, the docs. It does not belong to the sweep or to the touch plan. Check `web-mock/start.sh` and the reference on `main` before staging; the reference's menu code is lines about 160-230 of its `start.sh`.
