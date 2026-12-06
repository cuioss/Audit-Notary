envelope_version=1
sender_type=orchestrator
sender_id=lessons-routing
epic=quality-improvements
kind=finding
created=2026-12-06T20:24:39Z

# LR-2026-12-06-E — A code comment that explains an external product's behavior cites the source it was checked against

Routed by the `lessons` sweep of 2026-12-06 (lessons-routing). Source lesson, RETIRED from the local corpus after this message was filed: `2026-12-06-19-006`, from PLAN-12 (#112).

## The cluster

One lesson, a recurrence. New comments in PLAN-12 described Git linked-worktree metadata (`web-e2e/tests/helpers/ports.js`) and Svelte raw-state proxy behavior (`web-app/src/lib/threats/wizard.svelte.ts`) without citing the documentation they were checked against. `AGENTS.md` requires that every statement about an external product cites its source, and the owner had already asked for this on PR #73 (discussion r4743112752): this is the second time a review bot (Sourcery) raised it. PLAN-12 fixed both comments by citing git-scm and the Svelte `$state.raw` page.

Rule: the `AGENTS.md` rule applies to code comments as well as to `doc/`. When a comment explains why code works around, or relies on, the behavior of an external product, verify the claim and put the documentation (URL or section) in the comment, or remove the claim.

## What the receiving epic is asked to consider

- Whether `AGENTS.md` should say so in one sentence: today its text reads as a rule for the documentation ("Every statement about an external product, standard or law cites the source it was checked against"), and a plan that writes code comments does not obviously read it that way. A one-line change of `AGENTS.md`, which is the operator's.
- The three-layer read of PLAN-12 found two more uncited comments (`web-app/src/lib/components/display.test.ts`, "jsdom resolves no custom property"; `web-app/src/lib/views/configuration/configuration.test.ts:437`, "SvelteKit 3 no longer reads", which is true, `@sveltejs/kit` 3.4.0 `runtime/client/utils.js:179-188`). They are in the Watch "PLAN-12 residue".

No plan is staged by this message.
