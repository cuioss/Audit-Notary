envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:19:24Z

Candidate lesson (source: plan-retrospective, aspects chat-history, llm-to-script-opportunities, script-failure-analysis). Component: plan-marshall:manage-architecture. Category: improvement. Confidence: high.

# Index .svelte files in this project's architecture inventory

## Context

`.svelte` files are not in the architecture inventory, so `architecture find` / `search --content` cannot see the web-app components, and the harness denied Grep and Glob to every dispatched leaf of this plan. The refine leaf, the outline leaf, both Q-Gate leaves and three execute envelopes each reported the same coverage gap (callers of `effectiveErrors`, `provideForm` providers, `onchange` consumers) and read views one by one. Two leaves broke the Bash grep rule to compensate (one `grep`, one `git grep`). The missed third `FormContext` provider (inbox 001) and the missed wizard consumer (this plan's escalation) both sit in `.svelte` files.

## Root cause

The inventory's file population for the web-app modules does not include the `.svelte` extension, and no other content-search path is granted to a leaf.

## Proposed action

Add `.svelte` to the file population the architecture inventory walks for the web-app module(s) (through the supported architecture configuration or enrich path, not a hand edit of derived data), then re-run discovery, so `architecture search --content` covers the component sources. Also settle which of the three modules that claim `web-app/src/**` (parent, web-app-maven, web-app-npm) owns the `.ts` tests, since `which-module` returned different modules for a test and its implementation.

## Evidence

- refine, outline, 3-outline Q-Gate, 4-plan Q-Gate, TASK-1..4, TASK-9 and TASK-6 leaves: "the architecture inventory does not index .svelte files"
- outline leaf: one Bash grep; 3-outline Q-Gate leaf: one git grep (both against the file-operation rule)
- 4-plan Q-Gate: which-module gave audit-notary-web-app-maven for .ts and audit-notary-web-app-npm for .svelte
