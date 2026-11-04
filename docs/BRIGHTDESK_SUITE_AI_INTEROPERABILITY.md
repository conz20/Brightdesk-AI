# Brightdesk Suite AI interoperability

## Purpose

Keep the two Brightdesk AI workstreams compatible without making either one a dependency of the ten customer apps.

- **Brightdesk Suite local maintenance assistant** — the local Qwen3/llama.cpp helper in [Brightdesk-suite PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25), with its Suite-side provider adapter proposed separately in [PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41).
- **Brightdesk-AI coordinator** — the private developer/control-plane project in this repository. It provides provider policy, task coordination, provenance, and the Rust Node-API 8 processing engine. Its matching local adapter is `scripts/local-qwen-provider.mjs`.

The Suite maintenance assistant is not a customer-facing app. Brightdesk-AI is not bundled into Brightdesk customer installers. Neither system should block the Office Suite when unavailable.

## Shared chat-model contract

Both repositories implement the same Node.js provider shape used by `createModelCoordinator(...)`:

```js
{
  id: "brightdesk-local-qwen",
  model: "brightdesk-qwen3-local",
  adapterVersion: "1.0.0",
  pricingMode: "free",
  enabled: false, // factory default; caller must explicitly enable
  generate: async ({ taskId, task, input, model, promptTemplateVersion }) => {
    // Sends the task and input only to the local llama.cpp server.
    // Returns the model's answer as plain text.
  }
}
```

The Brightdesk-AI adapter is in `scripts/local-qwen-provider.mjs`; the Suite adapter is in `Brightdesk-suite/scripts/brightdesk-ai/local-qwen-provider.js`. Both use the fixed loopback endpoint `http://127.0.0.1:8080/v1/chat/completions`, apply prompt and timeout bounds, and have no remote URL option or remote fallback.

The provider factory is disabled by default. A caller must explicitly create it with `enabled: true`, and the coordinator must separately include its ID in `policy.enabledProviders`. The coordinator's `zeroSpend: true` default remains in force. A provider is not active merely because its adapter file exists.

The adapters are contract-compatible but are not a shared package or runtime dependency. The Suite helper and Brightdesk-AI coordinator still run as separate workflows/processes. A loopback service in one isolated workflow is not automatically reachable from the other workflow. This work does not claim that a live cross-repository model session is active.

The Brightdesk-AI local adapter and coordinator tests are included in [Brightdesk-AI PR #17](https://github.com/connormolloy12/Brightdesk-AI/pull/17). Its latest private Mac runner checks passed: Rust formatting, Clippy, Rust tests, native build, and 92/92 Node.js tests with the native engine required; the audit unit tests also passed 92/92. The Suite adapter is in draft PR #41; all seven focused tests pass on Node.js 24.22.2 in [Suite workflow run #41761550501](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41761550501). The Suite-side adapter also passed a real local inference smoke test on the private macOS ARM64 runner in [run #41762607034](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41762607034): the pinned llama.cpp b10343 binary and Qwen3-0.6B-Q8_0 model were checksum-verified, llama-server advertised the expected `brightdesk-qwen3-local` model ID, and the Suite provider returned a non-empty response.

## Keep chat and embeddings separate

Qwen3 is a language/chat model. It is **not** an embedding model.

- Chat models implement `generate(...)` through the model-coordinator contract.
- Embedding models implement a separate `embed(text)` contract through `createEmbeddingBridge(provider)`.
- The Rust Node-API library performs bounded source processing, provider-vector normalization, cosine similarity, and deterministic ranking. It does not create semantic embeddings or call a language model.
- Do not convert a chat answer into a pretend embedding vector.

A real local embedding model can be added later as a separate opt-in adapter, without changing the chat-model contract.

## Data and cost boundaries

- The model coordinator defaults to zero spend and permits only configured data classes (currently public and sanitized by default).
- Private repository data is blocked by default. Do not label private logs or source as sanitized merely to pass a policy check. Pattern-based redaction alone is not proof that all private data or secrets have been removed.
- No private source is sent to Gemini or any other remote provider by default.
- GitHub tokens and provider credentials remain in the Node.js/workflow layer. They are never passed into Rust or model prompts.
- The Qwen local server must bind to loopback and must not be exposed on a public interface.
- Local inference has no per-request model API fee. GitHub Actions runner usage is separate and must use the owner-managed self-hosted runner for these private checks; do not assume private GitHub-hosted runner usage is free.

The current Suite PR #25 draft uses an Ubuntu-hosted workflow and an Ubuntu x64 llama.cpp binary. Do not assume that workflow is cost-free. Do not switch it directly to the existing Apple Silicon Mac runner without adapting and verifying the platform-specific llama.cpp build first. The separate Suite PR #41 has passed its seven focused provider tests and a real Qwen inference smoke test on Node.js 24.22.2 using the private Mac runner. The nine UI failures were observed on the PR #25 base branch, which has diverged from current main: main has 92 commits not on the feature branch, while the feature branch has 30 commits not on main; the current-main Suite and six standalone app test jobs passed in [run 41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648). PR #25 still needs a safe update and a fresh full-suite verification.

## Integration acceptance

The two workstreams are contract-compatible when:

1. Both adapters expose the provider fields and `generate(...)` method shown above.
2. The Suite maintenance workflow explicitly opts in; the provider factory otherwise remains disabled.
3. The adapters can contact only the fixed loopback llama.cpp endpoint and do not fall back to a remote provider.
4. The coordinator separately requires explicit provider allowlisting and blocks private data by default.
5. Embeddings, if added, use a separate `embed(text)` adapter; Rust only normalizes and ranks provider-produced vectors.
6. Both systems remain useful independently, with no customer-app dependency, automatic source edits, merges, or releases.
