# Brightdesk-AI implementation roadmap

This is a staged plan. A capability is not operational until implemented and tested. Reports must distinguish static declarations, executed checks, and real installation/runtime evidence.

## Stage 1 — Private foundation

- Record the Brightdesk vision, ten-app scope, research method, security boundaries, and approval rules.
- Inventory existing repositories and identify missing future repositories without creating unapproved projects.
- Record current blockers and evidence needed to resolve them.

**Status:** Complete. The private foundation and fixed product scope were merged in PR #1. Brightdesk-AI remains private and is not part of customer applications or installers.

## Stage 2 — Read-only portfolio visibility

- Connect approved repositories using least-privilege access.
- Inventory each app, repository, version, toolchain, tests, build targets, installer formats, and known gaps.
- Keep the AI repository private and prevent its source or instructions from appearing in public runner output.

Known repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. The four remaining approved application repositories are Lists, Planner, To Do, and Workspace; connect them only after the owner creates them or explicitly approves their creation.

The verified read-only snapshot is in [ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md](ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md). All seven existing repositories returned metadata and root listings. Their manifests report version 0.1.0 and Node.js 24.22.2.

The auditor now reads package manifests and compares discovered test filenames with declared npm test commands. It identifies explicit test selections that omit files and does not treat an inaccessible test directory as complete coverage.

**Status:** The read-only auditor and manifest/test inventory are merged into main. All 17 Brightdesk-AI unit tests passed under Node.js 24.22.2 in the isolated Brightdesk-Pages runner on the feature commit merged into current main revision `7c00831645d9c741d1b55bc202081214add7ce38`. No application test scripts were run by the auditor.

The public Brightdesk-Pages maintenance controller is merged. Its workflow can run read-only checks against the six existing private repositories and non-publishing Windows/macOS/Linux candidate builds. The owner reports completing the GitHub App Actions-settings step. A completed run is still required to verify the credentials and private-project access. The separate Brightdesk-AI validation workflow pins are being updated to current main; latest-revision validation remains pending until that workflow completes successfully.

## Stage 3 — Quality and research engine

### 3.1 Static quality inventory

- Compare each repository's manifest, lockfile, Node.js requirement, scripts, and platform targets.
- Discover test files and compare them with the package's declared test command.
- Identify explicit test selections that omit discovered test files.
- Record missing, inaccessible, malformed, or unknown evidence as incomplete rather than passing it.

**Status:** Implemented in the read-only auditor and covered by 17 unit tests. This is inventory evidence, not proof that application tests pass.

### 3.2 CI workflow and security-control inventory — next

- List workflow files in each existing repository.
- Record triggers, runner types, job permissions, action references, and whether third-party actions are pinned to immutable commit SHAs.
- Identify workflows that can publish releases, packages, or artifacts, and record the approval gates around them.
- Flag broad or missing workflow permissions, unsafe pull-request triggers, unpinned actions, unexpected secret exposure, and public artifact/log paths for human review.
- Treat static pattern matches as review findings, not as a complete security audit.
- Never execute repository workflow code as part of this static inspection.

### 3.3 Executed dependency, licence, and test checks

- Use the public Brightdesk-Pages maintenance controller with the dedicated GitHub App to check the six existing private repositories.
- Verify the exact Node.js 24.22.2 runtime, lockfile integrity, dependency advisories, third-party licence checks, release preflight, and each repository's actual test command.
- Keep raw private source, logs, test output, and build artifacts off the public repository.
- Record run IDs, exact commit SHAs, platform, command, and pass/fail status.
- Do not mark a check passed when credentials are missing, a job is skipped, or a runner never starts.

**Status:** Controller and GitHub App token flow are implemented. The owner reports that the Actions settings have been configured; successful private-repository execution is not yet confirmed by a completed run.

### 3.4 Cross-platform package verification

- Build non-publishing Windows, macOS, and Linux candidate packages for each existing repository with a declared target.
- Verify expected filenames, formats, architecture, checksums, and installer metadata.
- Keep release commands and publishing disabled.
- Record missing platform support as a gap, not a pass.

**Status:** The controller contains the non-publishing build matrix. Candidate package results must be checked from completed runs. Package creation alone is not proof of installation or app operation.

### 3.5 Runtime, accessibility, and product research

- Verify clean installation, first launch, core workflows, data persistence, upgrade preservation, and uninstall cleanup on supported operating systems.
- Add accessibility checks for keyboard operation, focus order, labels, contrast, readable scaling, and assistive technology behavior.
- Research Microsoft 365, Adobe, Minecraft, and ArtCraft using public evidence.
- Convert useful findings into original Brightdesk specifications and testable acceptance criteria.
- Assess each approved app against its own purpose and cross-app workflows.

**Status:** Planned. No runtime or accessibility pass is claimed yet.

## Stage 4 — Controlled development assistance

- Diagnose failures with bounded logs and reproducible evidence.
- Prepare isolated repair branches and draft pull requests.
- Run relevant tests and explain proposed changes and remaining risks.
- Keep read-only diagnosis separate from any separately authorised write-capable repair worker.
- Never merge or release without owner approval.

**Status:** Not yet operational. No autonomous code repair or repair-PR worker is enabled.

## Stage 5 — Cross-platform release readiness

For Windows, macOS, and Linux, verify clean installation, first launch, core workflows, upgrades, user-data preservation, uninstall behavior, package integrity, update metadata, rollback/recovery, and release notes as applicable.

A successful source build alone does not prove that an installer, updater, or uninstaller works. The full release gates are defined in [RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md](RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md).

**Status:** Requirements merged in PR #4. This is a specification, not proof that application installers have passed.

## Stage 6 — Approved maintenance automation

- Add scheduled and event-triggered checks with clear run history and failure reports.
- Enable safe automatic maintenance only after scope, tests, rollback, and permissions are reviewed.
- Keep public customer updates separate from private AI operations.
- Publish only owner-approved releases.

**Status:** The read-only audit foundation and public maintenance controller exist. Automated repairs, automatic merges, and release publishing remain disabled.

## Current status — 2026-11-03

- PR #1 (private foundation), PR #4 (release requirements), PR #5 (manifest audit and roadmap), PR #6 (corrected auditor), PR #7 (verified ecosystem audit), PR #8 (manifest inventory), and PR #9 (declared test coverage inventory) are merged in Brightdesk-AI.
- Current Brightdesk-AI main is `7c00831645d9c741d1b55bc202081214add7ce38`.
- Seventeen Brightdesk-AI unit tests passed under Node.js 24.22.2 on the isolated public runner for the feature commit included in main.
- All seven existing suite/application repositories returned readable metadata, package manifests, and root-directory listings in the connected read-only inspection.
- The four remaining application repository lookups returned HTTP 404. No new repositories were created.
- The public Brightdesk-Pages controller is merged. The owner reports configuring its GitHub App Actions variable and private-key secret; a completed run is still needed to verify access.
- The Brightdesk-AI validation workflows were pinned to older commits. A Pages change is being prepared to point them to the current main revision; latest-revision validation is not complete until that run succeeds.
- Static audit declarations do not prove app tests, builds, installers, uninstallers, upgrades, or releases work.
- No model provider, autonomous model-driven development agent, repair worker, continuously available private AI runtime, or release publisher is verified as operational.

Implement and verify each capability before describing it as active. Do not introduce broad personal access tokens, paid services, public source disclosure, or unapproved application repositories.
