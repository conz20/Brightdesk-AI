# Brightdesk multi-AI collaboration

**Status: architecture, provider policy, provider-neutral coordinator, and mock tests are in place; live provider connections are not enabled yet.**

## Goal

Brightdesk-AI is the coordinator for optional external AI collaborators. It can delegate bounded tasks to configured providers, collect their responses, compare disagreements, and return a provenance-aware result to the Brightdesk workflow. ChatGPT remains the user's primary planning and coordination surface. Brightdesk's own AI, agents, jobs, Rust engine, embeddings, and existing programming-language stack remain in place and are never replaced by external providers.

External models are assistants, not authorities. They cannot independently approve source changes, merge pull requests, change permissions, or publish releases.

## Provider model

Use one provider-neutral Node.js contract for language-model requests and a separate embedding contract. Provider adapters translate provider-specific requests and responses. Rust remains the local deterministic engine for bounded source processing, vector normalization, similarity, and ranking; it does not call providers or hold credentials.

Each task records provider, model, adapter version, task ID, input hash, output hash, timestamp, and validation result. The coordinator should support parallel independent reviews, a second-model critique, synthesis, timeouts, retries, rate limits, and graceful fallback when a free quota is exhausted.

## Provider availability and free-use rules

| Provider | Integration route | Free-use reality | Brightdesk policy |
|---|---|---|---|
| Google Gemini | Gemini Developer API adapter | Google offers a free API tier for selected models with limits. Google states free-tier content may be used to improve its products. | Preferred first live API adapter, but only for public or explicitly sanitised/approved inputs. Never send private repository source or customer data by default. |
| DeepSeek | OpenAI-compatible API adapter | The consumer chat service may be free, but the hosted API is metered and requires a funded balance; do not assume the API is free. | Implement adapter contract only; keep disabled unless the owner explicitly approves a cost-bearing API account. |
| Claude | Anthropic Messages API adapter | Claude Free web/app access is separate from API access. API use is billed; new accounts may receive only limited trial credits. | Keep adapter optional. Do not treat a Claude Free subscription as API credentials or bypass its usage limits. |
| Microsoft Copilot | Product-specific integration only | The consumer Copilot app is not a generic model API endpoint. Microsoft 365 / enterprise integrations have separate product and licensing requirements. | Do not scrape or automate the consumer website. Revisit only if a supported, permitted API is available under the user's existing access. |
| GitHub Copilot (distinct from Microsoft Copilot) | Official GitHub Copilot SDK using interactive GitHub sign-in | SDK authentication requires a Copilot subscription; Copilot Free is limited and may expose auto model selection only. | Optional integration if the user already has Copilot access. Use the official SDK and stored sign-in; no BYOK or paid model key. |

## Collaboration flow

1. Brightdesk receives a task and classifies its sensitivity and required capability.
2. The coordinator selects only enabled providers whose policy and quota permit the task.
3. The coordinator sends the minimum necessary, approved context; secrets, tokens, private source, customer content, and internal reports are excluded unless separately approved.
4. Providers return structured advisory outputs with provenance and usage metadata.
5. Brightdesk validates outputs with deterministic tests, repository evidence, and independent review. Conflicting answers are preserved for comparison rather than silently merged.
6. ChatGPT/Brightdesk synthesises the result and proposes changes.
7. Repository writes occur only through the existing least-privilege, reviewed GitHub workflow. Changes are committed to a feature branch and submitted as a pull request; merges and releases remain owner-controlled.

## Security and cost controls

- All provider adapters are disabled by default until explicitly configured.
- No provider key is committed to Git, included in installers, passed into Rust, or printed in logs.
- Store credentials only in the OS keychain or an approved secret store; read them at runtime.
- Default to no private-source upload. Apply data classification, redaction, size limits, and explicit provider allowlists before dispatch.
- Enforce hard per-provider request/token limits, concurrency caps, timeouts, backoff, and a zero-spend mode. Reject metered providers when no explicitly approved billing configuration exists.
- Do not use browser automation, reverse-engineered endpoints, shared cookies, or account-session scraping to connect consumer chat websites.
- A provider outage or quota limit must not block Brightdesk's local functionality or its own AI workflows.

## Implementation sequence

1. [x] Add provider-neutral model and embedding contracts in Brightdesk-AI, including task/result, provenance, policy, and quota metadata.
2. [x] Add adapter contract tests and mock providers; these tests make no network calls and require no credentials.
3. [ ] Add Gemini only as the first opt-in adapter after owner approval, with explicit free-tier data warnings and safe-input filtering.
4. Evaluate official GitHub Copilot SDK support only if the user's existing Copilot account permits it.
5. Keep Claude API and DeepSeek API adapters dormant unless their respective API terms, quotas, and any cost are explicitly approved.
6. Do not integrate consumer Microsoft Copilot through unsupported website automation; reassess supported Microsoft APIs separately.
7. Extend the same provider contracts to future Brightdesk repositories without coupling customer apps to Brightdesk-AI.

## Acceptance criteria

- Brightdesk works with zero external AI accounts and zero provider API keys.
- All adapters can be tested with mocks and have no default network side effects.
- Free-tier exhaustion, provider failure, and missing credentials produce clear non-fatal statuses.
- Sensitive inputs are blocked or redacted before external dispatch.
- Every external response is attributable to its provider/model and is validated before use.
- Existing Rust, language, embedding, repository, and customer-app boundaries remain intact.
- No paid service, billing account, subscription, public source exposure, merge, or release is introduced by this integration.
