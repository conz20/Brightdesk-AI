# Brightdesk-AI implementation roadmap

This is a staged plan. A capability is not operational until implemented and tested.

## Stage 1 — Private foundation

- Record the Brightdesk vision, ten-app scope, research method, security boundaries, and approval rules.
- Inventory existing repositories and identify missing future repositories without creating unapproved projects.
- Record current blockers and evidence needed to resolve them.

**Status:** The private foundation and fixed product scope were merged in PR #1.

## Stage 2 — Read-only portfolio visibility

- Connect approved repositories using least-privilege access.
- Inventory each app, repository, version, toolchain, tests, build targets, installer formats, and known gaps.
- Keep the AI repository private and prevent its source or instructions from appearing in public runner output.

Known repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. The four remaining approved application repositories are Lists, Planner, To Do, and Workspace; connect them only after the owner creates them or explicitly approves their creation.

The verified read-only snapshot is in [ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md](ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md). All seven existing repositories returned metadata and root listings. Their manifests report version 0.1.0 and Node.js 24.22.2.

**Status:** The corrected auditor is merged into main. All six unit tests passed on Node.js 24.22.2 using the isolated Brightdesk-Pages runner. A manual read-only inspection verified the seven existing repositories. The private scheduled inventory workflow has not yet produced a verified artifact because private-repository Actions jobs failed before runner assignment.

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

A successful source build alone does not prove that an installer, updater, or uninstaller works. The full release gates are defined in [RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md](RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md).

**Status:** The release, installer, uninstaller, and update requirements were merged in PR #4. This is a specification, not proof that the application installers have passed.

## Stage 6 — Approved maintenance automation

- Add scheduled and event-triggered checks with clear run history and failure reports.
- Enable safe automatic maintenance only after scope, tests, rollback, and permissions are reviewed.
- Keep public customer updates separate from private AI operations.
- Publish only owner-approved releases.

**Status:** The ecosystem manifest audit and roadmap were merged in PR #5. The isolated public-runner validation route is active for Brightdesk-AI unit tests only. It does not perform cross-repository repairs, merge changes, or publish releases.

## Current status — 2026-11-03

- PR #1 (private foundation), PR #4 (release requirements), PR #5 (manifest audit and roadmap), and PR #6 (corrected read-only auditor) are merged into their respective repositories.
- Six Brightdesk-AI unit tests passed under Node.js 24.22.2 on the isolated public runner.
- All seven existing suite/application repositories returned readable metadata, package manifests, and root-directory listings in the connected read-only inspection.
- The four remaining application repositories returned HTTP 404 on lookup. No new repositories were created.
- The direct private-repository Actions job still fails before runner assignment. The private scheduled inventory workflow has not yet produced a verified artifact.
- No model provider, autonomous model-driven development agent, repair worker, continuously available private AI runtime, or release publisher is verified as operational.
- The public-runner validation workflow is limited to Brightdesk-AI read-only unit testing. It does not run application code or inspect other application repositories.

Implement and verify each capability before describing it as active. Do not introduce a broad personal access token or bypass failing checks.
