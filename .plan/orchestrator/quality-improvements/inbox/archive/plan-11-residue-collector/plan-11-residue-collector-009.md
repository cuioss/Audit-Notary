envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:52:43Z

# Candidate lesson: finalize-step-simplify returned without recording a terminal outcome on its first dispatch

**Component:** plan-marshall:phase-6-finalize (finalize-step-simplify workflow, post-dispatch guard)

**What happened:** the first dispatch of default:finalize-step-simplify ended without calling mark-step-done. The post-dispatch guard recorded the step as failed and halted. The retry (1/1) recorded done. The guard worked as designed, but the leaf skipped its terminal record and it cost a second dispatch (about 79k tokens for the failed first dispatch).

**Evidence:**
- Work log 2026-12-05T17:52:01Z (ERROR): "Step default:finalize-step-simplify returned without recording a terminal outcome — post-dispatch guard recorded failed and halted; resumable re-entry will retry the step". 17:52:10Z: "retry 1/1 after step_record_missing". 17:52:38Z: outcome=done.
- Decision log 17:52:00Z: "Recorded finalize-step-simplify ... outcome=error — total_tokens=78818".

**Proposed rule:** the simplify workflow should state its mark-step-done call as the step before the return TOON is composed, as lessons-capture does. Its no-op path (nothing to simplify) also needs an explicit terminal record.
