# Stage 3 — Quality and research engine

## Purpose

Build a trustworthy evidence layer for the ten approved Brightdesk applications. The system must distinguish what is declared in repository files, what has actually run, and what has been verified on a real operating system.

Brightdesk-AI remains private. Static inspections are read-only. Application source must not be modified, executed, uploaded, or published by the static auditor.

## Current evidence

The current auditor already records:

- The exact ten-app scope and seven readable suite/application repositories.
- Repository visibility, default branch, root entries, package version, Node.js engine, and lockfile presence.
- Declared test, preflight, licence, lock-verification, platform build, and platform verification scripts.
- Whether a release script contains a publish-on command.
- Test-file discovery and the relation between discovered filenames and the declared npm test command.
- Inaccessible and partial results without converting them into successful checks.

The auditor's 17 unit tests passed under Node.js 24.22.2 in an isolated, network-disabled runner on the feature commit included in current main. These tests validate Brightdesk-AI's own audit logic; they do not execute the applications' test suites.

## Workstream A — Workflow and CI configuration inventory

Inspect the `.github/workflows/` directory of each existing repository through read-only GitHub Contents API requests.

For each workflow, record:

- File path and current commit.
- Event triggers, including pull requests, pushes, schedules, workflow dispatch, and release events.
- Runner labels and operating systems.
- Top-level and job-level permission blocks.
- Third-party action references and whether they use immutable 40-character commit SHAs.
- Whether a workflow can publish releases, packages, or artifacts.
- How secrets are passed to actions and shell steps.
- Whether public logs, summaries, or artifacts could expose private source or build output.

Flag for human review:

- Missing or unexpectedly broad permissions.
- Mutable action tags where immutable SHAs are expected.
- `pull_request_target` or other privileged triggers that may process untrusted code.
- Secrets passed to untrusted scripts or interpolated unsafely into shell commands.
- Publish-capable commands reachable from ordinary test events.
- Private source, logs, or artifacts written to public paths.
- Workflows that do not run required tests or release preflight.

Static inspection must be conservative. Pattern matches are findings for review, not proof of exploitability or a complete security audit. Do not parse YAML with ad-hoc assumptions and call the result a security certification.

## Workstream A result — 3 November 2026

The first static workflow inventory covers 16 workflow files across the seven existing repositories. The report is [WORKFLOW_SECURITY_INVENTORY_2026-11-03.md](WORKFLOW_SECURITY_INVENTORY_2026-11-03.md).

