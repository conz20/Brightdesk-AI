# Brightdesk Suite AI interoperability

## Purpose

Keep the two Brightdesk AI workstreams interoperable without making either one a dependency of the ten customer apps.

- **Brightdesk Suite local maintenance assistant** — the separate work in [Brightdesk-suite PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25), currently based on a local Qwen3 model served by llama.cpp.
- **Brightdesk-AI coordinator** — the private developer/control-plane project in this repository. It provides provider policy, task coordination, provenance, and the Rust Node-API 8 processing engine.

The Suite maintenance assistant is not a customer-facing app. Brightdesk-AI is not bundled into Brightdesk customer installers. Neither system should block the Office Suite when unavailable.

## Shared chat-model contract

The Suite-side Qwen3 server exposes an OpenAI-compatible local chat-completions endpoint. It can be represented to the Brightdesk-AI coordinator as a normal Node.js model provider:

```js
{
  id: "brightdesk-local-qwen",
  model: "Qwen3-0.6B-Q8_0",
  adapterVersion: "1",
  pricingMode: "free",
  enabled: true,
  generate: async ({ taskId, task, input, model, promptTemplateVersion }) => {
    // Send the approved task to the local llama.cpp chat-completions endpoint.
    // Return the model's text or structured result.
  }
}
```

The coordinator only considers providers that are explicitly listed in `policy.enabledProviders` and have `enabled: true`. Keep `zeroSpend: true`. A local adapter must only contact a loopback endpoint (127.0.0.1, localhost, or ::1); it must not silently fall back to a remote API.

This is an interface contract, not a new dependency between repositories. The Suite-side helper can implement the small adapter locally; the customer apps do not import Brightdesk-AI.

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

The current Suite PR #25 draft uses an Ubuntu-hosted workflow and an Ubuntu x64 llama.cpp binary. Do not assume that this is cost-free on a private repository. Also, do not switch that script directly to the existing Apple Silicon Mac runner without adapting and verifying its platform-specific llama.cpp build first.

## Integration acceptance

The two workstreams are aligned when:

1. The Suite-side local Qwen helper can be wrapped by the chat-model provider contract above.
2. The adapter is explicit opt-in, loopback-only, and remains zero-spend.
3. The Suite workflow continues to treat logs, code, issues, and PR text as untrusted input.
4. Embeddings, if added, use a separate `embed(text)` adapter; Rust only normalizes and ranks provider-produced vectors.
5. Both systems remain useful independently, with no new customer-app dependency, automatic source edits, merges, or releases.
