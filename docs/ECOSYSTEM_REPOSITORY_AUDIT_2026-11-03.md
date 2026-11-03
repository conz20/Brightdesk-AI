# Brightdesk ecosystem repository audit

**Checked:** 2026-11-03  
**Method:** Read-only GitHub repository metadata, root-directory listings, `package.json` manifests, and direct test-directory filename listings. No application code or app tests were executed. No application repository files or settings were changed.

## Fixed application scope

Brightdesk remains limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace. Brightdesk-suite is the shared-suite repository and is not an eleventh application. Brightdesk-AI is the separate private development and maintenance project.

## Existing repositories verified

All seven repositories below returned readable repository metadata and a successful root-directory listing.

| Repository | Visibility | Default branch | Version | Node.js engine | package-lock.json |
|---|---|---|---:|---|---|
| Brightdesk-suite | Private | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Pages | Public | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Sheets | Private | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Decks | Private | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Notes | Private | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Database | Private | main | 0.1.0 | 24.22.2 | Present |
| Brightdesk-Forms | Private | main | 0.1.0 | 24.22.2 | Present |

### Root-directory inventory

Each repository contains the project-control files and directories needed for continued inspection:

- **Brightdesk-suite:** `.devcontainer`, `.github`, `.node-version`, `.npmrc`, `.nvmrc`, `AGENTS.md`, `LICENSE`, `PRODUCT_SCOPE_LOCK.md`, `PROJECT_MEMORY.md`, `README.md`, `TERMS_AND_CONDITIONS.txt`, `THIRD_PARTY_NOTICES.md`, `docs`, `electron-builder.app.config.js`, `installer`, `package-lock.json`, `package.json`, `reports`, `scripts`, `src`, and `tests`. It also contains the first-release source ZIP.
- **Brightdesk-Pages:** the same core project files, plus `REPOSITORY_INFO.md`, `assets`, and the first-release source ZIP.
- **Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms:** each contains `.devcontainer`, `.github`, `.node-version`, `.npmrc`, `.nvmrc`, `AGENTS.md`, `LICENSE`, `PRODUCT_SCOPE_LOCK.md`, `PROJECT_MEMORY.md`, `README.md`, `REPOSITORY_INFO.md`, `TERMS_AND_CONDITIONS.txt`, `THIRD_PARTY_NOTICES.md`, `assets`, `docs`, `electron-builder.app.config.js`, `installer`, `package-lock.json`, `package.json`, `scripts`, `src`, and `tests`.

## Remaining four application repositories

Repository lookups for `Brightdesk-Lists`, `Brightdesk-Planner`, `Brightdesk-To-Do`, and `Brightdesk-Workspace` returned HTTP 404. GitHub can use 404 for both missing and inaccessible repositories, so this result is recorded as **not found/not accessible**, not as definitive proof that the repositories do not exist. Do not create any of them as part of this audit.

## Declared build and release scripts

All seven manifests declare version `0.1.0`, Node.js engine `24.22.2`, and standard `test`, `dist`, `dist:win`, `dist:mac`, `dist:linux`, `release`, licence-verification, and release-verification scripts. The detailed app-specific script lists differ between repositories.

These are declarations in `package.json`, not proof that the commands run successfully. The `release` script must not be invoked during ordinary validation because it may publish. Candidate builds must use non-publishing build and verification commands.

## Declared test-script coverage

The manifest and test-directory inspection found the following declared test coverage:

| Repository | Test files found | Selected by `npm test` | Discovery |
|---|---:|---:|---|
| Brightdesk-suite | 27 | 27 | Automatic (`node --test`) |
| Brightdesk-Pages | 31 | 31 | Automatic (`node --test`) |
| Brightdesk-Sheets | 32 | 27 | Explicit file list |
| Brightdesk-Decks | 32 | 27 | Explicit file list |
| Brightdesk-Notes | 32 | 27 | Explicit file list |
| Brightdesk-Database | 32 | 27 | Explicit file list |
| Brightdesk-Forms | 32 | 27 | Explicit file list |

The same five filenames are not selected by the explicit test command in Sheets, Decks, Notes, Database, and Forms:

- `app-catalog.test.js`
- `nsis-uninstaller-patch.test.js`
- `release-collector.test.js`
- `release-workflows.test.js`
- `dictionary-service-live.test.js`

The first four are local test modules that do not declare themselves as live network tests. They are potential additions to the normal test command, but no application manifest has been changed yet. The dictionary live test explicitly requires `BRIGHTDESK_LIVE_DICT_TESTS=1` and checks external dictionary installation; it should remain a separately opted-in integration test rather than being silently added to the default offline suite.

This is a static comparison of declared test commands and discovered filenames. It does not prove the selected tests pass or that every product behavior is tested. Review and run any proposed test-script changes before treating them as complete.

## Brightdesk-AI validation

- PR #6 merged the corrected read-only auditor into the private Brightdesk-AI `main` branch.
- PR #8 added package-manifest inventory; PR #9 added test-filename inventory and comparison with the declared test command.
- All **17 Brightdesk-AI unit tests passed** under Node.js 24.22.2 using the isolated runner configured in Brightdesk-Pages.
- The latest successful validation checked out the exact test-coverage change, ran tests in a network-disabled, read-only container, and removed the temporary private checkout: [workflow run #4](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607124997).
- The direct private-repository Actions jobs still failed before runner assignment. The successful public-runner tests validate Brightdesk-AI's unit tests; they do not prove that the private scheduled inventory workflow can run.
- The repository inventory and manifest/test counts in this report were obtained through read-only GitHub connector requests. The private workflow's own scheduled audit has not yet produced a verified report artifact.

## What this audit does not prove

No application source tests, complete dependency/security review, desktop app launch, Windows/macOS/Linux package build, installer, uninstaller, upgrade, rollback, update-feed, signature, or release was executed or verified by this audit. Those remain separate quality and release gates.