- No `pull_request_target` trigger was found.
- All inspected workflows declare permissions.
- Release publication is separated into manual, input-gated jobs with `contents: write` scoped to the publish job.
- Brightdesk-Pages and the five individual application repositories pin every inspected action reference to immutable commit SHAs.
- Brightdesk-suite's 26 mutable action references were pinned in [PR #29](https://github.com/connormolloy12/Brightdesk-suite/pull/29), merged as `61be8535b7d2222de4b483f3843fc02de6cfccf7`. Reinspection of the seven Suite workflows on main confirmed no mutable action references remain.
- The two Suite generated-file workflows now use workflow-level `contents: read` and grant `contents: write` only to their committing jobs. Issue #28 is closed.
- Post-merge Suite workflow jobs were triggered but rejected before their first step (`runner_id: 0`, zero steps). The private runner-dispatch blocker remains tracked in [issue #23](https://github.com/connormolloy12/Brightdesk-suite/issues/23); the change has not yet been exercised by those private jobs.

This inspection is static and is not a security certification. It does not inspect branch protection, organization rulesets, or the internals of third-party actions.

## Workstream B — Executed quality checks

Use the public Brightdesk-Pages maintenance controller and the dedicated GitHub App integration to run checks on the six existing private repositories.

Required evidence for every run:

- Repository and exact commit SHA.
- Runner operating system and Node.js version.
- Lockfile integrity result.
- Dependency advisory result and severity.
- Third-party licence verification result.
- Application test command and pass/fail/skip outcome.
- Release preflight result.
- Workflow run URL and timestamp.

A skipped job, missing credential, runner startup failure, missing log, or incomplete result is **not passed**. Keep detailed private logs on the temporary runner and publish only a safe summary.

**First execution — 3 November 2026:** run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) successfully created short-lived read-only GitHub App tokens and checked out all six private repositories. Linux test jobs passed for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. Brightdesk-suite failed at its automated `npm test` stage after lock verification, locked dependency installation, licence verification, and release preflight. A bounded summary identified nine failing UI integration tests. Source inspection found missing static DOM elements in Database, Forms, Planner and Workspace, plus missing Lists empty/status/detail elements and accessible labels. The repair is merged in [Brightdesk-suite PR #30](https://github.com/connormolloy12/Brightdesk-suite/pull/30), commit `303ffe89a85991b790477c5ddb8768bfe4cfa164`; a new test checks all module DOM references and duplicate IDs. A complete post-merge Node.js 24.22.2 test run is still required before closing [issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27).

**Diagnostic privacy correction:** an early follow-up attempt placed a base64-encoded test-name summary in a public step environment listing (run [41614218118](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41614218118)). No raw assertion messages, source content, or stack traces were exposed. [Brightdesk-Pages PR #16](https://github.com/connormolloy12/Brightdesk-Pages/pull/16) moved the encoded summary to a runner-local temporary file and passes only the file path between steps. The existing run log remains and should be deleted by the owner. The private GitHub App installation does not currently grant Issues: Write on Brightdesk-suite, so automatic issue-comment reporting cannot run until that narrowly scoped permission is added; the checkout token remains Contents: Read only.

## Workstream C — Cross-platform build verification

For every existing repository with a declared target, run the non-publishing Windows, macOS, and Linux build and verification commands.

Record expected package types, filenames, architecture, output presence, checksums, and verification result. Never invoke a release or publishing script during ordinary validation.

A successful package build proves only that the packaging command completed. It does not prove that the package installs, launches, upgrades, or uninstalls correctly.

**Current status:** The first trusted-push run skipped the installer matrix, as intended. No Windows, macOS, or Linux installer candidate result is claimed yet.

## Workstream D — Runtime and accessibility verification

Create a platform test matrix for:

- Clean install and first launch.
- Core workflows and data persistence.
- Upgrade from a supported prior version.
- Preservation of user data and settings.
- Explicit customer approval before download and install.
- Uninstall cleanup without deleting user data unless clearly requested.
- Keyboard navigation, focus visibility, accessible labels, contrast, scaling, and screen-reader behavior.

Run these checks on supported Windows, macOS, and Linux environments. Track architecture gaps separately (including Intel macOS and currently unsupported Windows/Linux ARM targets).

## Workstream E — Product research and acceptance criteria

Research public information about Microsoft 365, Adobe, Minecraft, and ArtCraft as inspiration and functional reference only.

For every proposed Brightdesk feature, record:

- The user problem and intended workflow.
- The original Brightdesk behavior and design.
- Relevant cross-app integration.
- Acceptance criteria and edge cases.
- Accessibility expectations.
- Data storage, import/export, and privacy behavior.
- Tests that prove the feature works.

Do not copy third-party branding, source code, proprietary assets, or protected visual designs.

## Gates and completion rules

Stage 3 is complete only when:

1. Workflow/security configuration findings exist for every readable repository.
2. Daily quality checks have completed successfully for all six private repositories.
3. Declared application tests, dependency checks, licence checks, and release preflight have real, inspectable pass/fail evidence.
4. Every supported platform build has produced a verified non-publishing candidate package.
5. Missing repositories and unsupported platforms are explicitly recorded rather than silently passed.
6. The report separates static evidence, CI execution evidence, and real install/runtime evidence.

The gates do not authorize code writes, repair branches, merges, release publication, new repositories, paid services, or broader credentials. Those require separate approval and controls.


## Latest verification update — 3 November 2026 (supersedes prior Suite test failure)

The complete Brightdesk-suite `npm test` command passed under Node.js 24.22.2 in trusted maintenance run [41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648) after [PR #31](https://github.com/connormolloy12/Brightdesk-suite/pull/31) merged as `c763f8f456a8fae3b50b9308720af2e13a00030f`. The controller's 18 tests passed, and the other five private app repositories passed their Linux checks. A follow-up README contract check passed in run [41631693992](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631693992). Suite issue #27 is closed. Stage 3.3's Linux automated-test gate is therefore complete for the six existing private repositories.

Stage 3.4 is still open: no candidate installer build has been verified for Windows, macOS, or Linux. The private Suite Actions workflow did not allocate a runner and its installer matrix was skipped; see run [41631559624](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41631559624). No package, installer, or release is verified. Stage 3.5 remains open pending real installation, first-launch, persistence, upgrade/uninstall, and accessibility checks.

Continue only with a non-publishing candidate build using the existing trusted maintenance path and current permissions/cost constraints. Do not treat a skipped job or runner-allocation failure as a pass, do not upload private logs or source to public artifacts, and do not publish a release.

## Latest verified platform result — 4 November 2026

This section supersedes the earlier Stage 3.4 status above.

Trusted maintenance run [41718905454](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41718905454) completed with an overall failure because the Suite macOS installer job was cancelled without a runner being assigned.

Verified results:

- The controller validation job passed.
- The Linux `npm test` jobs passed for all six existing private Suite/application repositories under Node.js 24.22.2.
- The Brightdesk Suite Linux candidate installer passed build, package/checksum verification, temporary installation, packaged startup/interface validation, and uninstall.
- The Brightdesk Suite Windows candidate installer passed the same checks.
- The Brightdesk Suite macOS job was cancelled before a runner was assigned; it had no executed steps. Record this as **not run / runner unavailable**, not as a pass or as a product test failure.
- The installer matrix for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms was skipped. No installer result is verified for those repositories.
- The run uploaded no installer artifacts and published no customer release.

**Stage 3.4 is partially verified and remains open.** The Suite Linux and Windows candidate checks passed, but macOS did not run and the five individual application installer matrices were skipped.

**Stage 3.5 remains open.** Manual product workflows, persistence, upgrade preservation, keyboard operation, screen-reader behavior, contrast, scaling, and accessibility acceptance still need evidence on supported platforms.

Stages 4–6 also remain incomplete. No source-writing repair worker, automatic merge, or release publisher is operational. Do not broaden credentials, enable paid services, expose private source or logs, or publish releases to force progress.

The next platform gate is to obtain an available macOS runner for the Suite check and complete the permitted non-publishing installer checks for the five existing application repositories. A skipped job or job without an assigned runner is never a pass.
