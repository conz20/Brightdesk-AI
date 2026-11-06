# Brightdesk-AI

<p align="center">
  <img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk architecture: one integrated desktop suite, ten separately maintained product repositories, and a private Brightdesk-AI engineering system" width="100%">
</p>

**Brightdesk-AI is the private engineering and quality-control system for the Brightdesk ecosystem.** It supports repository inventory, portfolio validation, bounded code analysis and proposal-only development assistance. It is not one of the ten customer products and is never bundled into customer downloads.

## The Brightdesk portfolio

The portfolio has **12 repositories in total**:

- **1 shared desktop-suite repository** — Brightdesk Office Suite.
- **10 product repositories** — one separately maintained source repository for each approved product.
- **1 private engineering repository** — Brightdesk-AI.

The suite repository and the ten product repositories have different responsibilities. The suite is the integrated customer desktop product; the ten product repositories maintain the corresponding product source, tests and documentation. Brightdesk-AI is separate from both.

### Shared desktop suite

[**Brightdesk-suite**](https://github.com/connormolloy12/Brightdesk-suite) is the shared Electron desktop shell and integrated Brightdesk Office Suite. It brings the ten approved product experiences together under one customer-facing desktop identity, shared design standard, local-first workflow and common release process.

The Suite owns the customer-facing version. Its package manifest currently declares version **0.1.0** and Node.js **24.22.2**. Brightdesk-AI has no customer release version and must never assign or override the Suite version.

### Ten product repositories

| Product | Source repository |
|---|---|
| Pages | [Brightdesk-Pages](https://github.com/connormolloy12/Brightdesk-Pages) |
| Sheets | [Brightdesk-Sheets](https://github.com/connormolloy12/Brightdesk-Sheets) |
| Decks | [Brightdesk-Decks](https://github.com/connormolloy12/Brightdesk-Decks) |
| Notes | [Brightdesk-Notes](https://github.com/connormolloy12/Brightdesk-Notes) |
| Database | [Brightdesk-Database](https://github.com/connormolloy12/Brightdesk-Database) |
| Forms | [Brightdesk-Forms](https://github.com/connormolloy12/Brightdesk-Forms) |
| Lists | [Brightdesk-Lists](https://github.com/connormolloy12/Brightdesk-Lists) |
| Planner | [Brightdesk-Planner](https://github.com/connormolloy12/Brightdesk-Planner) |
| To Do | [Brightdesk-To-Do](https://github.com/connormolloy12/Brightdesk-To-Do) |
| Workspace | [Brightdesk-Workspace](https://github.com/connormolloy12/Brightdesk-Workspace) |

This is the fixed product scope. Do not add a product, remove one, invent a repository, or treat the Suite and Brightdesk-AI as additional customer products.

## What the code enforces

The portfolio definition is encoded in `scripts/audit-core.mjs`, not only written in this README:

- `APPLICATIONS` maps all ten approved product names to their exact repository names.
- `REPOSITORIES` contains the shared Suite repository and all ten product repositories (11 audit targets).
- `NOT_CREATED` is empty. Lists, Planner, To Do and Workspace are not treated as missing repositories.
- `test/audit-core.test.mjs` asserts the complete repository list, the ten product-to-repository mappings, and the absence of obsolete missing-repository entries.

Brightdesk-AI itself is deliberately not an audit target: it is the private system performing the audit. The total portfolio count is therefore 12 repositories, while the cross-repository product audit covers the Suite plus ten product repositories.

## Current capabilities

The package scripts in `package.json` define the executable entry points:

| Command | Purpose | Safety boundary |
|---|---|---|
| `npm test` | Run Brightdesk-AI's Node.js test suite | Tests the AI repository; does not prove product releases work |
| `npm run audit` | Inventory approved repositories, metadata, package manifests and discovered test files | Read-only GitHub API inspection; does not execute product tests or builds |
| `npm run collaborate` | Run the configured Brightdesk collaboration workflow | Uses configured provider and policy controls; does not grant repository write access |
| `npm run develop` | Produce a development proposal from explicitly approved local source files | Returns an untrusted patch proposal; does not change files or execute commands |
| `npm run rust:check` | Format, lint, test and build the Rust workspace and native addon | Validates the AI native engine, not the customer installers |

### Repository audit

The read-only auditor can inspect repository metadata and visibility, default branches, root entries, package manifests, declared Node.js requirements, lockfiles, scripts, build/verification targets and test-file discovery. It compares discovered test candidates with the declared test command and reports incomplete or inaccessible evidence conservatively.

An inventory result is not a product test result. Reading a package manifest does not execute its scripts. Discovering test files does not prove those tests pass. Configured package targets do not prove that an installer builds, installs, launches, updates or uninstalls correctly.

### Development assistance

The development workflow accepts an explicit list of repository-relative source paths. It rejects protected paths and symlinks, limits the request to five files, limits each file to 12 KB and the combined source context to 16 KB, and returns a model-generated proposal. It does not write that proposal into a repository, run shell commands, create branches, open pull requests, merge code or publish releases.

### Rust engine

The Rust library is exposed to Node.js through Node-API. Its current bounded native work includes source chunking/statistics and normalization/ranking of vectors supplied by a separate embedding provider. It does not itself generate semantic embeddings or call chat models. Node.js remains responsible for repository access, provider selection, policy, orchestration and provenance. Rust is additive; it does not replace the Electron/JavaScript product architecture.

## Shared design and product contract

The canonical customer-facing design rules belong to Brightdesk Office Suite:

- [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) — current canonical design guidance on Suite main.
- [Proposed machine-readable design contract](https://github.com/connormolloy12/Brightdesk-suite/pull/60) — pending Suite review; do not treat the JSON contract as merged or authoritative on main until that pull request is merged.

Brightdesk-AI must use the current visual standard when reviewing product identity, original product icons, colour tokens, typography, shared navigation, accessibility and cross-platform consistency. When Suite PR #60 is merged, refresh and validate the AI-side contract mirror against the merged file before treating it as canonical. The ten products must retain their own approved icon and accent while sharing the Brightdesk design language. Do not substitute emoji, generic placeholders or operating-system-specific visual identities.

A proposed design change or static token comparison is not proof of a visually verified running desktop window. Keep source inspection, automated tests, genuine-window review and native platform verification as separate evidence.

## Security and customer boundary

- Brightdesk-AI remains private and is not included in customer installers, application packages, update feeds, release artifacts or customer telemetry.
- Customer products must work without Brightdesk-AI, an AI account, a model provider, a cloud service or an AI credential.
- Repository inventory uses read-only GitHub access. Use dedicated GitHub Apps and short-lived least-privilege tokens; never introduce a broad personal access token.
- Do not copy private source, prompts, credentials, raw logs or private reports into public repositories or public workflow artifacts.
- Model-generated development output is untrusted until independently reviewed and tested.
- No automatic source-writing worker, automatic merge, or public release publisher is enabled by this repository.
- The owner retains approval of permissions, code changes, pull-request merges and releases.

## Verification and release claims

Report the exact repository revision, workflow run, runtime, platform and result for every verification claim. A queued, skipped, cancelled or runner-unallocated job is not a pass. A passing Brightdesk-AI test suite validates Brightdesk-AI only; it does not establish that all ten products or the integrated Suite are release-ready.

The Windows, macOS and Linux package formats configured by product repositories are targets, not release evidence. Each target needs its own native build and verification, including installation, first launch, core workflows, local data persistence, upgrade and removal. Genuine screenshots must come from the running build and must not be presented as design artwork.

## Development

The project targets Node.js **24.22.2**. Install the locked dependencies and run the repository checks:

```sh
npm ci
npm test
npm run audit
```

Rust checks require the pinned Rust toolchain and the repository's native build prerequisites:

```sh
npm run rust:check
```

Do not run the cross-repository audit without the intended read-only GitHub App credential. Missing access must be reported as inaccessible or incomplete, never as proof that a repository does not exist.

## Documentation maintenance

Keep this README, `scripts/audit-core.mjs`, its regression tests and `docs/brightdesk-portfolio-architecture.svg` aligned whenever the portfolio or system boundaries change. Any change to the ten-product scope must update the executable inventory and its tests in the same change. Any change to product identity or shared UI rules must be checked against the Suite's canonical design contract.

**Brightdesk-AI is the private engineering system for Brightdesk Office Suite and its ten product repositories — not an eleventh product.**
