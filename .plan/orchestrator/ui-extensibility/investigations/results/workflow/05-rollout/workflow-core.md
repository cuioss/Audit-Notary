# 05C Rollout: home, build and release of `workflow-core`

What the module must do is 02C, and what it contains and where its boundaries run is 03C. This page says where it lives, what it depends on, under
which licence it is published and in which order the repositories move.

## 1. Dependencies

```
 workflow-core ──► JDK 25, jspecify, cui-java-tools (CuiLogger)       lombok provided
                   no Jackson, no YAML, no JGit, no Quarkus, no CDI, no reflection
 persisting the status is the client's:  pm → status.json (its codec);  git-forms → a YAML file (its reader)
```

- **Java 25** is the baseline of pm-mcp-core and of the library.
- **Jackson** is used today in three classes of the donor packages (`EngineStep`, `DiagramFormWriter`,
  `InstanceHeaderReader`); they stay in pm (03C §9).
- **cui-java-tools** is there for `CuiLogger`, which the library demands of every module that logs (GDR-GEN-4). The
  need follows from that rule: no class of the five donor packages logs through it today. pm already receives it
  through pm-core.
- **Native images:** the core uses no reflection (B7). Each client registers its own records, and each client's
  native test covers the core inside its binary.

## 2. Home (Q2)

```
 today:  pm-mcp-core ──(pm-provider-git → git-core, 0.1.0-SNAPSHOT)──► git-document-repository
```

| Home | Repository edges afterwards | What it costs |
|---|---|---|
| **H1 git-document-repository**, a new module | pm-mcp-core → library (as today); Audit Notary → library (as today) | no new edge. Against it: the library's written scope and five of its rules (below); the engine's release cadence becomes the library's |
| H2 pm-mcp-core | library → pm-mcp-core → library | **ruled out**: a cycle between repositories; the library's ADR-0004 rejects "the foundation inside the client's repository" |
| **H3 a repository of its own** | pm-mcp-core → core; library → core; Audit Notary → core | a third repository and release train. For it: its own cadence, its own name, no library rule to amend |

**What H1 would have had to change in the library:**

| Library rule | Says | Under H1 |
|---|---|---|
| GDR-GEN-1 | the build consists of the six `git-*` modules, released together under one version | a seventh module; the core cannot be released without releasing every module |
| GDR-GEN-2 | every module is the JPMS module `de.cuioss.git.document.<suffix>` | a Git-free module under a `git.document` name, or an exception |
| the enforcer rule `module-layering` | checks edges by the pattern `de.cuioss:git-*` (`pom.xml:110-118`) | an artifact `workflow-core` is outside the pattern, so edges onto it go unchecked until the rule changes |
| GDR-GEN-5 | every module tests against the fixtures of `git-testing` | does not fit a Git-free module |
| the library's `doc/concepts/module-structure.adoc:86, 157-158` | the modules "extend JGit" or are "aspects of the document store"; the foundation "carries no client's domain term" | the scope statement changes |

**Decided: H3 (Q2).** The core is no part of a document store, and H1 bends five library rules to host it. pm and
the library, the two clients that adapt it, move at different cadences: that is the case the library's ADR-0004 names
for revisiting its one-repository decision ("when a module needs its own release cadence, or the contracts of a client
and the store diverge"). H3's price is a third release train.

**The module:**
- **Artifact:** `de.cuioss:workflow-core`. The group `de.cuioss` is the only one pm's snapshot route admits
  (`.mvn/rrf/groupId-sonatype-snapshots.txt`).
- **Package:** `de.cuioss.workflow`.
- **One artifact** (03C §7); the conformance kit is its test jar.
- **The repository** is new: `cuioss/cui-workflow` (owner, 2026-12-22). The name is the whole's, as the unit
  suffix `.cwf` is; `workflow-core` is the name of its Java module.
- **Rules of the cuioss libraries apply:** results with a closed outcome list and a detail, no raw
  `RuntimeException`, `CuiLogger` with a `LogRecord` holder, `@NullMarked` per package, Javadoc on every public type,
  JUnit 5 with `cui-test-generator`, the module documents (`README.adoc`, design, usage, extending, log messages).

## 3. Licence and artifact flow (Q14)

- **The donor code is proprietary.** pm-mcp-core is `LicenseRef-Proprietary`, on every file header. Its
  specification says every artifact goes to the `plan-marshall` GitHub Packages registry "and to no other place", and
  of pm-mcp-clients and pm-mcp-core that "neither repository is ever released"
  (`plan-marshall-documentation/doc/specification/module-structure.adoc:93, 97`, Artifact Flow).
- **The core must be Apache-2.0 on Maven Central.** The library is Apache-2.0, and Audit Notary (FSL-1.1-ALv2)
  releases to Maven Central, so everything it depends on must be there.
- **Decided (Q14): the extraction publishes** the DSL, the generic verifier and the interpreter as open source. They
  are the generic half of pm-workflow, which pm's specification calls "the largest body of logic" (the same page,
  `:789`). The moved files get the Apache-2.0 header, and pm's artifact-flow specification changes (03P §1).

