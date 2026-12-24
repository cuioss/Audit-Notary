envelope_version=1
sender_type=plan
sender_id=rb-01-leftovers-of-ui-extensibility
epic=configurable-content-implementation
kind=finding
created=2026-12-24T20:08:07Z

# Task: check Adoptium and re-enable Java 27 in CI

Requested by the owner on 2026-12-24: check back, and re-enable Java 27.

## State

`https://github.com/cuioss/Audit-Notary/pull/240` takes 27 out of `maven-build.java-versions` in `.github/project.yml` (`'["25","27"]'` became `'["25"]'`). Reason: the CI step _Set up JDK 27_ fails with an HTTP 403, because Eclipse Adoptium took `api.adoptium.net` offline "as a precaution while we investigate a security incident" (read on 2026-12-24, first seen at 18:45 UTC; no end named). The failing job turned the required check `build / conclusion` red, in the pull requests and in the merge queue.

While this holds, nothing is built or tested on Java 27. `AGENTS.md` and `doc/development/README.adoc` still say "Java 25 and 27", which is the state to return to.

## Task

1. Check by hand, no automatic polling (Adoptium asks for that): `https://api.adoptium.net/v3/info/available_releases` answers 200 with JSON.
2. Read Adoptium's report on the incident. When it says that JDK binaries were affected, ask the owner before CI downloads one again.
3. Set `java-versions` back to `'["25","27"]'` in a pull request of its own; touch no other line of the file. The owner has asked for this change.
4. Confirm that `build / build (27)` ran and is green. A failure there may come from a change merged while 27 was out.
5. After the merge, read the Release run it starts: the guard must have skipped the release, and no tag may be new.

Done when `build / build (27)` is green on `main`. Check at the start of the next session of the epic, and before any release.
