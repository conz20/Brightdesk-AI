# Brightdesk Rust, model, and code-embedding integration

## Architecture

Brightdesk-AI loads the shared Rust engine as a Node-API 8 native library. Rust handles deterministic, bounded preprocessing and vector operations. Node.js remains responsible for repository discovery, GitHub API access, workflow coordination, retries, provider selection, policy checks, and audit reporting.

The native addon is loaded directly by Node.js; there is no JSON-lines subprocess or second service process. The Rust library receives only the strings or numeric vectors needed for its specific call. GitHub tokens and model credentials are never passed into Rust.

## Rust responsibilities

- Bound and split source text on UTF-8 boundaries.
- Calculate local source statistics used by the read-only repository auditor.
- Normalize provider-produced embedding vectors.
- Calculate cosine similarity and stably rank candidate vectors.
- Enforce input-size, vector-dimension, and candidate-count limits.

The vector operations are not a semantic embedding model. Rust does not generate semantic vectors, call an LLM, choose a model provider, or interpret model output.

## Model and embedding collaboration

The Node-side `createEmbeddingBridge(provider)` accepts an injected provider implementing `embed(text)`. Provider-specific adapters can translate responses from local or remote embedding models into numeric vectors; Rust then normalizes and ranks them under one common contract.

No provider is configured or enabled by default. Before enabling a remote provider, the owner must separately approve provider identity, data classification, retention, endpoint, and cost. Private repository source, customer content, prompts, credentials, or internal reports must not be uploaded without that explicit approval. A model's answer is untrusted advisory output and never authorizes repository writes, merges, permission changes, or releases.

Language-model adapters for architecture, code review, testing, documentation, and research remain separate from the Rust core. The Node-side `scripts/model-coordinator.mjs` provides an opt-in provider contract with data-class policy checks, a zero-spend default, bounded timeouts, quota fallback, and provider/model/adapter/task/input-hash/output-hash/timestamp/validation provenance. Provider selection and policy gates stay in Node.js. Mock tests make no network calls; no live provider adapter is enabled.

## Build and verify

- `npm run native:build` compiles and installs the local Node-API addon.
- `npm run rust:fmt`, `npm run rust:test`, and `npm run rust:check` run Rust verification.
- `npm test` runs the Node.js tests and can use the JavaScript fallback when the native addon is unavailable. For native verification, run `npm run native:build` first and set `BRIGHTDESK_REQUIRE_NATIVE_ENGINE=1` when running the tests.
- `npm run audit` builds the addon first and then runs the read-only GitHub inventory.

The generated `native/brightdesk_engine.node` and `rust/target/` are local build outputs and are not committed. The current native CI has been verified on the owner-managed macOS ARM64 runner with Node.js 24.22.2 and pinned Rust 1.99.1. Linux and Windows native builds are not yet verified; the JavaScript fallback keeps the API usable where the native addon is not built. Do not describe cross-platform native support as verified until dedicated Linux and Windows builds pass.

## Cross-repository use

The private auditor's approved repository inventory currently covers seven existing Brightdesk code repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. For each readable repository, `scripts/audit.mjs` uses read-only GitHub API access to inspect metadata, root entries, the package manifest, and test-file inventory. It passes the retrieved `package.json` text to Rust `analyzeSource(...)` for local byte, line, and token statistics.

This is how the Rust engine contributes across the existing repository portfolio without being copied into every application. The native addon remains inside private Brightdesk-AI. Product repositories do not gain a Rust runtime dependency, do not bundle the addon, and do not depend on Brightdesk-AI to start or operate. The inventory requires a separately scoped read-only credential to inspect all private repositories; until the scheduled/manual main-branch inventory runs successfully with that access, do not claim the live cross-repository scan has completed.

Lists, Planner, To Do, and Workspace are still suite apps rather than separate standalone repositories.

## Isolation and trust

Brightdesk-AI remains private and separate from all customer applications. It is never included in product installers or customer update feeds. No customer app depends on a Brightdesk-AI credential, paid model, or private service. The auditor remains read-only; this integration does not add source-writing, auto-merge, or release publishing capability.
