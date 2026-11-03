# ADR 0001: Rust native engine for Brightdesk

- **Status:** Accepted — phased implementation
- **Date:** 4 November 2026
- **Decision owners:** Brightdesk project owner
- **Scope:** Brightdesk Office Suite and all current/future application repositories

## Context

Brightdesk is currently an Electron desktop product using Node.js 24.22.2. The ten approved apps are Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Six dedicated application repositories currently exist; the other four application repositories are not yet created. Brightdesk-suite is the integrated product repository.

Rust is requested as a shared technology foundation without replacing the existing desktop application, changing the ten-app scope, or introducing paid services.

## Decision

Adopt Rust as the native computation and systems layer, integrated with the existing Electron/Node.js application through **Node-API (N-API) native modules using napi-rs**.

- Keep Electron, JavaScript, HTML and CSS responsible for the desktop shell, UI, navigation, accessibility presentation and existing application workflows.
- Use Rust for performance-sensitive, correctness-sensitive or system-level components where it provides a measurable benefit: calculation engines, structured data processing, document/file parsing, import/export, validation and safe filesystem operations.
- Expose a small, typed N-API boundary. Validate all inputs and outputs; convert Rust errors into stable, user-safe JavaScript errors.
- Keep each product's Rust crate in that product repository so it can be built and tested independently. Brightdesk-suite has its own integrated crate. Keep the public Rust API contract and engineering rules consistent across repositories; future app repositories inherit the same template.
- Pin the Rust toolchain in each Rust-enabled repository with `rust-toolchain.toml`; commit `Cargo.lock`; use `cargo fmt --check`, `cargo clippy -- -D warnings` and `cargo test --locked`.
- Build native modules on native Windows, macOS and Linux runners. Do not assume cross-platform binaries are interchangeable. Use the Node-API ABI supported by the Electron runtime and verify packaged native-module loading in installer smoke tests.
- Add Rust CI only to repositories containing product Rust code. Brightdesk-AI remains a read-only auditor and learns to inventory Rust manifests/toolchain/lockfiles; it does not compile or execute repository code during its read-only audit. Brightdesk-Pages' public maintenance controller must continue to keep private source, raw logs and build artifacts private.
- Rust is a developer/build dependency, not a customer prerequisite. Ship compiled native modules inside the normal application package; customers must not need Rust or Node.js installed.

## Repository application

| Repository | Rust treatment |
| --- | --- |
| Brightdesk-suite | Native crate and N-API bridge for the integrated ten-app product |
| Brightdesk-Pages | Pages product crate; preserve the public controller's privacy boundary |
| Brightdesk-Sheets | Sheets product crate |
| Brightdesk-Decks | Decks product crate |
| Brightdesk-Notes | Notes product crate |
| Brightdesk-Database | Database product crate |
| Brightdesk-Forms | Forms product crate |
| Brightdesk-AI | Read-only Rust configuration and quality-metadata inventory only; no product runtime crate |

The four future app repositories — Lists, Planner, To Do and Workspace — must receive the same Rust project template and quality gates when created. Do not create those repositories as part of this change.

## Alternatives considered

1. **Rewrite the application in Rust:** rejected. It would replace working Electron UI code, increase migration risk and delay the product.
2. **Rust sidecar executable:** rejected as the default. It adds process lifecycle, IPC, packaging and crash-handling complexity where an in-process N-API boundary is sufficient.
3. **WASM-only Rust:** rejected as the primary integration. It limits access to native filesystem/system capabilities and does not provide the same direct native integration.
4. **Add Rust without a runtime bridge:** rejected. A Cargo folder that is never called by the application would be decorative rather than an integration.

## Security and reliability

- Treat renderer input as untrusted; validate again at the native boundary.
- Do not expose arbitrary filesystem paths, shell execution, network access or unrestricted native calls to the renderer.
- Keep filesystem access behind the existing main-process permission and path-validation boundary.
- Avoid unsafe Rust unless there is a documented, reviewed necessity. Prefer safe Rust and explicit resource limits.
- Do not store credentials or private data in native logs. Return bounded, non-sensitive errors.
- Use feature flags or graceful capability checks during rollout; do not break existing JavaScript functionality if the native module is unavailable during development.
- Native modules must be built from reviewed source in CI. Do not commit platform binaries or download opaque prebuilt binaries.

## Rollout

1. Add this decision and shared Rust standards to the engineering roadmap.
2. Add the minimal tested N-API crate and loader to the seven existing product repositories, starting with the Suite; keep the first exported capability small and deterministic.
3. Add native build/test gates on native operating-system runners and verify packaged module loading.
4. Update Brightdesk-AI's read-only audit to report Rust toolchain, Cargo manifest, lockfile and test declarations without executing them.
5. Add the same template and checks to Lists, Planner, To Do and Workspace when those repositories are created.
6. Only then move suitable product workloads from JavaScript to Rust one feature at a time, with regression tests and measured benefit.

## Acceptance criteria

- Existing Node.js 24.22.2 checks and customer-facing behaviour remain intact.
- Every existing product repository has a real N-API bridge that can be loaded and tested on supported platforms before the integration is called complete.
- Rust formatting, lint and tests pass with locked dependencies.
- Packaged Linux, Windows and macOS candidates load their native module in a real startup smoke test.
- Brightdesk-AI audits Rust configuration without executing untrusted source.
- Future application repositories inherit the same template.
- No paid service, broad personal access token, public source disclosure or unapproved release is introduced.

## Consequences

The product gains a path to high-performance native capabilities while retaining its current UI and Node.js architecture. The cost is an additional toolchain, native build matrix, ABI compatibility testing and per-platform packaging work. Rust integration is therefore a separate engineering stage and must not be used to declare the current installer/release gates complete.
