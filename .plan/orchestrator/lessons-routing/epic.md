# Epic: Lessons routing

slug: lessons-routing

> Hand-written narrative for the standing sweep epic `lessons-routing`. It holds no plans of its own: each sweep scans the
> local lessons corpus, clusters it, and routes every cluster as a `finding` message to the epic that owns its subject.
> The ledger JSON files and `resume_anchor.md` are the machine authority; START HERE and the Ordered Queue are in the
> generated `queue-view.md`, never here.

## Vision

One standing place where the lessons corpus is swept, deduplicated and handed to the epic that owns each subject, so a
lesson is not left to age in the corpus. It stays open for as long as the project collects lessons. Lessons about
plan-marshall itself are extracted to its own repository and are not swept here.

## Queue annotations

- (none: this epic stages no plan rows)

## Decisions

- 2026-12-06 — Epic scaffolded by the first sweep (the `lessons` verb found no `lessons-routing` in either store home). Scope: the lessons of this repository's corpus about Audit Notary. Plan-marshall's own lessons are out of scope on the operator's word ("all plan-marshall related lessons are already extracted").

## Open Defects

- (none)

## Watches

- The verb does not retire a routed local lesson; the operator ordered the retirement. 7 of the 8 lessons swept on 2026-12-06 were retired the same day (`manage-lessons remove`, verdict `superseded`). The eighth, `2026-12-03-07-010` (covered by PLAN-12 deliverable 5), was retired on 2026-12-06 when #112 landed (`8c9e8d2`; `manage-lessons remove`, verdict `superseded`). The corpus now holds eleven new lessons from the PLAN-12 drain (`2026-12-06-19-001` to `-011`), promoted by the `analyze` verb and not yet swept. — re-check at the next sweep.

## Lesson Sweeps

### Sweep 2026-12-06

Scanned 8 active lessons of the local corpus (no remote pass). Owner of every cluster: `quality-improvements` (the only active epic, phase `orchestrating`, read before routing).

| Lesson | Disposition | Cluster |
|--------|-------------|---------|
| `2026-12-02-16-002` a role-query replacement keeps visibility and accessible name | clustered-into | LR-2026-12-06-A |
| `2026-12-03-07-003` test matrix for state from a parent value plus a local marker | clustered-into | LR-2026-12-06-A |
| `2026-12-03-15-002` check a documented lint guarantee against the config | clustered-into | LR-2026-12-06-A |
| `2026-12-05-22-011` source-scan guards need the parser and planted counter-examples | clustered-into | LR-2026-12-06-A |
| `2026-12-04-13-001` async continuations: owner, freshness, outcome (with the PLAN-11 recurrence) | standalone | LR-2026-12-06-B |
| `2026-12-03-15-003` first wait of a sign-in helper; worst case under the test timeout | clustered-into | LR-2026-12-06-C |
| `2026-12-05-22-012` full e2e run does not fit a build timeout; declare a spec subset | clustered-into | LR-2026-12-06-C |
| `2026-12-03-07-010` free ports per worktree | already-covered | (none) |

`2026-12-03-07-010` is already covered: `web-e2e/tests/helpers/ports.js` takes the base ports from `AUDIT_NOTARY_WEB_PORT` and `AUDIT_NOTARY_MOCK_PORT` and adds the shard index, `scripts/guard-ports.js` keeps the literals in that file, and `web-e2e/README.adoc` documents it. What is not automatic is a free port per worktree: the operator or the run still sets the base. Not routed, no cluster.

Routed (3 clusters, 3 messages, all `kind: finding`, `destination: queue`):

| Cluster | Destination | Message |
|---------|-------------|---------|
| LR-2026-12-06-A weakened assertions, unproven guards and unchecked documented claims | quality-improvements | `inbox/lessons-routing-001.md` |
| LR-2026-12-06-B async continuations in views | quality-improvements | `inbox/lessons-routing-002.md` |
| LR-2026-12-06-C end-to-end suite budgets | quality-improvements | `inbox/lessons-routing-003.md` |

The narrow exception (a `PLAN-LR-NN` staged here) was not considered: no cluster is a defect of the routing mechanism. Read and not verified by this sweep: how much of cluster A's rules 3 and 4 the kit's guards already carry on `main`, and what `focusAfter` and the retry guards already do for cluster B; both messages say so.

### Sweep 2026-12-06 (second, after the PLAN-12 drain)

Scanned 11 active lessons of the local corpus (`2026-12-06-19-001` to `-011`, promoted by the `analyze` drain of PLAN-12; no remote pass). Owner of every routed cluster: `quality-improvements` (the only other active epic, phase `orchestrating`, read before routing).

| Lesson | Disposition | Cluster |
|--------|-------------|---------|
| `19-001` `plan-marshall:phase-3-outline` open questions need an Open Questions section | out of scope: plan-marshall subject | (none) |
| `19-002` `plan-marshall:phase-4-plan` the mapping validator flags a documentation-only step | out of scope: plan-marshall subject | (none) |
| `19-003` `plan-marshall:phase-3-outline` an absence criterion names the construct, not the string | out of scope: plan-marshall subject | (none) |
| `19-004` `plan-marshall:phase-5-execute` the scope-creep check re-fires on deliberate changes | out of scope: plan-marshall subject | (none) |
| `19-005` the screenshot critique is scheduled before the pull request | clustered-into | LR-2026-12-06-D |
| `19-006` a code comment about an external product cites its source | standalone | LR-2026-12-06-E |
| `19-007` a capability that replaces a reach-in or a remount keeps every behavior, in every state | clustered-into | LR-2026-12-06-D |
| `19-008` `plan-marshall:manage-architecture` `search --content` does not walk `.svelte` files | out of scope: plan-marshall subject | (none) |
| `19-009` `plan-marshall:manage-execution-manifest` routes no step for a task-declared e2e canonical | out of scope: plan-marshall subject | (none) |
| `19-010` `plan-marshall:platform-runtime` reports a Bash ceiling the host does not keep | out of scope: plan-marshall subject | (none) |
| `19-011` `plan-marshall:manage-change-ledger` records no build row and no orchestrator commit | out of scope: plan-marshall subject | (none) |

The eight plan-marshall lessons are not swept (this epic's Vision: lessons about plan-marshall itself are extracted to its own repository, and the operator's word of 2026-12-06 is that they are extracted there). They were filed here with `--allow-foreign-store` only so that the extraction can pick them up; nothing routes or retires them, and they stay in the corpus until the operator extracts them. `19-008` is a recurrence of `2026-12-04-07-009`, already extracted.

Routed (2 clusters, 2 messages, both `kind: finding`, `destination: queue`):

| Cluster | Destination | Message |
|---------|-------------|---------|
| LR-2026-12-06-D a kit or view change is not done until every state of it has been seen | quality-improvements | `inbox/lessons-routing-004.md` |
| LR-2026-12-06-E a code comment about an external product cites its source | quality-improvements | `inbox/lessons-routing-005.md` |

The three routed lessons (`19-005`, `19-006`, `19-007`) were retired the same day (`manage-lessons remove`, verdict `superseded`), as the operator ordered for the first sweep; the messages carry their text. The narrow exception was not considered: no cluster is a defect of the routing mechanism. Read and not verified by this sweep: how much of cluster D the design skill and the kit tests already carry.
