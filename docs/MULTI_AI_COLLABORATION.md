# Brightdesk multi-AI collaboration

**Current status:** the provider-neutral coordinator, embedding contract, Rust Node-API 8 engine, and local Qwen chat adapter are implemented on the open Brightdesk-AI pull request. The Qwen adapter and its coordinator integration tests pass on the private Mac runner. External cloud providers are not connected or enabled.

## Goal

ChatGPT remains the user's primary planning and review surface. Brightdesk-AI is a separate private developer/control-plane project that can coordinate approved model adapters, preserve provenance, and use the Rust engine for deterministic local processing.

Brightdesk's ten customer-facing Office Suite apps remain independent. They do not import or require Brightdesk-AI.

External models are assistants, not authorities. They cannot independently approve source changes, merge pull requests, change permissions, or publish releases.

## Shared provider contracts

Language-model providers implement the Node.js `generate(...)` contract. Embedding providers implement a separate `embed(text)` contract. They are not interchangeable.

The local Qwen adapter is implemented in `scripts/local-qwen-provider.mjs`. It:
- identifies as `brightdesk-local-qwen` and uses the local Qwen3 0.6B model;
- is disabled unless the caller explicitly opts in;
- contacts only `http://127.0.0.1:8080/v1/chat/completions`;
- has no API key, remote URL option, or remote fallback;
- applies prompt-size and timeout limits; and
- relies on the coordinator's provider allowlist, zero-spend policy, and data-class checks.

The tests cover disabled-by-default behaviour, loopback-only requests, coordinator opt-in, private-data blocking, invalid/oversized input, network/HTTP failures, and response validation. The current PR #17 head passed the Node.js tests and the Rust Node-API workflow on the owner-managed macOS ARM64 runner.

The Suite maintenance helper has a matching local adapter in [Brightdesk Suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41), built on the other workstream's [PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25). Both adapters implement the same contract, but they are separate files and separate workflows. This is not a live cross-repository session.

## Provider availability under the free-only rule

| Assistant / provider | What is actually available | Brightdesk decision |
|---|---|---|
| ChatGPT | ChatGPT remains the user's primary interactive coordinator. [ChatGPT and API billing are separate](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform). | Do not try to automate this chat or use an API key. No API billing or payment method is enabled. |
| Google Gemini | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) documents a limited free tier for selected models and states free-tier content may be used to improve Google products. | No adapter is enabled. A future free-tier adapter must be explicitly approved and limited to public information; never send private repository data. |
| DeepSeek | The [official API pricing](https://api-docs.deepseek.com/quick_start/pricing/) bills input and output tokens. Consumer chat access is distinct from API usage. | No API adapter or paid API use. Keep the consumer service manual-only unless a genuinely free supported API becomes available. |
| Claude | [Claude API usage](https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage) is billed through prepaid usage credits; the consumer free plan is separate. | No API adapter or paid API use. Keep the consumer service manual-only. |
| Microsoft Copilot | [Microsoft 365 Copilot APIs](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/copilot-apis-overview) require a Microsoft 365 Copilot licence and app registration. | No website scraping or browser-session automation. The licensed APIs do not fit the current free-only setup; keep manual use only. |
| Brightdesk local Qwen | Local Qwen3 through llama.cpp, with no per-request model API charge. | Implemented and tested; opt-in only, loopback-only, no external service. |

The free-only requirement means the cloud consumer apps cannot all be connected programmatically just because their chat websites offer free access. Their supported APIs have separate access, pricing, and data terms. Brightdesk will not bypass those limits, scrape consumer chat sites, or introduce paid usage.

## Collaboration flow

1. A Brightdesk workflow classifies the task and its data.
2. The coordinator selects only providers explicitly enabled by policy.
3. The coordinator blocks data classes that are not allowed. The default allowed classes are public and sanitized; private repository content remains blocked.
4. A provider receives only the approved minimum context.
5. Responses are recorded with provider/model identity, adapter version, task ID, input/output hashes, timestamp, and validation status.
6. Deterministic tests and repository evidence remain the authority for code changes.
7. ChatGPT and the owner review proposed work. Repository changes are pushed to feature branches and pull requests; merges and releases remain owner-controlled.

## Rust, embeddings, and programming languages

- Rust is exposed to Node.js through Node-API 8 inside the private Brightdesk-AI developer/control plane, never in an untrusted renderer.
- Rust performs bounded source processing/chunking, source statistics, provider-vector normalization, cosine similarity, and deterministic ranking.
- Rust does not call chat models, create semantic embeddings, access GitHub, or hold credentials.
- A real embedding model must implement the separate `embed(text)` interface before vectors are available. The Rust engine only processes vectors returned by that provider.
- The read-only portfolio inventory covers the seven existing repositories: Brightdesk-suite, Pages, Sheets, Decks, Notes, Database, and Forms. For each repository the audit fetches metadata and test-file inventory via GitHub API and sends only the retrieved `package.json` text to local Rust `analyzeSource(...)` for byte/line/token statistics. This gives the central tool Rust-backed analysis across the current repository set without adding Rust files or dependencies to customer apps.
- The portfolio audit needs a separately scoped read-only credential for the private repositories. Its live full-portfolio job has not yet been verified on the current branch.
- Lists, Planner, To Do, and Workspace remain suite apps, not standalone repositories. No Rust runtime is added to those products.
- Existing language tooling and future repository integrations remain separate from customer-app runtime dependencies.

## Security and cost controls

- `zeroSpend` remains true by default; metered providers are blocked unless a separately approved policy explicitly changes that.
- All providers are disabled unless both the adapter and provider allowlist opt in.
- No API key or GitHub credential is committed, passed into Rust, included in installers, or placed in prompts.
- No private source, customer content, internal report, or unreviewed log is sent to a cloud provider.
- Pattern redaction alone is not proof that private data is safe to upload.
- Local Qwen must bind only to loopback. It must not be exposed on a public interface.
- Local inference has no per-request model API fee. Self-hosted runner use and local hardware are separate operational requirements.
- Provider quota exhaustion or outages must not block local Brightdesk functionality.
- No provider may edit source, merge a PR, change repository permissions, or publish a release.

## Implementation status

1. [x] Provider-neutral model coordinator and provenance.
2. [x] Separate embedding-provider contract.
3. [x] Rust Node-API 8 engine, JavaScript fallback, and native-required tests.
4. [x] Local Qwen chat adapter, explicit coordinator opt-in, and policy tests.
5. [x] Suite-side Qwen adapter proposed in PR #41; Node.js 24.22.2 verification is still outstanding there.
6. [ ] A free cloud Gemini adapter is not implemented; it requires explicit approval of its free-tier data terms and public-only scope.
7. [ ] DeepSeek, Claude, and Microsoft Copilot are not connected programmatically under the current free-only constraints.
8. [ ] A semantic embedding model is not connected yet; the interface and Rust vector-processing layer are ready for one.

## Acceptance criteria

- Brightdesk works without external AI accounts, API keys, subscriptions, or payment methods.
- Local Qwen works only when explicitly enabled and its loopback server is running.
- External providers remain off unless separately approved and policy-allowed.
- Private data is blocked by default.
- Chat and embeddings remain separate contracts.
- Every model response has provenance and is validated before it can influence code changes.
- Office Suite customer apps continue to work without Brightdesk-AI.
- No paid service, private-source upload, automatic merge, or release is introduced.
