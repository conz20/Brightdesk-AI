---
name: brightdesk-release-integrity
description: Use when designing, implementing, reviewing, or verifying Brightdesk Suite and ten-product release manifests, checksums, signatures, installers, application installation, updates, rollback, or cross-repository release automation.
---

# Brightdesk release integrity and lifecycle engineering

## Scope and ownership

This skill is internal engineering guidance only. Brightdesk-AI is not shipped to customers and must never become a runtime dependency of the Suite or any product.

The approved release portfolio has exactly 11 desktop targets:
- Brightdesk Office Suite
- Pages
- Sheets
- Decks
- Notes
- Database
- Forms
- Lists
- Planner
- To Do
- Workspace

The ten product repositories remain the source of truth for their own product code, tests, version metadata and build inputs. Brightdesk Suite owns the customer-facing product manager, combined release orchestration and public customer release. Brightdesk-Release-Tools owns the canonical release-manifest schema, generation and artifact audit. Brightdesk-Common-Libs owns small reusable validation/verification contracts. Do not move product source into the Suite or copy a second implementation into each app.

## Canonical release evidence

The existing Brightdesk Release Tools v1 schema is the canonical source for release structure unless an owner-approved architecture change supersedes it. It records:
- Exactly 11 repositories.
- Exactly six required package formats per target.
- 66 unique artifacts in total.
- A common release version.
- The exact source repository and 40-character source commit for the code that actually produced each target.
- Artifact platform, format, filename, positive byte size and SHA-256 digest.

Do not introduce a competing flat package-array schema in the Suite. Reconcile the draft Suite lifecycle manifest with Release Tools v1 before connecting runtime code. A validator accepting a structurally valid manifest is not proof that the referenced source builds passed or public assets exist.

The current Suite main release workflow builds the Suite and ten embedded product workspaces from one exact Suite checkout. For that mode, all 11 manifest buildSource records must identify the Suite repository and the exact Suite commit that produced the packages. Suite PR #143 proposes the future source-of-truth mode: the Suite is built from its exact workflow commit, and each of the ten products is built from its own approved repository commit, resolved once and reused for all platform jobs. That PR is open and draft, so the independent-product build mode is not active on main. The canonical Release Tools v1 manifest must clearly identify which consistent mode produced a release; never mix the two modes within one release and never guess a source commit after the build. Treat unmerged product pull requests as proposals, never release inputs.

## Cryptographic signing

The customer-facing catalogue must be authenticated before package metadata is trusted:
- Sign the exact bytes of the completed release manifest with Ed25519.
- Use a versioned detached signature envelope with a key ID.
- Verify the detached signature using a public key bundled with the customer Suite.
- Never include or transmit the private signing key in a customer app, product repository, package, issue, PR, log, chat, or artifact.
- The private key may be read only by the final owner-approved GitHub Actions signing step from a protected Actions secret.
- Use disposable in-memory keys for tests. PR validation must not require production signing secrets.
- Support planned key rotation by temporarily trusting both reviewed public keys, then removing the old key after the release channel has moved.
- Verify the signature over exact bytes before parsing manifest content. Reject unknown keys, unsupported algorithms, malformed envelopes, invalid signatures and oversized inputs.

A valid signature authenticates the bytes; it does not establish freshness. The Suite must compare the signed version to the installed/accepted release version and persist anti-downgrade state. Do not rely only on local wall-clock time to prevent replay. An explicit, reviewed downgrade flow must be separate from normal update handling.

## Current implementation checkpoint — 12 December 2026

Suite PR #185 is an open draft. Its current head is `99f7142e722eff794b3432ad1c572724bffc6834`. It contains the main-process-only signed-catalogue client, persistent anti-replay store and manual Apps-screen check. The client checks the official latest Brightdesk Suite GitHub Release, validates the expected manifest/signature asset URLs and redirect hosts, applies bounded downloads, verifies the exact Ed25519-signed Release Tools v1 manifest, checks the signed version against the release tag, and stores the highest accepted stable version in the user's Brightdesk application-data directory.

