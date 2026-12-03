envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:39:11Z

component=plan-marshall:manage-lessons
category=bug
title=Resolve the plan directory in consult when the plan lives in a worktree
source=plan-retrospective (quality-improvements-plan-08-e2e-duration)
confidence=high

# Resolve the plan directory in consult when the plan lives in a worktree

## Context

PLAN-08 looped back from 5-execute to 3-outline after the worktree was materialized. On the re-outline, `manage-lessons consult --plan-id quality-improvements-plan-08-e2e-duration` returned `error: outline_not_found`, so the outline's "Lessons Consulted" section had to record that the consult could not look. The first outline pass (before the worktree existed) had run the consult fine and written `work/lessons-consult.toon`.

## Root cause

`consult` resolves `.plan/local/plans/{plan_id}/solution_outline.md` under the main checkout, while a plan whose worktree is materialized keeps its live plan directory inside the worktree (`.plan/local/worktrees/{plan_id}/.plan/local/plans/{plan_id}/`).

## Proposed action

Resolve the plan directory in `consult` through the same worktree-aware plan-dir resolver the other plan-scoped `manage-*` verbs use, and write `work/lessons-consult.toon` into that directory. Add a test with a worktree-hosted plan.

## Evidence

- aspect: chat_history_analysis — re-outline leaf report: "Lessons consult: it returned outline_not_found because it looks under the main checkout's plan folder, while this plan lives in its worktree"
- artifact: work/lessons-consult.toon present from the first (pre-worktree) outline pass only
