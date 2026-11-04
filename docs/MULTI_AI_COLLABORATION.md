# Brightdesk multi-AI collaboration

**Status: provider-neutral coordination, native Rust processing, the local Qwen adapter, the opt-in Gemini adapter, and mocked integration tests are implemented. Real provider use is still opt-in and depends on the local Qwen service and/or a user-managed Gemini API key.**

## Goal

Brightdesk-AI is a separate private development tool that coordinates optional AI collaborators. It can delegate the same bounded task to more than one provider, collect independent responses, compare disagreements, and return provenance-aware results. ChatGPT remains the user's primary planning and coordination surface. The coordinator, Rust engine, embeddings, and existing programming-language stack remain in place; external providers supplement them rather than replacing them.

Brightdesk-AI is not one of the ten customer applications. Customer-facing Brightdesk applications must work independently of this tool, its models, and all provider accounts.

External models are assistants, not authorities. They cannot independently approve source changes, merge pull requests, change permissions, or publish releases.

## Provider model

Use one provider-neutral Node.js `generate(...)` contract for chat models and a separate `embed(text)` contract for embedding models. Provider adapters translate provider-specific requests and responses. The Rust Node-API library remains local and deterministic: it handles bounded source processing, vector normalization, similarity, and ranking. Rust does not call providers or hold credentials.

The coordinator can run multiple enabled chat providers in parallel. Each result records provider, model, adapter version, task ID, input hash, output hash, timestamp, validation state, and a stable provider status. Rate limits, timeouts, unavailable servers, and provider errors are returned as non-fatal result statuses rather than silently discarded.

## Available provider adapters

| Provider | Adapter and connection | Cost / data notes | Default behaviour |
|---|---|---|---|
| Local Qwen3 | `scripts/local-qwen-provider.mjs`; fixed `http://127.0.0.1:8080/v1/chat/completions` endpoint and the verified `brightdesk-qwen3-local` model alias for `Qwen3-0.6B-Q8_0.gguf`. | Local inference; no provider API key or remote fallback. | Disabled until explicitly enabled. Requires the local Qwen server to be running on the same machine. |
| Google Gemini | `scripts/providers/gemini-interactions.mjs`; Gemini Interactions API using `gemini-3.1-flash-lite`. | Google lists free input/output on its free tier, but states that free-tier content may be used to improve its products. Free-tier quotas and eligibility can change. | Disabled until explicitly enabled. Requires a user-managed `GEMINI_API_KEY`; adapter accepts **public data only**. |
| DeepSeek | No live adapter is enabled. | The hosted API is metered; a free consumer chat account is not API credit. | Do not enable without explicit approval of cost and API terms. |
| Claude | No live adapter is enabled. | Claude Free web/app access is separate from API access; API usage is billed. | Do not enable without explicit approval of cost and API terms. |

The local Qwen adapter and Gemini adapter use the same provider contract. The coordinator can request independent reviews from both and preserve both results. If the local server is stopped or Gemini reaches a rate limit, the other provider can still return a result.

### Gemini free-tier safety

The Gemini adapter is deliberately narrow:

- It is disabled by default and only accepts the allowlisted `gemini-3.1-flash-lite` model.
- It sends requests to the documented Gemini Interactions API, sets `store: false`, does not enable tools, and never passes the API key to Rust or into prompts.
- It only dispatches `dataClass: "public"`. The coordinator forwards the task's data classification, and the adapter rejects other classifications before making a network request.
- Its `pricingMode` is treated as metered unless the runtime caller explicitly sets `freeTierConfirmed: true`. Only make that declaration after checking that the Google AI Studio project is actually on the free tier and reviewing Google's current data terms. This is an explicit configuration assertion, not an automatic billing check.
- The free tier's zero token price does not mean private data is appropriate to send. Google states free-tier content may be used to improve its products. Do not send private source, credentials, customer data, internal reports, or merely-redacted material.

An API key is read at runtime from `GEMINI_API_KEY`. Never paste it into chat, commit it, put it in a test fixture, or add it to a public workflow. Keep the coordinator's `zeroSpend: true` policy; a provider not explicitly confirmed as free remains blocked by the default policy.

### Local Qwen safety

The Qwen adapter can contact only the fixed loopback address `127.0.0.1:8080`. It does not accept a caller-supplied URL and has no remote fallback. It is disabled by default and makes no request until both the provider and its ID are explicitly enabled. If the local server is not running, the adapter returns a stable unavailable status. It does not start the model process automatically.

### Embeddings stay separate

Chat models and embedding models are not interchangeable. Qwen chat output is not an embedding. A real embedding provider must implement `embed(text)`; `scripts/embedding-bridge.mjs` passes those provider-generated vectors to Rust for validation, normalization, cosine similarity, and stable ranking. No chat response is converted into a pretend vector.

