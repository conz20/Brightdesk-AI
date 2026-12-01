# Brightdesk AI

> **Last reviewed: Wednesday, 2 December 2026.** This README reflects the latest recorded Brightdesk-AI work and verification evidence available on that date.

Brightdesk AI is Brightdesk's **private engineering and development control plane**. It provides read-only portfolio inspection, bounded code analysis, optional model collaboration, Rust-based code intelligence, and structured development proposals.

It is an internal engineering tool. It is **not a customer product**, is not bundled with Brightdesk applications, and is never required for a customer application to install, launch, update, or operate.

<p align="center">
  <img src="docs/brightdesk-portfolio-architecture.svg" alt="Current Brightdesk portfolio architecture dated 2 December 2026: one desktop Suite, ten customer applications, fourteen shared engineering repositories, two supporting repositories, one internal Brightdesk-AI repository, and one separate recovery repository" width="100%">
</p>

> [!IMPORTANT]
> Brightdesk AI must remain separate from customer software. It does not provide customer accounts, customer-facing AI services, cloud synchronisation, telemetry, advertising, or a runtime dependency for the Suite.

## Brightdesk portfolio

The approved GitHub portfolio contains **29 repositories**: 28 working repositories excluding Brightdesk-Archives, plus the dedicated recovery repository. The current visibility split is **13 public and 16 private**. **Exactly 10 customer applications** are in scope: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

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

## What Brightdesk AI does

### Independent GitHub monitoring cycle

Brightdesk-AI is designed to operate on GitHub-hosted runners without relying on a personal computer, MacBook, or the owner's online presence. The full read-only ecosystem audit starts daily at **8:00 a.m. Australia/Sydney**. The IANA timezone setting follows Sydney daylight-saving changes. A separate watchdog checks at 9:17, 10:17 and 11:17 a.m., and after main-branch audit completion. When today's cycle is missing, fails, or remains queued/running for more than 90 minutes, the watchdog can make at most two recovery dispatches for that Sydney calendar day. It waits for recent active runs, stops after a success, and reports when the retry limit is reached. GitHub may delay or drop scheduled runs, so this is a recovery design, not a promise of uninterrupted platform availability.

A separate Project #4 monitor is scheduled every six hours at **2:15 a.m., 8:15 a.m., 2:15 p.m. and 8:15 p.m. Sydney time**. It checks the exact 29-repository issue/pull-request inventory and exact five Status options before changing cards or Status values. It preserves active manual Status selections, makes at most 50 GraphQL board mutations per run, and carries any remaining items into the next six-hour cycle. It stops without writing if inventory is incomplete or the installed GitHub App lacks the required permissions. It does not change repository source, merge pull requests, or publish releases.

These schedules become active only after the reviewed workflow changes are merged to the default branch. All scheduled jobs use GitHub-hosted runners; no owner device is required.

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

**Last reviewed: Wednesday, 2 December 2026.**  
**Overall status: in development and not finished.** Brightdesk-AI is internal engineering infrastructure. It is not a customer product and is not release-ready.

### Latest exact-head checks

The latest available check cycle reviewed here is for commit `7edceb09d4806204b720e2e40a9471eab4eb237e` on PR #39. The results are tied to that exact revision:

