const PROVIDERS = [
  {
    id: "brightdesk-native",
    name: "Brightdesk native coordinator",
    access: "local-core",
    transport: "native",
    freeOnly: true,
    manualOnly: false,
    requiresCredential: false,
    capabilities: ["planning", "orchestration", "code-review", "fallback"]
  },
  {
    id: "gemini",
    name: "Google Gemini",
    access: "official-free-api-tier",
    transport: "api",
    freeOnly: true,
    manualOnly: false,
    requiresCredential: true,
    credentialEnv: "GEMINI_API_KEY",
    capabilities: ["research", "reasoning", "coding", "review"]
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    access: "free-plan-cli",
    transport: "local-cli",
    freeOnly: true,
    manualOnly: false,
    requiresCredential: false,
    requiresLocalInstall: true,
    capabilities: ["coding", "repository-review", "testing"]
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    access: "free-web-session",
    transport: "browser-session",
    freeOnly: true,
    manualOnly: true,
    requiresCredential: false,
    capabilities: ["planning", "reasoning", "coding", "review"]
  },
  {
    id: "claude",
    name: "Claude",
    access: "free-web-session",
    transport: "browser-session",
    freeOnly: true,
    manualOnly: true,
    requiresCredential: false,
    capabilities: ["reasoning", "coding", "review"]
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    access: "free-web-session",
    transport: "browser-session",
    freeOnly: true,
    manualOnly: true,
    requiresCredential: false,
    capabilities: ["reasoning", "coding", "review"]
  },
  {
    id: "microsoft-copilot",
    name: "Microsoft Copilot",
    access: "free-web-session",
    transport: "browser-session",
    freeOnly: true,
    manualOnly: true,
    requiresCredential: false,
    capabilities: ["research", "reasoning"]
  }
];

const DEFAULT_RETRY_MS = 15 * 60 * 1000;
const MAX_BACKOFF_MS = 6 * 60 * 60 * 1000;

function copyProvider(provider) {
  return { ...provider, capabilities: [...provider.capabilities] };
}

