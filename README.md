# Brightdesk-AI

Brightdesk-AI is Brightdesk's private engineering assistant and development control plane. It supports repository inspection, code analysis, model-assisted collaboration, and bounded development proposals across the Brightdesk ecosystem.

It is an internal engineering tool, not a customer application. It is not included in customer installers, application packages, update feeds, or customer runtime dependencies.

## Brightdesk portfolio

The current Brightdesk portfolio contains **28 repositories**. The customer product scope remains exactly ten desktop applications:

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

The shared Brightdesk Suite coordinates these products. Brightdesk-AI and the shared engineering/support repositories are separate internal infrastructure; they do not add customer products. Do not create additional products or duplicate product repositories.

## Current status — 29 November 2026

<badge>**In development — not finished**</badge>

Brightdesk-AI has working source foundations, but it is not yet a complete, continuously operating or autonomous engineering system. The main branch does not yet meet the full cross-repository coverage and current-head verification requirements.

### Implemented in the current main branch

**Read-only repository auditor**

- `scripts/audit.mjs` reads GitHub repository metadata, root contents, package manifests, declared scripts, and recursively discovered test candidates.
- `scripts/audit-core.mjs` compares discovered test files with declared test commands and preserves inaccessible or incomplete results instead of treating them as passes.
- The auditor writes a local `brightdesk-audit-report.md` report.
- The auditor inventories declarations; it does not execute the application repositories' test commands or prove their builds and installers work.

**Model collaboration**

- `scripts/collaboration-runtime.mjs` coordinates the available model adapters.
- The local Qwen chat adapter uses a fixed loopback endpoint and is disabled unless explicitly enabled.
- The Gemini adapter is optional and disabled by default. Its code restricts requests to public data and requires an API key plus explicit confirmation that the Google project is on the free tier. Metered providers are blocked by the zero-spend coordinator policy.
- The local Qwen embedding adapter and embedding bridge provide embedding and similarity-ranking interfaces. The local model server must be started separately; the adapter does not establish an always-on model service.
- Provider adapters and their tests are not proof that a model server is running or that a live collaboration session has succeeded on the current main commit.

**Bounded development proposals**

- `scripts/develop.mjs` accepts a structured development task and an explicit list of approved source paths.
- Source loading is limited to one to five repository-relative files, with per-file and total-size limits. Protected paths, workflow files, credentials, symlinks, and paths outside the repository are rejected.
- The development team validates a structured diff proposal and requests an independent review from a different provider.
- The output is an untrusted proposal for human review. It does not write source files, execute commands or tests, create branches or pull requests, merge changes, or publish releases.

**Rust and Node-API foundation**

- The repository contains a Rust workspace and a JavaScript bridge for bounded source analysis and embedding-vector normalisation/ranking.
- Rust is an analysis component; it does not generate embeddings or call language models.
- Native build and cross-platform qualification must be verified on the current commit and supported build environments before the native path is described as production-ready.

## Important gaps and current blockers

### Portfolio audit is behind the live repository inventory

The current main-branch `scripts/audit-core.mjs` still defines only seven audit targets: the shared Suite and six standalone applications. It still marks Lists, Planner, To Do, and Workspace as not created. That no longer matches the current 28-repository portfolio or the ten existing product repositories.

The current `scripts/audit.mjs` also defaults `GITHUB_OWNER` to the former owner handle `connormolloy12`; the current repository owner is `conz20`. The owner can be overridden through the environment, but the default is stale. The audit credential selection also still accepts a generic `GITHUB_TOKEN` fallback. These mismatches must be corrected and regression-tested before the auditor can be relied on for a complete current-portfolio report.

### Current-head CI is not verified