## 4. Order

```
 0  owner decisions: Q1, Q2, Q14, Q18, A1–A3 (03C §11)                    taken on 2026-12-22
 1  workflow-core: the repository, the module, its tests, the conformance kit; snapshots (03P §3, step 1)
 2a pm-workflow on the core          2b git-forms on the core (05G §5)        independent of each other
 3  first release of workflow-core to Maven Central
 4  first release of the library to Maven Central (all modules, GDR-GEN-1)
 5  Audit Notary: the server on git-forms (05A §6, AN-WF-3); its release needs 3 and 4
```

The same order by repository. A column is a step; `══` is work on snapshots, `R` a release to Maven Central:

```
                   1                   2                         3     4     5
 pm-mcp-core                           ══ 2a: on the core
 workflow-core     ══ repository, ══►  ══ fixes from 2a, 2b ════ R
                      kit, snapshots
 library           record Q13          ══ 2b: git-forms ══════════════ R
                   (05G §5, step 0)       (05G §5, steps 1–6)
 Audit Notary      ══ AN-WF-1 documentation; AN-WF-2 mock, web app ══ AN-WF-3 server ══► release
                   (05A §6; they need no artifact)                    (on snapshots)     (after 3, 4)
```

- **No proof precedes the work (owner, 2026-12-22; Q18).** The core is built at once. What only building shows
  (P1 to P4, 03C §11) is fixed where it shows. If the move proves a dead end it is reverted: pm-workflow keeps its
  own code until it is green on the core (03P §3), and the decision "one core" returns to the owner.
- **Audit Notary's documentation, mock and web app** (AN-WF-1 and AN-WF-2, 05A §6) wait for nothing: they use no
  artifact of the core or of the library.
- **Snapshots carry steps 1, 2 and 5.** pm-mcp-core consumes `git-core` as `0.1.0-SNAPSHOT` today, and Audit Notary
  compiles against snapshots of `git-core` and `git-store` (01 §1), so no client waits for a release to build.
  Audit Notary's own release to Maven Central does: it needs steps 3 and 4.
- **Neither the library nor the core has a release yet** (the library: version `0.1.0-SNAPSHOT`, no tags). A release
  to Maven Central cannot be withdrawn; both first releases are deliberate dispatches.
- **Breaking changes:** before 1.0 the core may break its API, as the library may (owner, 2026-12-08). The clients pin
  a version; the conformance kit (03C §10) tells a client before it upgrades.
- **Running work in pm.** Two epics of pm-mcp-core keep writing into `pm-workflow` and `core/store`; step 2a competes
  with them for the same files and is scheduled by pm's orchestrator.
- **Owner approval:** every new dependency edge needs it, and none is given yet (README, Left open): pm-workflow →
  `workflow-core`; git-forms → `workflow-core`; Audit Notary → `git-forms` and `workflow-core`.

## 5. Further modules: the user interface

The repository holds two more modules beside the Java one: `ui-base`, the technical base of the user interface,
and `workflow-ui`, the shared viewer and editor for workflows. The owner wants workflows to be set up and adapted in
Audit Notary as well, not only in pm, and the technical base kept as a module of its own so that it can move out
later (2026-12-22). Their evidence is 07, their requirements 02B and 02U, and their rollout 05U.

The Java module gains one package for them, `describe` (WFC-L2 to -L4; 04C §7).
