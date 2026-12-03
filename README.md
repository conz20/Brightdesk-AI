# Brightdesk AI

> **Last reviewed: Friday, 4 December 2026.** This README reflects the latest recorded Brightdesk-AI work and verification evidence available on that date.

Brightdesk AI is Brightdesk's **private engineering and development control plane**. It provides read-only portfolio inspection, bounded code analysis, optional model collaboration, Rust-based code intelligence, and structured development proposals.

It is an internal engineering tool. It is **not a customer product**, is not bundled with Brightdesk applications, and is never required for a customer application to install, launch, update, or operate.

<p align="center">
  <img src="docs/brightdesk-portfolio-architecture.svg" alt="Current Brightdesk portfolio architecture dated 2 December 2026: one desktop Suite, ten customer applications, fourteen shared engineering repositories, two supporting repositories, one internal Brightdesk-AI repository, and one separate recovery repository" width="100%">
</p>

> [!IMPORTANT]
> Brightdesk AI must remain separate from customer software. It does not provide customer accounts, customer-facing AI services, cloud synchronisation, telemetry, advertising, or a runtime dependency for the Suite.

### 4 December 2026 — final corrected exact-head validation

The source/test candidate `bab77c200b667fe9980ade98d9bcf897b6ed18dd` passed in public-runner [run 47199700017](https://github.com/conz20/Brightdesk-Assets/actions/runs/47199700017). The subsequent documentation-complete PR #39 head `c0d5019e751b52b4222720ac002ba1d6223fa740` was checked out independently by public Project #4 validation [run 47200205609](https://github.com/conz20/Brightdesk-Assets/actions/runs/47200205609) on standard GitHub-hosted Ubuntu with Node.js 26.14.0. On that exact AI head, the focused Project #4 monitor suite passed **18/18** and the full Brightdesk-AI Node suite passed **249/249**. The board step was skipped; no Project #4 board read/write occurred. This is Linux source-test evidence only.

Run 47199700017 also passed Developer Tools PR #19 (253 Node tests and 32 Python audit tests), PR #18 (251 Node tests), PR #21 (253 Node tests), and AI PR #28 (320 Node tests) against their exact checked-out revisions. Private output remained on the runner and only aggregate counts were published. The Project #4 board step was skipped; no board read/write occurred.

This status entry is a documentation-only follow-up on the validated source/test candidate. It does not enable the board monitor, merge the proposal, validate Windows/macOS AI-native integration, or certify the 29-repository inventory, product/Suite matrix, backup/restore, installers, or customer releases.

## Brightdesk portfolio

The approved GitHub portfolio contains **29 repositories**: 28 working repositories excluding Brightdesk-Archives, plus the dedicated recovery repository. The current visibility split is **13 public and 16 private**. A dated owner inventory on 1 December 2026 recorded **373 open pull requests** across the 29 repositories. **Exactly 10 customer applications** are in scope: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

| Area | Repositories | Purpose |
| --- | ---: | --- |
| Desktop Suite | 1 | Brightdesk-suite, the shared desktop application |
| Customer applications | **10** | Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, Workspace |
| Internal engineering | 1 | Brightdesk-AI |
| Shared engineering | 14 | Design-System, Fonts, Localization, Engine, Common-Libs, Common-Actions, Developer-Tools, Extensions, Wiki, Release-Tools, Resource-Delivery, Services, Printing, Voice |
| Supporting repositories | 2 | Type-Preview and Assets |
| Recovery infrastructure | 1 | Brightdesk-Archives |

The product boundary is fixed:

- The Suite is the shared desktop application, not an eleventh product.
- Brightdesk-AI is private engineering infrastructure, not a customer product.
- Brightdesk-Wiki is a separate help and documentation website, not an application inside the Suite.
- Brightdesk-Resource-Delivery is private shared infrastructure, not a customer product.
- Brightdesk-Services is experimental, optional, and owner-operated. It must not become a mandatory customer runtime dependency.
- Brightdesk-Type-Preview is local and offline; it must not depend on a hosted preview service.
- Brightdesk-Printing and Brightdesk-Voice are supporting repositories, not separate customer products.
- Brightdesk-Archives is recovery infrastructure and is excluded from the 28-repository working-source register.

For product UI and design work, follow the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md). Brightdesk branding, icons, fonts, and assets must remain original.

## Historical GitHub App access boundary — 2 December 2026