### Local Qwen embedding provider

Brightdesk-AI now has a separate local semantic-embedding adapter:

- Provider: `brightdesk-local-qwen-embedding`
- Model alias: `brightdesk-qwen3-embedding-0.6b`
- Loopback endpoint: `http://127.0.0.1:8081/v1/embeddings`
- Adapter: `scripts/local-qwen-embedding-provider.mjs`
- Bootstrap: `bash scripts/start-local-qwen-embedding.sh`
- Enable flag: `BRIGHTDESK_ENABLE_LOCAL_QWEN_EMBEDDINGS=1`

The bootstrap is currently verified for macOS Apple Silicon. It downloads pinned llama.cpp and Qwen3-Embedding 0.6B files, verifies their SHA-256 checksums, and starts a CPU-only, loopback-only embedding server. No hosted embedding API or API key is involved.

The runtime exposes embeddings separately from chat:

- `runtime.embed(text)` creates a normalized document vector.
- `runtime.rank(query, candidates, limit)` embeds the query with query instructions, embeds each candidate as a document, and lets Rust normalize and rank the vectors.
- The embedding provider stays disabled unless its own environment flag is explicitly enabled. It is not added to the chat-provider list and its output is never treated as chat text.

The parent branch's live embedding smoke test passed on the private Mac runner: it built the native Rust engine, started the checksum-pinned local embedding model, generated real vectors, and verified Rust normalization. The stacked collaboration branch must complete its own CI after integrating this adapter.

## Rust engine and repository boundary

- Rust is exposed to Node.js through Node-API 8 inside the private Brightdesk-AI developer/control plane, never in an untrusted renderer.
- Rust performs bounded source processing/chunking, source statistics, provider-vector normalization, cosine similarity, and deterministic ranking. It does not call chat models, access GitHub, or hold credentials.
- The read-only portfolio inventory covers the seven existing repositories: Brightdesk-suite, Pages, Sheets, Decks, Notes, Database, and Forms. For each repository the audit fetches metadata and test-file inventory via GitHub API and sends only the retrieved `package.json` text to local Rust `analyzeSource(...)` for byte/line/token statistics. This gives the central tool Rust-backed analysis across the current repository set without adding Rust files or dependencies to customer apps.
- The portfolio audit needs a separately scoped read-only credential for the private repositories. Its live full-portfolio job has not yet been verified on the current branch.
- Lists, Planner, To Do, and Workspace remain suite apps, not standalone repositories. No Rust runtime is added to those products.
- Existing language tooling and future repository integrations remain separate from customer-app runtime dependencies.

## Example: Qwen + Gemini review

This is a local runtime configuration example, not a live credential or an enabled repository workflow:

```js
import { createModelCoordinator } from "./scripts/model-coordinator.mjs";
import { createLocalQwenProvider } from "./scripts/local-qwen-provider.mjs";
import { createGeminiProvider } from "./scripts/providers/gemini-interactions.mjs";

const qwen = createLocalQwenProvider({ enabled: true });
const gemini = createGeminiProvider({
  enabled: true,
  freeTierConfirmed: true // only after confirming the project is on Google's free tier
});

const coordinator = createModelCoordinator({
  providers: [qwen, gemini],
  policy: {
    enabledProviders: [qwen.id, gemini.id],
    allowedDataClasses: ["public"],
    zeroSpend: true,
    maxProviders: 2
  }
});

const review = await coordinator.collaborate({
  task: "Independently review this public code excerpt and identify risks.",
  input: "export function add(a, b) { return a + b; }",
  dataClass: "public",
  promptTemplateVersion: "multi-review-v1"
});
```

The local Qwen server must already be running at the fixed loopback endpoint. Gemini additionally requires `GEMINI_API_KEY` to be set in the local process environment. Do not set a key in GitHub Actions just to make this example pass. Keep the initial real-provider smoke test limited to a harmless public prompt.

### Run through the CLI

The private repository now exposes `npm run collaborate`. It reads one JSON request from standard input, selects only the providers explicitly enabled in the local environment, and prints their separate results and provenance as JSON.

For local Qwen only, enable the local provider:

```sh
export BRIGHTDESK_ENABLE_LOCAL_QWEN=1
npm run collaborate < examples/public-review.json
```

To include Gemini as well, first verify the project is on Google's free tier and that you accept its free-tier data terms. In the same local terminal session, set the key without echoing it:

```sh
read -s "GEMINI_API_KEY?Gemini API key: "; export GEMINI_API_KEY; echo
export BRIGHTDESK_ENABLE_GEMINI=1
export BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED=1
npm run collaborate < examples/public-review.json
```

