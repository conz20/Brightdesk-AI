The previous README content remains unchanged.

## Local Qwen provider and Suite interoperability — 4 November 2026

Brightdesk-AI now includes `scripts/local-qwen-provider.mjs`, a disabled-by-default chat adapter for the local Qwen3/llama.cpp server. It implements the coordinator's `generate(...)` contract, uses only the fixed loopback endpoint, and has no remote fallback. Tests verify explicit opt-in, coordinator allowlisting, zero-spend policy, private-data blocking, bounded input, and safe failure handling. The latest recorded private Mac checks on PR #17 passed the Node.js suite and native Rust engine workflow.

The Suite maintenance assistant has a matching adapter proposed in [Brightdesk Suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41), building on [PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25). The two adapters share a contract but remain separate workflows; they do not create a live cross-repository model session. Suite PR #41 still needs its required Node.js 24.22.2 verification.

ChatGPT remains the user's interactive coordinator. ChatGPT account access is separate from API billing; no OpenAI API usage is configured. Gemini's free API tier has separate data-use terms, while DeepSeek and Claude API usage are metered/prepaid. The consumer Microsoft Copilot app is not a generic model API. No cloud provider is enabled. Local Qwen is the only implemented model adapter under the current free-only setup.
