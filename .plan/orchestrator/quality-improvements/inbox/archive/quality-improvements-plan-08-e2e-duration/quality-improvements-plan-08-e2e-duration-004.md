envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:31:48Z

# Candidate lesson: outline carried a "pending the operator's answer" clause with no recorded open question

Source: Q-Gate finding 17b19a (phase 3-outline, file web-app/vite.config.ts, severity warning), resolution taken_into_account.

What happened: deliverable 3 said the Vite cacheDir change is made "pending the operator's answer to the open question on the Vite cache", while the outline's Approach listed the Vite cache as settled and no open question existed in the request or the outline. The operator answered at the outline prompt (own cache per shard via AUDIT_NOTARY_VITE_CACHE_DIR), which settled it.

Candidate rule: an outline must not hand the task planner an unresolved branch. Every "pending answer" clause in a deliverable either names a recorded open question with the deliverable's behaviour for each answer, or is resolved (asked) before the outline is finalised.

Classification deferred to the orchestrator.