The draft collector connects the Suite's owner-gated release workflow to the canonical Release Tools v1 builder and signer:
- It creates a short-lived GitHub App installation token scoped to the private Release Tools repository with `contents:read`.
- It checks out immutable Release Tools PR #16 head `a76d206f73fdf63823e96333f32668e134c04cdb` with `persist-credentials: false` and runs that revision's tests before using the builder or signer.
- It stages exactly one real installer for each of the 11 targets and six required formats. Missing/duplicate files, symbolic links and unsafe names fail closed. Current embedded-product builds all record the exact Suite workflow `github.sha`.
- It generates and audits the canonical 66-installer manifest before signing its exact bytes with Ed25519.
- It verifies the signature using the Suite's bundled public-key allow-list, rechecks every installer's actual byte size and SHA-256, and writes a combined `SHA256SUMS.txt` for the 66 installers, manifest and signature (68 entries).

The Suite's bundled production public-key allow-list is intentionally empty. Final collector verification therefore refuses to pass until the owner approves and pins the matching public key. No production public key, App credential or signing secret is created or changed by these draft changes. The workflow expects protected settings named `BRIGHTDESK_RELEASE_TOOLS_APP_ID`, `BRIGHTDESK_RELEASE_TOOLS_APP_PRIVATE_KEY`, `BRIGHTDESK_RELEASE_SIGNING_PRIVATE_KEY` and `BRIGHTDESK_RELEASE_SIGNING_KEY_ID`; the owner must provision them through GitHub settings after approval. Never inspect or request their values in chat.

The Apps-screen catalogue check is a trust check. The Suite draft also has guarded main-process downloads for the ten approved product IDs. It resolves Windows x64 NSIS EXE, macOS universal PKG, and Linux x64 DEB or portable AppImage metadata from the verified catalogue; the renderer supplies only the product ID and an allow-listed Linux format choice. The downloader rebuilds the official release URL, follows only approved GitHub asset redirects, streams to a temporary file, checks the signed byte size and SHA-256, prevents overwrites, and reuses an existing download only after re-verifying its bytes. A verified AppImage receives executable permission only after the byte checks pass. Files are saved in `Downloads/Brightdesk Verified Installers`. The Apps screen offers separate Download DEB and Download AppImage (portable) actions on Linux. The main process re-verifies the file, shows a confirmation dialog with Cancel as the default, and only then opens an installer or runs the portable AppImage. Cancellation leaves the verified file in place. Running an AppImage or opening an installer does not count as an OS-managed installation. The download/open actions stay hidden until the main process accepts a signed catalogue, and the production public-key allow-list remains empty, so they are not active in the current draft build.

The Apps manager compares confirmed Windows, macOS and Linux DEB stable versions against the latest accepted signed release and shows Update available only when the signed version is newer. It offers a manual Download update action; the customer still opens the installer and approves the operating-system steps. Portable AppImages are excluded from this badge until their version/install-state flow is separately managed. No automatic package download or installation occurs.

The Suite now also performs read-only native installed-state detection in its trusted main process. Windows checks exact Brightdesk uninstall-registry records; macOS checks the application bundle identifier in standard system/user Applications folders; Linux checks the DEB package manager. A positive record confirms an installed product. Missing/unreadable records are reported as unknown rather than absent where portable or non-standard copies may exist (particularly Linux AppImage). The Apps manager keeps `Open in Suite` distinct from `Open installed app`; the latter performs a fresh main-process native-state check before launch. A download or opened installer never sets installed state.

The current Suite PR #185 head is `0b2bb1b3b5a217b3e55f15c851fa70d336428e49`, which adds a documentation-only correction to the previously validated code. On the exact preceding code head `8f553b699cc265155fbb15d73c0c0d24f4b79fe0`, the quality gate passed (429 Node tests passed, 0 failed, 4 skipped; 2 Vitest tests passed), README freshness and full Linux/macOS Suite CI passed, and Rust Node-API passed. On the current documentation-updated head, quality, README and Suite CI passed again; the fresh Rust Node-API run `48909346003` remains in progress at the Rust workspace check/build step. Recheck exact-head status before relying on this snapshot. The collector has not been manually dispatched and no real 66-installer bundle has been built, collected, audited, signed or published.

