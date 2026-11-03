# Brightdesk Rust, model and code-embedding integration

## Decision

Rust is the shared deterministic execution and code-intelligence engine for the private Brightdesk-AI control plane. It complements JavaScript/Node orchestration and approved language-model providers; it does not replace them.

The first integration uses a Rust workspace and a JSON Lines process boundary. This avoids binding the engine to one Node ABI, supports Windows/macOS/Linux, and allows future clients to use the same stable protocol.

## Responsibilities

- Rust engine: bounded source chunking, deterministic local lexical features, source analysis primitives, validation, and future high-throughput indexing.
- Node.js orchestration: repository discovery, GitHub API operations, workflow coordination, persistence, retries, provider selection, and permission checks.
- Embedding adapters: translate provider-specific embedding APIs into one versioned vector contract. A provider must be explicitly configured and approved before source text is sent outside the local runner.
- Language-model adapters: expose provider-neutral request/response contracts for explanations, code review, test planning and repair proposals. Model output is untrusted and never authorizes a write or merge.
- Application repositories: remain independent of Brightdesk-AI. Customer apps do not require an AI account, provider credential, or private service.

## Current implementation

The Rust CLI accepts one JSON request per input line and emits one JSON response per line. Initial operations are health, chunk, embed, and analyze.

The embed operation currently produces a deterministic, normalized lexical feature vector. It is NOT a semantic embedding model. It is useful for deterministic local indexing tests and as a baseline while a real embedding adapter is selected.

The Node bridge in scripts/rust-engine.mjs launches the built binary, validates request shape, enforces a timeout, and returns structured errors. It does not silently substitute another algorithm or claim Rust is active when the binary is absent.

## Provider-neutral contracts

Future adapters share these concepts:

- EmbeddingRequest: model identifier, input items, optional dimensions, and data classification.
- EmbeddingResponse: provider/model identity, dimensions, vectors, usage metadata, and request correlation ID.
- ChatRequest: model identifier, system/developer/user messages, bounded output tokens, and structured-output preference.
- ChatResponse: provider/model identity, output, finish reason, usage metadata, and correlation ID.
- ProviderCapabilities: supported operations, context limits, dimensions, local/remote execution, and data-retention classification.

Each provider adapter declares whether it is local or remote, endpoint, model identifier, supported dimensions/context, retention policy, and whether the owner approved its use. Secrets are supplied only through approved runtime secret storage; never commit them or request a broad personal access token.

## Collaboration and routing

Rust is the common execution substrate, not the owner of every AI decision. Node routes work to the appropriate approved model adapter and passes bounded, classified inputs to Rust for deterministic preprocessing. Models can propose; Rust/Node validation and repository policy determine whether a proposal is structurally valid and within scope. Tests and owner review remain mandatory.

A future multi-model router may use specialist models for architecture, code generation, review, tests, documentation and security. It must retain model provenance, prompt/template version, input hashes, output hashes, and validation results. Model outputs are advisory, not trusted instructions.

## Security and privacy

- No provider is enabled by default.
- No private source, customer content, prompts, credentials, or internal reports are sent to a remote model without an approved provider and data policy.
- No model output can modify repository permissions, secrets, workflows, branch protection, or its own governance.
- The Rust process receives only the input required for the current operation; no GitHub token or provider secret is passed to it.
- Rust stdout is protocol-only; diagnostics go to stderr.
- Requests and responses are bounded and time-limited.
- No automatic merge, release publication, or paid service is introduced.

## Build and use

From the repository root:

    cargo fmt --manifest-path rust/Cargo.toml --all -- --check
    cargo test --manifest-path rust/Cargo.toml --workspace
    cargo build --manifest-path rust/Cargo.toml --workspace --release
    npm run rust:build

The binary is generated under rust/target/release/. Build artifacts are not committed.

## Next integration gates

1. Verify Rust engine CI on Linux, Windows and macOS.
2. Add syntax-aware parsers behind language adapters; do not pretend token scanning is AST parsing.
3. Add a real local embedding model adapter and measure retrieval quality on a private, representative code corpus.
4. Add approved remote embedding and chat adapters only after explicit provider/data approval.
5. Add retrieval with repository, path, language, commit SHA and chunk hash metadata.
6. Integrate the engine with the read-only ecosystem auditor and controlled quality/research workflow.
7. Keep any source-writing worker separate, isolated, permission-limited and owner-reviewed.

This is a working foundation, not a claim that all model providers or semantic code embeddings are already connected.
