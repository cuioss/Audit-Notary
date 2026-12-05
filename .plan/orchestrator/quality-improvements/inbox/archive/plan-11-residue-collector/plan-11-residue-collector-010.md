envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:57:06Z

# Candidate lesson: dispatched leaves let gate builds outrun the Bash timeout, so the host moved them to the background

**Component:** plan-marshall:phase-5-execute / plan-marshall:execute-task (leaf build calls through the build wrapper)

**What happened:** several execute leaves ran Maven gate builds (quality gate about 327 s, coverage similar) with a Bash timeout below the build's duration. The host moved those calls to the background, and the leaf then ended its turn "waiting on its own background work". The orchestrator received interim task notifications instead of a result and had to wait for the leaf to resume and report.

**Evidence:**
- Session transcript: task notifications "Agent Execute envelope 2 for PLAN-11 is waiting on its own background work" three times (tokens 144293, 184361, 202231), the same for envelope 4 twice and for "Execute fix tasks 23-24" three times before each final report.
- TASK-25 leaf report: "One quality-sweep call ran longer than the 180 s Bash limit, so the host moved it to the background. I waited for it to finish and read its result."
- Decision log 2026-12-05T17:38:41Z: "gate builds need --timeout >300 s (quality gate took 327 s)".

**Distinct from** plan-11-residue-collector-003 (the wrapper's own job_status=running return): this is the Bash tool timeout of the leaf's call, one layer up.

**Proposed rule:** a leaf passes the architecture-resolved bash_timeout_seconds (or the 600000 ms ceiling) on every build call, and the build wrapper's --timeout is sized above the measured gate duration. A leaf never ends its turn with a result-bearing build still running in the background.
