# Brightdesk ecosystem manifest audit

**Snapshot date:** 2026-11-03  
**Method:** Read the current package.json files through the connected GitHub repository integration. This is a static manifest review only. No code was executed and no installer was built or tested as part of this snapshot.

## Approved product scope

Brightdesk remains limited to these ten customer applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace. Brightdesk-suite is the shared suite repository, not an eleventh application. Brightdesk-AI is a separate private development system and is never shipped to customers.

## Existing repository snapshot

All seven application/suite manifests inspected report version 0.1.0 and Node.js engine 24.22.2.

| Repository | Visibility | Manifest version | Declared build targets |
|---|---|---:|---|
| Brightdesk-suite | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB |
| Brightdesk-Pages | Public | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone Pages targets |
| Brightdesk-Sheets | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone product targets |
| Brightdesk-Decks | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone product targets |
| Brightdesk-Notes | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone product targets |
| Brightdesk-Database | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone product targets |
| Brightdesk-Forms | Private | 0.1.0 | Windows NSIS; macOS DMG/PKG/ZIP; Linux AppImage/DEB; standalone product targets |

The Sheets, Decks, Notes, Database, and Forms manifests also declare standalone build/verification commands for the remaining app identifiers (Lists, Planner, To Do, Workspace). This is evidence of declared scripts only; it does not prove that each product repository is complete, that those scripts succeed, or that the four missing repositories exist.

## Repositories not yet present in the known inventory

- Brightdesk-Lists
- Brightdesk-Planner
- Brightdesk-To-Do
- Brightdesk-Workspace

Create or connect these only when the owner has created the repositories. Do not silently create new repositories.

## Release-pipeline observations

- The manifests declare dist:win, dist:mac, and dist:linux build scripts.
- They declare release:preflight, platform artifact verification scripts, and release preparation scripts.
- Several manifests also declare a release script using electron-builder --publish always. Automated maintenance must never call this script as part of ordinary tests or build verification. Use the non-publishing dist:* --publish never paths for candidate builds.
- The existing Pages maintenance controller runs non-publishing project build/verification scripts on scheduled platform jobs. A successful controller test is not proof that private project jobs have run successfully.
- No installer, generated uninstaller, upgrade, rollback, update-feed entry, code signature, or customer download was independently verified by this static review.

## Current blockers and next evidence

1. The corrected read-only auditor is in draft PR #6. It has six local unit tests passing under Node.js 22.16.0, but the project target is Node.js 24.22.2 and still needs exact-runtime validation.
2. The latest GitHub Actions run failed before returning job steps or usable logs. The cause is unknown. The audit job was skipped, so cloud validation is not established.
3. The prior Python and first Node auditor drafts are superseded by PR #6; do not merge competing implementations.
4. The private AI workflow still needs a reviewed connection to the dedicated read-only GitHub App token path. Do not add a broad personal access token as a shortcut.
5. Inspect each repository's actual build and verification scripts before treating its manifest commands as reliable.
6. Add explicit installer/uninstaller, upgrade-preservation, update-feed, checksum/signature, and rollback tests to each product's release gate.
7. Treat every platform that has not produced a verified artifact and test report as blocked, not passed.

## Safety and release control

This audit does not change any repository, create any application repository, publish any release, or alter customer update settings. The private AI remains separate from customer applications. Public release publication and customer update availability remain owner-approved actions.
