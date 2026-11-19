# Brightdesk portfolio recursive Git tree audit

**Refreshed:** 19 November 2026  
**Owner:** `conz20`  
**Branch scope:** each repository's current default branch, `main`  
**Method:** connected GitHub read-only integration; live repository metadata, root contents and complete recursive Git tree reads  
**Status:** 27/27 current main trees read; all 27 complete and populated; no empty or README-only repositories

## Executive result

- **27 of 27** existing repositories are accessible, unarchived and use `main` as their default branch.
- The approved portfolio remains **1 Suite + exactly 10 customer products + 1 separate Brightdesk-AI engineering control plane + 13 shared/engineering repositories + 2 supporting repositories**.
- **4,024** tracked non-directory Git tree entries are recorded: **4,023 file blobs** and **1 Git submodule entry**.
- **436** root-level entries are recorded across the 27 repositories.
- **27** repositories have substantive tracked content; **0** are empty; **0** are README-only.
- **0** recursive tree responses were truncated or incomplete.
- Live GitHub metadata reports **14 private and 13 public repositories**. The Brightdesk-AI expected inventory currently marks all 27 as private, so the 13 public repositories are visibility-policy discrepancies to review. This audit did not change repository visibility, permissions or settings.

A populated Git tree proves repository content only. It does not prove that code builds, tests pass, native modules work, product features are accepted, licensing/security is certified, or installers/screenshots/releases are ready.

## Repository-level results

| Repository | Live visibility | Current main commit | Tracked entries | Root entries | File blobs | Submodules |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Brightdesk-suite | public | `6d8100d065e08b64ee49a33d751028d13794fd8b` | 1900 | 44 | 1900 | 0 |
| Brightdesk-Pages | public | `0ed3ff44d5d4d2ce1f784116e1f318363ee3a156` | 155 | 23 | 155 | 0 |
| Brightdesk-Sheets | public | `0782b74fe4432d9bdd3eea90bff6e18e3905ecf9` | 145 | 22 | 145 | 0 |
| Brightdesk-Decks | public | `0b2781b5671c1fc1f1218914a0f11a60df300b89` | 142 | 22 | 142 | 0 |
| Brightdesk-Notes | private | `d0f8a97112070808d5c1d5159abbac70aec547a3` | 142 | 22 | 142 | 0 |
| Brightdesk-Database | public | `df0a17a17061be852466614406df1654134f8955` | 141 | 22 | 141 | 0 |
| Brightdesk-Forms | public | `88cc35fcc5e20a3d4a54c327a0879e3329769cb2` | 143 | 22 | 143 | 0 |
| Brightdesk-AI | private | `8a763f56bb335ec901527d741485c10dc5edd48c` | 61 | 11 | 61 | 0 |
| Brightdesk-Lists | private | `ed83b977bafd7483e275abcd420d474e37f9ccb8` | 159 | 25 | 159 | 0 |
| Brightdesk-Planner | public | `1eceb21a58e1219b7da19e6eeb97425d8d4ba509` | 164 | 25 | 164 | 0 |
| Brightdesk-To-Do | public | `340fed9dccfd8cb7e862d25f63de0fc216f76dc6` | 165 | 25 | 165 | 0 |
| Brightdesk-Workspace | public | `6383251e09e80f77fd04a6dec4451585383c97d3` | 164 | 25 | 164 | 0 |
| Brightdesk-Fonts | private | `979bd37e7b122c9ed6177e6bb67dd045b5a4e2e0` | 13 | 11 | 13 | 0 |
| Brightdesk-Localization | private | `44ba1dcd82e066fe0e152454aa12364031275044` | 26 | 9 | 26 | 0 |
| Brightdesk-Engine | private | `9278ca9b1591323550e3c384eac6d9f3cb770e61` | 32 | 13 | 31 | 1 |
| Brightdesk-Design-System | public | `b5a21ef714d214e585914b958c960ea9474996a1` | 17 | 9 | 17 | 0 |
| Brightdesk-Common-Libs | private | `aafefd9f6f1b521565e192966705a34a3e1c2389` | 14 | 8 | 14 | 0 |
| Brightdesk-Common-Actions | private | `c86f75f40f8d766c81b9d9e4ab77eb7b84806619` | 5 | 5 | 5 | 0 |
| Brightdesk-Developer-Tools | private | `2b848e8febff1c73446a7db030ae95c3c8831a10` | 46 | 9 | 46 | 0 |
| Brightdesk-Extensions | public | `7479fb0c4475dc9fdd10ae30f47c7314f2832657` | 14 | 8 | 14 | 0 |
| Brightdesk-Wiki | public | `457408c41266b3e48c7487a3daf5e3666438a99c` | 121 | 13 | 121 | 0 |
| Brightdesk-Release-Tools | private | `0cc0a5e57e309f3926fcd2be72b5e6244f1d48fd` | 12 | 6 | 12 | 0 |
| Brightdesk-Services | private | `cef4e0be2ae788bd625ce2260eb7ea11464b054a` | 18 | 9 | 18 | 0 |
| Brightdesk-Type-Preview | private | `e0fcd220fd92bb67117693d8d1c3619d9cfd70a1` | 31 | 9 | 31 | 0 |
| Brightdesk-Assets | public | `b917ffd5be683933d32e5a14b5b6b453470d2ffb` | 61 | 9 | 61 | 0 |
| Brightdesk-Printing | private | `70d41095616c6d1cd3473c0ad73a6ecb5a596c05` | 33 | 13 | 33 | 0 |
| Brightdesk-Voice | private | `ee738b79772d9b8ecdcdd67f0671af2e30de71d1` | 100 | 17 | 100 | 0 |
| **Total** | **14 private / 13 public** | — | **4,024** | **436** | **4,023** | **1** |