The latest owner-only Pages diagnostic [run 46619490693](https://github.com/conz20/Brightdesk-Pages/actions/runs/46619490693), recorded in Archive PR #40, created read-only tokens for **14 of 15 private working sources**. Brightdesk-Resource-Delivery did not receive a Contents: read token, and Brightdesk-Archives did not receive its separate destination-write token; Brightdesk-Release-Tools also did not receive its separate Contents: write token. The ecosystem audit's broad read-token request therefore excludes Resource-Delivery and Archives so a missing App installation entry cannot prevent checks of the other repositories. Both repositories remain in the fixed 29-repository inventory and are reported as inaccessible until their App access is repaired by the owner. No row is dropped and no missing source is treated as a pass.

## Pull-request inventory and Archive coverage

The Brightdesk-AI auditor change in [PR #39](https://github.com/conz20/Brightdesk-AI/pull/39) adds read-only pull-request retrieval across the complete 29-repository portfolio, including the separate private Brightdesk-Archives repository. It retrieves every open PR through GitHub's paginated repository Pull Requests API and a bounded sample of the five most recently updated closed PRs per repository. Each returned record carries its PR number, title, state, draft/merged status, URL, exact head branch/SHA and base branch/SHA. These SHAs identify the revisions that a separate exact-head workflow check must verify; a PR listing is not itself a passing CI result.

The PR inventory uses GitHub's **Search issues and pull requests** endpoint to discover PRs, then reads each exact PR detail through the repository Pull Requests endpoint using the existing **Contents: read** token. GitHub documents that Search API endpoint as requiring no additional fine-grained token permission, and the PR-detail endpoint accepts Contents: read as an alternative to Pull requests: read. This avoids a separate permission or token. The auditor follows Search API pagination, checks GitHub's reported total and incomplete-results flag, and captures the exact head/base refs and SHAs. If a repository is not included in the installation token, search is incomplete, or a PR detail cannot be read, the report marks that repository's PR inventory **inaccessible/partial** with an unknown or explicitly incomplete count. It must never convert an access failure into a zero-PR result.

Pull-request metadata is not part of the Git mirror and is not copied into Brightdesk-Archives by this feature. The Archive remains responsible for Git objects and refs; PR discovery is a separate read-only monitoring function. PR #39 remains a proposal until it is merged and its latest exact-head checks are verified.

## Brightdesk-AI development history

This is the dated record of how Brightdesk-AI was built and changed. It is arranged from the latest update at the top to the earliest recoverable record at the bottom. Each entry describes what was known or verified at that date; older repository counts, test results, and limitations are historical snapshots and must not be mistaken for today's status.

**History date basis:** Australia/Sydney dates. The earliest README version currently recoverable from the repository's Git history is present in the **3 November 2026** commit [`64b98c2`](https://github.com/conz20/Brightdesk-AI/commit/64b98c2056c5d982e13c998224f43d3235bdf906). This is the earliest surviving README snapshot found, not a claim that no earlier private draft ever existed.

### 4 December 2026 — current exact-head status and validation

Brightdesk-AI remains private engineering infrastructure, not a customer product. The live portfolio has **29 repositories (13 public and 16 private)** and exactly ten customer applications. All 29 root README files were fetched during the current owner-controlled inventory pass; that proves file availability and blob identity, not that the full semantic documentation audit is complete.

The canonical Project #4 monitor proposal remains **PR #39**, open, draft and unmerged. PR #45 was merged on 4 December 2026; it is no longer an open fallback, and its safeguards are consolidated into PR #39. The last tested PR #39 source revision was `c0d5019e751b52b4222720ac002ba1d6223fa740`; public run 47200205609 passed its focused and full Node tests. Subsequent README and SECURITY documentation-only commits updated this same PR branch. No exact-head workflow run or commit status is currently attached to the resulting documentation revision. The branch pins Node.js **26.14.0** and Rust **1.100.1**. AI `main` remains on Node.js **24.22.2** and Rust **1.99.1** until an owner-reviewed merge.

Exact-head source-test evidence: the public Brightdesk Assets Project #4 validation route completed [run 47200205609](https://github.com/conz20/Brightdesk-Assets/actions/runs/47200205609) successfully on standard GitHub-hosted Ubuntu. It checked out AI PR #39 exact head `c0d5019e751b52b4222720ac002ba1d6223fa740`, used Node.js 26.14.0, passed **18/18** focused Project #4 monitor tests and **249/249** full Brightdesk-AI Node tests. It also checked out DevTools PR #19 exact head `f988455c0b1348e1fd9667a38ed6ac4b2411f9a1`, passing **253/253** Node tests and **32/32** Python audit tests, alongside other declared target PRs. The runner used the restricted short-lived Contents: Read token. Raw private output remained on the ephemeral runner.

The protected-main Project #4 board step was skipped. The branch-validation path did not receive the Project-board token or the broad portfolio token, and no board read/write, schedule activation, permission change, or credential change occurred. This is Linux source-test evidence only; it does not prove native Rust/Node-API/macOS builds, Windows/macOS acceptance, a protected-main dry-run, or an operational board monitor. The AI PR #39 private repository Actions runs have not yet supplied successful exact-head execution; older zero-step runs remain historical evidence only.

The public Pages support-validation request [PR #155](https://github.com/conz20/Brightdesk-Pages/pull/155) was refreshed to fourteen platform jobs across twelve supporting repositories, using current PR heads and bases. It remains draft and owner-gated; the private support matrix does not run from an unmerged Pages PR. No portfolio-wide 29-repository semantic audit or full 11-target Rust matrix is claimed complete.

Backup/recovery remains **not operationally verified**. Pages full-mirror run [47133369849](https://github.com/conz20/Brightdesk-Pages/actions/runs/47133369849) successfully created a read-only token scoped to the fifteen private working sources but failed when creating the Archive-only Contents: Write token; the mirror step was skipped. This establishes token issuance for the requested source allowlist, not that source content was mirrored. The Archive manifest remains `baseline_status: pending`, `continuous_backup_status: not_configured`; the 28-source Version Register has empty histories and no Safe designations. Archives PR #41 remains draft; its validation failed before any step. No backup, read-back, restore, or self-recovery is claimed.

The customer release remains unapproved. No published 0.1.0 Releases API entries or release assets were found for Suite plus the ten products; no install/upgrade/uninstall acceptance is established. No merge, approval, release publication, scheduled board write, backup activation, or owner-setting change was performed.

### 4 December 2026 — latest workflow action pin update

Following the successful 4 December public-runner source tests, the seven Brightdesk-AI workflow/test references to `actions/setup-node` were aligned to immutable **v7.2.0** (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`). The Qwen workflow regression test now requires the v7.2.0 SHA. This updates `audit-watchdog.yml`, `brightdesk-audit.yml`, `portfolio-rust-validation.yml`, `qwen-embedding-smoke.yml`, `qwen-live-smoke.yml`, `rust-engine.yml`, and the Qwen workflow-policy test. The previous public run [47197900399](https://github.com/conz20/Brightdesk-Assets/actions/runs/47197900399) validated the prior AI PR #39 head `e16725f0ec58b175d23b679b20768d1cbec02d32`; it does **not** validate the new action-pin commit. The resulting new PR #39 head requires fresh exact-head checks. No main-branch file, credential, permission, board, or schedule was changed.

### 4 December 2026 — exact-head regression fix after setup-node v7.2.0 upgrade

The first exact-head public validation after the seven workflow pins moved to `actions/setup-node` v7.2.0 passed the focused Project #4 monitor tests (**18/18**) but correctly failed the full Node suite. The two affected regression tests still expected the older v7.1.0 SHA: the Qwen workflow policy test and the Rust engine workflow pin test. The workflow files themselves already used v7.2.0. Both test assertions have now been updated to the immutable v7.2.0 SHA `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`. The failing exact head was `ffdd8ba31e93e4779ca6fbebb5e716870176b742`; the subsequent test-fix commits create a newer PR head and must receive fresh exact-head validation. This is a test-expectation correction, not evidence that the new test suite has passed yet.
### 3 December 2026 — historical review and validation snapshot (superseded)

The approved stable toolchain baseline was checked against upstream release sources on 3 December 2026: Node.js 26.14.0 LTS, Rust 1.100.1 stable, Electron 45.6.0, and electron-builder 26.18.1. Electron 45.6.0 embeds Node.js 24.23.0; that embedded runtime is separate from Brightdesk's direct build/development Node.js pin. The Brightdesk-AI draft branch updates its direct Node.js and Rust pins, but the main branch remains on Node.js 24.22.2 and Rust 1.99.1 until an owner-reviewed merge. Portfolio-wide product/Suite updates remain separate work under issue #44.

The last successfully verified PR #39 revision before the current monitor refresh was e97bc201fba07250d88a49459af4c7ae7ba7025e. Its Brightdesk-Pages hosted support-validation job [run 46852039776](https://github.com/conz20/Brightdesk-Pages/actions/runs/46852039776) completed the Brightdesk-AI Node.js regression tests, Rust formatting, Clippy, Rust unit tests and native Node-API build successfully. Those results apply only to e97bc20. The current Project #4/Qwen implementation includes the latest PR #45 safeguards: actual GitHub `changedFiles` count, fail-closed handling when the count is unavailable, and preservation of owner-selected `Ready` Status. It also includes case-insensitive Brightdesk repository discovery, safe public-log redaction, separate token use, and a workflow test preventing the write-capable Project token from entering any workflow. The latest source/test revision is 7c6e95c9dfb7991f5a54b6901dc84a1c56e84330. Its private Rust, documentation and audit jobs (runs [46915091111](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091111), [46915091150](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091150), and [46915091140](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091140)) were retried twice after the first failed start; all three attempts still failed before any job step and produced no logs, so no source tests executed. The current support request in [Brightdesk-Pages PR #155](https://github.com/conz20/Brightdesk-Pages/pull/155) pins this exact AI revision on Linux and macOS. Its public checks passed: README freshness [46915177328](https://github.com/conz20/Brightdesk-Pages/actions/runs/46915177328), Pages `npm ci`/`npm test` [46915177163](https://github.com/conz20/Brightdesk-Pages/actions/runs/46915177163), and Archive-controller regression [46915177272](https://github.com/conz20/Brightdesk-Pages/actions/runs/46915177272). Installer, release-publishing and Archive-mirroring jobs were skipped. These public checks do not run private AI code; its private matrix remains owner-gated. No complete 29-repository portfolio matrix or final live ecosystem audit is claimed.

Project #4 monitor hardening originally developed in PR #45 is now consolidated into PR #39. PR #45 was merged on 4 December 2026 and is no longer a fallback. The canonical draft implementation retains case-insensitive repository discovery, safe public-log redaction, GitHub's actual `changedFiles` count rather than branch-commit inference, and preservation of owner-selected `Ready` Status. The detailed report remains on the ephemeral runner and is not intended for upload. The monitor uses separate credentials: `BRIGHTDESK_ECOSYSTEM_READ` for read-only repository evidence and `BRIGHTDESK_PROJECT_TOKEN` for the existing Project board only. The monitor defaults to dry-run unless `PROJECT4_DRY_RUN=false` is explicitly supplied.

No Project #4 workflow schedule is present in the reviewed Brightdesk-AI workflow set. No Project #4 board write, token change, permission change, workflow activation, merge or release was performed. PR #39 remains draft and unmerged; the newly combined monitor changes still require exact-head validation. PR #41 remains a separate draft because its overlapping workflow edits reintroduce the legacy stored read-token/artifact flow and weaken the paired README/SECURITY freshness gate. The safe Qwen workflow updates are now carried into this PR: both smoke tests are manual-only and use Node.js 26.14.0 (and Rust 1.100.1 for embedding), while retaining the owner-managed Apple Silicon runner so no hosted macOS runner is selected. The shared-workflow migration remains separate from PR #41.

### 2 December 2026 — current position and latest recorded checks

The Brightdesk Private Agent Reader installation was configured for the 29 approved repositories. The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` were configured, and short-lived installation-token creation succeeded in the ecosystem-audit and portfolio workflows. The workflows requested **Contents: read** with explicit repository allowlists. The App's Issues permission was reduced to **Read-only**; no broader permission was added. The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret was not used by the current token workflows.

The latest PR #39 check cycle reviewed here was tied to branch commit [`746b600`](https://github.com/conz20/Brightdesk-AI/commit/746b6001ce041a2f574482e2fd16906451a01088), not to `main`. On that exact revision:
- Documentation and security freshness passed in [run 46672569267](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569267).
- Rust Node-API validation passed in [run 46672569244](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569244).
- Brightdesk-AI unit tests passed: **209 passed, 0 failed**, in [run 46672569223](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569223).
- Seven portfolio Rust targets had completed successfully and four remained queued in [run 46672569168](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569168).
- The read-only repository inventory was still running at the last recorded check. The earlier completed audit had stopped after partial inspection because of GitHub API rate-limit/abuse protection. Unchecked repositories were not counted as passes.

The seven completed portfolio targets were Pages, Sheets, Decks, Notes, Database, Forms, and Lists. Planner, To Do, Workspace, and Suite were still queued at the last check. Earlier source preflight evidence had also identified Node.js/Rust pin mismatches in those four source revisions; those declarations require reviewed changes in their own repositories, not silent overrides.

The latest README and SVG refresh on `main` was committed as README commit [`6489cf8`](https://github.com/conz20/Brightdesk-AI/commit/6489cf8df801ba8efdb7528bede603ed9513e8ef) and architecture SVG commit [`f48e700`](https://github.com/conz20/Brightdesk-AI/commit/f48e700ffc631ff6a80657df72ce67b2093ff908). This history restoration updates the README only; it does not change the SVG.

### 1 December 2026 — 29-repository inventory and Project #4 board snapshot

The owner inventory recorded **29 repositories: 13 public and 16 private**, comprising 28 working repositories plus Brightdesk-Archives. It also recorded **373 open pull requests** across the portfolio at approximately 14:20 Australia/Sydney time. These are dated inventory figures, not live counts.

The supplied Brightdesk Portfolio Project #4 export contained **388 items**: 365 Backlog, 3 In progress, 1 In review, 19 Done, and 0 Ready. Four status changes were verified in that board update: Assets PR #27, Lists PR #31, and Notes PR #47 moved to In progress; Suite PR #162 moved to In review.

The Project #4 monitor work was being developed on Brightdesk-AI PR #39. Its proposed role was to inspect the approved repository set and refuse reconciliation when source inventory was incomplete. The dated board export is not proof that the monitor itself performed those four changes. PR #39 remained draft and unmerged, and the overlapping PR #40 required consolidation and owner review. No automated Project #4 writes or scheduled reconciliation were approved.

### 29 November 2026 — portfolio-wide proposal worker and expanded audit review

The recorded portfolio snapshot was **28 repositories**: 27 working repositories plus Brightdesk-Archives, with **13 public and 15 private**. This was the snapshot immediately before the 29-repository inventory recorded on 1 December.

The cross-repository development proposal worker was expanded from the earlier eleven-repository product scope to the reviewed **28-repository** portfolio. It was designed to inspect repositories even when they did not contain a Node.js package manifest, while preserving bounded source selection and returning proposals for review rather than writing to source repositories.

The portfolio review also restored and checked language and Adobe-related policy coverage, security and backup evidence, and repository-specific review boundaries. One recorded review checked **25 developer-tool profiles**: 14 matched the expected profile and 11 were left for manual review. The Developer-Tools fingerprint was refreshed. These profile results were review evidence, not automatic approval of every tool.

PR #39 remained a draft. Its verification was incomplete: four workflow groups failed before their steps could run, so those groups supplied no passing evidence. The README and security policy were updated on the branch, but the work was not treated as merged or operational. Related work also included a Rust integration foundation that documented the intended shared architecture and qualification gates without claiming that every application had adopted or passed the native engine.

### 28 November 2026 — security policy and owner-review routing

The repository added a dedicated [security policy](SECURITY.md) explaining private vulnerability reporting, safe evidence handling, the local-first privacy boundary, and the rule that repository access is not granted by filing an issue or pull request. A [CODEOWNERS](CODEOWNERS) file was also added to request owner review. CODEOWNERS requests review; it does not itself enforce approval without an applicable branch-protection rule.

The security-policy and owner-routing changes are recorded in commits [`eee7b7a`](https://github.com/conz20/Brightdesk-AI/commit/eee7b7af505dd5560e159c90454e7e0e7717129b) and [`328a0c4`](https://github.com/conz20/Brightdesk-AI/commit/328a0c410eb72e847b0aaa68a548dae824c0a469).

### 14–27 November 2026 — continued implementation, with evidence kept revision-specific

Work continued on the portfolio auditor, Rust validation, collaboration safeguards, and bounded cross-repository development. The available dated README snapshots do not provide a reliable daily narrative for every change in this interval, so individual implementation commits and pull requests remain the source of detail. Unverified, queued, cancelled, or failed workflow groups were not to be described as successful.

### 13 November 2026 — one shared engineering assistant across Brightdesk

The intended scope was clarified: Brightdesk-AI is the shared private engineering assistant for every Brightdesk repository, not a separate AI instance for each product. The ten customer applications, shared Suite, and supporting repositories remain separate from the AI control plane. The fixed ten-product boundary and preservation of Rust and other project languages remained in force.

### 10 November 2026 — integrity checks for cross-repository proposals

The cross-repository proposal work added checks around the Git tree and Contents API blob SHA so a source file could not be silently substituted between inventory and review. Missing, malformed, or mismatched blob hashes were to fail validation; only a matching blob was accepted. The development proposal worker remained bounded and read-only: it returned proposed changes for review and did not apply them to customer repositories.

### 7 November 2026 — validation moved into Brightdesk-AI and portfolio scope expanded

The private AI validation workflows were being moved into Brightdesk-AI so the engineering control plane could validate its own main branch without relying on the public Brightdesk-Pages controller for its own tests. The intended boundary remained a network-isolated, read-only test container with Node.js 24.22.2 and no external application credentials.

The portfolio inventory had grown to **21 private repositories** in the 7 November snapshot: the Suite, ten product repositories, Brightdesk-AI, and nine shared infrastructure repositories. This count was later superseded. Brightdesk-Release-Tools was still recorded as planned rather than created in that snapshot. The audit was also being expanded to cover every approved product repository and preserve Rust and the other source languages rather than treating Brightdesk as Node.js-only.

A private mirror of the Suite-owned design contract was added to guide AI builder and reviewer work. It mapped the fixed ten-product lineup and product-specific accent/icon identities. This was design guidance and audit coverage, not a replacement for the Suite's canonical design standard or proof of finished product implementations.

The related work also recorded that nine shared-repository READMEs had been merged but still contained placeholder content. The Pages and Sheets Wordcraft/Gridcraft roadmaps were documentation plans, not completed application implementations. Missing Suite workspace entry points, placeholder Save/Export behavior, duplicated product modules, and full product verification remained open.

### 5 November 2026 — portfolio and visual consistency, plus README freshness checks

The portfolio snapshot recorded at that time showed **12 private Brightdesk repositories**: the shared Suite, ten standalone applications, and Brightdesk-AI. That count is a historical snapshot and is superseded by the 29-repository inventory recorded on 1 December below.

The README recorded a consistency audit across the ten product repositories: shared portfolio-level UI styling, common focus-visible and reduced-motion treatments, original product-specific icons and accents, and links to the central Brightdesk visual standard. It also recorded Terms and Conditions acceptance gates at product entry points and the configured desktop package targets: Windows x64 NSIS EXE, universal macOS DMG/PKG/ZIP, and Linux x64 AppImage/DEB. These were configuration and consistency findings, not proof that every installer had been built, installed, or accepted.

A README freshness guard was introduced so implementation and configuration changes also update the root README. It was configured for pull requests and direct pushes to `main`, using the existing owner-managed macOS ARM64 runner. The checkout action was pinned to a reviewed immutable commit. The documentation check passed after the pin was applied on 5 November. Relevant history includes [the README freshness requirement](https://github.com/conz20/Brightdesk-AI/commit/a1ef4126d71b4d90985f459af61a435789f778c6), [the direct-push check documentation](https://github.com/conz20/Brightdesk-AI/commit/0485db57c9752ea8800bf08922391347a5a71fda), and [the pinned checkout update](https://github.com/conz20/Brightdesk-AI/commit/9a38307eb262e4816352739bbf02ff08e106eaa7).

### 4 November 2026 — auditor expansion, test recovery, Rust engine and model adapters

The expanded auditor work from [PR #20](https://github.com/conz20/Brightdesk-AI/pull/20) was merged in commit [`04b8949`](https://github.com/conz20/Brightdesk-AI/commit/04b89493d380588df7f3f17d80dc60fbb3fe9e8c). It added recursive test-candidate discovery, conservative Node.js 24 test-selection analysis, exact repository-relative paths, clearer reporting of selected and omitted tests, and better handling of ambiguous commands, partial listings, and GitHub primary or secondary API rate limits. The exact tested source tree passed **67 tests, 0 failed, 0 skipped** on the owner-managed Mac runner using Node.js 24.22.2 and npm 11.19.1 in [run 41757065412](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41757065412).

The Suite test blocker was resolved through the follow-up Suite changes recorded in the earlier verification notes. The complete Suite test command then passed in trusted maintenance run [41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648). That result completed the recorded Stage 3.3 Suite test gate; it did not prove all installer platforms or release acceptance.

The Rust native engine was integrated through Node-API 8 in [PR #17](https://github.com/conz20/Brightdesk-AI/pull/17). Rust performs bounded source chunking and processes vectors supplied by a separate embedding provider; it does not itself generate semantic embeddings or call chat models. Node.js remains responsible for repository discovery, provider selection, policy, orchestration, and provenance.

Local Qwen chat and semantic embeddings were developed as separate capabilities. The Brightdesk-AI chat adapter was disabled by default and limited to a fixed loopback llama.cpp endpoint, with no remote fallback. Embeddings used a separate provider contract. The matching Suite-side Qwen adapter was proposed in Suite PR #41; its local inference smoke test returned a non-empty response using checksum-verified llama.cpp and Qwen model assets in [run 41762607034](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41762607034). The two repositories' adapters were contract-compatible but remained separate workflows, not a live cross-repository AI session.

The Gemini collaboration adapter was merged through [PR #21](https://github.com/conz20/Brightdesk-AI/pull/21). Provider code and unit tests did not mean that a provider was enabled or operational: Gemini remained optional and disabled by default, while local Qwen was the implemented local provider under the free-only setup. No paid AI API or customer-facing AI dependency was introduced.

Portfolio Rust validation was also developed to check the shared Suite and ten application repositories. The matrix was a validation mechanism, not proof that all eleven targets had passed.

### 3 November 2026 — original README and read-only auditor baseline

The first recoverable README described Brightdesk-AI as a private engineering and maintenance control plane, separate from customer applications. It established the fixed ten-application scope and the rule that Brightdesk-AI must never be included in customer installers, app packages, update feeds, or telemetry.

The original auditor baseline was read-only. It checked repository metadata, visibility, default branches, root entries, approved product scope, package manifests, declared versions and Node.js requirements, lockfiles, test and preflight scripts, licence and lock-verification scripts, platform build targets, and whether release scripts could publish. It compared discovered test files with declared test commands and kept inaccessible or partial results distinct from successful checks.

At this point the inspection covered **seven existing Suite/application repositories**. Four further product-repository lookups returned HTTP 404 at that time; the auditor was not allowed to create repositories automatically. The first recorded unit-test evidence for the then-current AI revision was **17 passing tests** in the Brightdesk-Pages private validation runs [41607999896](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608000023).

The first trusted maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) verified short-lived, read-only private checkout. Linux checks passed for Sheets, Decks, Notes, Database, and Forms, while the Suite test command failed and was tracked in Suite issue #27. No installer, installation, first launch, upgrade, or uninstall was proven by that run.

The first static GitHub Actions security inventory covered **16 workflow files across seven repositories**. It found no `pull_request_target` triggers, confirmed explicit permissions declarations, and found **26 mutable action references across seven Brightdesk-suite workflow files**. It also identified two generated-file workflows whose write permission could be narrowed to their committing jobs. The report was recorded in [`WORKFLOW_SECURITY_INVENTORY_2026-11-03.md`](docs/WORKFLOW_SECURITY_INVENTORY_2026-11-03.md). This was a static review, not a security certification.


---

## What Brightdesk AI does

### Read-only ecosystem auditor

The auditor in `scripts/audit.mjs` and `scripts/audit-core.mjs` inspects the approved 29-repository portfolio.

It can:

- Check repository identity, visibility, default branches, and immutable commit/tree snapshots.
- Inventory manifests, declared scripts, source files, language coverage, and discovered test files.
- Compare discovered test files with declared test commands and report coverage gaps.
- Perform bounded static evidence triage for dependencies, installers, build configuration, runtime entry points, and selected design or policy references.
- Classify non-Node repositories for manual review instead of guessing which commands to run.
- Record inaccessible, partial, incomplete, truncated, and rate-limited results separately.
- Report Archive manifest and ref-coverage evidence without treating declarations as proof of a completed backup.

The auditor is **read-only**. It does not execute application test suites, change source repositories, alter permissions or visibility, create branches, merge pull requests, or publish releases. Static inspection is not a security certification or proof that an application works.

### Rust code-intelligence engine

The Rust workspace provides bounded source analysis and embedding-vector processing through a Node-API bridge.

- Rust handles bounded source processing and normalises and ranks vectors supplied by an embedding provider.
- Semantic embeddings are generated by a separate provider; the Rust engine does not generate embeddings or call chat models.
- The JavaScript fallback remains available where the native module is not used.
- Native qualification requires the Rust checks, Node-API build, and native-required JavaScript tests to pass on the revision being assessed.

### Optional model collaboration

The collaboration runtime in `scripts/collaboration-runtime.mjs` coordinates explicitly configured providers.

- Local Qwen chat and embedding adapters use fixed loopback endpoints and are disabled unless explicitly enabled.
- The optional Gemini adapter is disabled by default and restricted in code to public data. It requires its own API key and explicit free-tier confirmation.
- The coordinator blocks metered providers under the zero-spend policy.
- Chat and embedding are separate capabilities with separate provider contracts.

Provider code and passing unit tests do not prove that a model server is running or that a live collaboration session has succeeded. Do not describe an adapter as operational without current runtime evidence.

### Bounded development proposals

The development interface in `scripts/develop.mjs` accepts a structured task and a small, explicit list of repository-relative source paths.

- It accepts between one and five approved paths.
- Individual source files are limited to 12 KB, with a 16 KB total source-context limit.
- Credentials, protected paths, symlinks, generated directories, and paths outside the repository are rejected.
- The result is an untrusted proposal for independent review.

The current development interface **does not write source files, execute commands, create branches or pull requests, merge changes, or publish releases**. A proposal is not an applied repair.

## Security and access boundaries

Security controls are part of the implementation, not optional setup advice.

- Brightdesk-AI remains private and owner-controlled.
- GitHub Actions use read-only repository permissions.
- Cross-repository workflows create short-lived GitHub App installation tokens with **Contents: read** and explicit repository allowlists. Tokens are revoked when the job finishes.
- The workflow-scoped `GITHUB_TOKEN` is used only for Brightdesk-AI itself.
- No broad personal access token or generic credential fallback is used.
- Private audit output is written to the private workflow summary, not a public artifact.
- Credentials, private source, customer content, and sensitive logs must not be copied into public issues, pull requests, artifacts, or external services.
- Brightdesk AI must not grant itself permissions, approve its own changes, merge its own pull requests, or publish a customer release.

The GitHub App credentials are stored as owner-managed Actions secrets named `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. Never put either value, a generated token, or private-key material in source code, documentation, issues, chat, or workflow logs.

See [SECURITY.md](SECURITY.md) and [Integration and Trust Boundaries](docs/INTEGRATION_AND_TRUST_BOUNDARIES.md).

## Current implementation and verification status

**Last reviewed: Thursday, 3 December 2026.**  
**Overall status: in development and not finished.** Brightdesk-AI is internal engineering infrastructure. It is not a customer product and is not release-ready.

### Historical exact-head checks — 2 December 2026 (superseded)

This is an earlier PR #39 validation snapshot for commit `746b6001ce041a2f574482e2fd16906451a01088`. It is retained as history only; it does not describe the current PR head or latest check results, and it is not evidence of main-branch operation:

| Workflow | Result | Evidence |
| --- | --- | --- |
| Documentation and security freshness | **Passed** | [Run 46672569267](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569267) |
| Rust Node-API engine | **Passed** | [Run 46672569244](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569244) |
| Brightdesk-AI unit tests | **209 passed, 0 failed** | [Run 46672569223](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569223) |
| Read-only portfolio inventory | **Incomplete; failed closed** | [Run 46668453707](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453707) |
| Portfolio Rust validation | **7 targets completed successfully; 4 still queued** | [Run 46672569168](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569168) |

The latest audit job for this PR revision was still running when this README was updated, so a final 29-repository inventory result is not yet available. The previous completed audit snapshot on commit `7edceb09d4806204b720e2e40a9471eab4eb237e` created its short-lived GitHub App token but was stopped by GitHub API rate-limit/abuse protection after partial inspection. Unchecked repositories must remain marked **not checked**; that is not evidence that they are missing or inaccessible.

At the time of this earlier run, seven targets had completed and four had stopped at source-toolchain preflight. This is a historical result and has been superseded by refreshed immutable source references. The current matrix uses the six original Rust-integration PR heads with Node.js 24.22.2 / Rust 1.99.1, the stable-update PR heads for Planner, To Do and Workspace with Node.js 26.13.1 / Rust 1.100.1, and the current Suite and Lists main revisions with their own declared pins. The refreshed eleven-target matrix has not yet been manually dispatched on this configuration; do not treat its static configuration tests as proof that all eleven projects have passed.

These results applied only to the historical commit listed above. Current-head evidence is recorded separately below. A passing unit-test suite does not prove that the full portfolio matrix or live repository inventory has passed.

### Historical PR #39 checks — 2 December 2026 (superseded)

**Historical PR head:** 8d9fcf49043c65071e23e4186ee9bd32eede5703. PR #39 was open and draft at that revision. These results apply only to that 2 December head and are superseded by the 3 December validation record below.

| Workflow | Exact-head result | Evidence |
| --- | --- | --- |
| Project #4 monitor tests | **236 passed, 0 failed** | [Run 46789490253](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490253) |
| Audit unit tests | **236 passed, 0 failed** | [Run 46789490286](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490286) |
| Rust Node-API engine | **Passed** — Node.js 26.13.1 / Rust 1.100.1; formatting, Clippy, Rust tests, Linux native addon and native-required AI tests | [Run 46789490284](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490284) |
| README/SECURITY freshness | **Passed** | [Run 46789490332](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490332) |

Both the full 29-repository inventory and live Project #4 synchronization jobs were intentionally skipped on this pull-request branch. The full inventory runs from the daily main-branch schedule or an owner-triggered manual run. Project #4 writes cannot run from an unmerged PR. No current-head board write is claimed. The eleven-target portfolio matrix has not yet been manually dispatched after its source references were refreshed.
### GitHub App and permission update — 2 December 2026

Owner setup for the current read-only token flow is complete:

- The **Brightdesk Private Agent Reader** installation selects all **29 approved repositories**.
- The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` are configured.
- Short-lived installation-token creation has succeeded in the ecosystem-audit and portfolio workflows.
- Both workflows request **Contents: read** and use explicit repository allowlists.
- The owner reduced the App's **Issues** permission to **Read-only**. Contents was left unchanged; no other App permissions were changed.
- The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret is not used by the current token workflows. That name is populated as a temporary runtime environment variable from the new token output.

No additional App permissions should be requested as a workaround for incomplete inventory results.

### Daily audit recovery

The full 29-repository read-only audit runs once daily at 08:13 Australia/Sydney. The 13-minute offset avoids GitHub's known top-of-hour schedule congestion. Its watchdog can recover a missing scheduled run or a run that stays queued/in progress for more than 90 minutes, with a strict daily dispatch limit. A completed failed inventory is **not automatically repeated**: the owner must inspect the private report, correct the underlying issue (for example, incomplete Archive ref parity), and then choose a manual rerun. This avoids spending more GitHub Actions time repeating a known failure. Relevant pull-request updates run the full unit-test suite, but do not scan all 29 repositories. The live cross-repository inventory runs once daily from `main` or by an owner-triggered manual run.

### Latest repository-wide activity — 1 December 2026

The live owner inventory recorded **29 Brightdesk repositories (13 public and 16 private)** and **373 open pull requests** across the portfolio at approximately 14:20 Australia/Sydney time on 1 December. These are dated inventory figures, not a live count.

### Project #4 board monitor and latest export

The Project #4 monitor core and hardening are proposed in [Brightdesk-AI PR #39](https://github.com/conz20/Brightdesk-AI/pull/39), with overlapping hardening from [PR #45](https://github.com/conz20/Brightdesk-AI/pull/45) being consolidated into PR #39. It is not active on `main` and is not a scheduled workflow. The CLI code validates the 29-repository allowlist, live board identity (**@conz20's Brightdesk Portfolio**), five exact Status options, source inventory and duplicate-card protection before a future reconciliation. It reads exact-head PR checks; missing, queued, skipped, cancelled, failed, truncated or mismatched-head checks cannot qualify for In review. It uses GitHub's actual `changedFiles` count (and fails closed if the count is unavailable) rather than inferring a diff from commit/branch differences. The owner-selected `Ready` Status is explicitly preserved. Done requires a separately verified completed issue or merged PR; closed unmerged PRs and ambiguous issue closure reasons are left for human review. Workstream, Priority and other manually managed fields are preserved. Dry-run is the default and must make zero GraphQL mutations; only an explicit `PROJECT4_DRY_RUN=false` enables the mutation path. Repository evidence uses `BRIGHTDESK_ECOSYSTEM_READ`; a separate owner-managed project-only credential, `BRIGHTDESK_PROJECT_TOKEN`, is used for the existing Project board. No credential is created, rotated or modified by the monitor.

The live Project #4 GraphQL read on **2 December 2026** contained **388 items**:

| Status | Items |
| --- | ---: |
| Backlog | 365 |
| In progress | 3 |
| In review | 1 |
| Done | 19 |
| Ready | 0 |
| **Total** | **388** |

Selected workstreams and verified board moves in that export:

- **Assets PR #27 — In progress:** approve the Lists mark and ten product icons for Lists and Notes.
- **Lists PR #31 — In progress:** show the local Brightdesk mark and favicon.
- **Notes PR #47 — In progress:** consolidate Notes branding, navigation, and hosted CI.
- **Suite PR #162 — In review:** validate HTML entry points for all ten products.

The 1 December board update verified four status moves: Assets PR #27, Lists PR #31, and Notes PR #47 moved to **In progress**; Suite PR #162 moved to **In review**.

Those four status changes must not be attributed to the PR #39 monitor unless a matching workflow run proves that it made them. The reviewed workflow directory contains no Project #4 scheduled workflow. The monitor remains an unmerged CLI proposal, not a live or scheduled board service. Its default mode is dry-run; live mutation is not authorised by this current toolchain-preparation work. The board-only credential is separate from the repository-read credential. The Project token is write-capable even though the monitor uses it for board reads during dry-run; dry-run prevents mutations but does not make the token read-only. It must never be provided to pull-request, untrusted-branch, preview, or model jobs. No current Brightdesk-AI workflow passes this token, and a regression test now guards that boundary. Any future execution must be separately owner-approved and restricted to protected `main`. No GitHub App Projects permission or other owner-managed setting was changed. No Project #4 write was performed by the current work.

Project #4 currently has five views and 19 fields. Team items is a table grouped by Status, although issue #165 asks for grouping by Workstream. The API can read the grouping but cannot update a view, and the authenticated Workflows page is needed to inspect native automation triggers/actions. All seven native workflows currently report enabled. The displayed WIP values are In progress `3 / 3` and In review `1 / 5`; the API does not expose the Backlog `365 / 5` limit configuration, so its meaning and intent remain unverified. Do not change view settings or WIP limits until the authenticated browser confirms them.

The separate [PR #40](https://github.com/conz20/Brightdesk-AI/pull/40) proposes an overlapping monitor. Do not merge it as written: it uses a separate reconciliation path, different credential names, and additional permissions outside the current least-privilege setup. Its initial-status mapping also has a defect for new open work items. Review and consolidate useful read-only work only after owner review.

The 29-repository inventory is read-only, and the full portfolio matrix is intentionally separate from the recurring daily audit. The expensive eleven-target Rust matrix runs when a relevant PR is opened, after matching changes reach `main`, or when an owner manually dispatches it. Its configuration regression tests still run on every Brightdesk-AI PR update; this avoids repeatedly launching the full matrix for every follow-up commit.


The portfolio Rust matrix uses exact immutable source references and the source-declared Node.js/Rust pair for each target. Planner #38, To Do #36 and Workspace #34 are draft migration PR heads, not merged product branches; their own application quality and Rust/native tests passed on their respective exact heads. Suite and Lists use their current main commits. The complete eleven-target matrix still needs an owner-triggered GitHub-hosted run before portfolio-wide validation can be claimed.
### Archive recovery status

The Archive manifest lists all 29 repositories and the Version Register lists the 28 working repositories, excluding Archives. Backup and recovery are **not operationally verified**:

- Manifest entries remain `not_started`; baseline commit SHAs and verified-backup timestamps are empty.
- Version History arrays are empty and no repository has a verified Safe designation.
- The latest recorded Archive comparison found **0 of 28** working repositories with exact source branch/tag ref and object-SHA matches in the Archive namespace.
- No full mirror, verified backup, recovery bundle, or fresh restore has been completed.

Manifest completeness and matching refs are not proof of copied Git-object integrity, LFS recovery, checksum read-back, recovery-asset availability, or a successful restore. Archive assistance remains read-only. Do not start a mirror or restore until the required access, integrity checks, and owner approvals are in place.

### Other open work and next steps

- PR #39 remains **open, draft, and unmerged**.
- Other open Brightdesk-AI drafts have overlapping work across PRs #36, #35, #33, #31, #28, #27, #26, #25, and #24. Some are dirty/non-mergeable or have stale, cancelled, queued, or missing check evidence. No other PR was merged, closed, or retargeted as part of this review.
- Improve audit API rate-limit handling so a complete 29-repository inventory can finish without broadening permissions or treating unchecked repositories as passes.
- Align the four source toolchains in Planner, To Do, Workspace, and Suite through their own reviewed repository changes, then rerun portfolio validation.
- Complete Archive ref parity, Git-object and LFS integrity, checksum/read-back evidence, recovery-asset availability, and a fresh restore.
- Complete actual application and Suite acceptance, including product tests, platform builds, installation, first launch, persistence, upgrade, uninstall, keyboard, screen-reader, and accessibility checks.
- Keep Project #4 synchronization inactive: no scheduled workflow is present in the reviewed set. The monitor must remain a dry-run proposal until a separately approved and verified execution path is reviewed.
- Keep autonomous source-writing repair, self-approval, self-merge, and release publishing disabled. No complete customer release has been verified or published.

A skipped job, incomplete inventory, rate-limited request, unavailable runner, or untested platform is a gap—not a pass. Always attach verification results to the exact commit tested.

## Development setup

### Required toolchains

Use the current stable Brightdesk-AI control-plane versions:

- Node.js **26.14.0**
- Rust **1.100.1**, with `rustfmt` and `clippy`

The versions are pinned in `package.json` and `rust-toolchain.toml`. Do not substitute older or newer versions to make a check pass.
Brightdesk-AI's internal control plane uses Node.js 26.14.0 LTS and Rust 1.100.1 stable. The portfolio matrix stays pinned to the exact toolchain declarations at each immutable source revision. Planner, To Do and Workspace use their exact stable-update PR heads while those proposals remain unmerged.


### Available commands

Run commands from the repository root after installing the required toolchains and project dependencies.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Brightdesk-AI Node.js test suite |
| `npm run audit` | Run the read-only ecosystem auditor; requires the approved scoped GitHub credentials |
| `npm run rust:fmt` | Format the Rust workspace |
| `npm run rust:test` | Run Rust workspace tests |
| `npm run rust:build` | Build the Rust workspace in release mode |
| `npm run native:build` | Build the Node-API native module |
| `npm run rust:check` | Run Rust formatting, Clippy, Rust tests, and the native build |
| `npm run collaborate` | Submit a structured collaboration request to configured providers |
| `npm run develop` | Submit a bounded development task and return a proposal |

The collaboration and development commands read one JSON request from standard input. Provider availability, policy checks, and the limitations described above still apply.

Do not run portfolio or recovery operations with broader credentials, personal runners, a personal computer, paid services, or unapproved permissions.

## Automated workflows

The main branch currently defines these GitHub Actions workflows:

| Workflow | Purpose |
| --- | --- |
| `brightdesk-audit.yml` | Owner-controlled unit tests and scheduled/on-demand read-only portfolio inventory |
| `portfolio-rust-validation.yml` | Pinned Rust validation across the Suite and ten application repositories |
| `rust-engine.yml` | Rust, Node-API, and native-required Brightdesk-AI tests |
| `readme-freshness.yml` | Requires a root README update when non-Markdown implementation or configuration files change |
| `qwen-live-smoke.yml` | Manual-only local Qwen chat smoke test on owner-managed Apple Silicon |
| `qwen-embedding-smoke.yml` | Manual-only local Qwen embedding smoke test on owner-managed Apple Silicon |

The main-branch audit and portfolio validation workflows in the current draft are being moved to GitHub-hosted Ubuntu runners; this change is not active until PR #39 is reviewed and merged. The Rust engine workflow uses its own CI configuration. Cross-repository access remains scoped to the approved allowlist. The local Qwen smoke tests are manual-only, run only on the existing owner-managed Apple Silicon runner, and are not routine CI or release-build jobs. They use the current direct Node.js/Rust pins; no GitHub-hosted macOS runner is selected.

The README freshness workflow runs on pull requests and pushes to `main`. In this draft it requires both the root README and SECURITY policy to be updated for implementation/configuration changes. It does not replace human review of factual accuracy, security, or current visual references.

The Project #4 monitor code is not a scheduled workflow in this repository. It remains a draft CLI capability with dry-run as the default; no board mutation is active on `main`.

A passing unit-test or documentation job does not imply that the live audit, every portfolio target, a model session, or a customer release has passed.

## Repository layout

| Path | Contents |
| --- | --- |
| `.github/workflows/` | CI, audit, portfolio, documentation, and local-model smoke-test workflows |
| `docs/` | Product vision, architecture, trust boundaries, collaboration, Rust integration, and release requirements |
| `examples/` | Example inputs and usage material |
| `reports/` | Audit and engineering reports |
| `rust/` | Rust workspace and native code-intelligence engine |
| `scripts/` | Auditor, model coordination, development proposals, native build, and adapters |
| `test/` | Node.js regression and policy tests |
| `package.json` | Supported commands and Node.js engine requirement |
| `rust-toolchain.toml` | Approved Rust toolchain pin |
| `SECURITY.md` | Vulnerability reporting and security policy |
| `CODEOWNERS` | Requests owner review for repository changes; branch protection is required to enforce approval |

## Further documentation

- [Product vision](docs/PRODUCT_VISION.md)
- [Integration and trust boundaries](docs/INTEGRATION_AND_TRUST_BOUNDARIES.md)
- [Security and autonomy boundaries](docs/SECURITY_AND_AUTONOMY.md)
- [Multi-AI collaboration](docs/MULTI_AI_COLLABORATION.md)
- [Rust model integration](docs/RUST_MODEL_INTEGRATION.md)
- [Brightdesk Suite AI interoperability](docs/BRIGHTDESK_SUITE_AI_INTEROPERABILITY.md)
- [Release, installer, uninstaller, and update requirements](docs/RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md)
- [Security policy](SECURITY.md)

## Documentation maintenance

The root README is the concise, current introduction to this repository. Keep it aligned with the implementation and verified evidence.

Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must update both `README.md` and `SECURITY.md` in the same pull request. Describe planned, partial, skipped, or unverified work accurately; never present it as complete.

The documentation freshness workflow checks that both files are included when implementation/configuration files change. Reviewers remain responsible for factual accuracy, security impact, and current visual references.

## Completion standard

Brightdesk AI is complete only when its approved capabilities are implemented, independently tested, safely permissioned, and supported by current evidence. Portfolio coverage, live model operation, safe repair proposals, human-reviewed changes, release preparation, and customer release acceptance are separate milestones.

**Never claim autonomous operation, a successful backup/restore, a passed application release, or a completed platform validation without direct evidence for the exact revision and environment.**


### 3 December 2026 — regression-test regex correction

The Project #4 monitor test's GraphQL query matcher and workflow-file extension matcher were over-escaped in the first API-generated version. They now use the intended regular-expression metacharacters for query extraction, `changedFiles` matching, balanced GraphQL delimiters and `.yml`/`.yaml` workflow discovery. The test remains unexecuted on GitHub because the private Actions jobs are failing before their first step; the correction is not described as a passed test.


### 3 December 2026 — private runner retries and Pages support result

The latest AI source/test revision is 7c6e95c9dfb7991f5a54b6901dc84a1c56e84330. Its three private workflow runs were each retried twice but continued to fail before starting any step. Pages PR #155, pinned to this exact revision, passed its README, Pages install/test and Archive-controller checks; no private AI source ran.

### 3 December 2026 — public Project #4 runner validation and Qwen policy-test correction

Brightdesk-Assets validation run [#149](https://github.com/conz20/Brightdesk-Assets/actions/runs/47099268682) checked out Brightdesk-AI PR #39 at exact head `631d3177515d1863fae005fcd6ce8da5b3aaba36`. The checkout and README-freshness steps passed, and the focused Project #4 monitor suite passed **18 tests, 0 failures** on Node.js 26.14.0. The full Node suite then stopped in the Qwen workflow-policy test because its embedding checksum assertion looked for `MODEL_SHA256` in the workflow file. The workflow delegates the download to `scripts/start-local-qwen-embedding.sh`, where the pinned model SHA-256 is correctly declared and verified.

The test was corrected in commit `686a8ecf988a4fca6d0c6456ab393f511282ec7d` to verify that the workflow invokes the bootstrap script and that the bootstrap script contains the 64-character model checksum. This correction is **not yet validated** by a new Actions run. No full-suite pass, Rust/native build pass, or Project #4 board reconciliation is claimed.

### 3 December 2026 — Project #4 exact-head validation passed

Brightdesk-Assets Project 4 validation run [#150](https://github.com/conz20/Brightdesk-Assets/actions/runs/47100066119) checked out this exact Brightdesk-AI PR #39 revision, `a6246acc72f3526e716610556eea9d83e1c5f078`. On Node.js 26.14.0, the focused Project #4 monitor suite passed **18 tests with 0 failures**, and the complete Brightdesk-AI Node suite passed **249 tests with 0 failures**. The exact-head checkout, README freshness check, and the additional read-only Developer Tools/AI PR validation steps also passed.

The protected-main Project #4 monitor step was skipped because run #150 was feature-branch validation. No Project #4 board read or write occurred. This supersedes the immediately preceding note that the Qwen workflow-policy correction was awaiting a new Actions run. Rust formatting, Clippy, Rust unit tests, and native Node-API build still require separate exact-head validation.