- The last recorded successful main-line Node.js test result is **67 passed, 0 failed, 0 skipped** in [run 41757065412](https://github.com/conz20/Brightdesk-AI/actions/runs/41757065412), using Node.js 24.22.2 and npm 11.19.1 on 4 November 2026. This is historical evidence for the tested tree, not a fresh test result for the current commit.
- The 28 November runner-migration pull request's README freshness and native Rust jobs failed before any job steps started. GitHub reported no assigned runner; no tests ran. See [README freshness run 46152957852](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957852) and [Rust Node-API run 46152957510](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957510).
- The associated ecosystem audit run [46152957506](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957506) was still pending at the last recorded check.
- A failed-before-start or pending workflow is blocked/unverified, not a test failure and not a pass.

### Planned work is not part of main until reviewed and merged

The repository has open development proposals for broader cross-repository development assistance, complete portfolio inventory, live embedding/ranking qualification, short-lived read-only audit credentials, and CI runner/security changes. Open pull requests are proposals, not completed main-branch capabilities. In particular, the broader worker and portfolio audit changes must not be described as operational until their exact-head checks pass and the changes are merged.

### Not yet complete

- A current, accurate read-only audit of all 28 repositories.
- Fresh successful Node.js, Rust, native Node-API, and workflow checks on the current main commit.
- Verified live model collaboration and end-to-end development proposal workflows on the current main commit.
- Executed dependency, licence, application-test, and workflow-security checks with inspectable evidence across the intended repository scope.
- Non-publishing Windows, macOS, and Linux candidate builds and real install, launch, upgrade, and uninstall verification.
- Manual accessibility and core-workflow acceptance for the supported desktop platforms.
- A separately designed, permission-limited repair worker that can safely apply changes and open draft pull requests.

There is no always-on worker, autonomous source-writing agent, automatic merge, or release publisher in the verified current main implementation. Brightdesk-AI must not be described as finished until the outstanding stages have been implemented, tested, and accepted.

## Development setup

Use **Node.js 24.22.2**.

Install the repository's locked dependencies, then run the Node.js test suite:

```sh
npm ci
npm test
```

Run the read-only repository auditor:

```sh
npm run audit
```

Run Rust formatting, Clippy, Rust tests, and the native build:

```sh
npm run rust:check
```

The collaboration and development CLIs read one JSON request from standard input:

```sh
npm run collaborate
npm run develop
```

The development CLI requires an explicit `allowedPaths` list. It returns a proposal only; review and apply any accepted change separately through the normal owner-controlled development process.

## Toolchain and ownership boundaries

- Node.js: **24.22.2**.
- Rust: **1.99.1** for the approved Brightdesk toolchain.
- Brightdesk-AI remains private and internally maintained.
- The ten approved customer applications remain independent of Brightdesk-AI.
- Customer product data and private source must not be sent to an external model. The Gemini adapter is restricted in code to public data; local Qwen is the local-only provider path.
- Do not introduce paid AI usage, paid runner usage, broad credentials, or automatic publishing as a workaround for blocked checks.
- Owner review remains required for repository changes, merges, permissions, and releases.

## Project structure

| Path | Purpose |
| --- | --- |
| `scripts/audit.mjs` | Read-only GitHub repository and manifest auditor |
| `scripts/audit-core.mjs` | Inventory, manifest, and test-coverage analysis |
| `scripts/collaboration-runtime.mjs` | Model and embedding collaboration runtime |
| `scripts/model-coordinator.mjs` | Provider allowlisting, data-class policy, zero-spend controls, and provenance |
| `scripts/development-team.mjs` | Bounded builder and independent-review proposal workflow |
| `scripts/develop.mjs` | Safe source loading and development proposal CLI |
| `scripts/local-qwen-provider.mjs` | Optional loopback-only Qwen chat adapter |
| `scripts/local-qwen-embedding-provider.mjs` | Optional loopback-only Qwen embedding adapter |
| `scripts/embedding-bridge.mjs` | Embedding normalisation and ranking bridge |
| `rust/` | Native Rust analysis and vector operations |
| `docs/` | Architecture, implementation plan, and verification records |

## Completion standard

A capability is complete only when its implementation is merged, the exact current commit passes the relevant automated checks, and any required real-world workflow has been exercised. Static source inspection, a configured workflow, a queued job, or an earlier passing commit is not a substitute for current execution evidence.

Keep this README aligned with the code and the latest verified results. Record untested or blocked work as such; never describe a planned capability as complete.