Brightdesk-Engine contains the one submodule entry. It is counted as tracked repository content; its nested source belongs to the submodule revision.

## Changes since the 14 November snapshot

The current `main` commit moved in 11 repositories:

- **Brightdesk-suite:** 1,893 → 1,900 file blobs (+7).
- **Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database and Brightdesk-Forms:** each gained one tracked file.
- **Brightdesk-Planner, Brightdesk-To-Do and Brightdesk-Workspace:** each gained one tracked file.
- **Brightdesk-Wiki:** 93 → 121 file blobs (+28).
- **Brightdesk-Assets:** the `main` commit changed; the tracked file count remains 61.

The other 16 repositories retain the same `main` commit pins as the 14 November snapshot.

**Correction to the 14 November report:** Brightdesk-Localization has 9 root-level entries at the same commit already recorded there, not 8. Its recursive tracked-file count remains 26. The previous report's aggregate root count of 435 therefore undercounted by one; the refreshed total is 436. This is a count correction, not a new Localization commit.

## Live visibility inventory

The current metadata response identifies these 13 public repositories:

- Brightdesk-suite
- Brightdesk-Pages
- Brightdesk-Sheets
- Brightdesk-Decks
- Brightdesk-Database
- Brightdesk-Forms
- Brightdesk-Planner
- Brightdesk-To-Do
- Brightdesk-Workspace
- Brightdesk-Design-System
- Brightdesk-Extensions
- Brightdesk-Wiki
- Brightdesk-Assets

The other 14 repositories are private. The Brightdesk-AI audit inventory declares `private: true` for every expected repository and its report formatter flags actual/expected visibility differences. Keep that expected policy unchanged until the owner explicitly decides otherwise. No visibility or access mutation was performed as part of this audit.

## Exact-head CI state for Brightdesk-AI PR #33

The audit pull request remains open and unmerged. Its head at the time of this refresh is still `6979ea78c0f228dc3f8751b64ca80b1ec6cf1ca8`; the exact-head workflow records remain the 14 November runs, with no newer run found for that head:

- **Brightdesk ecosystem audit** — run 43573281211: passed.
- **README freshness** — run 43573281213: passed.
- **Brightdesk Rust Node-API engine** — run 43573281191: passed.
- **Brightdesk portfolio Rust verification** — run 43573281194: failed at the GitHub App credential preflight because `BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID` and `BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY` were not configured. The downstream repository validation jobs were skipped before token creation or checkout.

The connected GitHub read-only integration can complete this interactive inventory, but it does not configure the dedicated GitHub App required by unattended Actions. The separate setup guide remains `docs/ECOSYSTEM_AUDIT_APP_SETUP.md`. Never place the private key in ChatGPT, source code, issues, PR comments or logs; do not substitute a broad personal access token.

## Limitations

This is a read-only content, metadata and tree inventory. It does not:

- execute source code, unit tests or integration tests;
- verify Windows, macOS or Linux runtime behaviour;
- prove native binaries build or product integrations work;
- certify dependency, Adobe-exclusion, licensing or security compliance;
- validate installers, installation, upgrades, uninstallation or customer-data preservation;
- create or verify genuine application screenshots;
- prove the contents of a submodule beyond the gitlink recorded in its parent repository.

The audit does not authorise merging PRs, changing repository visibility, modifying credentials/permissions, changing installer settings or publishing a customer release.