| Workflow | Result | Evidence |
| --- | --- | --- |
| Documentation and security freshness | **Passed** | [Run 46668453645](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453645) |
| Rust Node-API engine | **Passed** | [Run 46668453705](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453705) |
| Brightdesk-AI unit tests | **209 passed, 0 failed** | [Run 46668453707](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453707) |
| Read-only portfolio inventory | **Incomplete; failed closed** | [Run 46668453707](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453707) |
| Portfolio Rust validation | **7 of 11 targets passed** | [Run 46668453696](https://github.com/conz20/Brightdesk-AI/actions/runs/46668453696) |

The latest audit successfully created its short-lived GitHub App token and read Brightdesk-AI. Brightdesk-suite was only partially inspected because its package manifest request returned HTTP 403. GitHub API rate-limit/abuse protection then caused the other 26 repositories to be marked **not checked**. This is an incomplete inventory, not evidence that those repositories are missing or inaccessible. The Archive comparison was not reached.

The seven successful portfolio Rust targets were **Pages, Sheets, Decks, Notes, Database, Forms, and Lists**. **Planner, To Do, Workspace, and Suite** stopped at source-toolchain preflight. Their inspected source revisions declare Node.js **26.14.0** and Rust **1.100.1**, rather than the approved Node.js **26.14.0** and Rust **1.100.1**. The workflow correctly stopped before compilation. Align those source declarations through their own reviewed repository changes; do not silently override them.

The Node-API and documentation checks passed on this exact head. The portfolio matrix and live inventory did not fully pass. A successful unit-test job does not prove that the whole portfolio is verified.

### GitHub App and permission update — 2 December 2026

Owner setup for the current read-only token flow is complete:

- The **Brightdesk Private Agent Reader** installation selects all **29 approved repositories**.
- The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` are configured.
- Short-lived installation-token creation has succeeded in the ecosystem-audit and portfolio workflows.
- Both workflows request **Contents: read** and use explicit repository allowlists.
- The owner reduced the App's **Issues** permission to **Read-only**. Contents was left unchanged; no other App permissions were changed.
- The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret is not used by the current token workflows. That name is populated as a temporary runtime environment variable from the new token output.

No additional App permissions should be requested as a workaround for incomplete inventory results.

### Project #4 board monitor and latest export

The current PR #39 branch contains `scripts/project-board-monitor.mjs` and regression tests. The monitor checks the exact 29-repository allowlist, confirms the **Brightdesk Portfolio** Project #4 identity and required Status options, and refuses reconciliation if source issue/PR inventory is incomplete. Its status mapping supports initial placement for new issues and pull requests, moves closed or merged work to Done, and preserves existing active manual selections.

The latest supplied Project #4 export, dated **1 December 2026**, contained **388 items**:

| Status | Items |
| --- | ---: |
| Backlog | 365 |
| In progress | 3 |
| In review | 1 |
| Done | 19 |
| Ready | 0 |
| **Total** | **388** |

Selected workstreams in that export:

- **Assets PR #27 — In progress:** approve the Lists mark and ten product icons for Lists and Notes.
- **Lists PR #31 — In progress:** show the local Brightdesk mark and favicon.
- **Notes PR #47 — In progress:** consolidate Notes branding, navigation, and hosted CI.
- **Suite PR #162 — In review:** validate HTML entry points for all ten products.

These figures are a dated export, not a live board reading. The owner has approved bounded automated Project #4 card and Status-field reconciliation. No live board write is claimed yet: the scheduled workflow must first be merged, and the installed GitHub App must grant Projects: write plus Issues: read, Pull requests: read and Contents: read.

The separate [PR #40](https://github.com/conz20/Brightdesk-AI/pull/40) proposes an overlapping monitor. Do not merge it as written: it uses a separate reconciliation path, different credential names, and additional permissions outside the current least-privilege setup. Its initial-status mapping also has a defect for new open work items. Review and consolidate useful read-only work only after owner review.

### Archive recovery status

The Archive manifest lists all 29 repositories and the Version Register lists the 28 working repositories, excluding Archives. Backup and recovery are **not operationally verified**:

- Manifest entries remain `not_started`; baseline commit SHAs and verified-backup timestamps are empty.
- Version History arrays are empty and no repository has a verified Safe designation.
- The latest recorded Archive comparison found **0 of 28** working repositories with exact source branch/tag ref and object-SHA matches in the Archive namespace.
- No full mirror, verified backup, recovery bundle, or fresh restore has been completed.
- The Pages Controller has a full-mirror schedule every six hours, but the workflow job remains gated by `BRIGHTDESK_ARCHIVE_BACKUP_ENABLED`; the current manifest records it as merged but not configured or activated. The hourly watchdog and daily self-recovery also have separate activation gates.
- The latest recorded Pages GitHub App diagnostic could read **14 of 15 private working repositories**. Brightdesk-Resource-Delivery and Brightdesk-Archives were not available through the App installation, and Brightdesk-Release-Tools did not grant the required Contents: write permission. No full backup or restore is verified until those access issues and owner-controlled activation steps are resolved.

Manifest completeness and matching refs are not proof of copied Git-object integrity, LFS recovery, checksum read-back, recovery-asset availability, or a successful restore. Archive assistance remains read-only. Do not start a mirror or restore until the required access, integrity checks, and owner approvals are in place.

### Other open work and next steps

- PR #39 remains **open, draft, and unmerged**.
- Other open Brightdesk-AI drafts have overlapping work across PRs #36, #35, #33, #31, #28, #27, #26, #25, and #24. Some are dirty/non-mergeable or have stale, cancelled, queued, or missing check evidence. No other PR was merged, closed, or retargeted as part of this review.
- Improve audit API rate-limit handling so a complete 29-repository inventory can finish without broadening permissions or treating unchecked repositories as passes.
- Align the four source toolchains in Planner, To Do, Workspace, and Suite through their own reviewed repository changes, then rerun portfolio validation.
- Complete Archive ref parity, Git-object and LFS integrity, checksum/read-back evidence, recovery-asset availability, and a fresh restore.
- Complete actual application and Suite acceptance, including product tests, platform builds, installation, first launch, persistence, upgrade, uninstall, keyboard, screen-reader, and accessibility checks.
- Keep Project #4 reconciliation fail-closed until the scheduled workflow is on the default branch, the existing GitHub App grants the exact requested permissions, and the live board identity and complete-source preflights pass.
- Keep autonomous source-writing repair, self-approval, self-merge, and release publishing disabled. No complete customer release has been verified or published.

A skipped job, incomplete inventory, rate-limited request, unavailable runner, or untested platform is a gap—not a pass. Always attach verification results to the exact commit tested.

## Development setup

### Required toolchains

Use the approved versions:

- Node.js **26.14.0**
- Rust **1.100.1**, with `rustfmt` and `clippy`

The versions are pinned in `package.json` and `rust-toolchain.toml`. Do not substitute older or newer versions to make a check pass.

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

The repository currently defines these GitHub Actions workflows:

| Workflow | Purpose |
| --- | --- |
| `brightdesk-audit.yml` | Daily 8:00 a.m. Sydney unit tests and read-only portfolio audit |
| `audit-watchdog.yml` | Checks for missed/failed daily audit cycles and performs bounded recovery |
| `project-board-monitor.yml` | Six-hour Project #4 card/Status reconciliation with fail-closed App permissions |
| `portfolio-rust-validation.yml` | Pinned Rust and native-engine validation across the eleven Suite/application repositories |
| `rust-engine.yml` | Rust, Node-API, and native-required Brightdesk-AI tests |
| `readme-freshness.yml` | Requires README and SECURITY updates alongside implementation/configuration changes |
| `qwen-live-smoke.yml` | Explicit local Qwen chat smoke test |
| `qwen-embedding-smoke.yml` | Explicit local Qwen embedding smoke test |

The proposed audit, watchdog, Project #4 and portfolio workflows use GitHub-hosted runners. The audit itself is read-only; the watchdog has only the Actions permission needed for a bounded workflow-dispatch recovery; the Project #4 monitor requests Projects: write only for board cards and the Status field and fails closed if its App permission preflight fails. These schedules are not active until PR #39 is reviewed and merged. A passing unit-test or documentation job does not imply that the live audit, every portfolio target, a model session, or a customer release has passed. Private-repository runner time draws from the GitHub account's included monthly Actions compute allowance; usage beyond that allowance can be billed. Check the current allowance and spending controls before enabling the recurring private Brightdesk-AI schedules. These changes do not inspect or change billing settings and cannot guarantee zero cost.

## Repository layout

| Path | Contents |
| --- | --- |
| `.github/workflows/` | CI, audit, portfolio, documentation, and local-model smoke-test workflows |
| `docs/` | Product vision, architecture, trust boundaries, collaboration, Rust integration, and release requirements |
| `examples/` | Example inputs and usage material |
| `reports/` | Audit and engineering reports |
| `rust/` | Rust workspace and native code-intelligence engine |
| `scripts/` | Auditor, recovery watchdog, Project #4 monitor, model coordination, development proposals, native build, and adapters |
| `test/` | Node.js regression and policy tests |
| `package.json` | Supported commands and Node.js engine requirement |
| `rust-toolchain.toml` | Approved Rust toolchain pin |
| `SECURITY.md` | Vulnerability reporting and security policy |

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