Common-Libs PR #23 and Release Tools PR #16 remain open draft dependencies. Their latest recorded CI runs ended as failures without retrievable job-step detail; their source tests cannot be claimed as passed from those runs. The Suite draft pins immutable Release Tools revision `a76d206f73fdf63823e96333f32668e134c04cdb`. The latest Release Tools PR #16 head is `ec78a02251b511dd816833d1f2f30ec98b70c88f`; the builder, signer, signing CLI, signature schema, package manifest and vendored Common-Libs verifier have identical blob SHAs at both revisions. Release Tools CI run 48902220005 and Common-Libs CI run 48898236709 ended in failure with no retrievable job steps/logs, so those dependencies remain unverified open drafts and must be reviewed/merged before production use. The Suite PR must remain unmerged until the dependencies are resolved and its exact-head checks pass.

The download and confirmed-open code is drafted, but customer use remains gated by owner-approved public-key provisioning and signed public release assets. The Suite does not yet confirm OS installer completion or implement platform-specific update/repair/uninstall, rollback or user-data-preservation flows. Those native acceptance gates remain outstanding. Brightdesk-AI remains internal engineering guidance only and is never shipped or a customer runtime dependency.

## Linux desktop identity alignment

The Suite's native AppImage recognition expects each standalone product package to use the canonical desktop-entry filename `org.brightdesk.<product-id>.desktop`. The standalone product repositories must configure both `extraMetadata.desktopName` and Electron Builder's `linux.syncDesktopName: true`; this is packaging metadata only and must not create duplicate release catalogues or signing keys.

Five product PRs were opened on 12 December 2026:
- Pages PR #276 adds `org.brightdesk.pages.desktop`; its first test run exposed a pre-existing duplicate `PRODUCT_SLUGS` declaration on main, tracked separately from the packaging change. Pages PR #277 removes the duplicate import and updates the import regression test. Its latest head is `4cf8f40557b5eea4f479040289b4fd47f05a1707`; README freshness passed, while archive validation and product tests are still in progress. A previous attempt exposed a malformed regular expression in the updated test; that assertion is now line-based and a fresh run is active.
- Lists PR #41 adds `org.brightdesk.lists.desktop`; all three checks ended in failure with no steps or job logs. Mark it unverified, not a confirmed source-code failure.
- Planner PR #47, To Do PR #46 and Workspace PR #46 add their product-specific desktop names and synchronisation; quality, README freshness and native validation passed for all three.

All five remain draft and unmerged. The production public-key allow-list remains empty; there is no real 66-installer build or published release. The product packaging changes do not configure production keys or customer updater feeds.

## Customer application lifecycle

Keep the following states separate for every product:
- Available in the trusted release catalogue.
- Included in the integrated Suite.
- Installed as a verified OS application.
- Running.
- Update available.
- Downloaded and verified.

Never infer an OS installation from Suite membership, a shortcut, app card, filesystem guess or running window alone.

The Suite Apps screen is the single customer-facing management surface for the ten-product family. It must expose truthful, state-dependent actions and must not create another customer launcher or an eleventh product. The design should support:
- Search and useful filters.
- Clear card and compact list/table layouts.
- Verified installed and latest compatible versions.
- Install, Open, Update and Uninstall only when their prerequisites are met.
- Visible progress, failure detail and retry/repair guidance.
- Explicit customer confirmation before install or update.
- User-controlled update checks; never automatic installation.
- Clear separation of Add to Suite/Remove from Suite from OS installation/uninstallation.
- User-document and settings preservation during update and normal uninstall.

Keep platform-specific install and removal operations in trusted main/native processes, not the renderer. Download only from approved Brightdesk-controlled release URLs. Stage to a private temporary location, verify the full package SHA-256 against the signed manifest, then hand off to the platform-native installer. Do not execute downloaded content in a renderer or bypass OS package protections.

