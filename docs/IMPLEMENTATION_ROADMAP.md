# Brightdesk-AI implementation roadmap

This is a staged plan. A capability is not operational until implemented and tested.

## Stage 1 — Private foundation

- Record the Brightdesk vision, ten-app scope, research method, security boundaries, and approval rules.
- Inventory existing repositories and identify missing future repositories without creating unapproved projects.
- Record current blockers and evidence needed to resolve them.

## Stage 2 — Read-only portfolio visibility

- Connect approved repositories using least-privilege access.
- Inventory each app, repository, version, toolchain, tests, build targets, installer formats, and known gaps.
- Keep the AI repository private and prevent its source or instructions from appearing in public runner output.

Known repositories at setup: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms.

The remaining approved application names are Lists, Planner, To Do, and Workspace. Do not assume their repositories already exist. Connect them when Connor creates them.

## Stage 3 — Quality and research engine

- Establish repeatable tests, linting, dependency and licence checks, security checks, accessibility checks, packaging checks, and documentation checks.
- Research Microsoft 365, Adobe, Minecraft, and ArtCraft using public evidence.
- Convert useful findings into original Brightdesk specifications and testable acceptance criteria.
- Assess each app against its own purpose and cross-app workflows.

## Stage 4 — Controlled development assistance

- Diagnose failures with bounded logs and reproducible evidence.
- Prepare isolated repair branches and draft pull requests.
- Run relevant tests and explain proposed changes and remaining risks.
- Never merge or release without owner approval.

## Stage 5 — Cross-platform release readiness

For Windows, macOS, and Linux, verify clean installation, first launch, core workflows, upgrades, user-data preservation, uninstall behavior, package integrity, update metadata, rollback/recovery, and release notes as applicable.

A successful source build alone does not prove that an installer, updater, or uninstaller works.

## Stage 6 — Approved maintenance automation

- Add scheduled and event-triggered checks with clear run history and failure reports.
- Enable safe automatic maintenance only after scope, tests, rollback, and permissions are reviewed.
- Keep public customer updates separate from private AI operations.
- Publish only owner-approved releases.

## Current status

At initial setup, this repository is documentation-only. No autonomous agent, cloud worker, model, scheduler, cross-repository credentials, repair engine, or release pipeline is operational yet. Implement and test each capability before describing it as active.