Keep `examples/public-review.json` limited to material that is already public. The runtime only permits `dataClass: "public"`; it blocks private and sanitised classifications before either provider is called. The API key is read from the local process environment and is not printed in the result.

## Actual development jobs

The collaboration layer also has a supervised development workflow, not only parallel chat:

1. A work item defines the objective, acceptance criteria, data class, and exact files the worker is permitted to propose changes for.
2. The local Qwen provider is the default implementation worker. The CLI reads only the allowlisted regular files from the current repository directory, with per-file and total size limits. It rejects symlinks, path traversal, secrets, workflow files, and other protected locations.
3. The worker must return structured JSON containing a summary, unified diffs for the approved files, proposed tests, and risks.
4. For public tasks only, a different enabled provider (Gemini by default) independently reviews the proposal and returns a structured verdict.
5. Sanitised and private tasks stay on the local Qwen path; the Gemini reviewer is not called. Private Brightdesk source is never sent to a cloud model by this workflow.
6. A successful result is still an untrusted proposal. This command never writes files, runs model-suggested shell commands, commits, opens a pull request, or merges. The owner reviews the patch, applies it separately, and runs the tests.

### Run a development task

From the Brightdesk-AI repository root, with the local Qwen llama.cpp server already running on loopback:

```sh
export BRIGHTDESK_ENABLE_LOCAL_QWEN=1
npm run develop < examples/development-task.json
```

The example is marked `dataClass: "private"`; only local Qwen receives its allowlisted source files. Gemini remains excluded for that task even when configured. For a public-only task, Gemini can be enabled as the independent reviewer by setting `BRIGHTDESK_ENABLE_GEMINI=1`, `BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED=1`, and supplying `GEMINI_API_KEY` in the local environment. The model role can be changed with `BRIGHTDESK_DEVELOPMENT_BUILDER` and `BRIGHTDESK_DEVELOPMENT_REVIEWER`, but metered providers remain blocked by zero-spend policy.

## Collaboration flow

1. Brightdesk receives a task and classifies its sensitivity and required capability.
2. The coordinator selects only enabled providers whose policy and quota permit the task.
3. The coordinator sends the minimum necessary context. Gemini is restricted to public data; private source and credentials are blocked by default.
4. Providers return advisory outputs with provenance and usage metadata.
5. Brightdesk compares disagreements and validates recommendations with repository evidence and deterministic tests.
6. ChatGPT/Brightdesk synthesises the result and proposes any change.
7. Repository writes remain isolated to reviewed feature branches and pull requests. The owner controls merges and releases.

## Security and cost controls

- All provider adapters are disabled by default.
- No provider key is committed to Git, included in installers, passed into Rust, or printed in logs.
- Credentials are supplied at runtime via an OS keychain or approved local secret store/environment.
- Data classification, explicit provider allowlists, prompt-size limits, output-token limits, timeouts, and the zero-spend policy are enforced before dispatch.
- Free-tier exhaustion and provider outages must not block local functionality or other providers.
- Do not use browser automation, reverse-engineered endpoints, shared cookies, or account-session scraping to connect consumer chat websites.
- Provider output is untrusted advice. It cannot execute tools, edit source, approve changes, merge pull requests, or publish releases.

## Implementation sequence

1. [x] Add provider-neutral model and embedding contracts, provenance, policy, and quota metadata.
2. [x] Add mock providers and tests with no default network side effects.
3. [x] Add the local Qwen adapter for the existing loopback llama.cpp service.
4. [x] Add the opt-in Gemini Interactions adapter with public-only filtering, free-tier controls, and mocked HTTP tests.
5. [x] Verify that Qwen and Gemini can return independent results through the same coordinator using mocked endpoints.
6. [ ] Run a real local-Qwen smoke test when the local server is running.
7. [ ] Run a real Gemini smoke test only after the owner configures a key locally and confirms the free-tier data terms.
8. [ ] Add a dedicated embedding provider only when a real embedding model and its data/cost policy are selected.
9. Keep any metered API integrations dormant unless their terms, quotas, and costs are explicitly approved.

## Acceptance criteria

- Brightdesk customer applications work with zero external AI accounts and zero provider API keys.
- Tests use injected mock transports; they do not call live model services.
- Free-tier exhaustion, provider failure, missing credentials, and stopped local servers produce clear non-fatal statuses.
- Gemini never receives anything other than public-classified input.
- Every external response is attributable to its provider/model and is validated before use.
- Rust remains deterministic and has no provider credentials or network access.
- No paid service, billing account, subscription, public source exposure, automatic merge, or release is introduced by this collaboration layer.
