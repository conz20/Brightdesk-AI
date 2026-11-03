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

Known repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. The four remaining approved application repositories are Lists, Planner, To Do, and Workspace; connect them only after the owner creates them.

The static manifest snapshot is in [ECOSYSTEM_MANIFEST_AUDIT_2026-11-03.md](ECOSYSTEM_MANIFEST_AUDIT_2026-11-03.md). It is not a successful build or installer test.

**Status:** The revised inventory implementation is in draft PR #6. It has six passing local unit tests on Node.js 22.16.0. The configured target is Node.js 24.22.2, which still needs exact-runtime validation. GitHub Actions has failed before returning job steps or usable logs; the cause remains unknown. The auditor is not active on main.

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

**Status:** The ecosystem manifest audit and updated roadmap were merged in PR #5. The public-runner design remains proposed and disabled. The private AI workflow is not yet connected to a verified cross-repository GitHub App token path.

## Current status — 2026-11-03

- PR #1 (private foundation), PR #4 (release requirements), and PR #5 (manifest audit and roadmap) are merged into main.
- PR #6 is the current draft for the corrected read-only auditor. Six local tests pass under Node.js 22.16.0; exact Node.js 24.22.2 and GitHub Actions validation remain outstanding.
- The latest inspected GitHub Actions run failed its unit-test job without returning step details or downloadable logs. The audit job was skipped. The failure cause is not established; do not assume billing or runner allowance is the cause.
- The existing GitHub App integration is described in the ecosystem audit, but the private AI workflow does not yet have a verified, live token-minting connection to it.
- No model provider, autonomous model-driven development agent, repair worker, private AI cloud runtime, or release publisher is verified as operational.
- A public-runner execution design exists for security review, but it remains disabled. Do not transmit private source to an external model or incur hosting/API charges until the provider and data handling are approved.

Implement and verify each capability before describing it as active. Do not introduce a broad personal access token or bypass failing checks.
