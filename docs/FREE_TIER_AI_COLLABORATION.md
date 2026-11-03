# Free-tier AI collaboration foundation

**Status:** Foundation implemented on a feature branch; provider execution adapters are not yet operational.

## Goal

Let Brightdesk coordinate optional AI collaborators without making any provider a dependency. Brightdesk's own capabilities remain the always-present fallback. Provider availability is opportunistic and must never stop local development.

## Provider policy

| Provider | Free access route | Integration classification | Current status |
|---|---|---|---|
| Brightdesk native coordinator | Included in Brightdesk | Native | Always available as the orchestration/fallback layer |
| Google Gemini | Gemini API free tier | Official API adapter slot | Requires an explicitly configured free-tier API key |
| GitHub Copilot | Copilot Free plan and CLI | Local CLI adapter slot | Requires the free CLI to be installed and authenticated |
| ChatGPT | Free ChatGPT website | Manual browser handoff | Not a programmatic API connection |
| Claude | Free Claude website | Manual browser handoff | Not a programmatic API connection |
| DeepSeek | Free DeepSeek website | Manual browser handoff | Not a programmatic API connection |
| Microsoft Copilot | Free Copilot website | Manual browser handoff | Not a programmatic API connection |

A browser-session entry is deliberately marked manual-only. The registry must not pretend it can call a website as an API, reuse browser cookies, automate a logged-in account, or bypass a provider's free usage limits.

## Hard no-cost controls

- Every provider definition is marked free-only.
- Paid endpoints and paid fallback models are out of scope.
- A provider requiring an API key or local CLI is not eligible until the user explicitly configures it and confirms that the account/credential is on the provider's free plan. This confirmation gate is deliberately separate from credential detection because Brightdesk cannot infer billing status from an API key.
- No credential is stored in source code, Git, logs, or the repository.
- A provider that is missing, unavailable, or rate-limited is skipped.
- The native Brightdesk coordinator remains present in every collaboration plan.
- The registry accepts provider retry/reset timestamps and makes a rate-limited provider eligible again after that time has passed.
- When a provider supplies no reset time, bounded exponential backoff is used. This is a retry policy, not a claim about the provider's actual quota reset schedule.

## Current implementation

The provider-registry module provides:

- A provider catalog for Brightdesk native, Gemini, GitHub Copilot, ChatGPT, Claude, DeepSeek and Microsoft Copilot.
- Capability filtering for research, reasoning, coding, review and testing.
- Explicit configured/not-configured, available, unavailable and rate-limited states.
- Manual-only filtering for browser-based free plans.
- Retry-after and reset-time handling.
- A collaboration plan that preserves the Brightdesk native fallback.

The module does not yet send prompts to any external provider. Gemini's API adapter, Copilot CLI adapter, manual handoff UX, persistent quota state, response normalization, evidence tracking and final review pipeline are follow-on implementation stages.

## Provider usage and privacy

Only send the minimum task context required by a provider. Never send credentials, private keys, personal information, private repository content, or Brightdesk-AI internal instructions to a third-party model by default. Private source sharing must be explicitly scoped and reviewed. Treat model responses as untrusted suggestions: validate code, run tests, inspect diffs and keep owner approval for merges and releases.

## Verification

Run the Brightdesk-AI unit suite with `node --test`.

The provider registry tests cover provider catalog membership, credential gating, local CLI gating, manual-only web access, rate-limit recovery, native fallback and invalid provider IDs.


## Manual handoff packet

`src/collaboration/manual-handoff.mjs` creates provider-focused prompts for ChatGPT, Claude, DeepSeek and Microsoft Copilot. It does not open a browser or sign in to an account. Context is excluded by default and can only be included with an explicit opt-in. The helper rejects several common API-key and private-key formats before including context. This is a precaution, not a complete secret scanner; private source should still be reviewed before sharing.

The packet asks the receiving model to provide independent suggestions, assumptions, risks and tests, and states that Brightdesk will review and verify the result. Five focused tests cover provider selection, default context exclusion, explicit context opt-in, credential-pattern rejection and invalid input.


## Persistent quota state

`src/collaboration/provider-state-store.mjs` stores only provider status, failure count, retry/reset time and a bounded diagnostic string. It uses versioned JSON, atomic replacement, restrictive local file permissions, strict field allow-lists and validation on load. It deliberately refuses unknown fields, so API keys, access tokens and other credentials cannot be persisted through this store.

The registry exposes `exportState()` and `restoreState()` so the future orchestrator can load saved cooldowns at startup and save state after provider outcomes. The store is implemented and tested; startup wiring into a running Brightdesk agent remains a later integration step.
