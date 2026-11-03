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

Language-model adapters for architecture, code review, testing, documentation, and research remain separate from the Rust core. They must preserve provider/model provenance, input/output hashes, prompt-template version, and validation evidence. Provider selection and policy gates stay in Node.js.

## Build and verify

- `npm run native:build` compiles and installs the local Node-API addon.
- `npm run rust:fmt`, `npm run rust:test`, and `npm run rust:check` run Rust verification.
- `npm test` builds the addon first and then runs the auditor and native bridge tests.
- `npm run audit` builds the addon first and then runs the read-only GitHub inventory.

The generated `native/brightdesk_engine.node` and `rust/target/` are local build outputs and are not committed. CI tests Linux, Windows, and macOS using Node.js 24.22.2 and pinned Rust 1.99.1.

## Isolation and trust

Brightdesk-AI remains private and separate from all customer applications. It is never included in product installers or customer update feeds. No customer app depends on a Brightdesk-AI credential, paid model, or private service. The auditor remains read-only; this integration does not add source-writing, auto-merge, or release publishing capability.
