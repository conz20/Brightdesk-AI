# Brightdesk-AI

<p align="center"><img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk portfolio architecture: ten customer applications and a separate private AI engineering control plane" width="100%"></p>

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Current repository portfolio — 23 November 2026

The live GitHub inventory for owner `conz20` confirms **27 Brightdesk repositories**, all unarchived and using `main` as their default branch:

- **One Suite:** [Brightdesk-suite](https://github.com/conz20/Brightdesk-suite).
- **Exactly ten customer products:** [Pages](https://github.com/conz20/Brightdesk-Pages), [Sheets](https://github.com/conz20/Brightdesk-Sheets), [Decks](https://github.com/conz20/Brightdesk-Decks), [Notes](https://github.com/conz20/Brightdesk-Notes), [Database](https://github.com/conz20/Brightdesk-Database), [Forms](https://github.com/conz20/Brightdesk-Forms), [Lists](https://github.com/conz20/Brightdesk-Lists), [Planner](https://github.com/conz20/Brightdesk-Planner), [To Do](https://github.com/conz20/Brightdesk-To-Do) and [Workspace](https://github.com/conz20/Brightdesk-Workspace).
- **One separate AI engineering repository:** [Brightdesk-AI](https://github.com/conz20/Brightdesk-AI). It is not a customer product and must never be bundled into customer software.
- **Fifteen shared, engineering and supporting repositories:** [Fonts](https://github.com/conz20/Brightdesk-Fonts), [Localization](https://github.com/conz20/Brightdesk-Localization), [Engine](https://github.com/conz20/Brightdesk-Engine), [Design System](https://github.com/conz20/Brightdesk-Design-System), [Common Libraries](https://github.com/conz20/Brightdesk-Common-Libs), [Common Actions](https://github.com/conz20/Brightdesk-Common-Actions), [Developer Tools](https://github.com/conz20/Brightdesk-Developer-Tools), [Extensions](https://github.com/conz20/Brightdesk-Extensions), [Wiki](https://github.com/conz20/Brightdesk-Wiki), [Release Tools](https://github.com/conz20/Brightdesk-Release-Tools), [Services](https://github.com/conz20/Brightdesk-Services), [Type Preview](https://github.com/conz20/Brightdesk-Type-Preview), [Assets](https://github.com/conz20/Brightdesk-Assets), [Printing](https://github.com/conz20/Brightdesk-Printing) and [Voice](https://github.com/conz20/Brightdesk-Voice).

The portfolio breakdown is **1 Suite + 10 customer products + 1 separate AI engineering repository + 15 shared/engineering/supporting repositories = 27**. Brightdesk-Printing and Brightdesk-Voice are engineering repositories, not extra products. Brightdesk-Type-Preview is local/offline supporting infrastructure. Brightdesk-Services is experimental, optional, owner-operated infrastructure only; it must never be a customer runtime dependency.

### Repository visibility discrepancy — 23 November 2026

The live inventory currently reports **13 public repositories and 14 private repositories**. This conflicts with the permanent requirement that all 27 Brightdesk repositories remain private. No visibility, permission, repository, account or branch-protection settings were changed. Public visibility must not be treated as owner approval or as evidence that a repository is safe to publish.

The 13 repositories currently reported public are Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Database, Brightdesk-Forms, Brightdesk-Planner, Brightdesk-To-Do, Brightdesk-Workspace, Brightdesk-Design-System, Brightdesk-Extensions, Brightdesk-Wiki and Brightdesk-Assets. The other 14 repositories are currently reported private. Refresh this evidence before every later report; do not carry it forward as permanent state.

A repository count, open pull request or successful isolated test does not prove production readiness. Track source code, exact-head tests, consumer integration, native platform builds, runtime behaviour, installer/uninstaller evidence and release acceptance separately.

### Current engineering and verification status — 23 November 2026

- **Brightdesk-AI PR #28:** open/draft at exact head `f6ebb6f122425f10775d387c6f99c0fe67c67aad`; all four associated workflows are cancelled. No current-head pass is claimed. Keep this PR draft and unmerged.
- **Brightdesk-AI PR #27:** open/draft at `1c0457103c6204e8f51f321940a5eccde91fa7dd`; ecosystem audit, README freshness and Rust Node-API passed, but portfolio Rust verification failed. Eleven matrix jobs: Decks, Database, Notes and Forms passed; Lists, Planner, Pages, To Do, Sheets, Workspace and Suite failed. This PR and branch remain read-only.
- **Brightdesk-AI PR #26:** open/draft at `ed8fda3579237c3d08399d0eef87c3a336bd47a1`; no current-head workflow run was returned. Keep read-only.
- **Brightdesk-AI PR #33:** open, not draft, at exact head `50a21df280e1f25e81affd58d9a931b65a392361`. Its ecosystem audit and portfolio Rust verification are pending; README freshness and Rust Node-API are queued. No current-head checks have completed.
- **Engine and Localization:** Engine implementation PR #1 and Localization dictionary-pipeline PR #3 are merged. Engine PR #8 (head `8f1b22085dfcf95e44679ffd9b0c747a339b89b9`) has a cancelled quality run. The Engine status-documentation PR #6 also has a cancelled run. Localization's 92 catalogue entries remain metadata until individual dictionary assets, provenance, rights, checksums, notices and product integrations are verified; no production pack is approved.
- **Fonts:** main is `979bd37e7b122c9ed6177e6bb67dd045b5a4e2e0`; the catalogue remains empty. PR #4 is open/draft and its recorded quality run passed.
- **Printing:** foundation PR #1 is merged. PR #2 is open/draft at `6d65982afd49cf129153999e2855828ee71b6f63`; its quality workflow passed. Real printer acceptance on Windows, macOS and Linux remains outstanding, and this does not complete Suite or product integration.
- **Voice:** bounded-buffer PR #4 is now merged despite its workflow being cancelled; this is not a passing-test claim or customer approval. Microphone-capture PR #30 is open/draft at `8ec7b91047ff2b3daf795c00a0ebb32f19d7b979`; its current workflow is pending. No product integration or customer release is approved.
- **Wiki:** former PR #3 is merged. Successor PR #8 remains open/draft at `e257bb0eaf56d2075997537e51f0546f212ce576`. Predecessor head `28bb9a332dab1c87776d15d326ac53f62274709b` passed 104 tests, 50-file/141-link checking, Jekyll build and output audit, but the audit found 34 pages rather than the approved 12. Follow-up commits remove an obsolete Cloudflare URL and add a regression check; no exact-head run has yet been returned for the latest branch. The repository is public, the account plan is unverified, and no GitHub Pages deployment or public customer URL is verified.
- **Release Tools:** implementation PR #1 is merged. Its read-only audit remains fixture-tested only; no real 66-artifact release bundle has been proven.
- **Suite release:** PR #78 remains open/draft at `ff3602eb89da13b1a8f2c6d88d3870440fd978b8` with no current-head workflow run returned. PR #119 is open/draft at `28576cab9f64144f194a7652ad8b9c4118c958ce`; its quality gate, Suite CI and README freshness workflows all failed.
- **Release status:** Brightdesk 0.1.0 is not ready. The Suite plus ten products still require coherent exact-version installer and uninstaller evidence across all supported platforms, real artifacts, checksums/notices, and per-product data-preservation acceptance.

### Historical implementation and verification tracker — 8 November 2026



This tracker records the implementation state separately from repository presence and PR status:

- **Brightdesk-suite:** Suite home, fixed compact labelled sidebar and product management are under review. PR #97's reported CI checks passed. PR #78 still fails during the Linux/Windows cross-platform packaging stage after the Suite and ten macOS product installers and native Mac engine checks passed. The final bundle and security audit steps were skipped; no release is published.
- **Ten products:** the individual product workspace and adaptive navigation work is on the ten open draft product PRs. Their individual product-window CSS is synced to the Design System contract, with updated tests and README wording. Earlier product CI attempts failed in the product test and README-freshness checks, and installer builds were skipped. Workflow logs were unavailable, so those failures remain unresolved and no product PR is merge-ready.
- **Brightdesk-AI:** private portfolio audit and pinned Rust matrix are under review. The matrix pins the exact reviewed product revisions and includes separate validation jobs for Fonts, Common Actions, Wiki, Extensions, Common Libraries and Developer Tools. The latest workflow attempt is queued/pending; no new shared-foundation job is marked passed until its exact job result is recorded.
- **Design System:** canonical product-window shell and navigation-state artwork are under review. Its design artwork remains illustrative, not a real product screenshot.
- **Fonts:** metadata schema, intentionally empty catalogue, licence/redistribution verifier and eight regression tests are implemented on PR #1. No font binaries are approved or bundled. Exact Node.js 24.22.2 CI verification is pending.
- **Localization:** worldwide dictionary catalogue, pack index, source/licence review records and catalogue tests are implemented on PR #3. Its quality workflow is queued; pack publication/consumption must remain gated by engine compatibility and licence review.
- **Engine:** Rust core and resource-path tests exist in the Engine repository PR. No current product release is certified by repository presence alone.
- **Common Libraries:** JSON clone/read/write helper with eight contract tests and API docs implemented on PR #1. Pages, Sheets, Decks and Notes are identified as candidate consumers only. No product has imported the package; offline-safe distribution and at least two real consumer contract tests are still required before adoption.
- **Common Actions:** first pinned Node.js 24.22.2 composite action with contract tests implemented on PR #1. No product workflow has been migrated.
- **Developer Tools:** read-only project doctor CLI and seven regression tests implemented on PR #1. It inspects local metadata only and does not execute project scripts or make changes. Exact Node.js 24.22.2 CI verification is pending.
- **Extensions:** versioned manifest schema, allowlisted permission contract, package-path/licence validator, static example and nine regression tests implemented on PR #1. No runtime or loader exists; the example code is not executed and no extension capability is currently granted.
- **Wiki:** Markdown-first architecture, development, security, release and ten product guides implemented on PR #1, with local-link checker and six regression tests. It is not a hosted site.
- **Release Tools:** read-only release manifest/artifact audit implementation is under review on PR #1.
- **Services:** first device-enrollment and encrypted-payload transport API foundation is under review on PR #1. It is not production-ready, no product consumer is connected, and end-to-end encryption has not been implemented.

**Completion rule:** open pull requests, green documentation checks and passing isolated unit tests do not by themselves count as a repository completed. Completion requires the implementation, required tests, platform or consumer integration evidence, documentation accuracy and acceptance checks for that repository. No PR in this tracker is automatically merged or released.

This inventory verifies repository presence and private visibility. It does **not** prove that the shared packages are implemented, published or consumed by the products. The ten products remain independent source repositories, and the Suite coordinates their customer-facing desktop experience. Brightdesk-AI supports private engineering workflows; it is not shipped to customers and is not required for normal product operation.

The complete ownership and dependency plan is in the [Suite developer ecosystem architecture](https://github.com/conz20/Brightdesk-suite/blob/main/docs/DEVELOPER_ECOSYSTEM_ARCHITECTURE.md). The AI auditor's current code-repository coverage must be checked separately; documentation inventory must not be treated as proof that automated auditing already covers all 23 repositories.

## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. The ten application repositories are now established. Do not create duplicate product repositories or add products outside this approved set.

## Permanent free and no-account requirement

Brightdesk is free forever. Do not introduce subscriptions, paid tiers, premium features, account-based restrictions or customer-facing metered services. Brightdesk Suite and each of its ten products must work without user accounts, passwords, customer profiles, sign-up, sign-in, email registration, cloud identity or account recovery. Customers must never have to log in, create an account, enter a password or pay to use any product. This applies to the integrated Suite and to products used independently. Local features must remain usable offline and without Brightdesk-Services. No customer synchronisation, cloud storage or remote device-pairing service is approved. Any device identifiers or operator secrets in Brightdesk-Services are limited to owner-operated local experiments and must never become customer accounts or a product dependency. Brightdesk-AI must not introduce customer identity or account requirements into product workflows. GitHub access protecting private engineering repositories is separate from the product experience.

## Brightdesk visual and platform contract

Brightdesk-AI is the private engineering control plane, not a customer-facing product. Its audits and development guidance must treat the Suite's [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) as the source of truth for all ten products. Do not invent new products, substitute generic or emoji icons, or create separate Windows/macOS/Linux visual identities.

**5 November 2026 consistency audit:** all ten approved product repositories contain a shared portfolio-level UI styling layer, common focus-visible and reduced-motion treatments, a product-specific original icon/accent and a link to the central visual standard. All ten product entry points also enforce a blocking Terms and Conditions acceptance gate before opening the workspace. Their configured desktop package targets are Windows x64 NSIS (.exe), universal macOS (.dmg/.pkg/.zip), and Linux x64 AppImage/.deb.

The style-source review confirms common design tokens and shared interaction rules; it is not a substitute for visual comparison of genuine running application windows. The package formats are configured targets, not proof of successful native builds, installation, updates or uninstallation. Keep these checks separate in every audit and report any missing platform evidence as unverified.

## Adobe and external creative-software exclusion boundary

Microsoft is Brightdesk's primary design and product inspiration. Adobe Creative Suite is permitted only as a secondary capability and workflow reference. Brightdesk must not include, install, bundle, depend on, integrate with, launch, or require any Adobe application, plug-in, runtime, SDK, or service. This applies to the Suite, all ten customer products, and every customer installer.

The audit must distinguish harmless documentation and design references from evidence in dependency manifests and lockfiles, installer/build configuration, packaged contents, and runtime launch paths. A keyword match in a README is not a product dependency. Conversely, a clean text search is not proof that an application, service, or binary is absent. Findings must be recorded per repository and file path, with their evidence category and scan coverage. Unreadable files, truncated trees, omitted candidates, and uninspected artifact contents remain partial or unverified; the audit must never convert missing evidence into a compliance pass.

**Initial evidence review — 14 November 2026:** the live inventory contains 27 private repositories, all on `main`, unarchived, and with complete recursive Git tree responses. The 26 available root Node.js manifests declare Node.js 24.22.2 and show no Adobe-related dependency names. The 18 discovered `package-lock.json` files contain no Adobe-related package names or resolved Adobe URLs. The inspected Suite, Engine and Voice Cargo lockfiles and the four newer product Rust manifests contain no Adobe-related names or URLs. GitHub code search returned three Suite documentation/reference mentions and no Adobe-term matches in the other 26 repositories. The three Suite references are not evidence of a shipped dependency; one older Wiki page uses broad design-reference wording and should be kept clearly secondary to Microsoft. This review does **not** verify every source file, external service call, installer manifest, or built installer payload, so it is not a compliance certification.

## Product version relationship

Brightdesk Office Suite owns its customer-facing release version. Its first official customer release is **0.1.0**, sourced from the suite repository's root `package.json`. Brightdesk-AI has no customer release number, is not included in customer downloads, and must not assign or override the suite's version. It reads the declared product version from each repository and checks compatibility against the product's actual interfaces. Any private tooling metadata is not a Brightdesk product release identifier.

## Current implementation status

The complete read-only auditor improvements from [PR #20](https://github.com/conz20/Brightdesk-AI/pull/20) are now merged into `main` in commit `04b89493d380588df7f3f17d80dc60fbb3fe9e8c`. The auditor now:

- Checks repository metadata, visibility, default branch, root entries, and the approved application scope.
- Reads package manifests without executing application code.
- Reports declared versions, Node.js engine requirements, lockfile presence, test/preflight/licence/lock-verification scripts, build and verification targets, and whether a release script may publish.
- Recursively inventories test candidates across the repository, applies Node.js 24 automatic discovery rules, preserves exact repository-relative paths, and reports selected versus omitted candidates.
- Treats ambiguous commands, directory selectors, globs, wrapper commands, sharding, failed-test reruns, hidden-path exclusions and bounded/incomplete listings conservatively rather than overclaiming test coverage.
- Distinguishes GitHub primary and secondary API rate limits from ordinary permission failures, including rate limits returned as HTTP 403.
- Preserves inaccessible and partial results instead of treating missing evidence as a pass.

The PR's exact source tree was tested on the owner-managed private Mac runner using Node.js **24.22.2** and npm **11.19.1**. Run [41757065412](https://github.com/conz20/Brightdesk-AI/actions/runs/41757065412) passed **67 tests, 0 failed, 0 skipped**. The merged commit has the same Git tree as that tested PR head. The cross-repository inventory job was skipped on the pull-request event; this is not evidence that the separate portfolio audit has run.

See the [Node.js 24.22.2 test-runner documentation](https://nodejs.org/docs/v24.22.2/api/test.html#running-tests-from-the-command-line) for the automatic discovery rules.

Historical 4 November 2026 inventory note: four application repository lookups returned HTTP 404 at that time. The 5 November inventory above supersedes this earlier repository-existence result.

The latest connector-based inventory is recorded in [the 4 November 2026 read-only audit](reports/CONNECTOR_ECOSYSTEM_AUDIT_2026-11-04.md). It records current visibility, package capabilities, recursive test candidates, explicit test omissions, and remaining access limitations. This is not a scheduled/manual GitHub Actions audit run.

## What is and is not verified

The auditor inventories declarations and test-file selection. It does not execute application test scripts and therefore does not prove that application tests pass.

The manifest inventory reports declared build and verification commands. It does not prove that those commands succeed or that Windows, macOS, or Linux installers work.

The separate public Brightdesk-Pages maintenance controller has now verified its GitHub App connection. The successful private-AI validation runs [41607999896](https://github.com/conz20/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/conz20/Brightdesk-Pages/actions/runs/41608000023) checked out the current Brightdesk-AI revision `39e667f773dc5878a4a0d0cf5ab9cdb76997f507` using a short-lived Contents: Read-only token and passed all 17 Brightdesk-AI unit tests.

The first trusted-push maintenance run [41608485072](https://github.com/conz20/Brightdesk-Pages/actions/runs/41608485072) confirmed read-only token creation and private checkout for all six existing private repositories. Its Linux checks passed for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. Brightdesk-suite reached `npm test` but failed nine UI integration tests. Inspection found missing static DOM elements in the Database, Forms, Planner and Workspace modules, plus missing Lists renderer elements and accessible labels. The correction is merged in [Brightdesk-suite PR #30](https://github.com/conz20/Brightdesk-suite/pull/30), commit `303ffe89a85991b790477c5ddb8768bfe4cfa164`; a new DOM contract test checks module references and unique IDs. The full Suite test command has not yet been rerun after this fix. Follow-up remains in [issue #27](https://github.com/conz20/Brightdesk-suite/issues/27).

The trusted-push trigger runs the six daily private-project checks after controller changes reach `main`. The weekly Windows/macOS/Linux installer matrix was skipped on this ordinary push, as intended. No installer build, installation, first launch, upgrade, or uninstall is claimed as verified by this run.

No application feature, full source review, dependency audit, accessibility audit, actual app test run, installer installation, first launch, upgrade, uninstall, rollback, or public release is proven by the read-only auditor.

## Safety

Brightdesk-AI is private. Its source, prompts, private reports, credentials, and internal instructions must never appear in public app repositories, installers, update feeds, customer telemetry, or release artifacts.

The auditor is read-only. It cannot write to application repositories, create repair branches, open or merge repair pull requests, publish releases, or change repository settings. Any future repair capability must be isolated, separately permissioned, tested, and reviewed. The owner retains approval of merges, releases, permissions, and repository changes.

The Brightdesk-AI workflow candidate in [PR #33](https://github.com/conz20/Brightdesk-AI/pull/33) restricts the owner-managed private Mac self-hosted runner. Its unit-test job runs only for pull requests authored by `conz20`, scheduled runs on `main`, and owner-triggered manual runs on `main`. The separate read-only inventory job runs only on scheduled `main` or owner-triggered manual `main` runs; it never runs on a pull request or a manually selected feature branch. Both jobs use `contents: read`. The branch also corrects the scheduled audit's owner setting to `conz20`, so it scans the live repository owner rather than the obsolete account name. Checkout credentials are not persisted, and automatic package-manager caching is disabled. The workflow pins `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, and `actions/upload-artifact` v7.0.2 to immutable commit SHAs; all three use the Node.js 24 action runtime. The owner-managed Mac runner reports version 2.338.2, above the Node.js 24 action-runtime minimum.

**Branch-protection limitation:** GitHub's current branch metadata reports `main` as `protected: false`. The connected GitHub integration cannot read the classic branch-protection details, and the private-repository rulesets endpoint returned an upgrade restriction. GitHub documents branch protection and rulesets for private repositories as requiring GitHub Pro, Team, or Enterprise; GitHub Free supports them only for public repositories ([branch protection plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches) and [ruleset plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets)). Brightdesk-AI will remain private and no paid upgrade will be enabled. Therefore, do not claim GitHub-enforced required reviews or status checks are configured; the owner's review remains a manual approval gate.

Use a dedicated GitHub App and short-lived, least-privilege tokens. Do not introduce a broad personal access token. The public Brightdesk-Pages controller must not publish private source, raw private logs, or private build artifacts. One diagnostic attempt exposed a base64-encoded list of failing test names in a public workflow log (run [41614218118](https://github.com/conz20/Brightdesk-Pages/actions/runs/41614218118)); no assertion messages, source contents, or stack traces were included. This was corrected in [Brightdesk-Pages PR #16](https://github.com/conz20/Brightdesk-Pages/pull/16): the summary is now held in a runner-local temporary file and only its path is passed between steps. The old run log remains and should be deleted by the repository owner from GitHub Actions. Automatic private issue reporting is currently blocked: the runner's separate issue-only token request receives HTTP 422 because the Brightdesk maintenance GitHub App installation has not been granted Issues: Read and write. The workflow restricts that token request to Brightdesk-suite and uses it only to post sanitised test-name summaries to issue #27; the ordinary checkout token remains Contents: Read-only. No Contents: Write permission is requested.

All ten products must work independently of Brightdesk-AI. No customer should need a Brightdesk account, sign-in, subscription, model provider, private AI service, or Brightdesk-AI credential to use Brightdesk.

## Availability

Scheduled workflows are best-effort, not an always-on service. GitHub may delay, limit, or fail jobs. A continuously running worker requires separately approved hosting and operating costs.

The public maintenance controller runs on GitHub-hosted runners and avoids relying on the failing private-repository runner path. Its GitHub App credentials and private-repository read access have been verified by completed workflow runs. No paid AI API, paid AI key, paid runner, or paid overage is part of the current design.

## Next development stage

Stage 3 is the quality and research engine. The first static workflow inventory is recorded in [WORKFLOW_SECURITY_INVENTORY_2026-11-03.md](docs/WORKFLOW_SECURITY_INVENTORY_2026-11-03.md). The initial review found 26 mutable action references across the seven Brightdesk-suite workflows. This was remediated in [Brightdesk-suite PR #29](https://github.com/conz20/Brightdesk-suite/pull/29), merged as commit `61be8535b7d2222de4b483f3843fc02de6cfccf7`: all 26 references are now pinned to immutable SHAs, and the two generated-file workflows grant write permission only to their committing jobs. Issue #28 is closed. The private Suite runner-allocation issue remains in [issue #23](https://github.com/conz20/Brightdesk-suite/issues/23). The nine failing Suite UI integration tests were traced to missing shell DOM markup and corrected in [PR #30](https://github.com/conz20/Brightdesk-suite/pull/30). The next gate is a complete Node.js 24.22.2 Suite test run after that merge, followed by the non-publishing installer matrix. Detailed scope and acceptance criteria are in [the Stage 3 quality-engine plan](docs/STAGE_3_QUALITY_ENGINE_PLAN.md).

The current sequence and completion gates are maintained in [the implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md).


## Latest release-readiness check — 3 November 2026

- Brightdesk Office Suite remains the only customer product release and its first customer-facing version remains **0.1.0**. Brightdesk-AI's private package manifest has no version field. Brightdesk-AI is not a separately versioned customer product.
- The public Brightdesk-Pages validation workflows previously checked out a hard-pinned older Brightdesk-AI commit. Both workflows now check out the current main branch and record the exact private AI commit SHA in the workflow summary. A Pages regression test protects this behavior. The new workflow execution has not yet been confirmed as passing, so the current AI revision must not be described as freshly validated until that run succeeds.
- The latest repeat of the public maintenance run tested Brightdesk-suite commit d504abfa7084b6907235210b69c5d84f4b55f3ba under Node.js 24.22.2. Checkout, runtime setup, lockfile verification, locked dependency installation, licence verification and release preflight passed; the full Suite npm test command failed. The private output was deliberately withheld. Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database and Brightdesk-Forms passed their Linux test jobs. See [Suite issue #27](https://github.com/conz20/Brightdesk-suite/issues/27).
- Suite PR #30 added missing workspace markup and a DOM-contract regression test, but the subsequent full test rerun still failed. The failure is not cleared; no test is skipped or disabled to obtain a green result.
- No Windows, macOS or Linux candidate installer has been verified in this release-readiness pass. Installation, first launch, data persistence, upgrade, rollback, uninstall and assistive-technology acceptance remain unverified.
- Stage 4 is still not an operational autonomous repair agent. The current AI remains read-only; no source-writing worker, repair-PR creator, automatic merger, or public release publisher is enabled. That is intentional: the current GitHub App access is Contents: Read-only, and a write-capable worker needs a separately scoped permission design, isolation, tests, rollback and review before it can safely be enabled.
- No paid AI API, paid runner, paid overage, new customer subscription or customer-facing AI dependency was introduced. No private repository was made public and no product release was published.

The current release gate is therefore **not passed**. Keep the product version at 0.1.0, retain the existing tests, resolve the Suite test failure with private evidence, then run the non-publishing platform build and real installation/runtime checks before claiming release readiness.


## Latest verification update — 3 November 2026

Both Brightdesk-AI validation workflows now check out the current private main branch rather than the older fixed commit. The two latest validation runs succeeded: [private AI validation 41622388441](https://github.com/conz20/Brightdesk-Pages/actions/runs/41622388441) and [AI test coverage validation 41622296895](https://github.com/conz20/Brightdesk-Pages/actions/runs/41622296895). The Brightdesk-Pages controller regression suite also passed all 18 tests in [run 41624129724](https://github.com/conz20/Brightdesk-Pages/actions/runs/41624129724).

The same run confirmed that Brightdesk-suite's full test command still fails after PR #30, while the other five existing private app repositories passed their Linux test checks. The sanitised diagnostic was kept private, but the attempt to post it to issue #27 was rejected with HTTP 422 because the maintenance GitHub App installation does not yet have Issues: Read and write. Instructions are in the [private maintenance runner guide](https://github.com/conz20/Brightdesk-Pages/blob/main/docs/BRIGHTDESK_PRIVATE_MAINTENANCE_RUNNER.md).

The Brightdesk-AI current-main validation workflows are verified; the AI repair-worker, installer/runtime, accessibility, and autonomous repair stages are still incomplete. The customer-facing Suite release remains 0.1.0 and is not yet release-ready.


## Latest verification update — 3 November 2026 (supersedes earlier failure notes)

The Suite test blocker tracked in [Brightdesk-suite issue #27](https://github.com/conz20/Brightdesk-suite/issues/27) is resolved and the issue is closed. The Brightdesk Private Agent Reader successfully posted the sanitised diagnostic using its narrowly scoped Issues: Write permission while retaining Contents: Read. The five remaining failing assertions were fixed in [Brightdesk-suite PR #31](https://github.com/conz20/Brightdesk-suite/pull/31), merged as `c763f8f456a8fae3b50b9308720af2e13a00030f`. The trusted Brightdesk-Pages maintenance run [41631207648](https://github.com/conz20/Brightdesk-Pages/actions/runs/41631207648) ran the complete Suite `npm test` under Node.js 24.22.2 and passed. The controller's 18 tests passed, and Linux checks passed for Sheets, Decks, Notes, Database, and Forms. The README contract was checked again after the final documentation-only update in [run 41631693992](https://github.com/conz20/Brightdesk-Pages/actions/runs/41631693992).

This completes the outstanding Stage 3.3 Suite test gate. It does not complete Stage 3.4: no candidate Windows, macOS, or Linux installer has been built and verified. The private Suite Actions runner remains unavailable before job startup (`runner_id: 0`), so use the trusted public maintenance controller for permitted checks and do not count a private job that never starts as a pass. The latest Suite workflow run [41631559624](https://github.com/conz20/Brightdesk-suite/actions/runs/41631559624) did not produce installer artifacts; its build, collect, and publish jobs were skipped. No installer, real installation, first launch, upgrade, uninstall, accessibility acceptance, or customer release is verified.

The next safe gate is a non-publishing cross-platform candidate build through the trusted maintenance controller, with no release publication. If the existing controller cannot run that matrix without new paid services or expanded permissions, record the exact limitation rather than enabling paid usage or broad credentials. Brightdesk remains at customer version 0.1.0, and all ten approved app names remain fixed.

## Latest verified update — 4 November 2026

The latest trusted maintenance run [41718905454](https://github.com/conz20/Brightdesk-Pages/actions/runs/41718905454) completed with an overall **failure** because the Brightdesk Suite macOS installer job was cancelled without a runner being assigned. Do not describe the workflow as fully successful.

The same run provides these verified results:

- All six existing private Suite/application repositories passed their Linux `npm test` jobs under Node.js 24.22.2.
- Brightdesk Suite's Linux and Windows candidate installer jobs passed build, package/checksum verification, temporary installation, packaged startup/interface validation, and uninstall.
- The Suite macOS job was cancelled with no runner and no executed steps. It is neither a pass nor a product test failure.
- The installer matrix for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms was skipped. Their installer status remains unverified.
- No installer artifacts were uploaded and no customer release was published.

Stage 3.4 is therefore **partially verified, not complete**. Stage 3.5 still requires manual product-workflow, persistence, upgrade, keyboard, screen-reader, contrast, scaling, and accessibility acceptance. Stages 4–6 remain incomplete; there is no operational source-writing repair worker, autonomous merge, or release publisher.

Brightdesk-AI remains private and is not shipped with customer applications. Brightdesk Office Suite remains the only customer product, at version **0.1.0**. Keep publishing disabled and do not enable paid services or broaden permissions to force a skipped or runner-blocked check through.


## Latest Brightdesk-AI verification — 4 November 2026

The merged source tree from PR #20 passed the exact-runtime test gate in [GitHub Actions run 41757065412](https://github.com/conz20/Brightdesk-AI/actions/runs/41757065412), immediately before merge. The owner-managed private Mac runner (version **2.338.2**) used Node.js **24.22.2** and npm **11.19.1**. The repository's actual `npm test` command completed with **67 passed, 0 failed, 0 skipped**. This run includes the workflow security regression test, recursive repository test inventory, Node.js discovery checks, primary/secondary rate-limit classification, and the immutable Node.js 24 `upload-artifact` pin check.

The merge commit `04b89493d380588df7f3f17d80dc60fbb3fe9e8c` has the same Git tree as the tested PR head. The read-only repository inventory job was intentionally skipped because validation used a pull-request event. The audit's separate cross-repository inventory has not yet run; this unit-test pass is not an ecosystem audit or a customer application release gate.


## Rust native engine and AI collaboration — 4 November 2026

Brightdesk-AI includes a Rust library exposed through Node-API 8. Rust performs bounded source chunking and statistics, and normalizes and ranks vectors returned by a separate embedding provider. It does not generate semantic embeddings, call chat models, access GitHub, or hold credentials. Node.js owns repository discovery, provider selection, policy, orchestration, and provenance.

The native engine and its JavaScript fallback are covered by the Rust workflow. The previous verified code revision passed the private Mac checks in [Rust workflow #68](https://github.com/conz20/Brightdesk-AI/actions/runs/41758294889) and the audit unit tests in [workflow #157](https://github.com/conz20/Brightdesk-AI/actions/runs/41758295184). Those checks ran before this ancestry-only integration commit; the updated PR head needs its own fresh status checks. The repository inventory job is intentionally skipped on pull requests.

Brightdesk-AI remains a private developer tool. No customer app depends on it, and no external provider, paid API, automatic source editing, merge, or release is enabled.

## Suite local Qwen interoperability — 4 November 2026

The local Qwen maintenance adapter is proposed in [Brightdesk Suite PR #41](https://github.com/conz20/Brightdesk-suite/pull/41), as a follow-on to [Suite PR #25](https://github.com/conz20/Brightdesk-suite/pull/25). It implements the same Node.js `generate(...)` provider shape. The factory is disabled by default, and the existing local maintenance reply script explicitly opts in. It can only contact the fixed loopback llama.cpp endpoint; it has no remote fallback.

This is contract compatibility, not a live cross-repository model session. The Suite helper and Brightdesk-AI coordinator remain separate workflows. Qwen is a chat model; embeddings use the separate `embed(text)` contract. The Suite adapter's seven focused tests passed on the private macOS ARM64 runner under Node.js 24.22.2 in [verification run #41761550501](https://github.com/conz20/Brightdesk-suite/actions/runs/41761550501). This includes a regression test confirming the server's `--alias` matches the provider's model identifier. The Suite-side adapter also passed a real local inference smoke test on the private macOS ARM64 runner in [run #41762607034](https://github.com/conz20/Brightdesk-suite/actions/runs/41762607034): the pinned llama.cpp b10343 binary and Qwen3-0.6B-Q8_0 model were checksum-verified, llama-server advertised the expected `brightdesk-qwen3-local` model ID, and the Suite provider returned a non-empty response. PR #41 remains a draft because its PR #25 base branch has diverged from current main: main has 92 commits not present on the feature branch, while the feature branch has 30 commits not on main. The two histories need a careful reconciliation followed by a fresh stacked-branch suite run. Current main's full Suite and six app test jobs passed in [run 41631207648](https://github.com/conz20/Brightdesk-Pages/actions/runs/41631207648).


## Local Qwen provider and Suite interoperability — 4 November 2026

Brightdesk-AI now includes `scripts/local-qwen-provider.mjs`, a disabled-by-default chat adapter for the local Qwen3/llama.cpp server. It implements the coordinator's `generate(...)` contract, uses only the fixed loopback endpoint, and has no remote fallback. Tests verify explicit opt-in, coordinator allowlisting, zero-spend policy, private-data blocking, bounded input, and safe failure handling. The latest recorded private Mac checks on PR #17 passed the Node.js suite and native Rust engine workflow.

The Suite maintenance assistant has a matching adapter proposed in [Brightdesk Suite PR #41](https://github.com/conz20/Brightdesk-suite/pull/41), building on [PR #25](https://github.com/conz20/Brightdesk-suite/pull/25). The two adapters share a contract but remain separate workflows; they do not create a live cross-repository model session. Suite PR #41's latest head passed the full focused Node.js 24.22.2 provider verification, plus 9/9 provider/bootstrap regression tests and a real Qwen inference smoke test on the private Mac runner. PR #41 remains stacked on PR #25, whose branch needs to be safely updated to current main and re-tested; the two model workflows are still separate.

ChatGPT remains an external interactive coordinator during development. Any ChatGPT sign-in is separate from Brightdesk and must never become a customer login requirement in the Suite or any product. ChatGPT access is separate from API billing; no OpenAI API usage is configured. Gemini's free API tier has separate data-use terms, while DeepSeek and Claude API usage are metered/prepaid. The consumer Microsoft Copilot app is not a generic model API. No cloud provider is enabled. Local Qwen is the only implemented model adapter under the current free-only setup.


## Historical repository portfolio boundary — superseded 7 November 2026

Older notes in this README describe an earlier seven-repository audit scope and state that Lists, Planner, To Do and Workspace were not separate repositories. Those statements are historical and are superseded by the current 23-repository inventory above. The ten product repositories now exist separately. The AI auditor's implemented discovery scope still requires independent verification and expansion; do not treat the documentation update as proof that the code auditor scans every shared repository.

## Documentation freshness

The README freshness workflow uses the repository's existing private macOS ARM64 self-hosted runner and pins `actions/checkout` to the reviewed full commit `11bd71901bbe5b1630ceea73d27597364c9af683` rather than a moving version tag. Its live check passed on 5 November 2026 after this pin was applied. This verifies the documentation guard only; it does not imply that the separate native-engine test suite passed on the same revision.


The root README is maintained alongside the product, not as an end-of-project task. Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must also update this README in the same pull request. Keep feature status, screenshots and visual references, application icons, setup/build instructions, platform compatibility, and repository links aligned with the latest verified implementation. Describe planned or untested functionality as planned, never as completed. The **README freshness** GitHub Actions check runs on the existing self-hosted macOS ARM64 runner, requires a root `README.md` update whenever a pull request or direct push to `main` changes a non-Markdown file, and uses shell logic compatible with macOS system Bash. A passing check confirms inclusion, while reviewers remain responsible for checking factual accuracy and current visuals.

## Rust validation triggers

The private Rust Node-API workflow runs on pushes to `main`, `feature/**`, and the active PR #24 maintenance branch `maintenance/validate-current-rust-portfolio-2026-11-05`, as well as relevant pull-request changes and manual dispatch. Regression coverage checks that the maintenance branch remains in the push trigger, so changes to Rust-engine tests on PR #24 start a new validation run.


## Auditor implementation status

The portfolio auditor inventories the complete 27-repository structure: one Suite, exactly ten customer products, one separate private AI engineering repository, thirteen shared/engineering repositories, and two supporting repositories. It calculates source-language and support-format inventories from recursive Git trees, excluding generated folders. The scaffold summary classifies each repository as `empty`, `readme-only`, `has-content`, or `incomplete`, and records tracked entries and root-level entries. The report puts empty repositories first and README-only repositories second in a dedicated scaffold-priority table; incomplete scans are listed separately and are never treated as empty. Truncated trees are always classified as incomplete. Git submodule entries also count as repository content.

The auditor classifies Adobe-related evidence separately as permitted documentation references, dependency declarations, installer-content candidates, runtime-launch candidates, or source/manifest references requiring review. It scans targeted dependency manifests and lockfiles, installer/build configuration, selected launcher/runtime source paths, and selected design references. Its path-targeted scan has a per-repository file limit and does not inspect every source file or built installer binary. A result of `no-matches-in-scanned-files` therefore means exactly that; compliance remains `not-certified` until the remaining source and artifact checks are completed.

The 14 November review found no Adobe-related dependency names or resolved URLs in the inspected Node.js manifests, discovered npm lockfiles, or inspected Cargo files. GitHub code search returned three documentation/reference mentions in the Suite and no matching results in the other 26 repositories. These are useful leads, not proof of runtime or installer compliance. The full per-repository scanner still requires successful cross-repository read access before it can produce a complete run.

The current audit implementation is under review in [Brightdesk-AI PR #33](https://github.com/conz20/Brightdesk-AI/pull/33). The live audit and portfolio-validation workflows use a pinned GitHub App token action instead of the old cross-repository credential. The portfolio workflow has eight token-minting step definitions: one inside the 11-project product matrix and seven shared-repository jobs. Each job requests an explicit allowlist of the 26 non-AI repositories with Contents and Metadata read access; Brightdesk-AI itself continues to use its workflow-scoped `GITHUB_TOKEN`. The legacy `BRIGHTDESK_ECOSYSTEM_READ` secret remains untouched and is no longer referenced by either workflow. The connected GitHub integration exposes an installation for `conz20`, but its listing does not identify the App by name and cannot establish whether it is the dedicated Brightdesk audit App. Do not use that listing to claim the audit App is installed or that its repository scope is configured. The dedicated audit App's installation, selected-repository scope and Actions credentials remain unverified until its own Client ID can be supplied and a successful token-creation run is recorded. On the last completed portfolio-validation attempt (run [43557782688](https://github.com/conz20/Brightdesk-AI/actions/runs/43557782688), previous PR head), all 18 jobs failed before checkout because the App Client ID input was empty. That attempt did not test the private key or repository permissions. The current head must pass token creation and source validation before this integration is treated as verified. The setup steps are documented in [the read-only audit App guide](docs/ECOSYSTEM_AUDIT_APP_SETUP.md).

The separate Voice validation job no longer uses a vendored snapshot. It checks out Brightdesk-Voice directly at reviewed `main` commit `ee738b79772d9b8ecdcdd67f0671af2e30de71d1`, with checkout credentials not persisted, then runs the workflow-policy check, Rust formatting, locked workspace tests and Clippy using Rust 1.99.1. These checks remain unverified until the job completes successfully.

## Latest exact-head portfolio update — 14 November 2026

At the prior exact PR #33 head `4968bbb65cec5277c0adf77ba42bfd46bef6de43`, the observed checks were:

- README freshness: **passed** — run [43567986388](https://github.com/conz20/Brightdesk-AI/actions/runs/43567986388).
- Brightdesk Rust Node-API engine: **passed** — run [43567986415](https://github.com/conz20/Brightdesk-AI/actions/runs/43567986415).
- Brightdesk ecosystem audit: **passed** — run [43567986470](https://github.com/conz20/Brightdesk-AI/actions/runs/43567986470). On the pull-request event this verifies the test path only; the live repository inventory remains scheduled/manual on `main`.
- Brightdesk portfolio Rust verification: **failed at configuration preflight** — run [43567986420](https://github.com/conz20/Brightdesk-AI/actions/runs/43567986420).

The failed preflight found both `BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID` and `BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY` empty. It stopped before token creation, cross-repository checkout, or source validation; all downstream matrix jobs were skipped. The private key's validity and the App's repository permissions remain untested. Follow [the read-only App setup guide](docs/ECOSYSTEM_AUDIT_APP_SETUP.md); do not substitute a broad personal access token.

A separate live root-contents spot-check through the connected GitHub integration confirmed all 27 repositories are private, unarchived, and on `main`; every root listing contained entries beyond a README. No empty or README-only root was found. This is not a recursive tree scan and does not certify source, runtime, installer, or release readiness. The evidence and limits are recorded in [the 14 November root-scaffold report](reports/portfolio-root-scaffold-2026-11-14.md).

PR #33 remains open and unmerged. Keep the live recursive inventory restricted to scheduled/manual runs on `main`; do not weaken that boundary to make pull-request checks green. No customer release, repository-visibility change, or merge is performed by this PR.

## Permanent Brightdesk customer boundary: free, accountless and offline

Brightdesk Suite and all ten customer products are free forever. They must never introduce subscriptions, paid tiers, billing, trials, activation fees, customer accounts, sign-in, passwords, profiles or account recovery. Normal product use must remain local and offline. The only permitted internet activity in customer-facing Brightdesk software is checking, downloading and installing official Suite and individual-product updates. Do not add remote model providers, cloud sync, online storage, telemetry, analytics, crash reporting, advertising, online collaboration or other network-dependent customer features. Brightdesk-AI is a private owner/developer engineering tool, not a customer login or product dependency. GitHub and external development-coordinator access are separate owner/developer maintenance activities.

## Portfolio Rust validation scope — 8 November 2026

The portfolio Rust validation matrix now pins the exact latest reviewed heads of all ten product repositories from their active individual-product workspace pull requests, alongside the current Suite candidate revision. This allows the private macOS validator to check the current product-window navigation integration instead of earlier commits. These pins are a reproducible snapshot and must be refreshed when a product PR head changes. The matrix update itself does not prove those runs passed; each new workflow run must complete successfully before its source revision can be marked validated. The same private macOS workflow also checks the reviewed Brightdesk-Fonts PR revision with Node.js 24.22.2, locked dependency installation, syntax checks, catalogue/licence regression tests and the empty-catalogue verification. The Fonts check is a separate job because that repository is a metadata-and-assets foundation, not a Rust product. The same workflow also executes the Brightdesk Common Actions setup-node-24 composite action from its reviewed PR commit, then runs its contract tests and verifier in Node.js 24.22.2. The Wiki job checks the reviewed Markdown-first documentation revision with Node.js 24.22.2, runs its six local link-checker regression tests, and validates every local Markdown link and image target. The Extensions job validates the reviewed manifest and permission contract on Node.js 24.22.2, including the nine security-focused regression tests and a static example manifest; it does not load or execute extension code. The Common Libraries job validates the reviewed JSON storage API on Node.js 24.22.2 and runs its eight contract tests. Product repos are recorded as candidate consumers only; no product dependency is claimed until a pinned offline-safe distribution path and two real consumer contract tests exist. The Developer Tools job validates the reviewed read-only doctor on Node.js 24.22.2, runs its seven regression tests and verifies structured JSON output without executing inspected project scripts.