export function createProviderRegistry({
  providers = PROVIDERS,
  clock = () => Date.now(),
  credentialNames = [],
  installedLocalTools = [],
  freeTierConfirmedProviders = []
} = {}) {
  const state = new Map();
  const definitions = new Map(providers.map((provider) => [provider.id, copyProvider(provider)]));

  for (const provider of definitions.values()) {
    state.set(provider.id, {
      status: provider.id === "brightdesk-native" ? "available" : "not-configured",
      failures: 0,
      retryAt: null,
      lastError: null
    });
  }

  function getState(provider) {
    const current = state.get(provider.id);
    if (current.status === "rate-limited" && current.retryAt !== null && clock() >= current.retryAt) {
      current.status = "available";
      current.retryAt = null;
      current.failures = 0;
      current.lastError = null;
    }
    return current;
  }

  function isConfigured(provider) {
    if (provider.id === "brightdesk-native") return true;
    if (provider.requiresCredential) {
      return credentialNames.includes(provider.credentialEnv) && freeTierConfirmedProviders.includes(provider.id);
    }
    if (provider.requiresLocalInstall) {
      return installedLocalTools.includes(provider.id) && freeTierConfirmedProviders.includes(provider.id);
    }
    return true;
  }

  function snapshot(provider) {
    const current = getState(provider);
    const configured = isConfigured(provider);
    const status = current.status === "available" && !configured
      ? "not-configured"
      : current.status === "not-configured" && configured
        ? "available"
        : current.status;
    return {
      ...copyProvider(provider),
      status,
      configured,
      retryAt: current.retryAt,
      lastError: current.lastError
    };
  }

  function get(providerId) {
    const provider = definitions.get(providerId);
    if (!provider) throw new Error("Unknown provider: " + providerId);
    return snapshot(provider);
  }

  function list() {
    return [...definitions.values()].map(snapshot);
  }

  function eligible({ capability, includeManual = false } = {}) {
    return list().filter((provider) => {
      if (!provider.freeOnly || provider.status !== "available" || !provider.configured) return false;
      if (provider.manualOnly && !includeManual) return false;
      if (capability && !provider.capabilities.includes(capability)) return false;
      return true;
    });
  }

  function markRateLimited(providerId, {
    retryAt = null,
    retryAfterMs = null,
    reason = "Provider usage limit reached"
  } = {}) {
    const provider = definitions.get(providerId);
    if (!provider) throw new Error("Unknown provider: " + providerId);
    const current = state.get(providerId);
    current.failures += 1;
    const backoff = Math.min(DEFAULT_RETRY_MS * (2 ** (current.failures - 1)), MAX_BACKOFF_MS);
    current.retryAt = Number.isFinite(retryAt)
      ? retryAt
      : clock() + (Number.isFinite(retryAfterMs) && retryAfterMs >= 0 ? retryAfterMs : backoff);
    current.status = "rate-limited";
    current.lastError = String(reason).slice(0, 240);
    return snapshot(provider);
  }

  function markUnavailable(providerId, reason = "Provider temporarily unavailable") {
    const provider = definitions.get(providerId);
    if (!provider) throw new Error("Unknown provider: " + providerId);
    const current = state.get(providerId);
    current.status = "unavailable";
    current.retryAt = null;
    current.lastError = String(reason).slice(0, 240);
    return snapshot(provider);
  }

  function exportState() {
    return Object.fromEntries([...state.entries()].map(([providerId, current]) => [providerId, {
      status: current.status,
      failures: current.failures,
      retryAt: current.retryAt,
      lastError: current.lastError
    }]));
  }

  function restoreState(providerStates) {
    if (!providerStates || typeof providerStates !== "object" || Array.isArray(providerStates)) {
      throw new TypeError("Provider states must be an object");
    }
    for (const [providerId, saved] of Object.entries(providerStates)) {
      if (!definitions.has(providerId)) throw new Error("Unknown provider: " + providerId);
      if (!saved || typeof saved !== "object" || Array.isArray(saved) ||
          !["available", "not-configured", "unavailable", "rate-limited"].includes(saved.status) ||
          !Number.isInteger(saved.failures) || saved.failures < 0 ||
          (saved.retryAt !== null && !Number.isFinite(saved.retryAt)) ||
          (saved.lastError !== null && typeof saved.lastError !== "string")) {
        throw new TypeError("Invalid saved state for " + providerId);
      }
      state.set(providerId, {
        status: saved.status,
        failures: saved.failures,
        retryAt: saved.retryAt,
        lastError: saved.lastError === null ? null : saved.lastError.slice(0, 240)
      });
    }
    return list();
  }

  function markAvailable(providerId) {
    const provider = definitions.get(providerId);
    if (!provider) throw new Error("Unknown provider: " + providerId);
    const current = state.get(providerId);
    current.status = "available";
    current.failures = 0;
    current.retryAt = null;
    current.lastError = null;
    return snapshot(provider);
  }

  return Object.freeze({ get, list, eligible, markRateLimited, markUnavailable, markAvailable, exportState, restoreState });
}

export function createCollaborationPlan(registry, { capability, includeManual = false } = {}) {
  if (!registry || typeof registry.eligible !== "function" || typeof registry.get !== "function") {
    throw new TypeError("A provider registry is required");
  }
  const providers = registry.eligible({ capability, includeManual });
  const primary = registry.get("brightdesk-native");
  const external = providers.filter((provider) => provider.id !== "brightdesk-native");
  return Object.freeze({
    policy: "free-only",
    primary,
    external,
    fallback: "Continue with Brightdesk native capabilities when an external provider is unavailable or rate-limited.",
    skippedManualProviders: includeManual ? [] : registry.list()
      .filter((provider) => provider.manualOnly)
      .map((provider) => provider.id)
  });
}

export const PROVIDER_IDS = Object.freeze(PROVIDERS.map((provider) => provider.id));
