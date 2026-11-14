# Brightdesk portfolio root-scaffold audit

**Checked:** 14 November 2026  
**Source:** Connected GitHub read-only integration  
**Scope:** Owner repository inventory and default-branch root contents  
**Result:** 27 of 27 repositories returned private, unarchived `main` branches and non-empty root listings containing entries beyond a README.

## Method and limits

1. Enumerated the repositories accessible to the authenticated owner `conz20`.
2. Checked repository metadata for visibility, archived state, and default branch.
3. Read each repository's root Contents API listing at `ref=main`.
4. Classified a repository as empty only if the root listing was empty, and README-only only if the complete root listing contained only a README file.

This is a live **root-directory scaffold check**. It establishes that none of the 27 roots is empty or README-only. It does not inventory every nested file, count source languages, run tests, validate runtime behaviour, certify Adobe exclusion, or verify installers. The full recursive audit remains a separate CI gate.

## Portfolio inventory

| Group | Repositories | Count |
|---|---|---:|
| Desktop Suite | Brightdesk-suite | 1 |
| Approved customer products | Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, Brightdesk-Forms, Brightdesk-Lists, Brightdesk-Planner, Brightdesk-To-Do, Brightdesk-Workspace | 10 |
| Separate engineering control plane | Brightdesk-AI | 1 |
| Shared and engineering infrastructure | Brightdesk-Design-System, Brightdesk-Fonts, Brightdesk-Localization, Brightdesk-Engine, Brightdesk-Common-Libs, Brightdesk-Common-Actions, Brightdesk-Developer-Tools, Brightdesk-Extensions, Brightdesk-Wiki, Brightdesk-Release-Tools, Brightdesk-Services, Brightdesk-Printing, Brightdesk-Voice | 13 |
| Supporting tools and assets | Brightdesk-Type-Preview, Brightdesk-Assets | 2 |
| **Total** | | **27** |

Brightdesk-AI is private engineering infrastructure, not an eleventh customer product. Brightdesk-Services remains an experimental optional owner-operated component. Type Preview and Assets are supporting repositories.

## Root scaffold result

| Classification | Count | Finding |
|---|---:|---|
| Empty | 0 | No repository returned an empty root listing |
| README-only | 0 | No repository root contained only a README |
| Has additional root content | 27 | Every root contained additional tracked files and/or directories |
| Incomplete | 0 | All 27 root Contents API requests returned readable listings |

Representative implementation roots include:

- **Suite and ten products:** package manifests, lockfiles, application source, tests, product assets, installer/build configuration, and supporting documentation.
- **Engine and Voice:** Rust workspace manifests, crates, tests, schemas, and native source directories.
- **Printing:** typed API contracts, native/source directories, fixtures, tools, and tests.
- **Assets:** asset, schema, script, and test directories alongside its README and package manifest.
- **Wiki:** documentation source, site configuration, scripts, and tests.
- **Brightdesk-AI:** auditor source, Rust tools, tests, reports, documentation, and package metadata.

## Exact-head audit PR status recorded during this check

The Brightdesk-AI portfolio-audit PR #33 was at head `4968bbb65cec5277c0adf77ba42bfd46bef6de43` before this documentation update. Its observed workflow results were:

- README freshness — success (run 43567986388).
- Brightdesk Rust Node-API engine — success (run 43567986415).
- Brightdesk ecosystem audit — success (run 43567986470). On a pull-request event this is the test path; the scheduled/manual live inventory job is intentionally restricted to `main`.
- Brightdesk portfolio Rust verification — failed (run 43567986420) during the configuration preflight.

The failed preflight reported both `BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID` and `BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY` as empty. It stopped before token creation, repository checkout, or source validation. Therefore it did not test the private key, installation permissions, or the 11-project Rust matrix. The required setup and least-privilege scope are documented in [ECOSYSTEM_AUDIT_APP_SETUP.md](../docs/ECOSYSTEM_AUDIT_APP_SETUP.md).

The root-level check in this report was completed separately through the connected GitHub integration. It does not bypass the dedicated App requirement for scheduled/manual recursive scanning. Do not substitute a broad personal access token or widen permissions to force the CI gate green.

## Next actions

1. Configure the dedicated audit GitHub App with Contents: Read-only and required Metadata: Read-only, installed on exactly the 26 non-AI Brightdesk repositories.
2. Add the App Client ID and private key to the private Brightdesk-AI Actions settings; keep the private key out of chat, logs, issues, and source.
3. Rerun the exact-head portfolio validation and the scheduled/manual `main` inventory.
4. Retain the current classification unless a later complete recursive scan discovers a genuinely empty or README-only tree.
5. Continue recording implementation, tests, platform builds, consumer integration, visual verification, and release acceptance as separate evidence.
