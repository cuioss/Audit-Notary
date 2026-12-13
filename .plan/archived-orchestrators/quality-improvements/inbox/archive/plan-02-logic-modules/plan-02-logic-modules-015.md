envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:46:52Z

# Candidate lesson: the local e2e run uses fixed ports, so it collides with the operator's dev server and with parallel plans

Source: plan-retrospective (chat-history, plan-efficiency), project component `web-e2e` (audit-notary-web-e2e-maven).

## Observation

The D7 end-to-end run in the plan worktree needed port 5173, which the operator's dev server (running since 25 November
from the main checkout) held. The operator first answered "I'll stop it myself", then "you stop it". Next, PLAN-01 ran
in its own worktree at the same time (load average 30): the e2e build timed out on a heavy unit test and risked a port
collision. Operator messages: "try now (The machine will not become quieter). Eventually a test structural issue?",
"us other ports", "pause after the current run. WE will fix the tests in a parallel session", "the build is stuck. Pause
again". 5-execute closed three times and its wall clock reached 72h29m against 29m59s worked; the PR body records "the
deviating local e2e command and ports".

## Candidate rule

Every local e2e run started from a plan worktree should take free ports (or a per-worktree port offset) for the mock
server and the dev server, so it can run beside the operator's dev server and beside other plans' worktrees. The epic
should not schedule two plans whose verification runs the e2e suite at the same time unless the ports are isolated.
