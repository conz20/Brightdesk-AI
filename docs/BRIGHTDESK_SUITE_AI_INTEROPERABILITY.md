# Brightdesk Suite AI interoperability

## Purpose

Keep the two Brightdesk AI workstreams interoperable without making either one a dependency of the ten customer apps.

- **Brightdesk Suite local maintenance assistant** — the local Qwen3/llama.cpp helper in [Brightdesk-suite PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25), with its provider adapter proposed separately in [Brightdesk-suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41).
- **Brightdesk-AI coordinator** — the private developer/control-plane project in this repository. It provides provider policy, task coordination, provenance, and the Rust Node-API 8 processing engine.

The Suite maintenance assistant is not a customer-facing app. Brightdesk-AI is not bundled into Brightdesk customer installers. Neither system should block the Office Suite when unavailable.

## Shared chat-model contract

The Suite-side Qwen3 server exposes an OpenAI-compatible local chat-completions endpoint. The adapter in `Brightdesk-suite/scripts/brightdesk-ai/local-qwen-provider.js` implements the same provider shape used by `createModelCoordinator(...)`:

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

The Suite maintenance response script explicitly enables the provider for its local maintenance workflow. The adapter defaults to disabled for all other callers. The coordinator separately requires the provider ID in `policy.enabledProviders`, `enabled: true`, and retains its `zeroSpend: true` default. A provider is not active merely because its adapter file exists.

The adapter uses the fixed loopback endpoint `http://127.0.0.1:8080/v1/chat/completions`. It does not accept a configurable remote URL and has no remote fallback.

Brightdesk-AI now also includes its own adapter at `scripts/local-qwen-provider.mjs`, which targets the same fixed loopback endpoint. Its provider ID is `brightdesk-local-qwen`; the model label is `Qwen3-0.6B-Q8_0`, matching the local model file used by the launcher. The Suite-side adapter and Brightdesk-AI adapter are separate implementations of the same contract; neither imports the other repository.

When both tools run on the same computer and the local Qwen server is active, either coordinator can send a request to that one local server. This is shared access to a local model service, not a runtime dependency between repositories or one workflow calling another workflow. The Brightdesk-AI coordinator can combine the local Qwen response with an independently enabled Gemini response. Its local Qwen adapter is disabled by default, just like the Suite-side adapter. No live local model smoke test is claimed until a real server process is running and returns a response.

## Keep chat and embeddings separate

The Qwen3 chat model is a language-model provider. It is **not** an embedding provider.

- Chat models implement `generate(...)` through the model-coordinator contract.
- Embedding models implement a separate `embed(text)` contract through `createEmbeddingBridge(provider)`.
- The Rust Node-API library performs bounded source processing, provider-vector normalization, cosine similarity, and deterministic ranking. It does not create semantic embeddings or call a language model.
- Do not convert a chat answer into a pretend embedding vector.

A real local embedding model can be added later as a separate opt-in adapter, without changing the chat-model contract.

## Data and cost boundaries

- The model coordinator defaults to zero spend and permits only the configured data classes (currently public and sanitized by default).
- Do not label private repository logs or source as sanitized merely to pass a policy check. Pattern-based redaction alone is not proof that all private data or secrets have been removed.
- Private material stays on the local maintenance path unless a separately reviewed, provider-specific policy explicitly permits it. Remote providers must never receive private repository data by default.
- GitHub tokens and provider credentials remain in the Node.js/workflow layer. They are never passed into Rust or model prompts.
- The Qwen local server must bind to loopback and must not be exposed on a public interface.
- Local inference has no per-request model API fee. GitHub Actions runner usage is separate and remains subject to GitHub's usage limits and billing rules; do not call a private-repository workflow cost-free without verifying its runner allocation.

The current Suite PR #25 draft uses an Ubuntu-hosted workflow and an Ubuntu x64 llama.cpp binary. Do not assume that this is cost-free on a private repository. Also, do not switch that script directly to the existing Apple Silicon Mac runner without adapting and verifying its platform-specific llama.cpp build first.

## Integration acceptance

The two workstreams are contract-compatible when:

1. The Suite-side adapter exposes the provider fields and `generate(...)` method shown above.
2. The Suite maintenance workflow explicitly opts in; the provider factory otherwise remains disabled.
3. The adapter can contact only the fixed loopback llama.cpp endpoint and does not fall back to a remote provider.
4. The Suite workflow continues to treat logs, code, issues, and PR text as untrusted input.
5. Embeddings, if added, use a separate `embed(text)` adapter; Rust only normalizes and ranks provider-produced vectors.
6. Both systems remain useful independently, with no customer-app dependency, automatic source edits, merges, or releases.

The Suite-side implementation is in draft PR #41 and has six focused tests passing locally under Node.js 22.16.0. The repository-pinned Node.js 24.22.2 verification is still required before that PR is merge-ready. It remains a separate draft so it does not modify the active PR #25 branch.
