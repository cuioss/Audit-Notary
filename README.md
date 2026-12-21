# Audit Notary

<img align="right" width="260" src="doc/resources/brand/mascot-notary.png" alt="The Audit Notary mascot: a bear in a dark suit and tie, with round spectacles">

[![Maven Build](https://github.com/cuioss/Audit-Notary/actions/workflows/maven.yml/badge.svg)](https://github.com/cuioss/Audit-Notary/actions/workflows/maven.yml)
[![Integration Tests](https://github.com/cuioss/Audit-Notary/actions/workflows/integration-tests.yml/badge.svg)](https://github.com/cuioss/Audit-Notary/actions/workflows/integration-tests.yml)
[![Java 25](https://img.shields.io/badge/Java-25-ed8b00)](https://openjdk.org/projects/jdk/25/)
[![Accessibility and theming sweeps](https://github.com/cuioss/Audit-Notary/actions/workflows/e2e-sweeps.yml/badge.svg?branch=main)](https://github.com/cuioss/Audit-Notary/actions/workflows/e2e-sweeps.yml)
[![License: FSL-1.1-ALv2](https://img.shields.io/badge/license-FSL--1.1--ALv2-blue.svg)](LICENSE.md)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=cuioss_Audit-Notary&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=cuioss_Audit-Notary)
[![Lines of Code](https://sonarcloud.io/api/project_badges/measure?project=cuioss_Audit-Notary&metric=ncloc)](https://sonarcloud.io/summary/new_code?id=cuioss_Audit-Notary)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=cuioss_Audit-Notary&metric=coverage)](https://sonarcloud.io/summary/new_code?id=cuioss_Audit-Notary)

**Bootstrap.** The concepts, specifications and decisions are written; the web app and the application's login,
configuration and repository handling are built. The document operations follow.

## What is it?

Security documentation tends to live in four places at once: a spreadsheet for the OWASP SAMM assessment, a wiki page
per threat model, a Confluence space for incident reports and an ISMS tool. Each has its own history, its own rights and
its own backup, and none of them knows the others.

**Audit Notary** is the application in which a development organisation keeps four kinds of security document in one
place:

- **OWASP SAMM assessments**, compared over time and released as audit evidence;
- **threat models**, filled in with guidance and reviewed when the protection need of the service says so;
- **incident response reports**, as a form that enforces the mandatory fields and shows the notification deadlines;
- **ISMS documents**, the policies and the risk register, as an extension of the same foundation.

All four are one kind of document: versioned, reviewed and approved before they count as evidence, with deadlines and
links to each other. A gap in an assessment and a threat of a model can become a risk of the register, and an incident
points to the services it affected. This is the design; _Project state_ below says what is built so far.

## Who uses it, and how

People work in the **web app**: forms, dashboards, and review and approval of a document. Its screens are built; the
application behind them does not serve the document operations yet. **AI agents** are to act for a user through an
**MCP server** (planned; the way an AI agent works with the application, see the
[MCP Server concept](doc/concepts/mcp-server.adoc)): they fill in a threat model from a **recipe** (an ordered list of steps that guides the filling-in), draft an
incident report from notes the user hands over, or answer which services lack a current threat model. By design both
ways in follow one rule set: what a user may do, whether a release asks the person to confirm their identity again, and
which deadline is due is decided once, in Audit Notary. The users need no account on the Git server.

The reasoning is in the [Overview](doc/concepts/audit-notary-overview.adoc), the
[SAMM concept](doc/concepts/category-samm.adoc) and
[Authentication and Identity](doc/concepts/authentication-and-identity.adoc).

## Why Git

The documents live as versioned documents on the Git server the organisation already runs. There is no second database
to operate and no client holds a clone: Git is the persistence, not a tool the users touch. Every change is a commit, so
the history of an assessment or a report, with who changed what and when, is the history of the Git server, and the
saved documents are as safe as the backup of that server. Only the drafts, the work not yet saved, live on the
application's own volume and need a backup of that volume. How Audit Notary is built is in
[Application Architecture](doc/concepts/application-architecture.adoc).

## Project state

Audit Notary is in its bootstrap. The web app and the application's login, configuration and repository handling exist.
The document operations of the four categories, the MCP server and the directory of persons, teams and services follow,
in the order of [Architecture and Modules](doc/specification/architecture-and-modules.adoc).

## Documentation

- [Documentation index](doc/README.adoc): concepts, decisions and specification.
- [Overview](doc/concepts/audit-notary-overview.adoc): the place to start.
- [Specification](doc/README.adoc#_specification): the requirements (`AUN-...`) with their design.
- [Decisions](doc/README.adoc#_decisions): the architecture decision records.
- [Development](doc/development/README.adoc): modules, build, tests, CI and releasing.

## License

Audit Notary is licensed under the [Functional Source License, Version 1.1, ALv2 Future License
(FSL-1.1-ALv2)](LICENSE.md): each version becomes available under the Apache License 2.0 two years after it is made
available. The mascot illustrations are AI-generated and keep their own terms (Apache License 2.0); their origin is in
[Image Provenance and Licensing](doc/resources/brand/image-provenance.adoc).

For organizations that cannot comply with the FSL's competing-use restriction during the licensed period (e.g.,
proprietary or closed-source deployments that compete with the software), commercial licenses are available.
[Request a commercial license](https://tally.so/r/9qalQY) through the private licensing form (no public issue is
created).