## Product-repository responsibilities

Do not add one copy of the signing private key, one product-specific signing system, or a second independent updater catalogue to each of the ten product repositories.

Each product repository must:
- Keep its own main-branch source, tests, legal notices and native installer build configuration.
- Be built from its exact reviewed source commit by the central release pipeline.
- Produce the platform package formats assigned by the canonical release schema.
- Preserve a common approved version where the release contract requires it.
- Provide platform install, launch, update/repair and uninstall acceptance evidence.
- Preserve user data and settings on normal removal.
- Keep existing updater code disabled unless the owner-approved shared release architecture explicitly enables a compatible feed.

If a product needs a feature that is genuinely product-specific, implement it in that product repository and test it there. Do not duplicate Suite-level lifecycle coordination in every product.

## Failure recovery

Before enabling installation or updates, test:
- Interrupted, truncated and hash-mismatched downloads.
- A malformed, untrusted, unsigned or replayed manifest.
- Wrong OS, architecture, package format, product identity or version.
- Installer failure before and after files are replaced.
- Process exit, app restart, retry and repair paths.
- Rollback or restoration of the previous version where the platform permits.
- Preservation of user documents, settings and recovery data throughout update and uninstall.
- Linux AppImage and DEB update/removal separately.
- Windows and macOS native installer and package-manager behaviour separately.

Never silently downgrade, delete customer documents, mark an install successful before platform evidence exists, or present an unavailable action as working.

## Cross-repository implementation order

1. Read the current Suite, Release Tools, Common-Libs and all ten product repository instructions and release files.
2. Inspect current default-branch SHAs, open PRs/issues and current exact-head workflow runs. Identify duplicate, stacked, stale or conflicting work before editing.
3. Reconcile the Suite's lifecycle model with Release Tools' canonical manifest schema. Do not maintain two incompatible schema definitions.
4. Complete Common-Libs signature verification tests and pin its reviewed exact commit/blob in consumers.
5. Complete Release Tools signer tests and protected-workflow design. No production secret may be inspected, created or changed by the agent.
6. Integrate the manifest verifier into the Suite trusted main process; add the reviewed public key only after key provisioning and release approval decisions.
7. Complete the Suite Apps lifecycle state model, discovery, verified downloads, platform adapters and customer-facing UI.
8. Ensure the central release pipeline consumes the ten product repositories as exact source inputs and the Suite as the Suite source input.
9. Add product-specific acceptance tests where necessary, without duplicating the central catalogue, signature key or Suite manager.
10. Verify all 66 real packages and their public URLs, then run native installation/update/rollback/uninstall/data-preservation tests on GitHub-hosted Windows, macOS and Linux runners.
11. Keep all work in focused reviewable PRs. Never merge or publish without explicit owner approval.

## Evidence rules

Record the exact commit SHA, workflow run ID, operating system, architecture and evidence for every verification statement.

Distinguish:
- passed;
- failed after steps executed;
- skipped by design;
- cancelled;
- queued;
- runner allocation failure before any steps;
- not run;
- not yet implemented.

A job with `runner_id: 0`, an empty runner name and no executed steps is a runner-allocation blocker, not a test result. Never count it as a source-code pass or failure. Do not claim the 66 artifacts exist until the files themselves have been built, collected and verified.

## Non-negotiable boundaries

- Brightdesk is free forever.
- No customer accounts, sign-in, passwords, billing, ads, telemetry, analytics, cloud sync, collaboration service, crash reporting, remote AI or customer document/text uploads.
- No mandatory Brightdesk Services or Brightdesk-AI dependency.
- No paid runners, paid APIs or metered external service.
- Official update and approved Brightdesk language-resource access only.
- No personal MacBook or other personal device as a build/release dependency.
- No source, branding, logo, artwork or distinctive UI copied from Craft Launcher or any other third party. Use it only as capability research.
- No direct commits to main, force-pushes, auto-merges, publication, release tags, secret/configuration edits, or Project #4 writes without the explicit permission required by the operator's instructions.
