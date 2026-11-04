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

Both adapters send the `brightdesk-qwen3-local` model alias expected by llama.cpp. The downloaded model file behind that alias is `Qwen3-0.6B-Q8_0.gguf`. The Suite launcher has passed a real local inference smoke test; the Brightdesk-AI adapter still requires its own smoke test against the same server.

The provider factory is disabled by default. A caller must explicitly create it with `enabled: true`, and the coordinator must separately include its ID in `policy.enabledProviders`. The coordinator's `zeroSpend: true` default remains in force. A provider is not active merely because its adapter file exists.

The adapters are contract-compatible but are not a shared package or runtime dependency. The Suite helper and Brightdesk-AI coordinator still run as separate workflows/processes. When both run on the same computer, they can each talk to the same loopback llama.cpp server; one isolated GitHub Actions workflow cannot automatically reach another workflow's localhost server. The Suite-side adapter has passed a real local Qwen smoke test, but the Brightdesk-AI-side adapter still needs its own local smoke test.

The Brightdesk-AI local adapter and coordinator tests are included in [Brightdesk-AI PR #17](https://github.com/connormolloy12/Brightdesk-AI/pull/17). Its latest private Mac runner checks passed: Rust formatting, Clippy, Rust tests, native build, and 92/92 Node.js tests with the native engine required; the audit unit tests also passed 92/92. The Suite adapter is in draft PR #41; the latest nine provider/bootstrap regression tests pass on Node.js 24.22.2 in [Suite workflow run #41761550501](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41761550501). The Suite-side adapter also passed a real local inference smoke test on the private macOS ARM64 runner in [run #41762607034](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41762607034): the pinned llama.cpp b10343 binary and Qwen3-0.6B-Q8_0 model were checksum-verified, llama-server advertised the expected `brightdesk-qwen3-local` model ID, and the Suite provider returned a non-empty response.

## Local Qwen semantic embeddings

The private AI runtime has a separate Qwen3-Embedding 0.6B provider. It is not a chat model and does not use the chat-completions endpoint. It uses the fixed loopback endpoint `http://127.0.0.1:8081/v1/embeddings`, with model alias `brightdesk-qwen3-embedding-0.6b`.

Start it on macOS Apple Silicon with `bash scripts/start-local-qwen-embedding.sh`. Enable it in the runtime with `BRIGHTDESK_ENABLE_LOCAL_QWEN_EMBEDDINGS=1`. The runtime exposes `embed(text)` and `rank(query, candidates, limit)`. Query and document purposes are passed separately; Rust performs vector normalization and deterministic ranking. The embedding provider remains disabled unless its own flag is set.

The parent branch's real embedding smoke test passed with the checksum-pinned model and native Rust engine. The combined collaboration branch must pass its fresh tests after this integration.

## Brightdesk-AI multi-agent development workflow

Brightdesk-AI now includes a supervised worker/reviewer workflow in addition to parallel collaboration:

- The local Qwen adapter is the default implementation worker. It can receive explicitly classified public, sanitised, or private source because the request stays on the fixed loopback endpoint.
- Gemini 3.1 Flash-Lite is an optional independent reviewer for public-only tasks. The free-tier confirmation is a local configuration assertion; the runtime does not inspect Google's billing account.
- Sanitised and private tasks stay with local Qwen. The workflow does not forward those tasks, source files, diffs, or outputs to Gemini.
- The `npm run develop` command reads only the exact allowlisted source files from the repository root. It rejects traversal, symlinks, secret files, workflows, and oversized context.
- The builder must return bounded unified diffs for the approved paths. A separate reviewer must return a structured verdict for public tasks.
- The result is still a model-generated proposal. The workflow does not write source files, execute shell commands, commit, open a PR, or merge. The owner applies a reviewed patch and runs the repository tests separately.

Example private development command (from the Brightdesk-AI repository root, with the local Qwen server already running):

```sh
export BRIGHTDESK_ENABLE_LOCAL_QWEN=1
npm run develop < examples/development-task.json
```

For public work only, Gemini may be configured as a reviewer with `BRIGHTDESK_ENABLE_GEMINI=1`, `BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED=1`, and a locally supplied `GEMINI_API_KEY`. The key must not be committed or added to GitHub. No real Gemini call is claimed until a local smoke test is performed.

## Keep chat and embeddings separate

Qwen3 is a language/chat model. It is **not** an embedding model.

- Chat models implement `generate(...)` through the model-coordinator contract.
- Embedding models implement a separate `embed(text)` contract through `createEmbeddingBridge(provider)`.
- The Rust Node-API library performs bounded source processing, provider-vector normalization, cosine similarity, and deterministic ranking. It does not create semantic embeddings or call a language model.
- Do not convert a chat answer into a pretend embedding vector.

A real local embedding model can be added later as a separate opt-in adapter, without changing the chat-model contract.

## Data and cost boundaries

- The model coordinator defaults to zero spend and permits only configured data classes (currently public and sanitized by default).
- Remote providers are limited to public data. Private and sanitised source may be sent only to the explicitly enabled local Qwen loopback service; do not label private logs or source as sanitized merely to pass a policy check. Pattern-based redaction alone is not proof that all private data or secrets have been removed.
- No private or merely-redacted source is sent to Gemini or any other remote provider by the development workflow.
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
