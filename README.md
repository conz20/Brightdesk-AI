# Brightdesk-AI

<p align="center"><img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk Office Suite with its ten original customer applications and Brightdesk-AI shown separately as private engineering tooling" width="100%"></p>

<p align="center"><strong>Private engineering and maintenance control plane for Brightdesk Office Suite.</strong></p>

> **Private internal tooling.** Brightdesk-AI is not a customer product. It must never be included in customer installers, product packages, update channels or customer telemetry. The ten Brightdesk applications must work without a Brightdesk-AI account, model provider, service or credential.

## Portfolio structure — 29 November 2026

The connected Brightdesk portfolio contains **28 repositories**: 27 working repositories plus the separate Brightdesk-Archives repository.

- **Brightdesk-suite** — the shared customer desktop product and owner of the customer-facing release version.
- **Ten dedicated product repositories** — one for each approved application listed below.
- **Brightdesk-AI** — this separate private engineering repository; it is not an eleventh customer application.
- **Shared and supporting repositories** — engineering, fonts, localization, documentation, release, infrastructure and backup support. They are not additional customer products.

The fixed customer scope is exactly ten products. Do not add, rename, duplicate or infer additional products.

| Product | Dedicated repository | Current first-use scope |
|---|---|---|
| **Pages** | [Brightdesk-Pages](https://github.com/connormolloy12/Brightdesk-Pages) | Create and format documents, use lists and simple tables, set page size, orientation and margins, and export supported documents including PDF. |
| **Sheets** | [Brightdesk-Sheets](https://github.com/connormolloy12/Brightdesk-Sheets) | Edit spreadsheet cells, use the formula bar and supported basic/range functions, add rows and columns, sort, and import/export CSV or XLSX. |
| **Decks** | [Brightdesk-Decks](https://github.com/connormolloy12/Brightdesk-Decks) | Create presentations, edit slide text, add/duplicate/delete slides, choose basic themes, present, and use supported PowerPoint import/export. |
| **Notes** | [Brightdesk-Notes](https://github.com/connormolloy12/Brightdesk-Notes) | Capture and edit local quick notes, save while working, and export Markdown or plain text. |
| **Database** | [Brightdesk-Database](https://github.com/connormolloy12/Brightdesk-Database) | Create local typed tables, manage and validate records, search and sort, and export tables to CSV. |
| **Forms** | [Brightdesk-Forms](https://github.com/connormolloy12/Brightdesk-Forms) | Build local forms with supported question types, preview them, collect responses on the device, and review or delete responses. |
| **Lists** | [Brightdesk-Lists](https://github.com/connormolloy12/Brightdesk-Lists) | Create separate lists, add custom text/date/choice columns, manage records, and search, filter and sort. |
| **Planner** | [Brightdesk-Planner](https://github.com/connormolloy12/Brightdesk-Planner) | Organise plans, buckets and tasks with descriptions, priorities, progress, due dates and labels. |
| **To Do** | [Brightdesk-To-Do](https://github.com/connormolloy12/Brightdesk-To-Do) | Manage tasks, notes, priorities and due dates across My Day, Important, Planned, Tasks and Completed views. |
| **Workspace** | [Brightdesk-Workspace](https://github.com/connormolloy12/Brightdesk-Workspace) | Organise local workspaces and pages with text, headings, lists, callouts, dividers and checklists. |

These descriptions summarise the product repositories' current first-use workflows. They do not promise full Office feature parity, complete file-format round-tripping, cloud collaboration or features marked as unsupported in an individual product README.

## Shared Brightdesk design and icon contract

The [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) is the authoritative design contract for Brightdesk-suite and all ten products.

- Keep the same calm, light workspace surfaces, deep-navy navigation, shared layout rules, typography, focus treatment and interaction patterns across products and operating systems.
- Use each product's original icon and approved accent. Never replace a product icon with an emoji, letter, generic tile or the Brightdesk Suite mark.
- Keep the ten customer product identities consistent in the Suite, individual workspaces, READMEs and native package configuration.
- Keep Brightdesk local-first. Do not introduce customer sign-in, cloud storage, cloud sync, online collaboration or other unapproved online-service destinations.

**Icon alignment verified 7 November 2026:** each of the ten product icon files in its dedicated repository has the same Git blob SHA as the matching canonical SVG in Brightdesk-suite/assets/icons/. The portfolio architecture image embeds those original canonical SVG assets; it does not depend on external image links.

## Product version and release boundary

Brightdesk Office Suite owns the customer-facing release version. Its root package.json currently declares **0.1.0**. Brightdesk-AI has no customer release version and must not assign, override or advertise one.

The Suite repository configures these desktop package targets:

| Operating system | Configured target |
|---|---|
| Windows | x64 NSIS installer (.exe) |
| macOS | Universal DMG (.dmg), PKG (.pkg) and ZIP (.zip) |
| Linux | x64 AppImage (.AppImage) and Debian package (.deb) |

These are configured targets, not evidence that a package has built, installed, launched, upgraded or uninstalled successfully. The Suite package currently has no configured publishing provider, so automatic cross-platform update delivery is not established. A platform is release-ready only after its own native build and real installation/runtime checks pass.

## Read-only ecosystem auditor

The ecosystem inventory targets the **11 customer repositories**: Brightdesk-suite plus the ten product repositories. Brightdesk-AI is kept separate from that customer-product scope.

The auditor reads repository metadata and default-branch content without running application code. It:

- Checks repository access, visibility, default branch, root entries and the exact approved product scope.
- Reads package manifests and reports declared versions, Node.js requirements, lockfiles, test/preflight/licence/lock-verification scripts, package targets and release-related commands.
- Recursively inventories test candidates, applies Node.js 24 test-discovery rules, preserves exact repository-relative paths, and distinguishes selected tests from omitted candidates.
- Treats ambiguous selectors, incomplete trees, inaccessible repositories and rate limits conservatively. Missing or partial evidence is never a pass.
- Detects tracked source languages and supporting formats from each repository's Git tree while excluding generated folders.

The auditor inventories declarations and test-file selection; it does **not** execute the product repositories' test scripts. The separate validation workflow below is responsible for executed checks.

## Coding-language coverage

<p align="center"><img src="docs/brightdesk-language-coverage.svg" alt="Tracked source-language presence across the twelve Brightdesk repositories, checked 7 November 2026" width="100%"></p>

The chart is a **historical 7 November 2026 snapshot of 12 repositories**: the Suite, ten products and Brightdesk-AI. It does not represent the full 28-repository portfolio checked on 29 November. It counts repositories containing tracked source files, not code volume, runtime use, build success or test success. Do not treat these historical counts as current portfolio-wide language coverage.

| Language | Repositories detected | Engineering use |
|---|---:|---|
| JavaScript | 12 of 12 | Electron runtime, product features, services, tests and engineering tools |
| Shell | 12 of 12 | macOS/Linux setup, build and validation scripts |
| HTML | 11 of 12 | Desktop interface structure |
| CSS | 11 of 12 | Interface styling and design systems |
| PowerShell | 11 of 12 | Windows setup, build and validation scripts |
| Rust | 6 of 12 | Native engine and Rust-backed engineering components |
| TypeScript | 1 of 12 | Suite source/configuration |

YAML, JSON, TOML, XML, Markdown and SVG are tracked as configuration, documentation or design formats, not counted as programming languages. Definitions, representative file paths and detection rules are maintained in [CODE_LANGUAGES.md](docs/CODE_LANGUAGES.md).

## Automated validation and evidence rules

Two workflows have separate responsibilities.

**Brightdesk ecosystem audit**
- Runs the Brightdesk-AI unit tests on qualifying pull requests and scheduled/manual runs.
- Runs the live read-only repository inventory only on scheduled or owner-triggered manual runs against main.
- The inventory job is intentionally skipped for pull-request events. A passing pull-request unit-test job is not a fresh cross-repository inventory.

**Brightdesk portfolio Rust verification**
- Uses pinned commit revisions for Brightdesk-suite and all ten product repositories.
- Checks repository access, Node.js 24.22.2, the pinned Rust toolchain, dependency installation, Rust formatting, Clippy, Rust tests, native Node-API compilation and the full product test suite with the native engine required.
- For each dedicated product repository, also builds its configured universal macOS installer and runs the product's installer filename, size and SHA-256 verification.
- Does not upload installers or publish releases.

A queued, pending, skipped, cancelled, partial, inaccessible, failed or wrong-commit job is not a pass. Every required matrix entry must complete successfully for its exact pinned source revision. A successful source/test run is not a substitute for testing the installed desktop product on its target operating system.

The language chart is source-presence evidence only. Each repository still needs its own toolchain, dependency, licence, native-build, test and platform-package checks. Windows and Linux installation, first-launch, upgrade, removal and local-data handling must be verified on their own platforms before those outcomes are claimed.

## Optional local model adapter

The repository includes an optional local Qwen chat adapter for the Brightdesk-AI coordinator. It is **disabled by default**, uses a fixed loopback endpoint, accepts no remote endpoint or API key, and has no remote fallback. Coordinator allowlists and data-class restrictions remain mandatory when the adapter is explicitly enabled. It is engineering tooling, not a customer-facing Brightdesk feature.

## Security, privacy and availability

Brightdesk-AI must remain private. Do not publish its source, prompts, internal instructions, credentials, private audit reports or raw private logs in customer repositories, packages, telemetry or public workflow output.

The ecosystem audit and portfolio validation workflows request contents:read access for the repositories they inspect. The auditor does not write to product repositories, repair source code, create or merge pull requests, change repository settings or publish releases. Keep cross-repository credentials short-lived and least-privilege; never introduce a broad personal access token for convenience.

The private validation workflows use the owner-managed macOS ARM64 runner. Scheduled workflows are best-effort: GitHub may delay, limit or fail a run. They are not a continuously running 24/7 service.

All ten customer applications must remain usable without Brightdesk-AI, a paid AI API, an AI subscription, a model provider or an AI credential.

## Development

- Node.js **24.22.2** is the required runtime.
- Rust tooling is pinned by the repository toolchain configuration.
- Install locked dependencies with **npm ci**.
- Run the unit tests with **npm test**.
- Run Rust tests with **npm run rust:test**.
- Build the Node-API native addon with **npm run native:build**.
- Run the read-only ecosystem audit with **npm run audit** after configuring the approved read-only GitHub credentials in the environment. Never commit tokens or place them in repository files.

The root README is maintained with the code. Changes to source, tests, workflows, dependencies, packaging or design assets must include the corresponding README update. The **README freshness** workflow enforces that requirement; its passing result confirms that the README changed, not that every statement or product release has been independently verified.
