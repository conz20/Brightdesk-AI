# Rust integration standard for Brightdesk-AI

## Scope

Rust is being introduced only as a private, optional implementation layer for future deterministic audit and validation routines. Brightdesk-AI remains a private development and maintenance project. This repository is not a customer application and must never be bundled into Brightdesk installers, public app repositories, product releases or customer update feeds.

## Initial boundary

- The existing Node.js 24.22.2 auditor remains the active implementation.
- The `rust/` directory is a standalone Cargo library containing the versioned engine contract and deterministic Unicode text metrics (`analyze_text`). The metrics are implemented and unit-tested in Rust but are not yet connected to the Node.js auditor.
- The Rust crate has no third-party dependencies and forbids unsafe Rust.
- No current auditor logic has been migrated and no Rust executable is shipped or invoked by customer software.
- Rust tests run in a separate Docker container with networking disabled, a read-only private source mount, dropped capabilities, no-new-privileges and resource limits.
- Private test output remains on the runner. Public workflow summaries may report only the tested source revision and pass/fail status.

## Toolchain

Rust is pinned to **1.99.1** in `rust-toolchain.toml`. The crate requires Rust 1.88 or newer, has no third-party dependencies, and commits its Cargo lockfile.

Run locally:

```sh
rustup toolchain install 1.99.1 --profile minimal
cargo test --manifest-path rust/Cargo.toml --locked
```

The existing Brightdesk-Pages maintenance controller runs the Rust tests in the same isolated validation environment used for private auditor checks.

## Future use

Consider Rust for a specific audit, parsing, validation or deterministic analysis component only when there is a measured reason and a testable contract. Keep the Node.js interface until an isolated migration has passed equivalent tests. Do not add network access, user-data access, credential access, process spawning, repository write permissions or autonomous repair behavior as part of this foundation.

## Governance

This change does not expand the AI tool's permissions. Read-only repository inspection remains the active model. It does not create repair branches, modify repositories, open or merge repair pull requests, change repository settings, or publish releases. The owner retains approval of any later write-capable capability.
