# Brightdesk portfolio recursive Git tree audit

**Checked:** 14 November 2026, approximately 07:09 UTC  
**Owner:** `conz20`  
**Branch scope:** default branch `main`  
**Method:** connected GitHub read-only integration; GitHub commit and recursive Git Tree API reads  
**Status:** complete for all 27 repositories; all recursive trees reported `truncated: false`

## Executive result

- **27 of 27** existing private repositories were read successfully.
- **3,945** tracked non-directory Git tree entries were inspected.
- **3,944** entries are file blobs and **1** is a Git submodule entry.
- **434** root-level entries were counted in total across the 27 repository roots.
- **27** repositories have substantive tracked content.
- **0** repositories are empty.
- **0** repositories are README-only.
- **0** recursive tree responses were truncated.

This supersedes the older 26-repository and README-only descriptions in the historical visual audit. The customer portfolio remains exactly ten products; Brightdesk-AI is separate engineering tooling, not an eleventh product.

## Method

For each repository the audit:

1. Read `GET /repos/conz20/{repo}/commits/main` to pin the exact default-branch commit and tree.
2. Read `GET /repos/conz20/{repo}/git/trees/{tree_sha}?recursive=1`.
3. Count entries of type `blob` (tracked file) and `commit` (gitlink/submodule). Directory tree nodes are not counted as tracked file entries.
4. Count unique first path segments as root-level entries.
5. Check the GitHub `truncated` flag. All 27 responses returned `false`.

The reads used the connected GitHub integration. No credentials, repository permissions, visibility, settings, branches or GitHub Actions secrets were changed. This direct audit is independent of the dedicated GitHub App that the Brightdesk-AI CI workflows require for unattended scheduled cross-repository reads.

## Repository-level results

| Repository | `main` commit | Tracked entries | Root entries | Files | Submodules |
| --- | --- | ---: | ---: | ---: | ---: |
| Brightdesk-suite | `e82264573664` | 1893 | 44 | 1893 | 0 |
| Brightdesk-Pages | `0ed3ff44d5d4` | 155 | 23 | 155 | 0 |
| Brightdesk-Sheets | `4c0fd47aa689` | 144 | 22 | 144 | 0 |
| Brightdesk-Decks | `0b38d8bd620a` | 141 | 22 | 141 | 0 |
| Brightdesk-Notes | `d2cd2587f384` | 141 | 22 | 141 | 0 |
| Brightdesk-Database | `a64d1e71ae2b` | 140 | 22 | 140 | 0 |
| Brightdesk-Forms | `0de8bc1f0527` | 142 | 22 | 142 | 0 |
| Brightdesk-AI | `8a763f56bb33` | 61 | 11 | 61 | 0 |
| Brightdesk-Lists | `ed83b977bafd` | 159 | 25 | 159 | 0 |
| Brightdesk-Planner | `ea1aab24ad10` | 163 | 25 | 163 | 0 |
| Brightdesk-To-Do | `1f519a8b61d0` | 164 | 25 | 164 | 0 |
| Brightdesk-Workspace | `f919e3c00b58` | 163 | 25 | 163 | 0 |
| Brightdesk-Fonts | `3562b84fa230` | 13 | 11 | 13 | 0 |
| Brightdesk-Localization | `92f142e8c737` | 21 | 8 | 21 | 0 |
| Brightdesk-Engine | `9278ca9b1591` | 32 | 13 | 31 | 1 |
| Brightdesk-Design-System | `b5a21ef714d2` | 17 | 9 | 17 | 0 |
| Brightdesk-Common-Libs | `aafefd9f6f1b` | 14 | 8 | 14 | 0 |
| Brightdesk-Common-Actions | `c86f75f40f8d` | 5 | 5 | 5 | 0 |
| Brightdesk-Developer-Tools | `619f1c9e6ef8` | 42 | 9 | 42 | 0 |
| Brightdesk-Extensions | `7479fb0c4475` | 14 | 8 | 14 | 0 |
| Brightdesk-Wiki | `1110d622c8af` | 80 | 13 | 80 | 0 |
| Brightdesk-Release-Tools | `0cc0a5e57e30` | 12 | 6 | 12 | 0 |
| Brightdesk-Services | `002a74f7891b` | 17 | 9 | 17 | 0 |
| Brightdesk-Type-Preview | `e0fcd220fd92` | 31 | 9 | 31 | 0 |
| Brightdesk-Assets | `11d7ceb47381` | 48 | 8 | 48 | 0 |
| Brightdesk-Printing | `70d41095616c` | 33 | 13 | 33 | 0 |
| Brightdesk-Voice | `ee738b79772d` | 100 | 17 | 100 | 0 |

**Totals:** 3,945 tracked entries; 434 root entries; 3,944 file blobs; 1 submodule entry.

Brightdesk-Engine contains the single submodule entry. It counts as repository content even though its nested contents are owned by the submodule revision.

## Interpretation

The recursive results confirm that repositories previously described as README-only do contain tracked implementation and/or documentation, including:

- Common Actions, Developer Tools and Extensions contain scripts, schemas, tests or tool source.
- Wiki contains documentation-site source, configuration, scripts and tests.
- Release Tools contains its schema, audit scripts, tests and workflow.
- Services contains source, tests, docs and package metadata, but remains experimental optional owner-operated infrastructure.
- Assets contains media, schemas, scripts and validation tests.
- Printing contains typed API/source/native support and test fixtures.
- Voice contains Rust crates, tests, schemas and language/model data.

The root-level snapshot report remains available at [portfolio-root-scaffold-2026-11-14.md](portfolio-root-scaffold-2026-11-14.md). This recursive report adds complete tree evidence; it does not claim the repositories are complete products or release-ready.

## Explicit limitations

A populated Git tree is not evidence that its code builds or passes tests. This audit does not:

- execute source code, unit tests or integration tests;
- verify Windows, macOS or Linux runtime behaviour;
- prove native binaries build or product integrations work;
- certify dependency, Adobe-exclusion, licensing or security compliance;
- validate packaged installers, installation, upgrades, uninstallation or data preservation;
- create or verify genuine product screenshots;
- prove the contents of git submodules beyond the gitlink recorded in the parent repository.

The Brightdesk-AI portfolio workflow remains separately gated on the owner configuring its dedicated least-privilege GitHub App credentials. That does not invalidate this read-only snapshot, but it means the unattended CI audit and its 11-project Rust validation matrix remain unverified.
